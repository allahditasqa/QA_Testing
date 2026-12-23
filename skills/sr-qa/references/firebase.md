# Firebase checks (web, Android, iOS)

Use when the app uses Firebase. Ask which features are in scope; anything without input or access is "Not verified".

## Remote Config and flags
Ask which way the values are given. For every key get the values to test and what should visibly change.
No visible effect known: ask before testing it.

**A. Claude changes them in Firebase** (Firebase MCP or CLI, signed in by the user, with project access).
This changes a live project: ask first, prefer staging or a condition scoped to the test device or user.
1. Save the current template (baseline). 2. Show the exact change, then change one parameter and keep all others, the conditions and the ETag.
3. After the last variant restore the baseline and read it back. Restoring is mandatory.

**B. The user sets the values manually** (no Firebase access needed).
The user publishes each value in the console (or uses a debug menu / special build) and says when it is done.
Claude never claims a value is set until the app shows it. Remind the user to restore at the end.

**Verify (both ways)**
- App: force stop and relaunch, confirm the fetch in logcat, check the visible effect, screenshot.
- Web: hard reload or a new context (values are cached), confirm the fetch request in the network tab, check the effect.
- No fetch seen means inconclusive, not pass. Also test the default when the fetch fails or there is no network.
- Release builds cache values (12 hours by default): use a debug build, or clear app data after asking.
- Percentage rollouts cannot be forced from the client: say they were not tested. Version, country and language
  conditions can be tested with a matching build or device setting: say which one you used.

## Crashlytics
After testing and after flag changes, look for new crash or non-fatal signatures for the tested build.

## Analytics
Key actions send the expected event once, with correct parameters and no personal data.
Android: `adb shell setprop debug.firebase.analytics.app <package>` and watch DebugView. Web: check the collect requests.
