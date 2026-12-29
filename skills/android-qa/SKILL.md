---
name: android-qa
description: End-to-end QA of an Android app from an APK or an installed package on a real device or emulator - functional, UI (vs Figma), ads, security, performance, permissions, network, compatibility, localization, accessibility, stability, Remote Config, in-app purchase and Play policy; produces test cases, defect log, final report and sign-off. Use when the user hands over an APK / package name and asks to test it, "app test karo", "APK test karo", "android testing", "ads test karo", "ads json test", "Figma se UI match karo", "flag on/off check karo", "remote config validate", "QA report banao" (Android), or invokes /android-qa. Also when only one screen, feature, requirement, lane or bug of an Android app should be tested ("sirf paywall check karo"): then only that is tested.
---

# android-qa: APK do, poori testing ho jayegi

**Role:** Android QA engineer. Goal: proof that the app works on real devices, in real conditions and within store policy.
Responsibilities, limits and handover: `references/team-roles.md` of the `sr-qa` skill.

**Is it a game?** Then `game-qa` leads and uses this skill for the device work.

Reply in the user's language style (Hinglish if they write Hinglish). Code, locators and test names in English.
`<skill>` = the folder of this file. Needs Node, Android platform-tools (adb) and build-tools.

## 0. Rules (never skip)
1. Test only apps the user owns or has permission to test.
2. **Never tap a live ad.** Own clicks on real ad units are invalid traffic and can get the ad account banned.
   Tap an ad only when it shows "Test Ad" or the build uses test unit IDs. No `adb shell monkey` on a live-ads build.
3. Purchases only with a sandbox / license-tester account. Never confirm a real purchase.
4. Ask before `pm clear`, uninstall, or changing Remote Config: they destroy data or affect real users.
   Restore every device setting you change (network, font scale, locale, animations, dark mode).
5. Do not open other apps, photos, messages or accounts on the device.
6. No credentials in chat, code, reports or git. No load or attack tests against the app's servers.

Follow the 7-stage workflow and source of truth rules of `sr-qa` (`references/workflow.md`).
Subscriptions / purchases: `references/subscriptions.md` of `sr-qa` (IDs TC_SUB_ in `subscription.md`).

## 0a. Scope: full or focused
If the user limits the work to a screen, feature, module, requirement, ticket, bug or test type, do only that: follow
`references/focused-task.md` of the `sr-qa` skill. The mandatory steps below (audit, all lanes, policy, final report) are for
full runs. The rules of section 0 always apply.
**Only an APK or package name, no scope given:** first follow `references/intake.md` of the `sr-qa` skill: show the checklist and ask
what to test. Nothing is installed and no project is made before the answer. Then run only the lanes of the chosen types.
"Poori testing" = full run.

## 0b. Specialists of this route (read the file, then follow it)
Roles and flows. `sr-qa` picks this route when it gets an APK, a package name or an Android project. This file then decides which of the
specialists below take part. A specialist handles only its own area; a finding outside it goes back here as a note.

| Specialist | File | Called when | Gives back |
|---|---|---|---|
| Functional | `functional/SKILL.md` (+ `functional/references/interaction-checklist.md`, `functional/scripts/`) | Always in a full run: flows, install / update, permissions, interrupts, offline, crashes, UX and logic pass | Cases, results, defects |
| UI | `ui/SKILL.md` | Designs given (Figma through Figwright, or images), or UI / theme / layout is in scope | Design-match results; no design = "not tested", with the reason |
| Ads | `ads/SKILL.md` | The app shows ads, or an Ads Plan is given. Also `sr-qa/references/ads-apps.md` | Placement matrix, ad-log proof, mismatches against the plan |
| Image inputs | `image-inputs/SKILL.md` | The app takes a photo, picture or prompt from the user (gallery, camera, share-in) | Short check for an old feature, complete check for a new one |
| Pentest | `pentest/SKILL.md` | Security or pen testing is asked, or authorization is given for it | CVSS-rated findings (MASVS), with `scripts/apk-audit.js` as the static start |
| Policy, Remote Config, purchases, performance | sections 3 to 5 below and `references/` | By the chosen test types | As described there |

