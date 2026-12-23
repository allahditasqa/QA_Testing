#!/usr/bin/env python3
"""Side-load an ads.json into the app's QA override path, restart, and set up verification.

    python ads_push.py --config run.json --json ads.json
    python ads_push.py --config run.json --verify        # after driving the screens
    python ads_push.py --config run.json --cleanup

Requires the debug-build override hook (references/lanes.md).
"""
import argparse
import json
import re
import sys
import time
from pathlib import Path

from common import adb, shell, load_config, say, die, OK, WARN, FAIL, SKIP

REQUIRED = ("id", "type", "unit_id", "enabled")
TYPES = {"banner", "interstitial", "rewarded", "rewarded_interstitial", "native", "app_open"}
ADS_TAGS = ["Ads", "Ads:", "AdActivity", "MobileAds", "GoogleMobileAds", "AppLovinSdk",
            "IronSource", "UnityAds", "AudienceNetwork", "AdMob", "QA"]


def remote_path(pkg):
    return "/sdcard/Android/data/%s/files/qa/ads_override.json" % pkg


def validate(doc):
    problems = []
    if not isinstance(doc, dict):
        return ["top level must be an object"]
    pl = doc.get("placements")
    if not isinstance(pl, list) or not pl:
        return ["'placements' must be a non-empty array"]
    seen = set()
    for i, p in enumerate(pl):
        where = "placements[%d]" % i
        if not isinstance(p, dict):
            problems.append("%s is not an object" % where)
            continue
        for k in REQUIRED:
            if k not in p:
                problems.append("%s missing '%s'" % (where, k))
        pid = p.get("id")
        if pid in seen:
            problems.append("%s duplicate id '%s'" % (where, pid))
        seen.add(pid)
        t = p.get("type")
        if t and t not in TYPES:
            problems.append("%s unknown type '%s' (known: %s)" % (where, t, ", ".join(sorted(TYPES))))
        u = p.get("unit_id") or ""
        if u and not re.match(r"^[A-Za-z0-9/_.\-:]+$", u):
            problems.append("%s unit_id looks malformed: %r" % (where, u))
    return problems


def push(cfg, jpath, serial):
    pkg = cfg["package"]
    doc = json.loads(Path(jpath).read_text(encoding="utf-8"))
    problems = validate(doc)
    for p in problems:
        say(FAIL, "ads.json", p)
    if problems:
        die("%d problem(s) in %s - fix before pushing" % (len(problems), jpath))
    say(OK, "ads.json", "%d placement(s), version=%s"
        % (len(doc["placements"]), doc.get("version", "?")))

    dest = remote_path(pkg)
    shell("mkdir -p %s" % dest.rsplit("/", 1)[0], serial)
    rc, out, err = adb(["push", str(jpath), dest], serial=serial)
    if rc != 0:
        die("adb push failed: %s" % (err or out))
    say(OK, "pushed", dest)

    shell("am force-stop %s" % pkg, serial)
    shell("logcat -c", serial)
    time.sleep(1)
    rc, out, _ = shell("monkey -p %s -c android.intent.category.LAUNCHER 1" % pkg, serial)
    say(OK if rc == 0 else WARN, "relaunched", pkg)
    time.sleep(3)

    _, log, _ = shell("logcat -d -s QA:I", serial)
    if "source=override" in log:
        say(OK, "override in use", [l for l in log.splitlines() if "source=override" in l][-1][:120])
    else:
        say(WARN, "override in use", "no 'ads_config source=override' QA log line - "
                                     "the app may be ignoring the file (see references/lanes.md)")

    print("\nPlacements to drive and verify:")
    for p in doc["placements"]:
        print("  %-24s %-14s enabled=%-5s screen/trigger=%s"
              % (p["id"], p["type"], p.get("enabled"),
                 p.get("screen") or p.get("trigger") or "-"))
    print("\nNow navigate each one with Maestro, then run:  --verify")
    return doc


def verify(cfg, jpath, serial, out_dir):
    doc = json.loads(Path(jpath).read_text(encoding="utf-8"))
    _, log, _ = adb(["logcat", "-d", "-v", "brief"], serial=serial, timeout=120)

    Path(out_dir).mkdir(parents=True, exist_ok=True)
    stamp = time.strftime('%d-%m-%Y_%H-%M-%S')
    Path(out_dir, "ads_logcat_%s.txt" % stamp).write_text(log, encoding="utf-8", errors="replace")

    declared = {p["unit_id"]: p for p in doc["placements"]}
    rows = []
    for p in doc["placements"]:
        unit = p["unit_id"]
        hits = [l for l in log.splitlines() if unit in l]
        requested = bool(hits)
        loaded = any("onAdLoaded" in l or "Ad loaded" in l for l in hits)
        failed = [l for l in hits if "onAdFailedToLoad" in l or "failed to load" in l.lower()]
        impression = any("onAdImpression" in l or "Impression" in l for l in hits)

        if not p.get("enabled", True):
            verdict = FAIL if requested else OK
            detail = "disabled placement was requested" if requested else "correctly not requested"
        elif not requested:
            verdict, detail = FAIL, "never requested - check the screen/trigger was reached"
        elif loaded:
            verdict = OK if impression else WARN
            detail = "loaded" + ("" if impression else ", no impression logged")
        elif failed:
            code = re.search(r"code[=: ]+(\d+)", failed[-1])
            c = code.group(1) if code else "?"
            verdict = WARN if c == "3" else FAIL
            detail = "failed to load (code %s)" % c
        else:
            verdict, detail = WARN, "requested, no load/fail line"
        rows.append({"id": p["id"], "type": p["type"], "unit_id": unit,
                     "enabled": p.get("enabled", True), "requested": requested,
                     "loaded": loaded, "impression": impression,
                     "verdict": verdict, "detail": detail})
        say(verdict, p["id"], detail)

    strays = set()
    for l in log.splitlines():
        for m in re.findall(r"ca-app-pub-\d+/\d+", l):
            if m not in declared:
                strays.add(m)
    for s in sorted(strays):
        say(FAIL, "stray unit", "%s is served but not in ads.json" % s)
        rows.append({"id": "(stray)", "unit_id": s, "verdict": FAIL,
                     "detail": "unit id not declared in ads.json"})

    Path(out_dir, "ads_result_%s.json" % stamp).write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print("\nwrote %s/ads_result_%s.json" % (out_dir, stamp))
    return rows


def cleanup(cfg, serial):
    pkg = cfg["package"]
    shell("rm -f %s" % remote_path(pkg), serial)
    shell("am force-stop %s" % pkg, serial)
    say(OK, "cleanup", "override removed, app stopped")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="run.json")
    ap.add_argument("--json", help="local ads.json to push")
    ap.add_argument("--verify", action="store_true")
    ap.add_argument("--cleanup", action="store_true")
    ap.add_argument("--out", default="reports/ads")
    a = ap.parse_args()

    cfg = load_config(a.config)
    serial = cfg.get("device_serial") or None
    jpath = a.json or cfg.get("ads", {}).get("json_path")

    if a.cleanup:
        cleanup(cfg, serial)
        return
    if not jpath:
        die("no ads json: pass --json or set ads.json_path in the config")
    if not Path(jpath).exists():
        die("not found: %s" % jpath)

    if a.verify:
        rows = verify(cfg, jpath, serial, a.out)
        sys.exit(1 if any(r["verdict"] == FAIL for r in rows) else 0)
    push(cfg, jpath, serial)


if __name__ == "__main__":
    main()
