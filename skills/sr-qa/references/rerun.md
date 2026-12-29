# Second cycle and later: run again, do not start again

Use this when a QA project for the same app or site already exists (look for its folder before creating one). The first cycle explored and
wrote everything down. From now on: **run the written cases on the new build, retest the open bugs, update only what was added or changed.**
No new exploration of the app, no cases from scratch. The safety rules and the asked scope still apply.

## What the project folder keeps from the first cycle
| Kept | Where | Used in the next cycle for |
|---|---|---|
| Test cases with exact steps | `docs/test-cases/*.md` | What is run, unchanged IDs |
| Device script (Android) | `device/*.steps`, `scripts/device.py` | Running the cases without exploring |
| Automation (web) | `tests/`, `pages/` | The same |
| Design frames | `docs/design/<screen>.png` and its `README.md` | UI check without reading Figma again |
| Accepted screens | `device/screens/*.json` | Finding additions and changes automatically |
| Bugs, last results | `docs/defects/`, `reports/history.json` | Retest list, "since last run" |
| Knowledge | `CLAUDE.md`, `PLAN.md`, `GUIDELINES.md` (web), `docs/product-brief.md`, `docs/requirements.md`, `docs/analysis/` | Risks, journeys, known traps |

One of these is missing at the end of a first cycle = the cycle is not finished (design frames: only when a design was given).
Memory can be old. Trust it for where to look, not for what passes: every result in the new report comes from this build.

## The cycle
**0. Project older than the scripts?** Bring all scripts up to date together (they depend on each other). Cases, steps, bugs and settings stay, changed
scripts are kept in `reports/old-scripts_<date>/`:
```
node "<web-qa skill>/scripts/init-project.js" --update "<projectDir>"          # web
node "<android-qa skill>/scripts/init-android.js" --update "<projectDir>"      # Android
node "<game-qa skill>/scripts/init-game.js" --update "<projectDir>"            # game (does the Android scripts too)
```
Never run the two without `--update` on an existing project.

**1. New build.** Say in one line what is reused: "N cases (M scripted), K open bugs, last run on <date>". Ask only for the change list
(ticket, release notes) if it was not given. No list: go on; Android finds changed screens by itself.
- Android: `adb install -r`, then `python scripts/device.py build`. Results of the old build do not count from here on. Same build as before: stop, tell the user.
- Web: note version or date. No crawl when the change list is known. Without one: keep a dated copy of `test-data/site-map.json`, one `npm run crawl`
  after step 2, and compare the two maps only to find new, changed or missing pages. Changes inside a page then stay unseen: say so in the report.

**2. Retest and rerun** (scripted)
| | Open bugs first | Then all cases, High first |
|---|---|---|
| Android | `python scripts/device.py run --bugs` | `python scripts/device.py run` |
| Web | `npm run test:bugs` | `npm run test:regression` |

Then the cases listed as BY HAND, exactly by their written steps, recorded with `scripts/record.js`. Smoke rule: the app must
start. The device script checks that first, and stops after 5 failures in a row; web: `npm run test:smoke` first. Start or login broken = stop, send the build back.

**Interrupted?** Give the same command again: it goes on where it stopped (`workflow.md`, "Interrupted?"). A second cycle of the same build from the first case: `--fresh`.

**3. Sort the result** (look only at failures, blocked cases, `SCREEN` and `DESIGN` lines; any other pass needs no second look)
| Seen | Do |
|---|---|
| Old bug gone | Finish the retest by `test-types.md` (close variants, neighbours), then `Closed (build, date, evidence)`; its case stays |
| Old bug still there | Same defect ID, add the build. Do not log it again |
| New failure | Look at the evidence: app bug, changed app or weak step. App bug: new defect with proof |
| `DESIGN` line | Open the overlay: real data instead of dummy text is fine, a wrong color, spacing or element is a UI bug. The percentage alone decides nothing |
| "an ad lies over this element" | Look: an ad over a button is a policy and ads finding (`ads-apps.md`), not a script problem |
| Blocked, skipped | Remove the cause, run just those: `run --only TC_X_01,TC_X_02`. Not run is never a pass |

**4. Update only the difference.** Sources: the change list, `SCREEN ... new / gone` lines of the device script, failed locators.
| Seen | Do |
|---|---|
| Addition (screen, field, flow) | Look at **that part only**. Add cases with the next free ID: positive, negative and edge; add their steps; run them |
| Label, locator or step changed, behaviour the same | Correct the case text and the step, run again |
| Feature removed | Title becomes `Obsolete (date): <old title>`, delete its steps or test. The ID is not reused; the case no longer counts |
| Behaviour or expected result changed | **Do not** change the expected result to match the app. Ask: intended or bug? Until answered it is a failure or "needs confirmation" |
| Design changed (the user says so, or a new frame) | Read only that frame again and replace its file in `docs/design/` |

When every changed screen is decided: `python scripts/device.py run --only <cases> --accept` saves it as the new normal. Never `--accept` before looking.
Never make a case pass by removing its check.

**5. Finish.** Update the coverage matrix (`coverage-matrix.md`) and the candidate register above. `node scripts/export-test-cases.js`, `node scripts/traceability.js`, new dated report with a "Since last run" part: fixed, still open,
reopened, new, cases added / changed / obsolete, not retested. Update `GUIDELINES.md` and `PLAN.md` (Android: the test plan in `docs/test-plans/`).

## When less or more is wanted
| The user says | Run |
|---|---|
| nothing special | The whole cycle above |
| "sirf nayi cheezein" | Steps 1 and 4 plus the cases of the touched modules (`focused-task.md`) |
| "sirf bugs retest" | Steps 1, 2 (bugs) and 3 |
| "Poori testing" again, or a redesign, new framework, new main flow | The cycle, plus one short exploratory session in the area with the most past bugs: old cases do not find new kinds of bugs. Say so in the report |

The report names what was therefore not tested.

## Speed, inside the same limits
Hand work and script work may run at the same time, never on the same device or account. One run per phone (more phones = one run each), the
configured Playwright workers on shared and live sites, no second suite against the same site at once.

## Candidate register: every claim has a build
Keep `candidates.md` in the app folder: id, first seen build, last checked build, state (candidate / confirmed / fixed / not reproduced / owner ruled), evidence file.
- A state from an earlier build is shown as "carried over", never as verified or fixed. "Verified" in a message or report names the build and the evidence file.
- After each new build, re-check every open candidate on that build before saying anything about it. Say how many were re-checked and how many were not.
- "Not reproduced" is not "fixed": say which conditions were tried. Owner rulings (not a bug, ignore) are written once and not asked again.
