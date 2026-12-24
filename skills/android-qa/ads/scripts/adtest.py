#!/usr/bin/env python3
"""adtest.py - small adb helper library + CLI for Android ad testing (Windows/macOS/Linux).

Import it from your own walk scripts:   sys.path.insert(0, "<skill>/scripts"); from adtest import *
Or use the CLI:                          python adtest.py devices | info | shot | net | density ...
Only needs Python 3.8+ and adb (found via PATH, ANDROID_HOME or ANDROID_SDK_ROOT).
"""
import os, re, shutil, subprocess, sys, time, json, argparse
import xml.etree.ElementTree as ET

# ---------------------------------------------------------------- adb plumbing
def find_adb():
    p = shutil.which("adb")
    if p: return p
    for env in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        root = os.environ.get(env)
        if root:
            for n in ("adb", "adb.exe"):
                c = os.path.join(root, "platform-tools", n)
                if os.path.exists(c): return c
    local = os.environ.get("LOCALAPPDATA")
    if local:
        c = os.path.join(local, "Android", "Sdk", "platform-tools", "adb.exe")
        if os.path.exists(c): return c
    sys.exit("adb not found: add platform-tools to PATH or set ANDROID_HOME")

ADB = find_adb()

def adb(serial, *args, timeout=60, binary=False):
    r = subprocess.run([ADB, "-s", serial, *args], capture_output=True, timeout=timeout)
    return r.stdout if binary else r.stdout.decode("utf-8", "replace")

def sh(serial, cmd, **kw): return adb(serial, "shell", cmd, **kw)

def devices():
    out = subprocess.run([ADB, "devices", "-l"], capture_output=True).stdout.decode()
    res = []
    for line in out.splitlines()[1:]:
        p = line.split()
        if len(p) > 1 and p[1] == "device":
            m = re.search(r"model:(\S+)", line)
            res.append((p[0], m.group(1) if m else ""))
    return res

# ---------------------------------------------------------------- screen / UI
def screen_size(s):
    """(w,h) in px honoring any wm override."""
    m = re.findall(r"(\d+)x(\d+)", sh(s, "wm size"))
    return tuple(map(int, m[-1]))

def density(s):
    m = re.findall(r"(\d+)", sh(s, "wm density"))
    return int(m[-1])

def height_dp(s):
    w, h = screen_size(s); return int(h * 160 / density(s))

def dump(s):
    """uiautomator dump -> list of dicts. NOTE: native/AdActivity UI is often NOT exposed; use screenshots for ad presence."""
    sh(s, "rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1")   # never reuse a stale dump
    x = adb(s, "exec-out", "cat", "/sdcard/ui.xml")
    try: root = ET.fromstring(x)
    except Exception: return []
    out = []
    for n in root.iter("node"):
        b = list(map(int, re.findall(r"\d+", n.get("bounds", "0,0,0,0")))) or [0, 0, 0, 0]
        out.append(dict(cls=n.get("class", ""), text=n.get("text", ""), desc=n.get("content-desc", ""),
                        rid=n.get("resource-id", ""), b=b, click=n.get("clickable") == "true"))
    return out

