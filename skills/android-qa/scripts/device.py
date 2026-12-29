#!/usr/bin/env python3
"""Device script: drives the app on a phone, and reruns written cases without exploring again.

Live (first cycle):   python scripts/device.py ui              what is on the screen
                      python scripts/device.py tap "Text" -- see "Text" -- shot NAME   (same words as below, -- between steps)
Build under test:     python scripts/device.py build          reads the installed build into run.json (a new build = a new cycle)
Check without phone:  python scripts/device.py check          every case scripted? any step wrong? any case that cannot fail?
Rerun:                python scripts/device.py run [lane ...] [--only TC_X_01,TC_X_02] [--bugs] [--accept] [--fresh]
                      order: cases of open bugs, then High, Medium, Low. --bugs = only the cases of open bugs.
                      --accept = the screens changed on purpose, save them as the new baseline.
Interrupted?          Phone unplugged, network lost, screen locked: the script waits up to 10 minutes and goes on with the same case.
                      Script, computer or session stopped: give the same run command again, it goes on where it stopped
                      (every result is saved at once; blocked cases run again). --fresh = from the first case.

Steps are in device/<lane>.steps, one block per case. Each case starts with a closed and reopened app (first line "keep" = do not):
    TC_FUNC_01
    tap "Settings"                 exact text or description; ~"part" = contains; id:save = resource id; #2 = second match
    see "Language" 15              waits up to 15 s (default 8)
    gone "Loading"
    is "Dark theme" off            on, off, enabled, disabled, selected
    set id:dark_switch on          on or off: taps the switch only when needed, so a repeated case starts right
    type "hello"                   into the focused field (ASCII only); type env:TEST_PASSWORD takes the value from .env
    closed                         the app is no longer in front (for example after back on the start screen)
    shot settings                  screenshot; compares the texts with the last accepted run, and the picture with
                                   docs/design/settings.png when that design frame is saved
Also: long, scrollto "Text", swipe up|down|left|right, back, clear (empties the focused field), wait S (max 10), background S, offline,
online, rotate landscape|portrait, restart. "#" at the start of a line = comment.

Drawn screens without texts (games): save a piece of the screen once, then use it as a target. Places are percent of the screen: left,top,right,bottom.
    python scripts/device.py picture play_button 35,80,65,90        saves device/pictures/play_button.png
    see pic:play_button 60         waits until that piece of the screen looks like the picture; also: gone pic:NAME
    tap pic:play_button            taps it, only when it is there; also: long
    tap at:50,88                   taps a place without looking: only right after a "see pic:"
    drag 20,60 80,60 400           from, to, milliseconds
These taps cannot see a banner ad, so they need "ads_in_build": "test" or "none" in run.json. "game": true there = shot saves no texts.

It stops a case when another app, the notification shade or a full screen ad is in front, and does not tap where it recognises an ad (ids and
classes that name one: an ad view without such a name cannot be recognised, so use test ads). It never clears app data and puts back network
and rotation. Results go to reports/cycle_<date_time>/ and, by record.js, into the final report.
"""
import json
import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

import common

ROOT = Path(__file__).resolve().parent.parent
STEPS, SCREENS, REPORTS = ROOT / "device", ROOT / "device" / "screens", ROOT / "reports"
PICTURES = STEPS / "pictures"
PLACE = r"(?:100|\d{1,2}(?:\.\d+)?),(?:100|\d{1,2}(?:\.\d+)?)"  # percent of the screen: 50,88
SAVED = REPORTS / "device-settings-to-restore.json"
PERMISSION = ("com.google.android.permissioncontroller", "com.android.permissioncontroller", "com.android.packageinstaller")
AD_SCREEN = re.compile(r"AdActivity|applovin|ironsource|unity3d\.(ads|services)|vungle|bytedance|mbridge|inmobi|facebook\.ads|chartboost", re.I)
AD_WORDS = {"ad", "ads", "advert", "adview", "admob", "nativead", "bannerad", "adcontainer", "adframe", "adlayout", "adbanner", "advertisement"}
NOT_AN_AD = {"remove", "no", "free", "disable", "stop", "hide", "watch", "reward", "rewarded"}  # own buttons such as "remove_ads"
WIRELESS = re.compile(r":|_adb-tls")
CASE = re.compile(r"^TC_[A-Z0-9_]+_\d+(\.\d+)?$")
STEP = re.compile(r'^(\w+)(?:\s+(~?"[^"]*"|\S+))?(?:\s+(.+))?$')
# command: (needs a target, what may follow)
COMMANDS = {
    "keep": (0, None), "restart": (0, None), "tap": (1, r"#\d+"), "long": (1, r"#\d+"), "type": (1, None), "clear": (0, None),
    "see": (1, r"\d+"), "gone": (1, r"\d+"), "is": (1, r"(on|off|enabled|disabled|selected)( #\d+)?"), "set": (1, r"(on|off)( #\d+)?"), "scrollto": (1, None),
    "swipe": (1, None), "back": (0, None), "wait": (1, None), "background": (1, None), "offline": (0, None), "online": (0, None),
    "rotate": (1, None), "shot": (1, None), "closed": (0, None), "drag": (1, PLACE + r"( \d{1,4})?"),
}
CHECKS = ("see", "gone", "is", "closed")


class Fail(Exception):
    """The product did not do what the case expects."""


class Blocked(Exception):
    """The case could not be run (another app, an ad, no connection): not a pass and not a bug."""


class Lost(Blocked):
    """Phone or network is gone: wait for it, then run the same case again."""


ADB_ERROR = re.compile(r"^(error|adb(\.exe)?): ", re.M)  # Windows writes "adb.exe: device not found"
WAIT = int(os.environ.get("QA_WAIT", 600))  # seconds to wait for the phone, the network or an unlocked screen


SAME = 12  # percent of a picture that may differ: light effects and small animations


def pillow():
    try:
        from PIL import Image
    except ImportError:
        common.die("pictures need pillow: python -m pip install pillow")
    return Image


