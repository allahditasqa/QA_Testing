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
