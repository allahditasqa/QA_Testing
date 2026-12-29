# Live testing on the device

Drive the app and let the screen tell you what exists. This is for the **first cycle** and for additions; later cycles run the saved steps (`rerun.md` of `sr-qa`).

## Device script
`python scripts/device.py` (all commands: `--help`) reads the screen, acts by visible text or id, and stops when another app or an ad is in front.
```
python scripts/device.py ui                                          # texts and ids on the screen
python scripts/device.py tap "Settings" -- see "Language" -- shot settings
```
As soon as a case works live, write the same words as its block in `device/<lane>.steps` (lane = name of the case file):
```
TC_FUNC_01
tap "Settings"
set id:dark_switch on
restart
tap "Settings"
is id:dark_switch on
shot settings
```
- Every block needs a check (`see`, `gone`, `is`), or it can never fail. Prefer `id:` for icons and repeated texts.
- Switches: `set id:dark_switch on`, not `tap`. A case that was cut in the middle runs again from its first step, and a second tap would switch back.
- A block starts with a closed and reopened app and must not need another case first. It leaves no data behind that breaks the next run.
- Login: `type env:TEST_PASSWORD` takes the value from `.env`. Never write a password, a real email or a phone number in a `.steps` file.
- A case that leaves the app on purpose (back on the start screen) ends with `closed`. Otherwise a missing app at the end is a failure.
- Ads are recognised by id or class name (`ad_view`, `adContainer`). An ad without such a name is not recognised: on every new screen look where the
  ads are, and run scripted cases on a build with test ads. `offline` needs a cable, not adb over Wi-Fi.
- `python scripts/device.py check` shows wrong steps and the cases still done BY HAND: look and feel, sound, camera, purchases, other languages'
  keyboards, notifications. Those keep exact written steps. Aim: every High case that can be scripted is scripted.
- Drawn screens without texts (games, some Flutter or Unity apps): the script cannot read them. Use picture steps (`device.py picture`, `see pic:`, `tap pic:`; `references/automation.md` of `game-qa`), Maestro or Appium, or run by hand.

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

## Tooling lessons (from real runs; also used by `functional/SKILL.md`)
- Maestro for smoke flows, Appium for longer paths, adb when neither can read the screen.
- Start the app with `am start -n <pkg>/<MainActivity>`, not `monkey`: debug builds often have a second launcher
  (for example LeakCanary). `force-stop` before each cold start, and after any date or state change, so old
  screens do not persist.
- Toasts vanish fast: tap by coordinates and screenshot at once (a UI dump takes 1-2 s). On animated screens wait
  for the expected text before tapping; taps during an animation can be lost.
- Never tap blind coordinates on result screens (for example a task-done screen with Share): dump or screenshot
  first. A blind tap once opened a share chooser and a mail draft (nothing sent).
- Wheel and time pickers move unpredictably with swipes: read the value, nudge, read again, in a loop.
- `functional/scripts/drive.py` (tap by text or coordinates, type, swipe, screenshot, dump) and `functional/scripts/setdate.py` (change
  the device date through the Settings UI) are reusable. The date-grid coordinates in `setdate.py` are specific to
  one device and month: re-derive them per device. Restore auto time and time zone at the end and verify.
- A note such as "no confirm on this screen" must be re-checked on the other entry point before it goes into a
  report.
- One run per device; always pass the serial. With several phones, run multi-user features on all of them at once.
- Tab bars and bottom navigation: tap by relative position (fraction of width/height), not by text (text taps can hit
  wrong nodes). They mirror in RTL languages.
- Before tapping the first control after a cold start, poll for it (splash may still run); a loop that taps too early
  loses days or steps.
- Screen dumps can be stale on animated screens and lag one step on some vendor builds (OPPO Android 9): use screenshots.
- Scroll every screen to the bottom and capture it; do not report an element missing before that.
- `adb logcat -b crash -d`: read the process and stack. `com.android.uiautomator` entries are tool crashes, not app crashes.
- Notifications and alarms: read `dumpsys alarm` and `dumpsys notification`; inexact alarms have long windows, so waiting is
  not a test. After a reboot (only on a device without a secure lock) check the alarms again; vendor auto-start limits
  (OPPO, Xiaomi) can block boot receivers: record, do not call it a bug without asking.
- Debug deep links (an `OpenScreen`-style alias) speed navigation; list test hooks found in a release-signed build as a hygiene note.
- Record original values of every setting you change (rotation, density, font scale, airplane, language) before changing them.
- Clear logcat before a case; after it check `adb logcat -b crash -d` and `ANR in` lines for the app's package.
- Save a screenshot for each case and a log for each failure.
- If a screen dump fails (constant animation), use screenshots.

## Rules added from the 24 Dec 2026 run (generic)
- **Absent means checked to the end.** Before reporting an element missing, scroll the screen (and any list inside it) to the end and write that you did. A sticky button can hide the last items: scroll with a swipe that starts away from it.
- **Scripted taps.** With a stale or lagging dump use screenshots and relative taps. After selecting an option, wait for the screen to settle before pressing the confirm button; never chain select and confirm in one step. In a wizard whose positions are not known, take a screenshot after each step. Button positions can change when a secondary link appears under them.
- **Devices before work.** List the devices at the start and before any split of work between phones. If one is missing, say so in the first reply and give the changed plan (what runs where). Do not wait until the end to say it.
- **Clock changes.** Moving the clock is allowed only with a restore step in the same plan. At the end verify auto time and auto time zone are on again and write the command output in the close-out.
- **Deep links in a release build** save time; note them as a hygiene item, and check they do not skip a sign-in or consent step.