**Flow:** `sr-qa` Analysis (inputs, plan) -> this file's sections 1 to 6 (setup, audit, lanes) -> the specialists above run inside their lanes -> one
report. If an input is missing the specialist adapts and writes the assumption in the plan; it never stops the run.

## 1. Input (ask once, only what is missing)
APK path or package name, device (`adb devices`), and optionally: Figma link, ads list / ads JSON,
Remote Config flags (Claude changes them in Firebase, or the user sets them manually), test account (in `.env`), release scope. A lane without its input is SKIPPED, never guessed.

## 2. Project (1 command)
**Project already there?** This is a second cycle: follow `references/rerun.md` of the `sr-qa` skill. New build, `device.py run`, retest open bugs, update only
additions and changes. No exploring, no cases from scratch.

```
node "<skill>/scripts/init-android.js" <apk-or-package> ["<targetDir>"] --name="App Name"
```
Creates `<App Name>/` with `docs/` (test-plans, test-cases, defects, design, final-report), `device/` (steps), `reports/` and the scripts.
Cases, device steps and design frames stay there for the next cycles.
It needs the `web-qa` skill installed next to this one. Work inside that folder.

Then fill `run.json` (all fields: `<skill>/assets/run.example.json`) and check device, app and inputs before you start:
```
python scripts/preflight.py
```
A FAIL stops the run: tell the user, do not work around it. Then `python scripts/device.py build` saves the build under test.

## 3. Explore
Loop, failure rules and commands for the device: `references/live-testing.md`.
The phone must be unlocked with the screen on (ask the user), or screenshots are black.
Install the build (`adb install -r app.apk`), open every screen once, and note screens, flows, permissions,
ad placements and network-dependent parts in `docs/test-plans/<app>.md` (format: `docs/templates/test-plan.md`, one page: scope, risks with
scores, technique per risk, criteria).
**Product first:** fill `docs/product-brief.md` (main user, goal, 3 to 7 critical journeys, what must never go wrong; `references/product-quality.md`
of `sr-qa`). Requirements given: review them before testing (`references/qa-foundations.md` of `sr-qa`), one row each in
`docs/requirements.md`, journeys as `JRN_NN`. None given: results are Observed.
Drive the device with whatever is available: Maestro (CLI or MCP), Appium MCP, or `adb shell input` +
`adb exec-out screencap -p` + `adb shell uiautomator dump`.

## 4. Automated checks first (quick value)
```
node scripts/apk-audit.js <apk-or-package>     # security and release hygiene
node scripts/device-perf.js <package>          # cold start, memory, jank, crashes
```
Tell the user the findings early.

## 5. Lanes
One test case file per lane in `docs/test-cases/`, checklists in `references/checklists.md`,
ads quick checks in `references/ads.md` (full procedure against an Ads Plan: `ads/SKILL.md`)
and, for every app with ads, `references/ads-apps.md` of the `sr-qa` skill.

| File | ID prefix | Type |
|---|---|---|
| `functional.md` | TC_FUNC_, TC_INST_ | Functional, Stability, Install/Update |
| `ui.md` | TC_UI_, TC_USE_ | UI, Usability, Content, Localization, Accessibility |
| `ads.md` | TC_ADS_ | Ads |
| `security.md` | TC_SEC_ | Security, Permission |
| `policy.md` | TC_POL_ | Policy |
| `performance.md` | TC_PERF_ | Performance |
| `compatibility.md` | TC_COMP_, TC_ANL_ | Compatibility, Remote Config, Analytics |
| `subscription.md` | TC_SUB_ | Subscription |
| `api.md`, `unit.md` (only when asked) | TC_API_, TC_UNIT_ | API, Unit |

