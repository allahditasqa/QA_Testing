# Skill maturity scorecard

Kept by the `qa-skill-coach` agent. Public file: evidence is generic (no app, company, URL or person).

## Levels (evidence only, never a feeling)
| Level | Meaning | Proof needed |
|---|---|---|
| 0 | Missing | - |
| 1 | Mentioned | A line in a skill |
| 2 | Guided | Checklist with expected results or decision rules |
| 3 | Equipped | Working script or template, or a step-by-step procedure that was tried |
| 4 | Proven | Used in a real run: cases, results and evidence files exist. A run from before the current skill counts, but the row must say so |
| 5 | Mature | Proven in 2+ different projects, and the last 2 runs showed no new gap in this area |

Rules
- Only a real run can move an area to 4 or 5. Adding text can never do it.
- An escaped bug, a wrong result or an expired policy row lowers the area by one until fixed.
- **Fully mature** = every row at its target, `skill-audit.js` clean, and two reviews in a row without a new gap.
  After that the coach only watches: policies expire and tools change, so it never ends completely.

## Scores
| Area | Kind | Level | Target | Reviewed | Evidence and next step |
|---|---|---|---|---|---|
| Focused tasks (one screen, feature, requirement) | Field | 3 | 5 | 2026-12-23 | Tried on a local demo page: stayed in scope and found the planted bug; needs real focused runs on web and Android |
| Web UI functional | Field | 4 | 5 | 2026-12-23 | 3 web projects with cases, results and reports; needs 2 runs with no new gap |
| Web compatibility and network | Field | 4 | 5 | 2026-12-23 | Cases and results in 3 web projects |
| Test process and reporting | Field | 4 | 5 | 2026-12-23 | Final reports in 3 web projects, run reports for Android |
| Product view (brief, critical journeys, go / no-go) | Field | 2 | 5 | 2026-12-23 | Guide and templates written, not used in a run yet |
| Requirement review and traceability | Field | 3 | 5 | 2026-12-24 | Script and sign-off gave wrong results in the independent check, fixed and tried again on samples; needs a run with real requirements |
| Second cycle (scripted rerun, retest, only differences updated) | Field | 3 | 5 | 2026-12-24 | `device.py` tried against a simulated phone (two builds, crash, ad, other app, lock); needs a real phone and a real second build |
| Interrupted runs go on where they stopped | Field | 3 | 5 | 2026-12-24 | Web: killed run continued on a real site. Android: lost connection and killed script continued on a real phone (small project, 5 cases); locked screen only on a simulated phone |
| Test design techniques | Field | 2 | 5 | 2026-12-23 | Technique table with coverage rules and examples; next: a plan with risk scores and techniques in a real run |
| Defect life, triage, root cause | Field | 2 | 4 | 2026-12-23 | Rules written; sign-off counts a fix as open until the retest (sample only); needs a run with fixes |
| Usability | Field | 2 | 4 | 2026-12-23 | Heuristics and `TC_USE_` cases, not tried |
| Accessibility | Field | 4 | 5 | 2026-12-23 | Own suite in 2 web projects, basic checks in a third. axe-core is now in the `web-qa` template (`tests/accessibility`, tried on a good and a faulty local page, all 3 cases can fail) and on one page of a real site: the focus case gave a false alarm there, fixed. A third run (2026-12-21) had only basic checks |
| Security basics | Field | 4 | 5 | 2026-12-23 | Cases in 2 web projects; map cases to SEC-01 categories |
| Web performance | Field | 4 | 5 | 2026-12-23 | Cases in 2 web projects; `scripts/lighthouse.js` added to the web template (median of runs, tried on a real site, 1 page, 1 run); needs a full run |
| Pentest (web, API, Android) | Field | 3 | 5 | 2026-12-24 | `web-qa/pentest` and `android-qa/pentest`, merged from the lab; used in one lab run on a web app, evidence kept in the lab, not here; needs a run on each route in this repo |
| Image inputs (short and complete depth) | Field | 3 | 5 | 2026-12-24 | `image-inputs` in both routes with a fixture generator; depth chosen from the app and the plan; needs a run with an old and a new feature |
| UX and logic pass (interaction checklist) | Field | 3 | 5 | 2026-12-24 | `android-qa/functional/references/interaction-checklist.md`; found bugs in a lab release run that flow checks missed; needs a run in this repo |
| Android functional | Field | 4 | 5 | 2026-12-23 | Run reports exist (Maestro and Appium), all from before the current `android-qa` skill; next: a run with it |
| Game testing (loop, save, economy, multiplayer) | Field | 2 | 5 | 2026-12-29 | `game-qa` written: genres, checklists, economy, multiplayer, bugs. `economy-check.js` tried on right and wrong sample tables. No game was tested with it yet: next a full run on a real game |
| Game performance and picture steps | Field | 3 | 5 | 2026-12-29 | `game-perf.js`: verdicts tried on a simulated phone (good, slow, heat, crash, lost phone), its commands on a real phone (Android 10), not during a real game. Picture steps of `device.py` tried on a simulated phone only. Next: both on a real game |
| Ads | Field | 3 | 5 | 2026-12-23 | Ads tests and guide ready; needs a full run with an Ads Plan |
| Subscriptions | Field | 2 | 4 | 2026-12-23 | Checklist only; needs a sandbox run |
| Firebase and analytics | Field | 2 | 4 | 2026-12-23 | Procedure written; needs a run with baseline and restore |
| Store policy | Policy | 2 | 5 | 2026-12-23 | Register with dates and sources; use it in one Android run |
| Privacy, AI and accessibility law | Policy | 2 | 4 | 2026-12-23 | A11Y-01, A11Y-02 confirmed 2026-12-24; PRIV-01, PRIV-02 (page not reachable), PRIV-03, AI-01, HEALTH-01 (page not reachable) still Secondary |
| API | Field | 3 | 4 | 2026-12-23 | Read-only suite in the web template, tried on a good and a broken local server; needs a real project |
| CI/CD | Field | 2 | 4 | 2026-12-23 | Workflow in the template, no proof that it ever ran; needs a real pipeline run |
| Load performance | Field | 2 | 3 | 2026-12-23 | k6 script with an approval gate; gate checked without k6, script never run in k6 yet |
| Database and events | Field | 1 | 3 | 2026-12-23 | Guide row only |
| Contract | Field | 1 | 3 | 2026-12-23 | Guide row only |
| Localization | Field | 2 | 4 | 2026-12-23 | Detailed cases for web and mobile; needs a run |
| Install / update, retest | Field | 2 | 4 | 2026-12-23 | Detailed cases; need a run with an old and a new build |
| Exploratory, unit | Field | 2 | 3 | 2026-12-23 | Procedure written, not tried |
| Intake (checklist before testing) | Field | 2 | 5 | 2026-12-23 | Flow written, not tried with a user yet |
| iOS | Field | 2 | 3 | 2026-12-23 | Checklist; blocked without a Mac or TestFlight |
| AI / LLM features | Field | 3 | 4 | 2026-12-23 | AI cases were run on web and Android and found real bugs; no evaluation set or pass rate yet |
| Utility tools | Domain | 4 | 5 | 2026-12-24 | 3 web projects in this domain. A 2026-12-21 run signed off the main output as untested without asking for a test-server OK: rule added to `web-qa` and the domain row; needs a run that tests the main output |
| E-commerce | Domain | 2 | 4 | 2026-12-23 | Pack written, not used yet |
| Payments / fintech / banking | Domain | 2 | 4 | 2026-12-23 | Pack written, not used yet |
| SaaS / B2B / CRM / ERP / HR | Domain | 2 | 4 | 2026-12-23 | Pack written, not used yet |
| AI features | Domain | 2 | 4 | 2026-12-23 | Pack written, not used yet |
| Games | Domain | 2 | 4 | 2026-12-29 | Own skill `game-qa` with 20 genre packs, not used on a real game yet |
| Other packs in `domains.md` | Domain | 2 | 3 | 2026-12-23 | Raise only when a project in that domain comes |

