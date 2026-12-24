#!/usr/bin/env python3
"""analyze_logs.py - audit saved logcat files for ad request behaviour.

usage: python analyze_logs.py <profile.json> <log1.txt> [log2.txt ...] [--window 20] [--expect ads|none|fail]

Per log file (one screen visit each) reports, per placement/unit: requests, loaded, failed, impressions.
Flags DUPLICATE, OVERLAP (2nd request before the 1st resolved), LATE-REQUEST (after the settle time), UNRESOLVED,
FAILED and NO-ACTIVITY. Use --expect none for ads-off/premium logs and --expect fail for forced-failure/offline logs.
If two placements on a screen share a unit, set "expected_requests": {"<unit id>": 2} in the profile.
Patterns come from the profile (regexes, see templates/app-profile.json). Exit code 1 if any flag is raised.
"""
import re, sys, json, argparse, collections

def ts(line):
    m = re.match(r"(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)\.(\d+)", line)
    if not m: return None
    mo, d, h, mi, s, ms = map(int, m.groups()); return (((d*24+h)*60+mi)*60+s)+ms/1000.0

def analyze(path, pats):
    key_re = re.compile(pats.get("key", r"(ca-app-pub-\d+/\d+)"))
    rows = collections.OrderedDict()   # key -> dict
    first = None; last_resolved = {}     # log tag -> unit of the last resolved request
    for line in open(path, encoding="utf-8", errors="replace"):
        if not re.search(pats.get("tag_filter", ""), line): continue
        t = ts(line)
        if t is None: continue
        first = first or t
        for kind in ("request", "loaded", "failed", "impression"):
            p = pats.get(kind)
            if p and re.search(p, line):
                # "-v time" prints " D/Tag(pid):", "-v threadtime" prints " pid tid D Tag:"
                tm = re.search(r"\s[VDIWEF]/([^(:]+)|\s\d+\s+\d+\s+[VDIWEF]\s+([^:]+):", line)
                tag = (tm.group(1) or tm.group(2)).strip() if tm else ""
                k = key_re.search(line)
                if k: k = k.group(1)
                else:  # result lines often carry no unit id: match them by log tag (one tag per ad format)
                    pend = [x for x, v in rows.items() if v["inflight"] > 0 and v["tag"] == tag]
                    k = pend[0] if pend and kind in ("loaded", "failed") else last_resolved.get(tag)
                    k = k or f"? ({tag})"
                r = rows.setdefault(k, dict(request=[], loaded=[], failed=[], impression=[], inflight=0, overlap=0, tag=tag))
                r[kind].append(t)
                if kind == "request":
                    if r["inflight"] > 0: r["overlap"] += 1
                    r["inflight"] += 1
                elif kind in ("loaded", "failed"):
                    last_resolved[tag] = k
                    if r["inflight"] > 0: r["inflight"] -= 1
    return rows, first

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("profile")
    ap.add_argument("logs", nargs="+")
    ap.add_argument("--window", type=float, default=20.0)
    ap.add_argument("--expect", choices=("ads", "none", "fail"), default="ads",
                    help="ads: ads must load (default). none: ads off / premium. fail: forced failure.")
    a = ap.parse_args()
    prof = json.load(open(a.profile, encoding="utf-8")); pats = prof["log_patterns"]
    allowed = prof.get("expected_requests", {})   # unit id -> requests per visit, when two placements share a unit
    flags = 0
    for f in a.logs:
        rows, first = analyze(f, pats)
        print(f"\n== {f}")
        if not rows:
            if a.expect == "none": print("   no ad activity (expected)")
            else: print("   NO-ACTIVITY (no ad lines matched: missing ad, or wrong log_patterns)"); flags += 1
            continue
        for k, r in rows.items():
            n = len(r["request"]); flag = []
            if a.expect == "none": flag.append("UNEXPECTED-AD-ACTIVITY")
            if n > allowed.get(k, 1): flag.append(f"DUPLICATE x{n}")
            if r["overlap"] > max(allowed.get(k, 1) - 1, 0): flag.append(f"OVERLAP x{r['overlap']}")
            late = [t for t in r["request"] if first and t - first > a.window]
            if late: flag.append(f"LATE-REQUEST x{len(late)} (scroll/refresh?)")
            if r["inflight"] > 0: flag.append(f"UNRESOLVED x{r['inflight']}")
            if r["failed"] and a.expect != "fail": flag.append(f"FAILED x{len(r['failed'])}")
            if r["loaded"] and a.expect == "fail": flag.append("LOADED (failure was expected)")
            print(f"   {k:42s} req={n} loaded={len(r['loaded'])} failed={len(r['failed'])} imp={len(r['impression'])} {' '.join(flag)}")
            if flag: flags += 1
    print("\nRESULT:", "FLAGS RAISED" if flags else f"clean (expect={a.expect})")
    sys.exit(1 if flags else 0)

if __name__ == "__main__": main()
