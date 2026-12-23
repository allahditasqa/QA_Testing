#!/usr/bin/env python3
"""Preflight for an android-qa run.

Checks the device, the app, the QA hooks and the local inputs. Any FAIL means the run
should not start. Changes nothing on the device except the optional QA status broadcast. Writes reports/preflight_<date_time>.json.

    python preflight.py --config run.json
"""
import argparse
import json
import sys
import time
from pathlib import Path

from common import adb, shell, load_config, say, OK, WARN, FAIL, SKIP


def check_device(cfg, results):
    serial = cfg.get("device_serial") or None
    rc, out, err = adb(["devices"])
    if rc != 0:
        results.append(say(FAIL, "adb", err or "adb unavailable"))
        return None
    lines = [l.split("\t") for l in out.splitlines()[1:] if "\t" in l]
    devices = {d[0]: d[1].strip() for d in lines}
    if not devices:
        results.append(say(FAIL, "device", "no device attached"))
        return None
    if serial and serial not in devices:
        results.append(say(FAIL, "device", "%s not attached (found: %s)"
                           % (serial, ", ".join(devices))))
        return None
    if not serial and len(devices) > 1:
        results.append(say(FAIL, "device", "several devices, set device_serial (found: %s)" % ", ".join(devices)))
        return None
    serial = serial or next(iter(devices))
    state = devices[serial]
    if state != "device":
        results.append(say(FAIL, "device", "%s is '%s' - accept the USB debugging prompt"
                           % (serial, state)))
        return None
    _, model, _ = shell("getprop ro.product.model", serial)
    _, sdk, _ = shell("getprop ro.build.version.sdk", serial)
    results.append(say(OK, "device", "%s  %s  API %s" % (serial, model, sdk)))
    return serial


def check_app(cfg, serial, results):
    pkg = cfg.get("package")
    if not pkg:
        results.append(say(FAIL, "package", "config.package is empty"))
        return False
    rc, out, _ = shell("pm path %s" % pkg, serial)
    if rc != 0 or "package:" not in out:
        apk = cfg.get("apk_path")
        if apk and Path(apk).exists():
            results.append(say(WARN, "app installed", "not installed; APK present - install it first"))
        else:
            results.append(say(FAIL, "app installed", "%s not installed and no apk_path" % pkg))
        return False
    _, ver, _ = shell("dumpsys package %s | grep -m1 versionName" % pkg, serial)
    results.append(say(OK, "app installed", "%s %s" % (pkg, ver.strip())))

    rc, dbg, _ = shell(
        "pm dump %s | grep -m1 -o 'DEBUGGABLE'" % pkg, serial)
    if "DEBUGGABLE" in dbg:
        results.append(say(OK, "debug build", "debuggable"))
    else:
        results.append(say(WARN, "debug build", "release build - flag/ads override hooks will not work"))
    return True


def check_hooks(cfg, serial, results):
    pkg = cfg.get("package")
    action = cfg.get("qa_broadcast_action")
    if not action:
        results.append(say(SKIP, "qa broadcast", "no qa_broadcast_action in config"))
    else:
        # -p is needed: since Android 8 a manifest receiver gets no broadcast without a target.
        # "Broadcast completed" is printed even without a receiver, so only a new log line counts.
        count = "logcat -d -s QA:I | grep -c flags="
        _, before, _ = shell(count, serial)
        shell("am broadcast -a %s -p %s --es cmd flags" % (action, pkg), serial)
        time.sleep(1)
        _, after, _ = shell(count, serial)
        if int(after or 0) > int(before or 0):
            results.append(say(OK, "qa broadcast", "receiver answered"))
        else:
            results.append(say(WARN, "qa broadcast", "no answer - see references/app-hooks.md"))


def check_inputs(cfg, results):
    lanes = cfg.get("lanes", {})

    if lanes.get("functional", True):
        results.append(say(OK, "lane: functional", "enabled"))
    else:
        results.append(say(SKIP, "lane: functional", "disabled in config"))

    screens = cfg.get("figma", {}).get("screens") or []
    if not lanes.get("ui", True):
        results.append(say(SKIP, "lane: ui", "disabled in config"))
    elif not screens:
        results.append(say(SKIP, "lane: ui", "no figma.screens - lane will be skipped"))
    else:
        bad = [s for s in screens if "node-id" not in (s.get("url") or "")]
        if bad:
            results.append(say(WARN, "lane: ui",
                               "%d screen(s) have no node-id in the url" % len(bad)))
        else:
            results.append(say(OK, "lane: ui", "%d screen(s)" % len(screens)))

    flags = cfg.get("remote_config", {}).get("flags") or []
    if not lanes.get("remote_config", True):
        results.append(say(SKIP, "lane: remote_config", "disabled in config"))
    elif not flags:
        results.append(say(SKIP, "lane: remote_config", "no flags listed"))
    elif not cfg.get("firebase_project_id"):
        results.append(say(WARN, "lane: remote_config", "no firebase_project_id - the user must set the values"))
    else:
        noobs = [f["key"] for f in flags if not f.get("observable")]
        if noobs:
            results.append(say(WARN, "lane: remote_config",
                               "no observable for: %s" % ", ".join(noobs)))
        else:
            results.append(say(OK, "lane: remote_config", "%d flag(s)" % len(flags)))

    ads = cfg.get("ads", {}).get("json_path")
    if not lanes.get("ads", True):
        results.append(say(SKIP, "lane: ads", "disabled in config"))
    elif not ads:
        results.append(say(SKIP, "lane: ads", "no ads.json_path"))
    elif not Path(ads).exists():
        results.append(say(FAIL, "lane: ads", "file not found: %s" % ads))
    else:
        results.append(say(OK, "lane: ads", ads))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="run.json")
    ap.add_argument("--out", default=None, help="where to write preflight.json")
    a = ap.parse_args()

    cfg = load_config(a.config)
    results = []
    print("=== preflight: %s ===" % cfg.get("app_name", cfg.get("package", "?")))
    serial = check_device(cfg, results)
    if serial:
        cfg["device_serial"] = serial
        if check_app(cfg, serial, results):
            check_hooks(cfg, serial, results)
    check_inputs(cfg, results)

    fails = [r for r in results if r["status"] == FAIL]
    warns = [r for r in results if r["status"] == WARN]
    print("\n%d pass, %d warn, %d fail" %
          (len([r for r in results if r['status'] == OK]), len(warns), len(fails)))

    out = Path(a.out or "reports/preflight_%s.json" % time.strftime('%d-%m-%Y_%H-%M-%S'))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"serial": serial, "results": results}, indent=2),
                   encoding="utf-8")
    print("wrote %s" % out)
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
