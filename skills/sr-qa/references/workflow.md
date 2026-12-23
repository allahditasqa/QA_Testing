# Run workflow (7 stages)

Each stage saves a file in `docs/runs/<date>_<build>/`, so a teammate can review or continue the run.

| Stage | Done when | Saved as |
|---|---|---|
| 1. Analysis | Inputs read, open questions answered | `01-analysis.md` |
| 2. Test plan | QA approves scope, exclusions, entry / exit criteria. Do not start testing without the OK (choosing from the checklist of `intake.md` counts as the OK) | `02-test-plan.md` |
| 3. Test design | Every in-scope requirement has a case | `03-test-cases.md` |
| 4. Execution | Every planned case has a result and evidence; unrun cases listed with the reason | `04-results.md` |
| 5. Validation | Every failure is sorted: app bug, test problem or environment problem. Only app bugs are reported | `05-validation.md` |
| 6. Report | Results, bugs, untested areas and a recommended verdict | `06-report.md` |
| 7. Retro | Learnings and skill fixes recorded | `07-retro.md` |

## Inputs and source of truth
Ask for: requirements (functional, UI), Ads Plan (full ads test), Premium Plan (if the app sells premium),
designs, test and release build, premium test account and registered test devices, what changed in this build.
- Expected results come only from documents that say what the app should do. Code and AI-written project files say
  what it does: use them to find screens and risks, never as the expected result.
- Without requirements a result is **Observed**, not Passed.
- When inputs disagree, raise a question; do not resolve it yourself.
- Release builds often hide the logs ads testing needs: ask for a test build too.

## Rules
- Trace every result: requirement, test case, result, bug.
- Smoke and regression are run levels (tags), not separate skills; either applies to any area.
- An area that is not tested is named in the report, for example "Ads: not tested".
- Keep `known-bugs.md` and the approved regression cases and flows; reuse them on each build, chosen from the change list.
- Every reported bug must reproduce. A person signs off.