def is_ad(name):
    """adContainer, ad_view, com.google.android.gms.ads.AdView, bannerContainer ..."""
    words = [w for w in re.split(r"[^a-z]+", re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", name).lower()) if w]
    if NOT_AN_AD & set(words):
        return False
    return bool(AD_WORDS & set(words)) or bool(re.search(r"banner_?(view|container|layout|frame|holder)", "_".join(words)))


# ---------- files (no phone needed) ----------
def stamp():
    return datetime.now().strftime("%d-%m-%Y_%H-%M-%S")


def parse_step(line):
    m = STEP.match(line)
    if not m or m.group(1) not in COMMANDS:
        return None, "unknown step"
    cmd, target, rest = m.groups()
    need, tail = COMMANDS[cmd]
    if bool(target) != bool(need):
        return None, "needs a target" if need else "takes nothing after it"
    if cmd == "is" and not rest:
        return None, 'needs on, off, enabled, disabled or selected'
    if cmd == "set" and not rest:
        return None, "needs on or off"
    if rest and not (tail and re.fullmatch(tail, rest)):
        return None, "cannot read '%s'" % rest
    if cmd in ("wait", "background") and not (re.fullmatch(r"\d+(\.\d+)?", target) and float(target) <= (10 if cmd == "wait" else 60)):
        return None, "seconds expected (wait: 10 at most, use see)"
    if cmd == "swipe" and target not in ("up", "down", "left", "right"):
        return None, "up, down, left or right"
    if cmd == "rotate" and target not in ("landscape", "portrait"):
        return None, "landscape or portrait"
    if cmd == "shot" and not re.fullmatch(r"[\w-]+", target):
        return None, "a name of letters, digits, - or _"
    if cmd == "type" and re.fullmatch(r"env:[A-Z][A-Z0-9_]*", target):
        return (cmd, target, rest), None
    if cmd == "type" and (not target.startswith('"') or not target.isascii() or "%s" in target):
        return None, 'text in quotes, ASCII only, without %s (other letters: run this case by hand)'
    if cmd == "drag":
        return ((cmd, target, rest), None) if rest and re.fullmatch(PLACE, target) else (None, "two places expected, for example: drag 20,60 80,60 400")
    if cmd in ("tap", "long") and target.startswith("at:") or cmd in ("tap", "long", "see", "gone") and target.startswith("pic:"):
        if not re.fullmatch(r"at:%s|pic:[\w-]+" % PLACE, target):
            return None, "at:left,top in percent of the screen, or pic:name"
        return ((cmd, target, rest), None) if not (rest and rest.startswith("#")) else (None, "a place or picture has no #number")
    if cmd in ("tap", "long", "see", "gone", "is", "set", "scrollto") and target in ('""', '~""', "id:"):
        return None, "empty target"
    if cmd in ("tap", "long", "see", "gone", "is", "set", "scrollto") and not re.match(r'~?"|id:', target):
        return None, 'target in quotes, or id:name'
    return (cmd, target, rest), None


def load_steps():
    """-> {lane: {case: [(line number, step)]}}, problems"""
    out, problems, seen = {}, [], {}
    for f in sorted(STEPS.glob("*.steps")):
        cases, current = out.setdefault(f.stem, {}), None
        for no, raw in enumerate(f.read_text(encoding="utf-8-sig").splitlines(), 1):
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("TC_"):
                current = line.split()[0]
                if not CASE.match(current):
                    problems.append("%s:%d bad case ID %s" % (f.name, no, current))
                if current in seen:
                    problems.append("%s:%d %s is already in %s" % (f.name, no, current, seen[current]))
                seen[current] = f.name
                cases[current] = []
                continue
            step, error = parse_step(line)
            if current is None:
                problems.append("%s:%d step before the first case ID" % (f.name, no))
            elif error:
                problems.append('%s:%d "%s": %s' % (f.name, no, line, error))
            else:
                cases[current].append((no, step))
                if (step[1] or "").startswith("pic:") and not all((PICTURES / (step[1][4:] + end)).exists() for end in (".png", ".json")):
                    problems.append("%s:%d no saved picture %s: device.py picture %s left,top,right,bottom" % (f.name, no, step[1][4:], step[1][4:]))
        for case, steps in cases.items():
            if not any(s[0] in CHECKS for _, s in steps):
                problems.append("%s: %s checks nothing (see, gone, is), so it can never fail" % (f.name, case))
    return out, problems


def rows(folder, prefix):
    for f in sorted((ROOT / "docs" / folder).glob("*.md")):
        for line in f.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if re.match(r"^\|?\s*[*`]*(%s)[^|]*\|" % prefix, line):
                yield f.stem, [c.strip().strip("`*") if i == 0 else c.strip().strip("`") for i, c in enumerate(re.sub(r"^\||\|$", "", line).split("|"))]


def load_cases():
    """Written cases: ID -> (lane, priority, title). Columns: ID, Type, Title, Priority, ..."""
    return {c[0]: (lane, c[3], c[2]) for lane, c in rows("test-cases", "TC_") if len(c) >= 7 and not re.match(r"\W*obsolete\b", c[2], re.I)}


def open_bugs():
    """Case ID -> open defects that name it as evidence."""
    out = {}
    for _, c in rows("defects", "DEF_"):
        if len(c) != 9 or re.match(r"\W*(closed|rejected|duplicate)\b", c[4], re.I):
            continue
        prefix = ""
        for tok in re.split(r"[,\s]+", c[8].replace("`", "")):
            m = re.fullmatch(r"(TC_[A-Z0-9_]+_)\d+(\.\d+)?", tok)
            if m:
                prefix = m.group(1)
            elif prefix and re.fullmatch(r"\d+(\.\d+)?", tok):
                tok = prefix + tok.zfill(2)
            else:
                continue
            out.setdefault(tok, []).append(c[0])
    return out


def check():
    lanes, problems = load_steps()
    cases = load_cases()
    scripted = {c for blocks in lanes.values() for c in blocks}
    for lane, blocks in lanes.items():
        for case in blocks:
            if case not in cases:
                problems.append("%s.steps: %s is not in docs/test-cases (or is obsolete)" % (lane, case))
            elif cases[case][0] != lane:
                problems.append("%s.steps: %s belongs to %s" % (lane, case, cases[case][0]))
    by_hand = [c for c in cases if c not in scripted]
    print("%d of %d written cases are scripted" % (len(cases) - len(by_hand), len(cases)))
    if by_hand:
        print("BY HAND  " + ", ".join(by_hand))
    for name, c in rows("defects", "(DEF|OBS)_"):
        if len(c) != 9:
            problems.append('docs/defects/%s.md: %s has %d columns instead of 9 (no pipe sign inside a cell)' % (name, c[0], len(c)))
    for bug_case, bugs in open_bugs().items():
        if bug_case not in scripted:
            print("NOTE  open bug %s has no scripted case for the retest (%s)" % (", ".join(bugs), bug_case))
    for p in problems:
        print("ERROR " + p)
    return lanes, cases, problems


# ---------- phone ----------
class Phone:
    def __init__(self, wait=False):
        self.cfg = common.load_config(ROOT / "run.json")
        self.pkg = self.cfg.get("package") or ""
        if not re.fullmatch(r"[A-Za-z][\w]*(\.\w+)+", self.pkg):
            common.die('run.json has no valid "package"')
        wanted, end, told = self.cfg.get("device_serial") or "", time.time() + (WAIT if wait else 0), ""
        while True:
            code, out, err = common.adb(["devices"])
            if code:
                common.die(err or out)
            seen = dict(l.split("\t")[:2] for l in out.splitlines() if "\t" in l)
            ready = [k for k, state in seen.items() if state == "device"]
            self.serial = wanted or (ready[0] if len(ready) == 1 else "")
            if self.serial in ready:
                break
            if len(ready) > 1 and not wanted:
                common.die("%d phones connected, put the right one in run.json device_serial" % len(ready))
            problem = "the phone %sis %s" % ("of run.json device_serial " if wanted else "", seen.get(wanted) or "not connected")
            if time.time() >= end:
                common.die(problem)
            if problem != told:
                print("WAIT  %s. Waiting up to %d minutes" % (problem, WAIT // 60), flush=True)
                told = problem
            time.sleep(3)
            if ":" in wanted:
                common.adb(["connect", wanted])  # wireless
        self.ads, self.secrets = [], []
        self.restore()

    def sh(self, cmd, timeout=60):
        code, out, err = common.shell(cmd, serial=self.serial, timeout=timeout)
        if code in (124, 127) or code and ADB_ERROR.search(err):
            raise Lost("the phone does not answer: " + err)
        return out

    # build
    def installed(self):
        info = self.sh("dumpsys package " + self.pkg)
        name, code = re.search(r"versionName=(\S+)", info), re.search(r"versionCode=(\d+)", info)
        apk = re.search(r"package:(\S*base\.apk)", self.sh("pm path " + self.pkg))
        if not (name and code and apk):
            common.die("%s is not installed on the phone" % self.pkg)
        # Test builds often keep the same version: the checksum tells them apart
        checksum = re.match(r"[0-9a-f]{7}", self.sh("md5sum '%s'" % apk.group(1)))
        if not checksum:
            common.die("the installed APK cannot be read, so a new build could not be told from the old one")
        return "%s (%s) #%s" % (name.group(1), code.group(1), checksum.group(0))

    # what is in front
    def front(self):
        window = ""
        for _ in range(6):
            out = self.sh("dumpsys window")
            for line in re.findall(r"mCurrentFocus=(.*)", out):
                if "Application Not Responding" in line:
                    raise Fail("the system shows an ANR dialog")
                m = re.search(r" ([\w.]+)/([\w.$]+)\}?", line)
                if m:
                    return m.group(1), m.group(2)
                name = re.search(r"Window\{\S+ \S+ (.+?)\}?$", line.strip())
                window = name.group(1) if name else ""
                if re.search(r"pop-?up", window, re.I):  # menu of the app: the window has no package, the app behind it has
                    m = re.search(r"mFocusedApp=.* ([\w.]+)/([\w.$]+)", out)
                    if m:
                        return m.group(1), m.group(2)
            time.sleep(0.5)
        return window, ""  # for example NotificationShade

    def guard(self, touch=False):
        pkg, screen = self.front()
        if pkg != self.pkg and pkg not in PERMISSION:
            raise Blocked("%s is in front, not the app" % (pkg or "nothing"))
        if touch and AD_SCREEN.search(screen):
            raise Blocked("a full screen ad is open: ads are never tapped")

    def nodes(self):
        self.guard()
        xml = ""
        for _ in range(3):
            self.sh("rm -f /sdcard/qa_ui.xml; uiautomator dump /sdcard/qa_ui.xml >/dev/null 2>&1")
            xml = self.sh("cat /sdcard/qa_ui.xml 2>/dev/null; rm -f /sdcard/qa_ui.xml")
            if "<hierarchy" in xml:
                break
            time.sleep(0.7)
        else:
            raise Blocked("the screen could not be read (constant animation, or another automation tool is running)")
        out = []

        def walk(n, ad):
            a = n.attrib
            name = a.get("resource-id", "").split("/")[-1]
            ad = ad or is_ad(name) or is_ad(a.get("class", ""))
            box = [int(x) for x in re.findall(r"-?\d+", a.get("bounds", ""))]
            if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
                out.append({"text": a.get("text", ""), "desc": a.get("content-desc", ""), "id": name, "box": box, "ad": ad,
                            "package": a.get("package", ""), "focused": a.get("focused") == "true", "clickable": a.get("clickable") == "true",
                            **{k: a.get(k) == "true" for k in ("checked", "checkable", "enabled", "selected")}})
            for child in n:
                walk(child, ad)

        walk(ET.fromstring(xml[xml.index("<hierarchy"):xml.rindex(">") + 1]), False)
        self.ads = [n["box"] for n in out if n["ad"]]
        return out

    def match(self, nodes, target):
        """Only what belongs to the app (or a permission dialog): a notification or an ad with the same text proves nothing."""
        nodes = [n for n in nodes if not n["ad"] and n["package"] in (self.pkg,) + PERMISSION]
        if target.startswith("id:"):
            return [n for n in nodes if n["id"] == target[3:]]
        part, text = target.startswith("~"), target.lstrip("~")[1:-1]
        flat = lambda s: re.sub(r"\s+", " ", s).strip()  # non-breaking spaces in prices, line breaks
        if part:
            return [n for n in nodes if flat(text).lower() in flat(n["text"]).lower() or flat(text).lower() in flat(n["desc"]).lower()]
        return [n for n in nodes if flat(text) in (flat(n["text"]), flat(n["desc"]))]

    def find(self, target, index=None, seconds=8):
        """One element. Several matches without #n = the case is not exact enough."""
        end = time.time() + seconds
        while True:
            hits = self.match(self.nodes(), target)
            # A button and its own label often carry the same text: same place = same element
            unique = []
            for n in hits:
                b = n["box"]
                if not any(u["box"][0] <= b[0] and u["box"][1] <= b[1] and u["box"][2] >= b[2] and u["box"][3] >= b[3] for u in unique):
                    unique.append(n)
            if index and len(unique) >= index:
                return unique[index - 1]
            if not index and len(unique) == 1:
                return unique[0]
            if time.time() >= end:
                if len(unique) > 1 and not index:
                    raise Fail("%d elements match %s: add #1, #2 ... or an id" % (len(unique), target))
                raise Fail("not on the screen: %s%s" % (target, " #%d" % index if index else ""))
            time.sleep(0.5)

    def touch(self, node, ms=0):
        self.guard(touch=True)
        x, y = (node["box"][0] + node["box"][2]) // 2, (node["box"][1] + node["box"][3]) // 2
        if any(b[0] <= x <= b[2] and b[1] <= y <= b[3] for b in self.ads):
            raise Blocked("an ad lies over this element: ads are never tapped (and an ad over a button is a policy finding)")
        self.sh("input swipe %d %d %d %d %d" % (x, y, x, y, ms) if ms else "input tap %d %d" % (x, y))
        time.sleep(0.8)

    # drawn screens (games): pictures and places instead of texts
    def screen(self):
        file = REPORTS / "live" / "screen.png"
        self.png(file)
        return pillow().open(file).convert("RGB")

    def save_picture(self, name, box):
        image = self.screen()
        piece = image.crop([round(v * image.size[i % 2] / 100) for i, v in enumerate(box)])
        if min(piece.size) < 16 or max(high - low for low, high in piece.resize((32, 32)).getextrema()) < 40:
            common.die("nothing to recognise in this piece (too small or one colour): choose a button or a title")
        PICTURES.mkdir(parents=True, exist_ok=True)
        piece.save(PICTURES / (name + ".png"))
        (PICTURES / (name + ".json")).write_text(json.dumps({"box": box, "screen": image.size}))
        print("saved %s, look at it: %s" % (name, (PICTURES / (name + ".png")).relative_to(ROOT)))

    def differs(self, name):
        """Percent of this piece of the screen that does not look like the saved picture, and the middle of the piece in pixels."""
        saved = json.loads((PICTURES / (name + ".json")).read_text())
        image, (w, h) = self.screen(), saved["screen"]
        if abs(max(image.size) / min(image.size) - max(w, h) / min(w, h)) > 0.03:
            raise Blocked("picture %s was saved on a phone with another screen shape: save the pictures again for this phone" % name)
        left, top, right, bottom = [round(v * image.size[i % 2] / 100) for i, v in enumerate(saved["box"])]
        if (image.size[0] > image.size[1]) != (w > h):
            return 100, None  # still in the other rotation
        size = (48, 48)
        now, was = image.crop((left, top, right, bottom)).resize(size, 4), pillow().open(PICTURES / (name + ".png")).convert("RGB").resize(size, 4)  # 4 = average of the area
        a, b = now.tobytes(), was.tobytes()
        other = sum(max(abs(a[i + c] - b[i + c]) for c in range(3)) > 40 for i in range(0, len(a), 3))
        return round(100 * other / (size[0] * size[1])), ((left + right) // 2, (top + bottom) // 2)

    def picture(self, name, there=True, seconds=8):
        end = time.time() + seconds
        while True:
            percent, middle = self.differs(name)
            if (percent <= SAME) == there:
                return middle
            if time.time() >= end:
                raise Fail("picture %s is not on the screen (%d%% of it differs)" % (name, percent) if there else "picture %s is still on the screen" % name)
            time.sleep(0.5)

    def spot(self, place):
        w, h = self.screen().size
        x, y = [float(v) for v in place.split(",")]
        return min(w - 1, round(x * w / 100)), min(h - 1, round(y * h / 100))

    def blind(self, a, b=None, ms=0):
        """Touch without knowing what lies there: only in a build where a wrong touch cannot hit a live ad."""
        if self.cfg.get("ads_in_build") not in ("test", "none"):
            raise Blocked('taps on a place or picture need "ads_in_build": "test" or "none" in run.json: a live ad must never be tapped')
        self.guard(touch=True)
        self.sh("input swipe %d %d %d %d %d" % (*a, *(b or a), ms) if b or ms else "input tap %d %d" % a)
        time.sleep(0.8)

    # settings that are changed are written down first, so that they come back even after a break
    def change(self, key, command):
        old = json.loads(SAVED.read_text()) if SAVED.exists() else {}
        if key not in old:
            old[key] = self.sh("settings get %s" % key)
            SAVED.parent.mkdir(exist_ok=True)
            SAVED.write_text(json.dumps(dict(old, serial=self.serial)))
        self.sh(command)

    def restore(self, only=None):
        """Puts changed settings back and reads them again. What did not come back stays in the file for the next command."""
        if not SAVED.exists():
            return
        old = json.loads(SAVED.read_text())
        if old.pop("serial", self.serial) != self.serial:
            common.die("settings of another phone are waiting in %s: connect it first" % SAVED)
        failed, lost = [], False
        for key in [k for k in old if not only or k in only]:
            value, radio = old[key], {"global wifi_on": "wifi", "global mobile_data": "data"}.get(key)
            same = (lambda now: (now == "0") == (value == "0")) if radio else (lambda now: now == value)
            try:
                if radio:
                    self.sh("svc %s %s" % (radio, "disable" if value == "0" else "enable"))
                else:
                    self.sh("settings delete %s" % key if value == "null" else "settings put %s %s" % (key, value))
                for _ in range(10):
                    if same(self.sh("settings get %s" % key)):
                        del old[key]
                        break
                    time.sleep(0.5)
                else:
                    failed.append(key)
            except Lost:
                failed.append(key)
                lost = True
        if old:
            SAVED.write_text(json.dumps(dict(old, serial=self.serial)))
        else:
            SAVED.unlink()
        if failed:
            raise (Lost if lost else Blocked)("NOT RESTORED on the phone: %s. Set it by hand, or connect the phone and run any command again" % ", ".join(failed))

    def link(self):
        """Changes with every new connection, empty without one: tells if the connection was cut, also when it is already back."""
        m = re.search(r"^%s\s+device\b.*?transport_id:(\d+)" % re.escape(self.serial), common.adb(["devices", "-l"])[1], re.M)
        return m.group(1) if m else ""

    def online(self):
        return "Active default network: none" not in self.sh("dumpsys connectivity")

    def soon_online(self, seconds):
        end = time.time() + seconds
        while not self.online():
            if time.time() >= end:
                return False
            time.sleep(1)
        return True

    def wait_ready(self, network):
        """Returns at once when all is well. Otherwise waits for the phone, an unlocked screen and the network. -> True if it had to wait"""
        end, told = time.time() + WAIT, ""
        while True:
            try:
                if ":" in self.serial and told:
                    common.adb(["connect", self.serial])
                if self.serial + "\tdevice" not in common.adb(["devices"])[1]:
                    problem = "the phone is not connected"
                else:
                    self.restore()
                    problem = "the phone is locked" if self.locked() else "" if not network or self.soon_online(10) else "the phone has no network"
            except Lost:
                problem = "the phone is not connected"
            if not problem:
                if told:
                    print("BACK  going on where it stopped", flush=True)
                return bool(told)
            if time.time() >= end:
                raise Lost(problem)
            if problem != told:
                print("WAIT  %s. Waiting up to %d minutes" % (problem, WAIT // 60), flush=True)
                told = problem
            time.sleep(3)

    def locked(self):
        return bool(re.search(r"isKeyguardShowing=true|mDreamingLockscreen=true", self.sh("dumpsys window")))

    def start(self, fresh=True):
        if self.locked():
            raise Lost("the phone is locked: unlock it and keep the screen on")
        activity = self.sh("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER " + self.pkg).splitlines()
        if not activity or "/" not in activity[-1]:
            raise Blocked("no start screen found for " + self.pkg)
        if fresh:
            self.sh("am force-stop " + self.pkg)
        self.sh("am start -W -n '%s'" % activity[-1].strip())
        time.sleep(1.5)

    def png(self, file):
        self.guard()
        p = subprocess.run([common.adb_path(), "-s", self.serial, "exec-out", "screencap", "-p"], capture_output=True, timeout=30)
        if p.returncode and ADB_ERROR.search((p.stderr or b"").decode("utf-8", "replace")):
            raise Lost("the phone does not answer")
        if not p.stdout.startswith(b"\x89PNG"):
            raise Blocked("no screenshot could be taken, so there is no proof")
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(p.stdout)

    def step(self, cmd, target=None, rest=None):
        if cmd == "restart":
            self.start()
        elif cmd == "drag":
            place, _, ms = rest.partition(" ")
            self.blind(self.spot(target), self.spot(place), int(ms or 400))
        elif cmd in ("tap", "long") and target.startswith(("at:", "pic:")):
            spot = self.spot(target[3:]) if target.startswith("at:") else self.picture(target[4:])
            self.blind(spot, ms=900 if cmd == "long" else 0)
        elif cmd in ("see", "gone") and target.startswith("pic:"):
            self.picture(target[4:], cmd == "see", int(rest or 8))
        elif cmd in ("tap", "long"):
            self.touch(self.find(target, int(rest[1:]) if rest else None), 900 if cmd == "long" else 0)
        elif cmd == "type":
            self.guard(touch=True)
            if not any(n["focused"] for n in self.nodes()):
                raise Fail("no field has the focus: tap it first")
            text = (self.secret(target[4:]) if target.startswith("env:") else target[1:-1]).replace(" ", "%s")
            if text:
                self.sh("input text '%s'" % text.replace("'", "'\\''"))
            time.sleep(0.5)
        elif cmd == "clear":
            self.guard(touch=True)
            field = next((n for n in self.nodes() if n["focused"]), None)
            if not field:
                raise Fail("no field has the focus: tap it first")
            self.sh("input keyevent KEYCODE_MOVE_END; input keyevent " + " ".join(["67"] * (len(field["text"]) + 5)))
        elif cmd == "see":
            end = time.time() + int(rest or 8)
            while not self.match(self.nodes(), target):
                if time.time() >= end:
                    raise Fail("expected but not on the screen: " + target)
                time.sleep(0.5)
        elif cmd == "gone":
            end = time.time() + int(rest or 8)
            while self.match(self.nodes(), target):
                if time.time() >= end:
                    raise Fail("still on the screen: " + target)
                time.sleep(0.5)
        elif cmd == "set":
            state, _, index = rest.partition(" #")
            index = int(index) if index else None
            node = self.find(target, index)
            if not node["checkable"]:
                raise Fail("%s is not a switch or checkbox: use its id" % target)
            if node["checked"] != (state == "on"):
                self.touch(node)
                if self.find(target, index)["checked"] != (state == "on"):
                    raise Fail("%s does not go %s" % (target, state))
        elif cmd == "is":
            state, _, index = rest.partition(" #")
            node = self.find(target, int(index) if index else None)
            real = {"on": node["checked"], "off": not node["checked"], "enabled": node["enabled"], "disabled": not node["enabled"], "selected": node["selected"]}
            if state in ("on", "off") and not node["checkable"]:
                raise Fail("%s is not a switch or checkbox: use its id" % target)
            if not real[state]:
                raise Fail("%s is not %s" % (target, state))
        elif cmd == "scrollto":
            for _ in range(12):
                if self.match(self.nodes(), target):
                    return
                self.step("swipe", "up")
            raise Fail("not found after 12 swipes: " + target)
        elif cmd == "swipe":
            self.guard(touch=True)
            w, h = [int(x) for x in re.findall(r"(\d+)x(\d+)", self.sh("wm size"))[-1]]
            if self.sh("settings get system user_rotation") in ("1", "3") and self.sh("settings get system accelerometer_rotation") == "0":
                w, h = h, w
            x, y = w // 2, h // 2
            a, b = {"up": ((x, h * 7 // 10), (x, h * 3 // 10)), "down": ((x, h * 3 // 10), (x, h * 7 // 10)),
                    "left": ((w * 8 // 10, y), (w * 2 // 10, y)), "right": ((w * 2 // 10, y), (w * 8 // 10, y))}[target]
            self.sh("input swipe %d %d %d %d 350" % (a + b))
            time.sleep(0.8)
        elif cmd == "closed":
            if self.front()[0] == self.pkg:
                raise Fail("the app is still in front")
        elif cmd == "back":
            self.guard()
            self.sh("input keyevent 4")
            time.sleep(0.8)
        elif cmd == "wait":
            time.sleep(float(target))
        elif cmd == "background":
            self.guard()
            self.sh("input keyevent 3")
            time.sleep(float(target))
            self.start(fresh=False)
        elif cmd == "offline":
            if WIRELESS.search(self.serial):
                raise Blocked("adb runs over Wi-Fi, offline would cut the connection: use a cable")
            for key, radio in (("global wifi_on", "wifi"), ("global mobile_data", "data")):
                if self.sh("settings get " + key) in ("0", "1", "2", "3"):  # unknown value: could not be put back, so not touched
                    self.change(key, "svc %s disable" % radio)
            time.sleep(2)
            net = re.search(r"Active default network: (\S+)", self.sh("dumpsys connectivity"))
            if net and net.group(1) != "none":
                raise Blocked("the phone is still online, switch the network off by hand")
        elif cmd == "online":
            self.restore(("global wifi_on", "global mobile_data"))
            self.soon_online(20)
        elif cmd == "rotate":
            self.change("system accelerometer_rotation", "settings put system accelerometer_rotation 0")
            self.change("system user_rotation", "settings put system user_rotation " + ("1" if target == "landscape" else "0"))
            time.sleep(1.5)

    def secret(self, name):
        """Value from .env. It never appears in a message or in the saved screens."""
        file = ROOT / ".env"
        found = re.search(r"^%s=(.*)$" % name, file.read_text(encoding="utf-8-sig"), re.M) if file.exists() else None
        value = found.group(1).strip().strip("\"'") if found else ""
        if not value or not value.isascii() or "%s" in value:
            raise Blocked(name + " in .env is missing, empty or not plain ASCII")
        self.secrets.append(value)
        return value

    def fingerprint(self):
        """Texts and ids of the app on this screen. Digits become 0, so times and counters are not a change."""
        out = set()
        for n in [] if self.cfg.get("game") else self.nodes():
            if n["package"] == self.pkg and not n["ad"]:
                for v in (n["text"], n["desc"], "id:" + n["id"] if n["id"] else ""):
                    if v.strip() and not any(x in v for x in self.secrets):
                        out.add(re.sub(r"\d+", "0", v.strip()))
        return sorted(out)

    def crashed(self, since):
        log = self.sh("logcat -d -b crash,system -T '%s.000'" % since)
        if re.search(r">>> %s(:\S+)? <<<" % re.escape(self.pkg), log):
            return "native crash (%s)" % (re.search(r"signal \d+ \(\w+\)", log) or ["see logcat -b crash"])[0]
        if "Process: %s" % self.pkg in log:
            return "crash: " + (re.search(r"Process: %s.*\n.*?: (.*)" % re.escape(self.pkg), log) or [0, "see logcat -b crash"])[1].strip()
        if "ANR in " + self.pkg in log:
            return "app not responding (ANR)"
        return ""


def run(args):
    accept, only_bugs = "--accept" in args, "--bugs" in args
    only = []
    if "--only" in args:
        i = args.index("--only")
        if i + 1 >= len(args):
            common.die("--only needs case IDs")
        only = args[i + 1].split(",")
        del args[i:i + 2]
    wanted = [a for a in args if not a.startswith("--")]
    unknown = [a for a in args if a.startswith("--") and a not in ("--accept", "--bugs", "--fresh")]
    if unknown:
        common.die("unknown option " + ", ".join(unknown))
    lanes, cases, problems = check()
    if problems:
        common.die("fix the steps first, nothing was run")
    bugs = open_bugs()
    todo = [(lane, c) for lane, blocks in lanes.items() for c in blocks]
    missing = [x for x in wanted if x not in lanes] + [x for x in only if x not in [c for _, c in todo]]
    if missing:
        common.die("no steps for " + ", ".join(missing))
    todo = [(l, c) for l, c in todo if (not wanted or l in wanted) and (not only or c in only) and (not only_bugs or c in bugs)]
    if not todo:
        common.die("no case to run")
    rank = {"High": 1, "Medium": 2, "Low": 3}
    todo.sort(key=lambda x: 0 if x[1] in bugs else rank.get(cases[x[1]][1], 3))

    phone = Phone(wait=True)
    build, label = phone.installed(), phone.cfg.get("build_label") or ""
    if build not in label:
        common.die("the phone has build %s, run.json says '%s': run 'device.py build' to start the cycle of this build" % (build, label))
    folder, data = None, {}
    planned = [c for _, c in todo]
    before = {}
    for f in sorted(REPORTS.glob("cycle_*/results.json"), key=lambda p: p.stat().st_mtime):
        old = json.loads(f.read_text(encoding="utf-8"))
        same = old.get("build") == label and old.get("accept") == accept and set(old.get("planned", [])) == set(planned)
        if same and not old["finished"] and "--fresh" not in args:
            folder, data = f.parent, old
        elif same:
            folder, data = None, {}
        before.update(old["cases"])
    if folder:  # the same cycle was interrupted: keep what is judged, run the rest
        done = {c: r for c, r in data["cases"].items() if r["status"] != "skip"}
        before = {c: r for c, r in before.items() if c not in done}
        todo = [(l, c) for l, c in todo if c not in done]
        print("\nCONTINUE %s: %d of %d cases are done, %d left (from the start: --fresh)" % (folder.name, len(done), len(planned), len(todo)))
    else:
        folder, done = REPORTS / ("cycle_" + stamp()), {}
    print("\nBuild %s, %d cases\n" % (label, len(todo)), flush=True)
    phone.wait_ready(False)
    network = data.get("network", False) or phone.soon_online(15)
    if not network:
        print("NOTE  the phone has no network: all cases run offline\n")
    results, blocked, failed = done, 0, 0
    changed = [c for c in data.get("changed_screens", []) if c["case"] in done]
    designs = [tuple(d) for d in data.get("designs", []) if d[0] in done]

    def save():
        """After every case, so that nothing is lost when the run is cut off"""
        folder.mkdir(parents=True, exist_ok=True)
        finished = all(c in results and results[c]["status"] != "skip" for c in planned)
        text = json.dumps({"build": label, "planned": planned, "accept": accept, "network": network, "finished": finished, "cases": results,
                           "changed_screens": changed, "designs": designs}, ensure_ascii=False, indent=1)
        part = folder / "results.part"
        part.write_text(text, encoding="utf-8")
        part.replace(folder / "results.json")

    def run_case(lane, case):
        link = phone.link()
        since, status, why, prints = phone.sh("date +%s").strip(), "pass", "", {}
        steps = lanes[lane][case]
        try:
            if steps[0][1][0] != "keep":
                phone.start()
            for no, (cmd, target, rest) in steps:
                try:
                    if cmd == "shot":
                        phone.png(folder / ("%s_%s.png" % (case, target)))
                        prints[target] = phone.fingerprint()
                    elif cmd != "keep":
                        phone.step(cmd, target, rest)
                except (Fail, Blocked) as e:
                    raise type(e)("line %d, %s: %s" % (no, cmd, e))
            if steps[-1][1][0] != "closed" and phone.front()[0] not in (phone.pkg,) + PERMISSION:
                raise Fail("after the last step the app is no longer in front (expected? end the case with: closed)")
        except Lost:
            raise
        except Fail as e:
            status, why = "fail", str(e)
        except Blocked as e:
            status, why = "skip", "blocked, " + str(e)
        if status != "pass" and phone.link() != link:
            raise Lost("the connection was cut")
        crash = phone.crashed(since)
        if crash:
            status, why = "fail", crash + (" (%s)" % why if why else "")
        elif status == "fail" and network and not SAVED.exists() and not phone.online():
            raise Lost("the network was lost")  # says nothing about the app
        if status != "pass" and not crash and phone.locked():
            raise Lost("the screen was locked")
        try:
            phone.png(folder / ("%s_end.png" % case))
        except (Fail, Blocked):
            pass  # another app or a system dialog is in front: no picture of it
        return status, why, prints

    save()
    try:
        # Smoke: a build that does not even start is sent back
        since = phone.sh("date +%s").strip()
        phone.start()
        crash = phone.crashed(since)
        if crash or phone.front()[0] not in (phone.pkg,) + PERMISSION:
            common.die("the app does not start (%s): nothing was run, send the build back" % (crash or phone.front()[0] + " is in front"))
        for lane, case in todo:
            began = time.time()
            for attempt in (1, 2, 3):
                if phone.wait_ready(network) and phone.installed() != build:
                    common.die("another build is on the phone now: run 'device.py build' to start its cycle")
                try:
                    status, why, prints = run_case(lane, case)
                    break
                except Lost as e:
                    print("LOST  %s: %s" % (case, e), flush=True)
                    status, why, prints = "skip", "blocked, connection lost 3 times in this case", {}
            for name, now in prints.items():
                base = SCREENS / ("%s_%s.json" % (case, name))
                if base.exists() and not accept:
                    was = json.loads(base.read_text(encoding="utf-8"))
                    new, gone = sorted(set(now) - set(was)), sorted(set(was) - set(now))
                    if new or gone:
                        changed.append({"case": case, "screen": name, "new": new, "gone": gone})
                elif status == "pass":
                    SCREENS.mkdir(parents=True, exist_ok=True)
                    base.write_text(json.dumps(now, ensure_ascii=False, indent=1), encoding="utf-8")
            results[case] = {"lane": lane, "status": status, "why": why, "seconds": round(time.time() - began, 1), "build": label}
            designs += [(case, name) for name in prints if (ROOT / "docs" / "design" / (name + ".png")).exists()]
            save()
            print("%-5s %-16s %s%s" % (status.upper(), case, cases[case][2][:70], "\n      " + why if why else ""), flush=True)
            blocked = blocked + 1 if status == "skip" else 0
            if blocked == 3:
                print("STOP  3 cases in a row are blocked: fix the phone or the connection, then give the same command again")
                break
            failed = failed + 1 if status == "fail" else 0
            if failed == 5:
                print("STOP  5 cases in a row failed: is this build usable? Look first. The same command runs the rest")
                break
    except Blocked as e:
        print("STOP  %s. Give the same command again: it goes on from here" % e)
    except KeyboardInterrupt:
        print("STOP  stopped by hand. Give the same command again: it goes on from here")
    finally:
        for lane in sorted({r["lane"] for r in results.values()}):
            pairs = ["%s=%s" % (c, r["status"]) for c, r in results.items() if r["lane"] == lane]
            subprocess.run(["node", str(ROOT / "scripts" / "record.js"), lane, *pairs], cwd=ROOT, check=True)
        try:
            phone.restore()
        except Blocked as e:
            print("WARNING  %s" % e)

    n = lambda s: [c for c, r in results.items() if r["status"] == s]
    print("\n%d pass, %d fail, %d blocked" % (len(n("pass")), len(n("fail")), len(n("skip"))))
    was = lambda c: before.get(c, {}).get("status")
    for title, ids in (("New failures since the last run", [c for c in n("fail") if was(c) == "pass"]),
                       ("Failed before, pass now", [c for c in n("pass") if was(c) == "fail"])):
        if ids:
            print("%s: %s" % (title, ", ".join(ids)))
    for case in results:
        if case in bugs:
            hint = {"pass": "looks fixed: finish the retest (variants, neighbours) before closing", "fail": "still there: keep the ID", "skip": "not retested"}
            print("BUG   %s by %s: %s" % (", ".join(bugs[case]), case, hint[results[case]["status"]]))
    for c in changed:
        print("SCREEN %s %s | new: %s | gone: %s" % (c["case"], c["screen"], "; ".join(c["new"]) or "-", "; ".join(c["gone"]) or "-"))
    if changed:
        print("A changed screen is an addition, an intended change or a bug: decide, update the cases, then run it with --accept")
    for case, name in designs:
        p = subprocess.run([sys.executable, str(ROOT / "scripts" / "ui_compare.py"), "--design", str(ROOT / "docs" / "design" / (name + ".png")),
                            "--shot", str(folder / ("%s_%s.png" % (case, name))), "--out", str(folder / "design" / name)], capture_output=True, text=True)
        found = sorted((folder / "design" / name).glob("*/compare.json"))
        if p.returncode or not found:
            print("DESIGN %s: not compared (%s)" % (name, (p.stderr or p.stdout).strip().splitlines()[-1:] or "no result"))
        else:
            score = json.loads(found[-1].read_text(encoding="utf-8"))["score"]
            print("DESIGN %s: %s%% of the pixels differ, look at %s" % (name, score["pixels_changed_pct"], (found[-1].parent / "overlay.png").relative_to(ROOT)))
    left = [c for c in planned if c not in results or results[c]["status"] == "skip"]
    if left:
        print("LEFT  " + ", ".join(left))
    print(folder.relative_to(ROOT))
    return 1 if n("fail") or left else 0


def main():
    args = sys.argv[1:]
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if not args or args[0] in ("-h", "--help", "help"):
        print(__doc__)
        return 0
    if args[0] == "check":
        return 1 if check()[2] else 0
    if args[0] == "run":
        return run(args[1:])
    phone = Phone()
    if args[0] == "build":
        build, old = phone.installed(), phone.cfg.get("build_label") or ""
        if build in old:
            print("Same build as before: " + old)
            return 0
        phone.cfg["build_label"] = build
        (ROOT / "run.json").write_text(json.dumps(phone.cfg, ensure_ascii=False, indent=2), encoding="utf-8")
        print("Build under test: %s (before: %s). Results of the old build do not count for it." % (build, old or "none"))
        return 0
    if args[0] == "start":
        phone.start()
        return 0
    if args[0] == "picture":
        box = [float(v) for v in args[2].split(",")] if len(args) == 3 and re.fullmatch(PLACE + "," + PLACE, args[2]) else []
        if not box or not re.fullmatch(r"[\w-]+", args[1]) or box[0] >= box[2] or box[1] >= box[3]:
            common.die("usage: device.py picture NAME left,top,right,bottom   (percent of the screen, for example 35,80,65,90)")
        phone.save_picture(args[1], box)
        return 0
    if args[0] == "ui":
        for n in phone.nodes():
            if n["text"] or n["desc"] or n["clickable"]:
                flags = [f for f, on in (("AD", n["ad"]), ("tap", n["clickable"]), ("on", n["checked"]), ("off", n["checkable"] and not n["checked"]),
                                         ("disabled", not n["enabled"]), ("selected", n["selected"]), ("focus", n["focused"])) if on]
                print('"%s"%s%s %s' % (n["text"] or n["desc"], "" if n["text"] or not n["desc"] else " (description)", " id:" + n["id"] if n["id"] else "", " ".join(flags)))
        return 0
    # Live steps, written like in a .steps file. The shell removes the quotes: put them back around the target.
    steps, current = [], []
    for word in args + ["--"]:
        if word != "--":
            current.append(word)
            continue
        if current:
            line = current[0]
            if len(current) > 1:
                w = current[1]
                quoted = line in ("tap", "long", "see", "gone", "is", "set", "scrollto", "type") and not w.startswith("env:" if line == "type" else ("id:", "at:", "pic:"))
                line += " " + (("~" if w.startswith("~") and line != "type" else "") + '"%s"' % (w if line == "type" else w.lstrip("~")).strip('"') if quoted else w)
            step, error = parse_step(" ".join([line] + current[2:]))
            if error or step[0] == "keep":
                common.die("%s: %s" % (" ".join(current), error or "only for .steps files"))
            steps.append(step)
        current = []
    try:
        for step in steps:
            if step[0] == "shot":
                phone.png(REPORTS / "live" / ("%s_%s.png" % (step[1], stamp())))
            else:
                phone.step(*step)
            print("ok  " + " ".join(x for x in step if x))
    finally:
        phone.restore()  # network and rotation come back at the end of every command
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (Fail, Blocked) as error:
        common.die(str(error))