## Review log (newest first)
| Date | Trigger | Changed | Next |
|---|---|---|---|
| 2026-12-29 | User asked for a mobile game testing skill | New `game-qa`; picture and place steps in `device.py`; rows GAME-01 to GAME-12 in `policies.md`; `sr-qa` (routing, intake rows 17 to 22, types), `team-roles.md`, agents, `README.md` | First real game: smoke, one economy session with a ledger, 15 minutes of `game-perf.js` |
| 2026-12-24 | Merged specialists from the lab: `functional`, `ui`, `ads`, `image-inputs`, `pentest` (Android) and `image-inputs`, `pentest` (web); `run-rules.md`; generic learnings | `android-qa`, `web-qa`, `sr-qa/references/run-rules.md`, `LEARNINGS.md`, `team-roles.md` | A real run per new specialist |
| 2026-12-24 | User declared `release` the beta version of the skills | `install.js` (saves the version), `check-update.js` (beta users get updates from `release`), `README.md`, `sr-qa`: `SKILL.md` | - |
| 2026-12-24 | User changed the branch flow: `qa_testing` renamed to `allahditta` (own branch of the admin), all collaborators write in `development`, only the admin in `release` and `main` | `README.md`, `sr-qa`: `SKILL.md`; `qa-skill-coach.md` | - |
| 2026-12-24 | Update of 5 older web projects: `cases:check` called tests in a list or with the title on the next line missing; two projects had a better check of their own | `export-test-cases.js` | `--update` should name scripts that were changed in the project before it replaces them |
| 2026-12-24 | First try on a real phone and a real site: on Windows a lost phone was not recognised (`adb.exe:` in the message), a run without the phone stopped instead of waiting; the focus case took icon buttons without text for one element | `device.py`, `a11y.spec.ts`, `README.md`, `web-qa` template `README.md` | Locked screen on a real phone; a full project |
| 2026-12-24 | Check after a merge: updated web projects missed the accessibility and Lighthouse parts; a new project failed its own format check | `init-project.js` (`--update` adds them, keeps an own suite), `tests/api/api.spec.ts` (format only), `README.md` | Run the Lighthouse script in a real project |
| 2026-12-24 | User: testing must go on where it stopped after a lost device, network or any other interruption | `device.py` (waits, saves each case, continues, `set`), `record.js`, `run-regression.js`, `offline-report.ts`, `init-project.js`, `workflow.md`, `rerun.md`, `test-design.md`, `live-testing.md`, `QA_PROCESS.md`, `GUIDELINES.md`, `README.md`, the three `SKILL.md` | Unplug a real phone during a run |
| 2026-12-24 | Second independent check said BLOCK: in a simulation `device.py` tapped an ad over a button, read other apps, missed a native crash and could lose phone settings; old results counted in updated projects; indented defect rows were ignored | `device.py`, `export-test-cases.js`, `traceability.js`, `run-regression.js`, `build-final-report.js`, `init-android.js`, `init-project.js`, `rerun.md`, `test-design.md`, `test-types.md`, `live-testing.md`, `web-qa/SKILL.md`, `README.md` | First run on a real phone with a test-ads build |
| 2026-12-24 | User: second cycle must rerun saved cases, device script and design frames without exploring; exact steps; positive, negative and edge; easy README with team roles | New `device.py` and `docs/design/README.md`; `rerun.md`, `qa-foundations.md`, `GUIDELINES.md`, `package.json`, `test-design.md`, `test-types.md`, `workflow.md`, `lanes.md`, `live-testing.md`, `TEST_CASE_STANDARD.md`, `requirements.md`, `common.py`, `record.js` (results per build), `run-regression.js` (`--bugs`), `new-module.js`, `README.md`, the three `SKILL.md` | Try both cycles on a real phone |
| 2026-12-24 | Independent check said BLOCK: sign-off passed with missing or unconfirmed requirements and High cases not run; unreadable rows and IDs were ignored; old projects kept old scripts | `signoff.js`, `traceability.js`, `export-test-cases.js`, `build-final-report.js`, `crawl.js`, `init-project.js` and `init-android.js` (`--update`), `QA_PROCESS.md`, `workflow.md`, `test-design.md` (boundary example), `defect-log.md`, `test-plan.md` | Second check, see above |
| 2026-12-24 | Regular review; read one web run of 2026-12-21; policy watcher on 10 Secondary rows | `policies.md` (SEC-02, A11Y-01, A11Y-02, ADS-01 Confirmed; PRIV-03, AI-01 reworded), web template: `tests/accessibility/a11y.spec.ts`, `docs/test-cases/accessibility.md` and `.csv`, `scripts/lighthouse.js`, `package.json`, `README.md`; `web-qa/SKILL.md` (core POST needs a test-server OK; a11y and perf step); `domains.md` (utility tools); `ads-apps.md` (Better Ads is web only); `MATURITY.md` | Open PCI DSS v4.0.1 and GDPR/ePrivacy pages for SEC-03 and PRIV-01; retry PRIV-02 and HEALTH-01; use the new a11y and Lighthouse files in a real run. Open gaps from the run: unfilled sign-off section 6, "Negative" used as defect Type, tracker docs not updated, no server-side upload checks in test ideas |
| 2026-12-23 | User changed the branch flow: `development` added between `qa_testing` and `release` | `sr-qa`: `SKILL.md`; `README.md` | - |
| 2026-12-23 | User asked for a review of all skills, agents and job descriptions against the QA process and test theory, with a product view. Gaps: techniques only named, no requirement review or traceability, no product brief, no roles, sign-off counted "Fixed (retest pending)" and "Not fixed" as closed. Not independently verified | New in `sr-qa`: `qa-foundations.md`, `test-design.md`, `product-quality.md`, `defects-metrics.md`, `team-roles.md`; changed: `SKILL.md`, `workflow.md`, `test-types.md`, `intake.md`, `focused-task.md`, `rerun.md`, `tools.md`, `policies.md` (STD rows), `bug-portal.md`; web template: new `traceability.js`, `product-brief.md`, `requirements.md`, changed `signoff.js`, `build-final-report.js`, `export-test-cases.js`, `package.json`, `CLAUDE.md`, `PLAN.md`, `README.md`, `QA_PROCESS.md`, `TEST_CASE_STANDARD.md`, `docs/templates/`; `web-qa`: `SKILL.md`, `test-ideas.md`; `android-qa`: `SKILL.md`, `checklists.md`, `init-android.js`; all files in `agents/`; `verify.js`, `README.md`, `GUIDELINES.md` | One full run (web or Android) from product brief to go / no-go; run `qa-skill-verifier` on this change |
| 2026-12-23 | User asked for weak test types to be filled and for a checklist before testing | `sr-qa`: `intake.md`, `test-types.md`, `type-details.md`, `focused-task.md`, `workflow.md`, `tools.md`; web template: API suite, `load-test.mjs`, `signoff.js`; `SKILL.md` of all three skills, `README.md` | Try the checklist flow on one web and one Android app; run `load-test.mjs` in k6 on an own test server |
| 2026-12-23 | User asked for iOS store policy | `policies.md` (IOS-05 to IOS-14), `ios.md` | Use them in one iOS review |
| 2026-12-23 | User asked to merge an older Android skill | `android-qa`: `SKILL.md`, `app-hooks.md`, `live-testing.md`, `lanes.md`, `ads.md`, `preflight.py`, `ads_push.py`, `logcat_watch.py`, `init-android.js`, `assets/`; `sr-qa`: `SKILL.md`, `firebase.md`, `skill-audit.js` | Run the full Android flow with `preflight.py` on a debug build with hooks |
| 2026-12-23 | First baseline; read web and Android runs of 2026-12-16 and 2026-12-17 | `domains.md`, `tools.md`, `policies.md`, `focused-task.md`, `MATURITY.md`, `skill-audit.js`, all files in `agents/`, `policy.md`, `test-ideas.md`, `crawl.js`, `signoff.js`, web template `CLAUDE.md`, `QA_PROCESS.md` and `test-plan.md`, `SKILL.md` of all three skills, `install.js`, `verify.js`, `README.md` | axe-core in the web template; confirm Secondary policy rows; API template; first Android run through the new policy register |
