# Test types: one list for all skills

Ready cases with steps, expected result and fail conditions for Subscription, Analytics, Localization, Retest, Install / Update and API:
`type-details.md`. Which types to test is chosen with the user first: `intake.md`.

## Type and run label are two different things
**Type** = what is checked. Every case and bug has exactly one, and the same ID keeps it:
Functional, UI, Usability, Content, Accessibility, Localization, Compatibility, Performance, Load, Stability, Security, Permission,
Policy, Ads, Analytics, Subscription, API, Unit, Install/Update, SEO, Remote Config. Only for games: Gameplay, Economy, Multiplayer, Audio (`game-qa`).

**Run label** = why or how the case is run. Never write it as a Type:
| Label | Meaning | Where it is written |
|---|---|---|
| Smoke | Few critical cases: is this build testable? | Web: priority High (`npm run test:smoke`). Android: Maestro tag `smoke` |
| Regression | Did old features survive the change? | All cases that are not opt-in (`npm run test:regression`), chosen from the change list |
| Sanity | Narrow check after a small change: does the changed part make sense, is a deeper test worth it? | Run note with the build |
| Positive, Negative, Edge | Right use; wrong input, order or rights; limits and interruptions | Group headings of the case table (`## B. Negative`) |
| Retest (confirmation) | Is a reported bug really fixed? | Status and note in the defect log |
| Exploratory | Learning and testing at the same time, without written cases | Session note (below) |
| End to end | One journey across all screens and systems | Scenario in the plan (critical journeys) |
| UAT, alpha, beta | Is it right for real users? Done by people | Acceptance note (below) |

Example: "Login with a wrong password shows an error" is Type Functional, group Negative, and runs in Smoke because it is High.
Old projects that used `Negative` as a Type keep it; do not change old IDs.

Levels (component to acceptance), functional and non-functional, black-box and white-box: `qa-foundations.md`. They describe a test; they
are not Types either.

## Smoke, sanity, regression: which one now?
| Moment | Run |
|---|---|
| New build arrives | Smoke. Failed: stop, send the build back |
| Small fix or text change | Sanity on the change, then smoke |
| Bug fix | Retest, then regression of the neighbours |
| Feature merged | Its cases, regression by impact (`workflow.md`) |
| Release candidate, SDK or framework update, migration | Full regression; exploratory session by the rule of `rerun.md` (last table) |

A regression suite wears out: remove obsolete cases, vary the data, add a case for each fixed High bug, and keep it small enough to be run.

## Retest (fix verification)
1. Need: defect ID, the build with the fix, what the developer changed. Same build as before = stop, nothing to retest.
2. Run the **original steps** with the original data, device and account. Then 1 or 2 close variants (other value, other entry
   point) and the direct neighbours of the changed code.
3. Result in the defect log: **Closed** (build, date, evidence) or **Reopened** (what still happens). A different problem = new ID.
4. "Cannot reproduce" is not "fixed": say if it failed in the old build under the same conditions.
5. Add an automated case for every High or Critical bug that was fixed, so it cannot return unseen.

## Exploratory
Time-boxed session of 30 to 60 minutes with one goal. Safety rules apply as always.
1. **Charter**: "Explore <area> with <data, device, role> to find <risk>". Take the risk from `domains.md` or recent bugs.
2. **Tours**, pick two or three: money, interruptions (back, refresh, kill, call), extreme data, wrong order, two tabs or devices,
   slow network, new user, old data after an update.
3. Write notes while testing: time, what was tried, what was seen, questions.
4. Save as `docs/exploratory/<date>-<area>.md`: charter, build, notes, bugs (with steps), not covered, next charter.
5. Every bug must be reproduced from a clean start before it goes to the defect log. A useful path becomes a written case.
Report as "1 session, 45 min, 3 bugs", never as pass or fail.

## Usability (IDs `TC_USE_`)
Expert review of the main task with the heuristics of `product-quality.md` section 4. Report steps, wrong turns and dead ends. No claim about
what "users think": that needs real users.

## Acceptance: UAT, alpha, beta
QA prepares, people decide.
1. Take the critical journeys, write each as a scenario in the user's words with test data. No technical steps.
2. Entry: system test finished, no open Critical defect, known problems listed for the participants.
3. The product owner or real users run it. Collect: could they finish, where did they stop, what did they expect.
4. Alpha = inside the company; beta = selected real users (test track, TestFlight). Agree on group, time, feedback channel and stop rule.
5. Result: accepted, accepted with conditions, or rejected, by name and date of the person. Claude never fills in the acceptance.

