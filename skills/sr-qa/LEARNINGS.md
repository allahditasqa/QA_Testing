# Learnings (generic, public: no app names, URLs or credentials)

| Date | Area | Learning | Action |
| --- | --- | --- | --- |
| 17-12-2026 | Next.js apps | Clicks and uploads right after page load are ignored until hydration | Wait for the page to settle after `goto` |
| 17-12-2026 | Flaky server | A dev server can return blank pages for some seconds | Retry page load (max 3) and log it; do not report it as an app bug at once |
| 17-12-2026 | Test data | Server limits and counts change between runs | Check relations, do not hardcode numbers |
| 18-12-2026 | HTTP test servers | `upgrade-insecure-requests` / HSTS breaks every asset on an HTTP-only server | Check response headers when many tests fail at once |
| 18-12-2026 | Reports | A partial or broken run can replace good results in the report history | Do not build the final report from a partial or environment-broken run |
| 21-12-2026 | Android permissions | Automation tools can pre-grant runtime permissions, so the prompt never shows | Revoke with `adb shell pm revoke` before permission tests |
| 21-12-2026 | Android tooling | `uiautomator dump` fails silently during an Appium/Maestro session and leaves an old file | Use `adb exec-out screencap -p` |
| 21-12-2026 | Android runs | Two runs on one phone break each other; with two phones the wrong one may be picked | One run per device and pass the serial explicitly |
| 21-12-2026 | Android ads | DNS ad blocking on Wi-Fi looks like an ad bug | Retest on an open network before logging |
| 21-12-2026 | Paywall | Store prices load late and use non-breaking spaces | Wait for prices and match any whitespace |
| 21-12-2026 | Safety | Contact/share actions open real accounts | Discard, never send |
| 2026-12-23 | Design match | Compare designs made for another platform with the build on fixed values only; widths flex | Note it in the plan |
| 2026-12-23 | Forms | Default selections (preselected options) are worth a note even if the document is silent | Ask the owner |
| 2026-12-23 | Release | A debug-only element (for example a skip-sign-in link) should not exist in a release build | Check at release |
| 2026-12-23 | Interaction | Owners find UX/logic bugs by hand that text and flow checks miss: auto-navigation on selection, jerky or duplicated picker items, badges unlocked at zero progress, toggles with no effect | Use `my-functional/references/interaction-checklist.md` on every app, tailored |
| 2026-12-23 | Multi-device | Use every connected phone as a separate user for social features; check counts on each | Plan roles per phone |
| 2026-12-23 | Tooling | Relative taps for tab bars; poll the first control after cold start; stale or lagging dumps need screenshots; uiautomator crashes appear in the crash log | In my-functional Execute |
| 2026-12-23 | Process | "Not reproduced" is not "fixed"; ask the owner bug / not a bug / ask dev before the developer report | In my-sqa |
| 2026-12-23 | Hygiene | Record original device settings at preflight (rotation too); verify after | In my-sqa Start of a run |
| 2026-12-23 | Release | Test hooks (deep-link alias) in a release-signed build, backup flags, permissions without a screen | Note at release |
| 2026-12-23 | Notifications | Alarms may vanish after reboot on vendor ROMs with auto-start limits; record and ask | Checklist |

## From a release run (generic, 24 Dec 2026)
| Date | Area | Learning | Action |
| --- | --- | --- | --- |
| 2026-12-24 | Claims | "Verified" was said for items re-checked on an older build only | Candidate register with a build per claim (`rerun.md`) |
| 2026-12-24 | UI | An element was called missing after looking at the top of a scrolling screen | Scroll to the end first (`live-testing.md`) |
| 2026-12-24 | Portal | Tickets moved before the verified list was approved had to be moved back | Verify, then approve the exact list, then move (`bug-portal.md`) |
| 2026-12-24 | Tooling | Select and confirm chained in one step; stale dumps | Wait between steps, screenshots plus relative taps |
| 2026-12-24 | Devices | Two phones dropped off adb during a request | List devices before a split and say so at once |
| 2026-12-24 | Coverage | "Is offline / localization done?" had no single answer place | `coverage-matrix.md` |
| 2026-12-24 | Planning | Offline and localization were cut first in every run | Protected minimum slices (`workflow.md`) |
| 2026-12-24 | Bug classes | Flag changed with no action, text sent to an AI before consent, plan parts not adding to the total, change note not matching the app, time format after a language switch, log out with no confirmation, entry screen after cold start | Added to `interaction-checklist.md` |
