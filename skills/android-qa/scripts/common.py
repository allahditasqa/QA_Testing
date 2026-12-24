"""Shared helpers for the android-qa scripts. Stdlib only."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

DEFAULT_ADB_WIN = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Android", "Sdk", "platform-tools", "adb.exe")


def adb_path(override=None):
    if override:
        return override
    env = os.environ.get("ADB")
    if env:
        return env
    found = shutil.which("adb")
    if found:
        return found
    if Path(DEFAULT_ADB_WIN).exists():
        return DEFAULT_ADB_WIN
    return "adb"


def adb(args, serial=None, adb_bin=None, timeout=60, check=False):
    cmd = [adb_path(adb_bin)]
    if serial:
        cmd += ["-s", serial]
    cmd += list(args)
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                           timeout=timeout, errors="replace")
    except FileNotFoundError:
        return 127, "", "adb not found: set ADB env var or pass --adb"
    except subprocess.TimeoutExpired:
        return 124, "", "adb timed out: " + " ".join(args)
    if check and p.returncode != 0:
        raise RuntimeError((p.stderr or p.stdout).strip())
    return p.returncode, (p.stdout or "").strip(), (p.stderr or "").strip()


def shell(cmdline, serial=None, adb_bin=None, timeout=60):
    return adb(["shell", cmdline], serial=serial, adb_bin=adb_bin, timeout=timeout)


def load_config(path):
    p = Path(path)
    if not p.exists():
        die("config not found: %s (run.json needs at least {\"package\": \"...\"})" % p)
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        die("config is not valid JSON: %s" % e)


def die(msg, code=1):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(code)


OK, WARN, FAIL, SKIP = "PASS", "WARN", "FAIL", "SKIP"
_MARK = {OK: "[PASS]", WARN: "[WARN]", FAIL: "[FAIL]", SKIP: "[SKIP]"}


def say(status, label, detail=""):
    line = "%-6s %-34s %s" % (_MARK.get(status, "[..]"), label, detail)
    print(line.rstrip())
    return {"status": status, "label": label, "detail": detail}
