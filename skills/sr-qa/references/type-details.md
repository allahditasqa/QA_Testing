# Detailed cases for six test types

Ready cases: steps, expected result, and what counts as a failure. Copy the ones that fit into the project's case file and add real data.
Expected values that depend on the product (prices, limits, texts) come from the requirements; without them the result is **Observed**.
Safety rules apply: sandbox purchases, test accounts, ask before uninstall, data clearing and any write to a live system.

## 1. Subscription (`TC_SUB_`)
Need: plan list (price, period, trial, offers), what is free and what is premium, sandbox account. Rules and test clocks: `subscriptions.md`.

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 1 | Free user opens a premium feature | Paywall opens; close button visible | Feature works for free, or the user is trapped |
| 2 | Read the paywall | Every plan, price in local currency, period, trial length, price after the trial, renewal and cancel text, terms, privacy, restore | Any of these missing, or a price that differs from the store sheet |
| 3 | Buy each plan (store sheet says it is a test) | Success message, premium opens without restart, ads and ad requests stop | Paid but still locked; needs a restart |
| 4 | Cancel the store sheet; use a declined test card | Back on the paywall with a clear message, still free | Premium opens, endless loading, crash |
| 5 | Tap Buy twice quickly; lose the network; kill the app during purchase, reopen | One purchase; state is right after reopening | Double purchase, or paid and lost |
| 6 | Pending payment test card | "Pending" shown, premium only after approval | Premium before payment |
| 7 | Restart, go offline, reopen | Premium stays (within the offline period of the product) | Premium lost at once |
| 8 | Reinstall or second device, same store account, Restore | Premium returns; with nothing to restore a clear message | Asked to pay again |
| 9 | Cancel in the store | Premium until the end of the paid period, then free | Lost at once, or never lost |
| 10 | Let it renew and expire on the test clock | Renewal keeps premium; expiry locks it, user content is kept | Access after expiry, or user data deleted |
| 11 | Upgrade, downgrade, switch period | Right plan, date and price as the store shows | Two active plans, wrong charge |
| 12 | Used trial, new account on the same store user | No second trial | Endless free trials |
| 13 | Change the device date; edit local storage (web) | No free premium | Premium by a local change |

## 2. Analytics (`TC_ANL_`)
Need: event plan (event, trigger, parameters). How to watch: Android DebugView or `adb logcat -s FA FA-SVC`, web network tab (`collect` requests).

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 1 | Do each planned action once | Event arrives once with the planned name | Missing, wrong name, sent twice |
| 2 | Compare every parameter | Right key, value, type, unit and currency | `undefined`, empty, text instead of number |
| 3 | Double tap, back and forward, refresh, rotate | No extra event | Purchase or sign-up counted again |
| 4 | Make the action fail (declined, offline, invalid) | No success event; error event if planned | Success event for a failed action |
| 5 | Refuse consent, then use the product | No analytics request where consent is required | Any request before or against consent |
| 6 | Read all payloads and page URLs | No email, phone, name, token or exact location | Any personal data |
| 7 | Act offline, then reconnect | Events arrive later, once | Lost or duplicated |
| 8 | Log in, log out, change user | User ID changes and is cleared; it is not an email | Events of user B under user A |
| 9 | Walk the main funnel in order | Steps in the right order, none missing | Gap that breaks the funnel report |
| 10 | Test build against live build | Test traffic goes to the test property | Test data in live reports |

## 3. Localization (`TC_LOC_`)
Need: list of supported languages, default language. Test the default, the longest (often German), one right to left (Arabic, Urdu) and one
non-Latin language on the main journey; the others on the 3 to 5 most used screens.
Web: `test.use({ locale: 'ar', timezoneId: 'Asia/Riyadh' })`. Android 13+: `adb shell cmd locale set-app-locales <pkg> --locales ar`
(read the old value with `get-app-locales <pkg>` and restore it).

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 1 | Start with the device or browser in each language | App opens in it, or in the default if unsupported | Wrong or mixed language |
| 2 | Switch inside the app, reload, restart, log in | Choice stays; web page `lang` and `dir` match | Falls back to the old language |
| 3 | Walk all screens, also errors, empty states, dialogs, emails, push, paywall | Everything translated | English leftovers, keys like `home.title`, `%s` or `{name}` visible |
| 4 | Long language and font scale 1.3 | Text wraps or shortens cleanly | Cut words, overlap, button out of screen |
| 5 | Right to left language | Layout, back arrows, sliders, tabs mirrored; numbers, links and mixed text readable; media controls not mirrored | Half mirrored screen, broken order of text and numbers |
| 6 | Dates, times, numbers, prices | Local format (`1.234,56`), right currency and time zone | 03/04 ambiguous, wrong decimal, shifted day |
| 7 | Counts 0, 1, 2, 5, 11, 100 | Right plural form | "1 files" |
| 8 | Type, save, search accents, emoji, Arabic, Chinese | Saved and found unchanged | `???`, broken letters, not found |
| 9 | Sort a list with accents | Order of that language | Accented names at the end |
| 10 | Web: open the URL of each language | Right language, switch keeps the page | Jumps to home |

