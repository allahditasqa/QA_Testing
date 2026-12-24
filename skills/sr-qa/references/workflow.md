# Run workflow (7 stages)

The test process of every full run (planning, analysis, design, implementation, execution, completion, with monitoring and control all the
time). Who does what: `team-roles.md`. Words: `qa-foundations.md`.

Each stage saves a file in `docs/runs/<date>_<build>/`, so a teammate can review or continue the run. A project that already has a place
for it (`docs/test-plans/`, `docs/test-cases/`, `docs/defects/`, `docs/signoff/`, `docs/final-report/`) keeps it there: then the stage file
holds only a link and the decisions. Never write the same content twice.

| Stage | Start when (entry) | Do | Done when (exit) | Saved as |
|---|---|---|---|---|
| 1. Analysis | URL / build opens, permission clear | Product brief and critical journeys (`product-quality.md`), requirement review = static testing (`qa-foundations.md`), domain, policies | Inputs read; open questions answered or written as "Assumed" | `01-analysis.md` |
| 2. Test plan | Scope known | Product risks with scores, scope and exclusions, types and levels, approach, environments, data, criteria, estimate | QA approves scope, exclusions, entry / exit criteria. Do not start testing without the OK (choosing from the checklist of `intake.md` counts as the OK) | `02-test-plan.md` |
| 3. Test design | Plan approved | Techniques by risk, cases, data, automation choice (`test-design.md`) | Every in-scope requirement and critical journey has a case; the 5 minute review is done | `03-test-cases.md` |
| 4. Execution | Environment, data and accounts ready; **smoke passed** | High risk first; confirmation tests, regression; in a "Poori testing" run also one exploratory session in the riskiest area | Every planned case has a result and evidence; unrun cases listed with the reason | `04-results.md` |
| 5. Validation | Results complete | Reproduce and sort each failure, triage (`defects-metrics.md`) | Every failure is sorted: app bug, test problem or environment problem. Only app bugs are reported | `05-validation.md` |
| 6. Report | Defects confirmed | Completion report: journeys, results, defects with user impact, untested areas, residual risk | Recommended verdict given to the product owner | `06-report.md` |
| 7. Retro | Verdict given | What was missed and why, root causes, data cleaned up, accounts and settings restored, cases kept for regression, coverage matrix and candidate register updated (`coverage-matrix.md`, `rerun.md`) | Learnings and skill fixes recorded | `07-retro.md` |

## Inputs and source of truth
Ask for: requirements (functional, UI), Ads Plan (full ads test), Premium Plan (if the app sells premium),
designs, test and release build, premium test account and registered test devices, what changed in this build.
- Expected results come only from documents that say what the app should do. Code and AI-written project files say
  what it does: use them to find screens and risks, never as the expected result.
- Without requirements a result is **Observed**, not Passed. General rules that need no document (no crash, no data loss, no broken link,
  a policy row, a platform rule) can pass or fail.
- When inputs disagree, raise a question; do not resolve it yourself.
- Release builds often hide the logs ads testing needs: ask for a test build too.

## Default criteria (a project may set stricter ones in its plan)
**Entry to execution:** build number known, smoke passed, cases reviewed, test data and accounts ready, known bugs listed.
**Suspend** (stop and tell the user): build unusable, environment down, a data leak or wrong charge, or most cases blocked by one defect.
**Resume:** new build or fixed environment, smoke passed again.
**Exit (Signed off):** all High cases passed; pass rate 95% or more of the executed cases; no open Critical or High defect; every in-scope
requirement covered by confirmed, completely run cases (positive, negative and edge for High risk); no case skipped; critical journeys work.
**Conditional:** only small gaps, each named, and the owner accepts the risk: skipped Medium or Low cases with the reason, open observations, no or
unconfirmed requirements. **Not signed off:** an open Critical or High defect, or a High case that failed **or was not run**.
Time is over but criteria are not met: report that honestly. Going live is then the owner's risk decision, not a QA pass.