## Recovery and resilience (Type Stability)
Kill the app or tab during a save, lose the network during upload and pay, server answers 500 or very slowly, storage full, session expires.
Expected: clear message, no lost or doubled data, the user can go on. Only on the client side or an own test system; never disturb a shared server.

## Install / Update (IDs `TC_INST_`)
| Case | Check |
|---|---|
| Fresh install | First launch, onboarding, permissions only when needed, no data from an older install (backup restore is a decision to ask about) |
| Update from the last live version | Install old build, log in, create data, change settings, then install the new build **over** it: login, data, settings, purchases and downloads survive |
| Update from an old version | Same from the oldest version still in use: database migration, no crash on first start |
| Skipped steps | Update while the app is open, with little storage, offline first start after the update |
| Forced or optional update prompt | Shows at the right version, can be closed when optional, opens the right store page |
| Uninstall | Files, notifications and widgets are gone; reinstall works |
| Web | After a deploy a user with an open tab or old cache or service worker gets the new version without a broken page |

Android: `adb install old.apk`, use the app, `adb install -r new.apk`. Same signing key and a higher `versionCode` are needed;
`INSTALL_FAILED_UPDATE_INCOMPATIBLE` = other key, `INSTALL_FAILED_VERSION_DOWNGRADE` = lower version. Uninstall and data
clearing need the user's yes.

## Localization (web and mobile)
- Every supported language: switch works, stays after reload and login, `lang` (and `dir`) on the page is right.
- No untranslated text, keys (`home.title`), or mixed languages, also in errors, emails, notifications and the paywall.
- Long languages (German) and wide scripts: no cut or overlapping text. Right to left (Arabic, Urdu): mirrored layout, icons,
  sliders, numbers and mixed text readable.
- Date, time zone, number, currency, decimal comma, plural (0, 1, 2, 5), sorting, names and phone formats.
- Input: local keyboard, accents, emoji; search finds them. Missing translation falls back to the default language.
- Web: `test.use({ locale: 'ar', timezoneId: 'Asia/Riyadh' })`. Android 13+: `adb shell cmd locale set-app-locales <pkg> --locales ar`
  (note the old value and restore it).
- Meaning and tone need a native speaker: list the texts and mark "Not verified".

## Analytics (IDs `TC_ANL_`)
Needs the event plan (event, trigger, parameters). Without it results are Observed.
For each event: sent once per action (also on double tap, back and refresh), right name, parameters and types, nothing before consent
where consent is needed, no personal data (email, phone, name, exact location), offline events sent later once, purchase
value and currency correct. Tools: `firebase.md`.

## Subscription (IDs `TC_SUB_`)
Follow `subscriptions.md`, sandbox only. Smallest useful run: paywall text, buy, premium unlocked, restart, restore, cancel, expiry.
Anything that needs a store account the user did not give is "Not verified".

## API (IDs `TC_API_`)
Web projects have a ready read-only suite: fill `test-data/api.ts`, run `npm run test:api`. Add by hand, on a test system only:
- Create, update, delete: right status, data really saved (read it back), second identical call does not duplicate.
- Roles: user A cannot read or change data of user B by changing the ID. This is the most important API case.
- Input: missing, wrong type, too long, extra fields (`role: admin` must be ignored), limits and one beyond.
- Paging, sorting and filter together; empty result; rate limit answers 429 (a few calls, no flood).
- The contract: compare with OpenAPI or the developer's document. No document = Observed.

## Load (IDs `TC_LOAD_`)
**Only on the user's own test system, with a written yes for that host and time.** Never production or a shared server.
1. Goal in numbers first: users, requests per second, p95 limit, error limit. No goal = measure and report, no verdict.
2. Web projects have `load/load-test.mjs` (k6, GET only). It refuses to run unless the approved host is the target host.
3. Start with 1 user, then the normal load, then the peak. Stop at once on rising errors or when the owner says so.
4. Report p95, p99, error rate, requests per second, and what the server did (CPU, memory, database) from the owner's monitoring.
   Check that the load machine was not the bottleneck.

## Unit (IDs `TC_UNIT_`)
Unit tests belong to the developers and need the source code. QA:
- With code: run the existing tests (`npm test`, `./gradlew testDebugUnitTest`, `pytest`), report pass, fail, skipped and coverage of the
  risky parts (money, dates, permissions). Read what tests assert: a test without a real assertion counts as missing.
- Name missing cases with input and expected result, and hand them over. Write them only when asked.
- Without code: "Unit: not tested, no source code". Never guess a result.
- Coverage percent is a hint about untested code, not proof of quality.
