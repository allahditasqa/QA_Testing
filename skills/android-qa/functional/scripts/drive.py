"""Tiny adb driver for Android runs: dump texts, tap by text, screenshot, type, back.
Usage: python drive.py <serial> <command> [args]
  texts                 print visible texts with bounds
  tap "<text>"          tap the first node whose text or content-desc contains <text> (case-insensitive)
  tapxy X Y             tap pixel
  shot <name>           screenshot into evidence/<subdir> (set EVID env, default evidence/exec)
  type "<text>"         type into the focused field
  back | key <KEYCODE>  press a key
  swipe X1 Y1 X2 Y2 [ms]
"""
import os, re, subprocess, sys, html, time

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # app texts contain non-cp1252 characters
ADB = r"D:/DevTools/android-sdk/platform-tools/adb.exe"
RUN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def adb(serial, *args, binary=False):
    env = dict(os.environ, MSYS_NO_PATHCONV="1")
    r = subprocess.run([ADB, "-s", serial, *args], capture_output=True, env=env)
    return r.stdout if binary else r.stdout.decode("utf8", "replace")


def nodes(serial):
    adb(serial, "shell", "uiautomator dump /sdcard/ui.xml")
    x = adb(serial, "shell", "cat /sdcard/ui.xml")
    out = []
    for m in re.finditer(r"<node ([^>]*?)/?>", x):
        a = m.group(1)
        g = lambda k: html.unescape((re.search(k + r'="([^"]*)"', a) or [None, ""])[1])
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', a)
        if not b:
            continue
        x1, y1, x2, y2 = map(int, b.groups())
        out.append(dict(text=g("text"), desc=g("content-desc"), click=g("clickable"), id=g("resource-id"),
                        cx=(x1 + x2) // 2, cy=(y1 + y2) // 2, b=(x1, y1, x2, y2), cls=g("class")))
    return out


def tap(serial, text, nth=0):
    hits = [n for n in nodes(serial) if text.lower() in (n["text"] + " " + n["desc"]).lower()]
    if len(hits) <= nth:
        print("NOT FOUND:", text)
        return False
    n = hits[nth]
    adb(serial, "shell", f"input tap {n['cx']} {n['cy']}")
    print("tapped", repr(n["text"] or n["desc"]), n["cx"], n["cy"])
    return True


def shot(serial, name, sub="exec"):
    d = os.path.join(RUN, "evidence", sub)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, f"{serial}_{name}.png")
    with open(p, "wb") as f:
        f.write(adb(serial, "exec-out", "screencap", "-p", binary=True))
    print(p)


if __name__ == "__main__":
    s, cmd, *a = sys.argv[1:]
    if cmd == "texts":
        for n in nodes(s):
            if n["text"] or n["desc"]:
                print(repr(n["text"] or n["desc"]), n["b"], "click" if n["click"] == "true" else "")
    elif cmd == "tap":
        tap(s, a[0], int(a[1]) if len(a) > 1 else 0)
    elif cmd == "tapxy":
        adb(s, "shell", f"input tap {a[0]} {a[1]}")
    elif cmd == "shot":
        shot(s, a[0], os.environ.get("EVID", "exec"))
    elif cmd == "type":
        adb(s, "shell", "input text " + a[0].replace(" ", "%s"))
    elif cmd == "back":
        adb(s, "shell", "input keyevent 4")
    elif cmd == "key":
        adb(s, "shell", "input keyevent " + a[0])
    elif cmd == "swipe":
        adb(s, "shell", "input swipe " + " ".join(a))