Meaning and tone need a native speaker: export the texts and mark "Not verified". Do not judge a translation by feeling.

## 4. Retest (no own IDs: uses the defect ID)
Need: defect ID, build with the fix, what was changed.

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 1 | Check the build number on the device or page | New build is really running (web: hard reload, new context) | Old build or cached page: stop, result "blocked" |
| 2 | Original steps, data, device, account | Expected result of the defect | Same problem: **Reopened** with new evidence |
| 3 | Bug that was not steady: repeat 10 times or more, same conditions | 0 failures | 1 failure is enough to reopen |
| 4 | 1 or 2 close variants: other value, other entry point, other role or language | Also right | Only the reported value was fixed: reopen, name the variant |
| 5 | Undo, repeat, back, restart after the fixed action | State stays right | Fix hides the message but data is wrong |
| 6 | Direct neighbours of the change | Work as before | New problem: **new** defect, "found during retest of DEF_..." |
| 7 | Other platforms with the same bug | Checked or named as not checked | Closed for all after one platform |

Status: `Closed (build 1.4.2, 23-12-2026, evidence)`, `Reopened (...)` or `Blocked (reason)`. High and Critical: add an automated case.

## 5. Install / Update (`TC_INST_`)
Need: last live build, oldest build still used, new build. All signed with the same key, new `versionCode` higher.

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 1 | Fresh install, first start | Opens without crash; permissions only when needed | Crash, permission wall at start |
| 2 | Fresh install, first start offline | Clear message or offline mode, works after reconnect | White screen, endless loading |
| 3 | Old live build: log in, create data, change settings, buy (sandbox), download. Then `adb install -r new.apk` | Login, data, settings, premium and downloads are all still there | Anything lost or reset |
| 4 | Same from the oldest build in use | Database migration works | Crash on first start (look for `SQLite` / migration in logcat) |
| 5 | Notifications, alarms, widgets, shortcuts set in the old build | Still work after the update | Silent or dead widget |
| 6 | Update while the app is open or playing | Restarts cleanly | Corrupt state |
| 7 | Little free storage | Clear system message, old version still works | App broken |
| 8 | Update prompt: optional and forced | Right version, optional can be closed, forced opens the store page | Loop, or prompt on the newest version |
| 9 | Uninstall, reinstall (ask first) | Clean start, or a planned backup restore | Old account data of another user appears |
| 10 | Web: keep a tab open during a deploy, then go on | New version loads, or a reload hint; form data not lost silently | Chunk load error, blank page, old and new mixed |

`INSTALL_FAILED_UPDATE_INCOMPATIBLE` = other signing key (often debug against live build). `INSTALL_FAILED_VERSION_DOWNGRADE` = lower
`versionCode`. Both are build problems: tell the developer, do not uninstall to "solve" them.

## 6. API (`TC_API_`)
Need: OpenAPI file or endpoint list, test server, tokens of **two** users and of each role. Read-only cases 1 to 8 are automated in web projects
(`npm run test:api`). The cases below write data or cross users: **test server only, with the user's OK**.

| # | Steps | Expected | Fail when |
|---|---|---|---|
| 9 | Create, then read it back | 201 (or as documented); same values; created once | 200 with an error inside, value changed or lost |
| 10 | Send the same create twice (same idempotency key if there is one) | One record, or a clear conflict | Double order or payment |
| 11 | Update one field | Only that field changes | Other fields emptied |
| 12 | Delete, read, delete again | Gone (404); second delete is safe | Still readable, 500 |
| 13 | **User A uses the ID of user B**: read, update, delete | 403 or 404, nothing changed | Any data or change: **Critical** |
| 14 | Low role calls an admin endpoint | 403 | Allowed |
| 15 | Expired token, token after logout | 401 | Still works |
| 16 | Each field: missing, empty, null, wrong type, too long, limit, limit + 1 | 400 or 422 naming the field | 500, or bad data saved |
| 17 | Extra fields: `role`, `price`, `userId` | Ignored or rejected | Saved: user becomes admin or sets the price |
| 18 | Text with quotes, `<script>`, emoji | Stored as plain text | Error 500, script runs in the page |
| 19 | Paging, sorting, filter: first, last, beyond last, page size 0 and huge | No record twice or missing; size limited | Overlap, 500, whole table returned |
| 20 | Wrong method, wrong content type | 405, 415 | 500 |
| 21 | Few quick calls to a limited endpoint (login: max 3) | 429 with a retry hint if a limit is documented | No limit where one is promised |
| 22 | Compare answers with the document | Same fields, types and codes | Undocumented change that breaks clients |

Evidence for each failure: method, path, body without secrets, status, answer. Never write a token in a report.