## Monitoring and control (during the run)
After each module or lane, one line to the user: done / planned, failed, new Critical or High defects, blocked, next. Then steer:
| Seen | Do |
|---|---|
| Many defects in one area | Go deeper there, take time from Low risk areas, say so |
| Blocked more than 15 minutes | Do the next independent part, name the blocker and who can remove it |
| Scope or build changed | Update the plan line, do an impact check, run smoke again |
| Behind plan | Drop Low risk cases first, never evidence; list what was dropped |

## Interrupted? Go on where it stopped, never from the start
Phone unplugged, network lost, screen locked, computer or session ended, usage limit: what is judged stays judged.
| Work | What keeps the place | How it goes on |
|---|---|---|
| Android, scripted | Every result is saved at once in `reports/cycle_<date_time>/results.json` | Phone, network, lock: the script waits up to 10 minutes and repeats only the case that was cut. Stopped: give the same `device.py run` command again |
| Web, scripted | `reports/run-progress_<id>.jsonl` | Site or internet gone: the runner waits up to 10 minutes and repeats only the cases that failed then. Stopped: give the same `npm run test:regression` (or `test:smoke`, `test:bugs`) command again within 24 hours |
| By hand, exploring, writing cases | `reports/progress.md`: one line after each case or screen, last line `NEXT: <case or screen, state, account>`. Results at once with `record.js`, bugs at once in the log | Read the last line, bring the product to that state, go on |

- **A new session starts with this check:** an unfinished cycle, a progress file or a `NEXT:` line of the same build? Say "N of M done, going on with X" and go on. Do
  not ask and do not start again, except when the user says so (`--fresh`).
- The case that was cut starts again from its first step: half a case proves nothing. Undo what its first half left behind.
- A failure while the phone, network or site was gone is not a bug and not a pass. Losing the connection is a **test** only when the case says so (`offline`).
- New build in between: old results do not count, start the cycle of that build.
- The report names an interruption only if something stayed untested.

## Fit the process to the job
| Job | Process |
|---|---|
| Full run, first release | All 7 stages |
| Sprint feature | Stages 1 to 6 for the feature, regression by impact; acceptance criteria are the exit criteria |
| Hotfix | Confirmation test, neighbours, smoke, rollback check; report in a few lines |
| Tested before | `rerun.md`: run the written cases, retest open bugs, update only the difference |
| One small task | `focused-task.md`: none of these files |

**Impact check for regression:** what changed -> which screens, APIs and data use it -> cases of those + smoke + open bugs. Shared parts (login, payment,
navigation, SDK or framework update, database migration) mean the full regression.

## Estimate
Cases x platforms x data sets, plus analysis, retest and report. Give best, likely and worst: `(best + 4 x likely + worst) / 6`, with the
assumptions. Prefer the numbers of earlier runs of the same project over a feeling.

## Rules
- Trace every result: requirement, test case, result, bug. Web: `docs/requirements.md` + `npm run trace`; Android: `node scripts/traceability.js`.
- Smoke and regression are run levels (tags), not separate skills; either applies to any area.
- An area that is not tested is named in the report, for example "Ads: not tested".
- Keep `known-bugs.md` and the approved regression cases and flows; reuse them on each build, chosen from the change list.
- Every reported bug must reproduce (or say how often it does). A person signs off.
- **Protected minimum slices.** Every plan keeps a small slice for offline and for localization that only the owner can drop, in chat: for offline, at least cold start, one main flow, and the return of the connection; for localization, at least three languages (one of them right-to-left when the app offers one) with date and time format. A dropped slice is written in the coverage matrix as "skipped by owner". When time is short, drop Low risk cases first, not these.
- **Account state in every result.** Each result line says guest or signed in (and which role). Behaviour often differs (start screen, social features, log out).
- **Retest claims.** Follow the candidate register in `rerun.md`: a claim names its build and evidence.
