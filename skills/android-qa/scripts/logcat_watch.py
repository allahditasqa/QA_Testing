#!/usr/bin/env python3
"""Watch logcat for the failures that matter, live, while you drive the app.

    python logcat_watch.py --pkg com.example.app --out reports/functional
    python logcat_watch.py --preset ads --pkg ... --out ...
    python logcat_watch.py --once --pkg ...          # snapshot the buffer and exit

Writes logcat_<date_time>.txt (everything) and findings_<date_time>.json (the hits). Ctrl-C to stop.
"""
import argparse
import json
import re
import signal
import subprocess
import sys
import time
from pathlib import Path

from common import adb_path

PRESETS = {
    "crash": [
        (r"FATAL EXCEPTION", "FAIL", "crash"),
        (r"E/AndroidRuntime", "FAIL", "crash"),
        (r"\bANR in\b", "FAIL", "anr"),
        (r"Input dispatching timed out", "FAIL", "anr"),
        (r"Application is not responding", "FAIL", "anr"),
        (r"OutOfMemoryError", "FAIL", "oom"),
        (r"StrictMode policy violation", "WARN", "strictmode"),
        (r"Skipped \d{2,} frames", "WARN", "jank"),
        (r"CalledFromWrongThreadException", "FAIL", "threading"),
        (r"NetworkOnMainThreadException", "FAIL", "threading"),
    ],
    "ads": [
        (r"onAdFailedToLoad", "WARN", "ad-fail"),
        (r"onAdLoaded", "INFO", "ad-loaded"),
        (r"onAdImpression", "INFO", "ad-impression"),
        (r"ca-app-pub-\d+/\d+", "INFO", "ad-unit"),
        (r"Ad request", "INFO", "ad-request"),
    ],
    "rc": [
        (r"FirebaseRemoteConfig", "INFO", "remote-config"),
        (r"Fetch (succeeded|failed)", "INFO", "remote-config"),
        (r"QA .*flags=", "INFO", "qa-flags"),
    ],
}
PRESETS["all"] = PRESETS["crash"] + PRESETS["ads"] + PRESETS["rc"]

_stop = False


def _sigint(*_):
    global _stop
    _stop = True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pkg")
    ap.add_argument("--serial")
    ap.add_argument("--preset", default="crash", choices=sorted(PRESETS))
    ap.add_argument("--out", default="reports/logs")
    ap.add_argument("--once", action="store_true", help="dump the current buffer and exit")
    ap.add_argument("--clear", action="store_true", help="clear the buffer before watching")
    a = ap.parse_args()

    rules = [(re.compile(p), sev, kind) for p, sev, kind in PRESETS[a.preset]]
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime('%d-%m-%Y_%H-%M-%S')
    logf = (out / ("logcat_%s.txt" % stamp)).open("w", encoding="utf-8", errors="replace")
    findings = []

    base = [adb_path()] + (["-s", a.serial] if a.serial else [])
    if a.clear:
        subprocess.run(base + ["logcat", "-c"], capture_output=True)

    cmd = base + ["logcat", "-v", "threadtime"] + (["-d"] if a.once else [])
    signal.signal(signal.SIGINT, _sigint)
    print("watching (preset=%s)%s ... Ctrl-C to stop"
          % (a.preset, " for " + a.pkg if a.pkg else ""))

    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            text=True, errors="replace", bufsize=1)
    try:
        for line in proc.stdout:
            if _stop:
                break
            logf.write(line)
            if a.pkg and a.pkg not in line and "AndroidRuntime" not in line and "ANR" not in line:
                # keep the file complete but only match on relevant lines
                pass
            for rx, sev, kind in rules:
                if rx.search(line):
                    f = {"ts": time.strftime("%H:%M:%S"), "severity": sev,
                         "kind": kind, "line": line.rstrip()[:400]}
                    findings.append(f)
                    if sev != "INFO":
                        print("  %-5s %-12s %s" % (sev, kind, line.rstrip()[:140]))
                    break
    finally:
        try:
            proc.terminate()
        except Exception:
            pass
        logf.close()
        (out / ("findings_%s.json" % stamp)).write_text(json.dumps(findings, indent=2), encoding="utf-8")

    fails = [f for f in findings if f["severity"] == "FAIL"]
    warns = [f for f in findings if f["severity"] == "WARN"]
    print("\n%d finding(s): %d FAIL, %d WARN  ->  %s"
          % (len(findings), len(fails), len(warns), out))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
