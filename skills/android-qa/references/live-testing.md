# Live testing on the device

Drive the app and let the screen tell you what exists. Write scripted flows only after this first pass.

## Loop per screen
1. **Read** the hierarchy (Maestro or Appium MCP, else `uiautomator dump`): ids, text, bounds.
2. **Decide**: the next untried control or the next step of the user journey. Write the expected result first.
3. **Act**: tap, type, swipe, back.
4. **Capture** a screenshot named `reports/<date_time>/NN-<screen>.png` (one new folder per run, `DD-MM-YYYY_HH-mm`).
5. **Watch** the log: `FATAL EXCEPTION`, `ANR in`, `AndroidRuntime`, `StrictMode`, `OutOfMemory`
   (`python scripts/logcat_watch.py` in the background, it runs until stopped; or `--once` after each action).
6. **Note** one line in `reports/<date_time>/log.md`: action, expected, observed, screenshot. Write it now, not at the end.

End a branch at a screen already covered, when another app opens, or at a purchase or consent dialog (never confirm a purchase;
use consent only when it is under test or the user agreed).

## Counts as a failure
- Crash or ANR, always, with the stack.
- A control that does nothing: no change on screen and nothing in the log.
- Back leaves the app from an inner screen, or a dead end.
- Empty or invalid input accepted without a message.
- Denied permission leaves the app stuck.
- No network gives an endless spinner or an empty screen without a message.

Each failure needs the screenshot, expected value, observed value and the log line if there is one.

## Minimum pass (full run)
Cold start and first 5 seconds; every main destination and its back stack; one full main journey; rotation on the two
busiest screens; 30 seconds in background and return; airplane mode; each permission denied once, then allowed; kill and reopen.

## Useful commands
```
adb shell am start -W -n <pkg>/<activity>          # start with timing
adb shell dumpsys activity activities              # look for mResumed / topResumed
adb shell svc wifi disable                         # and: svc data disable. Restore after
```
Stable screenshots: note the three values first, set them to 0, restore the noted values at the end.
```
adb shell settings get global window_animation_scale        # also transition_animation_scale, animator_duration_scale
adb shell settings put global window_animation_scale 0
```
Clean status bar for design comparison (always send `exit` at the end, and restore the noted `sysui_demo_allowed`; if it was
`null`: `settings delete global sysui_demo_allowed`):
```
adb shell settings get global sysui_demo_allowed
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 1200
adb shell am broadcast -a com.android.systemui.demo -e command exit
```
`pm clear <pkg>` gives a fresh install state but deletes the app's data: ask first.
