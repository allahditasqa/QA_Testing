# Reference

## Setup
- adb: Android platform-tools on PATH or `ANDROID_HOME`. `python scripts/adtest.py devices`.
- Windows + Git Bash: path mangling breaks `adb push /sdcard/...`; push via Python/adtest, not bash. Use `PYTHONIOENCODING=utf-8`.
- Per device: wake, `svc power stayon true`, long screen timeout, grant needed permissions (`pm grant`, e.g. POST_NOTIFICATIONS, location), `pm clear` for a fresh state. Check device clock/date (wrong dates affect schedules).
- Same applicationId across flavors means installing one replaces the other.
- Forcing config without touching the live backend: (a) dev/test build with test IDs, (b) a debug-only override file read at startup in a throwaway copy of the app, (c) a Remote Config condition/test device. Never edit production Remote Config.
- Test IDs: Google sample units (e.g. banner `ca-app-pub-3940256099942544/6300978111`, interstitial `.../1033173712`, native `.../2247696110`, app open `.../9257395921`, rewarded `.../5224354917`) always fill; real IDs may "No fill" on test devices.

## Profile
`templates/app-profile.json`: package, flavors, plan source, screens list, `home_markers` (texts proving you are on home), full-screen activity hints, and `log_patterns` regexes (tag_filter, key=unit-id regex, request, loaded, failed, impression). Find patterns by running one ad screen and reading `adb logcat -d`. Stock SDK log lines: `Ad finished loading`, `Failed to load ad`, `onAdFailedToLoad`; wrapper SDKs log their own - add them (see `templates/wrapper-profile.example.json`).

## Formats and fallbacks (typical)
Banner (fixed, anchored adaptive, inline adaptive, collapsible, medium rectangle), native (media, no-media/small, smart), interstitial, app open, rewarded. Apps often fold formats: rectangle->inline banner, banner in scroll->native, large->small native on small screens. Learn the app's rules from code and test each branch. Small screen: SDK/app thresholds are usually `screenHeightDp < 640`.

## Suites

**S1 Unit-ID audit.** Extract IDs from the built APK (resources; `aapt2 dump resources` or decompile strings, or `resValue`/gradle) for each flavor. Compare 1:1 with the plan: each plan unit appears in the real-ID build exactly; test-ID build uses Google sample IDs; no placeholder, blank or swapped format (banner ID used for native). Also confirm the logged request unit equals the plan unit for each placement.

**S2 Happy path / layout.** For each plan row: open the screen, wait for load (<=15s), screenshot. Pass: correct format and position; labelled as Ad; not clipped; no overlap with content, buttons, bottom nav, mini-player, system bars or keyboard; content stays reachable (scroll to last item); no blank gap or jump while loading (reserved height ok); screen functions as before (tap every control near the ad). Check on light/dark and one font-size increase if cheap.

**S3 Request hygiene.** Per screen visit (clear log, open, 10 s idle, 10 scroll cycles up/down, rotate if supported, background/foreground once): exactly 1 request per placement; none while a previous one is in flight (OVERLAP); none triggered by scrolling or recompose (LATE-REQUEST); loaded ad is reused when re-visiting if the plan says so. Same unit may legitimately be reused by two placements; document it.

**S4 Ads off.** Force (a) everything off, (b) each format off, (c) single placement off, (d) blank unit ID. Pass: zero requests for those slots, no empty container, no blank gap, layout identical to ad-free design.

**S5 Fail cases.** Force fail (real ID with no fill, invalid unit ID, block ad domains / airplane after request). Pass: no crash/ANR; slot collapses or shows the planned fallback; error logged once; fail-cap/backoff applied if the app has one (re-enter the screen: no new request until cap expires); no retry storm; full-screen ad failure never blocks navigation; an already-shown ad stays when a refresh fails.

**S6 Offline / network change.** (a) Start offline: no full-screen ad, no request spam, screens open normally, slots collapse. (b) Drop network while loading: fails cleanly. (c) Restore network on the same screen: ad loads once (or on next visit per plan), no duplicates. (d) Wifi<->mobile data switch while an ad is showing: ad stays, no crash. (e) Kill-and-restart offline then online.

**S7 Premium.** Become premium (purchase test account/flag). Pass: ZERO ad requests in logs for every screen incl. splash and app-open; no empty ad containers; premium upsell UI unaffected. Also revoke premium and confirm ads return.

**S8 Screen sizes.** Test at least large + medium; emulate small with `python scripts/adtest.py small <serial> --height-dp 560` (ALWAYS `reset-screen` after) and **restart the app** so it recomputes its size category. Pass: the fallback format from code/plan is used (smaller native, capped inline banner height, no media/rectangle), nothing cut, CTA visible, ad doesn't cover primary content. Record device size in dp.

**S9 Full-screen ads.** Interstitial: appears only on planned triggers, honours counters/frequency (global vs per-placement, first N skipped), never on splash/permission/paywall flows unless planned, closes cleanly (close button reachable, no stuck AdActivity), no double-show, back button behaviour, navigation lands correctly afterwards. App open: shows on resume after planned background time, not on splash, not right after another full-screen ad, not when the app is already foreground via permission dialog/ad return. Rewarded: reward granted only on completion.

**S10 Regression.** Rotation, resume from background, process death and relaunch, low memory, deep link. No crashes (`adb logcat -b crash`), no leaked blank ad areas.

## adb recipes
- Screenshot: `adb exec-out screencap -p > s.png`; UI dump: `uiautomator dump`.
- Logs: `adb logcat -c` before, `adb logcat -d -v time > f.txt` after; crashes: `adb logcat -b crash -d`.
- Network: `svc wifi disable|enable`, `svc data disable|enable`; airplane: `settings put global airplane_mode_on 1` + broadcast (needs root on many devices; prefer svc).
- Screen: `wm density N` / `wm size WxH`, reset with `wm density reset; wm size reset`.
- Current foreground: `dumpsys window | grep mCurrentFocus`.
- Clear app: `pm clear <pkg>`; app data dir for overrides: `/sdcard/Android/data/<pkg>/files/`.
- Inspect fail-cap/prefs: `adb shell run-as <pkg> cat shared_prefs/<file>.xml` (debug builds).

## Pitfalls
- uiautomator often hides native-ad and AdActivity views; use screenshots + logs. Interstitial Close may not be in the dump: use BACK, or close it by hand. Never tap guessed coordinates, it can click the ad (see `dismiss_fullscreen`).
- Two scripts driving one device corrupt each other: one runner per device; kill duplicates by PID.
- Screenshots taken before load (<=15 s) look like "no ad"; wait and re-shoot before logging a bug.
- Emulated small screens change layout for all apps: reset afterwards, and re-launch the app.
- A "No fill" on real IDs is usually AdMob side (unit status, app linking, app-ads.txt, serving limits), not an app bug; verify with test IDs before blaming code.
- Real-ID impressions/clicks on non-test devices can get the account limited.