def label(n): return (n["text"] or n["desc"]).replace("\n", " ").replace("\u2019", "'")
def texts(s, limit=200): return [label(n) for n in dump(s) if label(n)][:limit]
def center(n): b = n["b"]; return ((b[0] + b[2]) // 2, (b[1] + b[3]) // 2)
def find(nodes, text, exact=False):
    t = text.lower()
    for n in nodes:
        v = label(n).lower()
        if v and ((v == t) if exact else (t in v)): return n
def tap(s, x, y): sh(s, f"input tap {x} {y}")
def tap_text(s, text, exact=False, retry=3):
    for _ in range(retry):
        n = find(dump(s), text, exact)
        if n: tap(s, *center(n)); return True
        time.sleep(1)
    return False
def back(s): sh(s, "input keyevent 4")
def wake(s): sh(s, "input keyevent 224; wm dismiss-keyguard")
def swipe_up(s, frac=0.4):
    w, h = screen_size(s); sh(s, f"input swipe {w//2} {int(h*.65)} {w//2} {int(h*(.65-frac))} 500")
def swipe_down(s, frac=0.5):
    w, h = screen_size(s); sh(s, f"input swipe {w//2} {int(h*.3)} {w//2} {int(h*(.3+frac))} 300")
def shot(s, path):
    open(path, "wb").write(adb(s, "exec-out", "screencap", "-p", binary=True)); return path
def focus(s):
    o = sh(s, "dumpsys window | grep mCurrentFocus")
    m = re.search(r"\{\S+ \S+ ([^}]+)\}", o); return m.group(1).strip() if m else o.strip()

# ---------------------------------------------------------------- full-screen ads
def on_fullscreen_ad(s, activity_hints=("AdActivity",)):
    f = focus(s)
    if any(h in f for h in activity_hints): return True
    t = " ".join(texts(s, 200))
    return "Test Ad" in t and any(x in t for x in ("Close", "Skip", "Watch Now", "Learn more", "Install"))

def close_button(nodes, w, h):
    """A real close control: exact label or dismiss id, and small. A large node with that label may be the ad itself."""
    for n in nodes:
        if not (n["rid"].endswith(("dismiss-button", "dismiss_button")) or label(n) in ("Close", "Skip", "Close ad")):
            continue
        x1, y1, x2, y2 = n["b"]
        if 0 < x2 - x1 <= w // 4 and 0 < y2 - y1 <= h // 8: return n

def dismiss_fullscreen(s, maxwait=25, hints=("AdActivity",)):
    """Close an interstitial/app-open/reward ad. Returns (was_ad, seconds).
    Never taps guessed coordinates (that can click the ad): taps only a close button found in the UI dump, else BACK.
    If the ad is still up after maxwait, check on_fullscreen_ad() and ask a person to close it."""
    t0 = time.time(); was = False
    while time.time() - t0 < maxwait:
        if not on_fullscreen_ad(s, hints): return (was, round(time.time() - t0, 1))
        was = True
        c = close_button(dump(s), *screen_size(s))
        if c: tap(s, *center(c))
        else: back(s)
        time.sleep(1.5)
    return (was, round(time.time() - t0, 1))

# ---------------------------------------------------------------- logs
def log_clear(s): adb(s, "logcat", "-c")
def log_dump(s, path=None):
    l = adb(s, "logcat", "-d", "-v", "time", timeout=120)
    if path: open(path, "w", encoding="utf-8").write(l)
    return l

# ---------------------------------------------------------------- network / environment
def wifi(s, on): sh(s, f"svc wifi {'enable' if on else 'disable'}")
def mobile_data(s, on): sh(s, f"svc data {'enable' if on else 'disable'}")
def offline(s): wifi(s, False); mobile_data(s, False)
def online(s): wifi(s, True); mobile_data(s, True)
def stay_awake(s):
    sh(s, "settings put system screen_off_timeout 1800000; svc power stayon true")
def set_small_screen(s, target_h_dp=560):
    """Raise density so screenHeightDp < target (SDKs usually treat <640dp as SMALL). ALWAYS call reset_screen() afterwards."""
    w, h = screen_size(s)
    dens = int(h * 160 / target_h_dp); sh(s, f"wm density {dens}"); return dens
def reset_screen(s): sh(s, "wm density reset; wm size reset")
def clear_app(s, pkg): sh(s, f"pm clear {pkg}")
def grant(s, pkg, *perms):
    for p in perms: sh(s, f"pm grant {pkg} android.permission.{p}")
def push_file(s, local, remote):
    """push without shell path mangling issues (Git-Bash): run through python, not through bash."""
    return adb(s, "push", local, remote)
def install(s, apk): return adb(s, "install", "-r", "-t", apk, timeout=300).strip()[-120:]

# ---------------------------------------------------------------- CLI
def _cli():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("devices")
    for n in ("info", "offline", "online", "reset-screen"):
        p = sub.add_parser(n); p.add_argument("serial")
    p = sub.add_parser("small"); p.add_argument("serial"); p.add_argument("--height-dp", type=int, default=560)
    p = sub.add_parser("shot"); p.add_argument("serial"); p.add_argument("out")
    a = ap.parse_args()
    if a.cmd == "devices":
        for s, m in devices(): print(s, m)
    elif a.cmd == "info":
        w, h = screen_size(a.serial)
        print(json.dumps(dict(size=f"{w}x{h}", density=density(a.serial), height_dp=height_dp(a.serial),
              android=sh(a.serial, "getprop ro.build.version.release").strip(), model=sh(a.serial, "getprop ro.product.model").strip(),
              date=sh(a.serial, "date").strip())))
    elif a.cmd == "offline": offline(a.serial)
    elif a.cmd == "online": online(a.serial)
    elif a.cmd == "reset-screen": reset_screen(a.serial)
    elif a.cmd == "small": print("density set to", set_small_screen(a.serial, a.height_dp), "-> height_dp", height_dp(a.serial))
    elif a.cmd == "shot": print(shot(a.serial, a.out))

if __name__ == "__main__": _cli()
