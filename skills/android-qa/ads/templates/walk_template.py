#!/usr/bin/env python3
"""Copy + edit: walk a list of screens on one or more devices, saving a log + screenshot per screen visit.
usage: python walk_template.py <profile.json> <out_dir> <serial> [<serial> ...]
Fill in open_screen(); everything else is generic. Then run analyze_logs.py on <out_dir>/*.txt"""
import sys, os, json, time, threading
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
from adtest import *

prof = json.load(open(sys.argv[1])); out = sys.argv[2]; serials = sys.argv[3:]
os.makedirs(out, exist_ok=True)
SETTLE, SCROLLS = 10, 10      # seconds idle after opening, scroll cycles per visit

def go_home(s):
    for _ in range(6):
        dismiss_fullscreen(s, hints=prof.get("full_screen_activity_hints", ("AdActivity",)))
        t = texts(s, 80)
        if all(m in t for m in prof["home_markers"]): return True
        back(s); time.sleep(1.2)
    return False

def open_screen(s, screen):
    """TODO per app: navigate from home to `screen` (tap a tile, open a tab...). Return True when opened."""
    n = find(dump(s), screen["name"])
    if not n: swipe_up(s); n = find(dump(s), screen["name"])
    if n: tap(s, *center(n)); return True
    return False

def run(s):
    for sc in prof["screens"]:
        nm = sc["name"].replace(" ", "_")
        go_home(s); log_clear(s)
        if not open_screen(s, sc): print(s, nm, "NOT FOUND"); continue
        hints = prof.get("full_screen_activity_hints", ("AdActivity",))
        dismiss_fullscreen(s, hints=hints)         # interstitial on entry, if any
        if on_fullscreen_ad(s, hints):
            shot(s, f"{out}/{s}_{nm}_STUCK.png"); log_dump(s, f"{out}/{s}_{nm}.txt")
            print(s, nm, "STUCK on a full-screen ad: close it by hand, then re-run", flush=True); return
        time.sleep(SETTLE)
        if sc.get("scroll", True):
            for _ in range(SCROLLS): swipe_up(s); time.sleep(.5)
            for _ in range(SCROLLS): swipe_down(s); time.sleep(.5)
        shot(s, f"{out}/{s}_{nm}.png"); log_dump(s, f"{out}/{s}_{nm}.txt"); print(s, nm, "done", flush=True)

th = [threading.Thread(target=run, args=(s,)) for s in serials]
[t.start() for t in th]; [t.join() for t in th]
