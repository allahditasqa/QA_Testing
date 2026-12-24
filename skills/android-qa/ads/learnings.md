# Learnings (append new ones: date - lesson - how to apply)

- 2026-12-18 - A prod unit returning "No fill" looked like an app bug; running the test-ID build proved banners work, isolating it to the AdMob unit. -> Always run both builds for any "ad missing" bug.
- 2026-12-18 - uiautomator doesn't expose native/AdActivity views on newer Pixels; interstitial Close wasn't in the dump and caused false "stuck on ad". -> Detect with screenshots; close with BACK or by hand (guessed corner taps can click the ad).
- 2026-12-18 - Two walk scripts on the same device tangled taps. -> One runner per device; kill duplicates by PID.
- 2026-12-18 - Screenshot taken too early reported "no banner"; it loaded ~1 s later. -> Wait before filing.
- 2026-12-18 - Slot types can fold by context (banner in a scroll becomes a native; configured 50dp banner showed a 120dp native). -> Check the code's format-adaptation rules before judging "wrong format".
- 2026-12-18 - A single global interstitial counter plus counters set to 0 made every eligible tap show an ad. -> Check counters in the forced config before judging frequency.
- 2026-12-18 - Git Bash mangles `/sdcard` paths for adb push. -> Use adtest.push_file via Python.
- 2026-12-18 - The SDK's SMALL category is screenHeightDp < 640; a medium phone (760 dp) never hits it. -> Emulate with `adtest small`, restart the app, reset afterwards.