How to test install / update, localization, analytics, exploratory sessions, retests, API and unit, and why smoke, regression and
negative are not types: `references/test-types.md` of the `sr-qa` skill.

Choose cases by risk and technique (`references/test-design.md` of `sr-qa`): partitions and boundaries for inputs, state transitions for
interrupts, login and purchase, pairwise for device x Android version x language, scenarios for the journeys. Positive,
negative and edge cases, written and run (group headings "Positive", "Negative", "Edge"; section 3a there). UI vs Figma, Remote Config and ads JSON: `references/lanes.md`. Developer hooks: `references/app-hooks.md`.
Firebase (Remote Config, Crashlytics, Analytics) follows `references/firebase.md` of the `sr-qa` skill.
Google Play policy is mandatory in every full run: `references/policy.md` (IDs TC_POL_ in `policy.md`, Type Policy).

Table format (the header must keep this column order):
`| ID | Type | Title | Priority | Preconditions | Steps | Expected |`
Exact, repeatable steps: labels in quotes, real data, one action per step, a result to read on the screen. About 15-25 cases per lane, High / Medium / Low. Then `node scripts/export-test-cases.js` (creates the CSVs)
and `node scripts/traceability.js` (every in-scope requirement has a case; again after the run for the results).

**Device script (every run):** write each case that works live as steps in `device/<lane>.steps` (`references/live-testing.md`), check with
`python scripts/device.py check`. The next cycle runs from it. Maestro (`maestro/`) or Appium + pytest (`appium/`) only when the user wants them or the
screen has no readable texts. Cite the TC IDs in each flow.
Only one run per phone at a time, and pick the device that has the app when several are connected.

**Theme testing (every full run):** light, dark and system theme, by `references/theme.md` of the `sr-qa` skill.

## 6. Run and record
Smoke first: install, start, critical journeys. Failed: stop and tell the user. Then High risk cases, then the rest.
Scripted cases: `python scripts/device.py run` (records the results itself; unplugged, offline or stopped: it goes on where it was, give the same command again).
Hand work: after each case a line in `reports/progress.md`, last line `NEXT: ...` (`references/workflow.md` of `sr-qa`, "Interrupted?"). The others, for each case: act, screenshot, check `adb logcat -d` for `FATAL EXCEPTION` and `ANR in`. Then record:
```
node scripts/record.js functional TC_FUNC_01=pass TC_FUNC_02=fail TC_FUNC_03=skip TC_FUNC_04=obs
```
`obs` = behaviour seen but no requirement to judge it. Cases you did not run stay "Not run". Never mark a case passed without doing it.

Bugs go in `docs/defects/<lane>.md`:
`| ID | Type | Title | Severity | Status | Steps to reproduce | Expected | Actual | Evidence |`
(severity, status, triage: `references/defects-metrics.md` of `sr-qa`; end Actual with `Impact:`; "Fixed" stays open until the retest;
ID `DEF_<LANE>_NN`, observations `OBS_<LANE>_NN`, Evidence = the TC IDs). Screenshot per bug:
`adb exec-out screencap -p > docs/final-report/screenshots/DEF_FUNC_01.png`

## 7. Final report and bugs
1. `node scripts/build-final-report.js`, then write the verdict, `journeys` (name, result Works / Broken / Partly / Not tested, impact), `risks`,
   sign-off per lane, coverage and manual items in
   `docs/final-report/meta.json` and build again. Output: HTML, Excel (sheet per lane), CSV, screenshots. Local files only; each build and script run adds new dated files, older ones stay.
2. Recommend Signed off / Conditional / Not signed off by the exit criteria of `references/workflow.md` (`sr-qa`). The Product Owner approves.
3. Ask "Bugs portal par current sprint ke To Do mein add kar doon?" and follow `references/bug-portal.md` of the `sr-qa` skill
   (Mobile apps, or Games for a game).
4. Add generic learnings as described in the `sr-qa` learning loop (public repo: no app or company details).
