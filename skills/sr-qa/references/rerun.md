# Re-run: the app was tested before (start from the project memory, test fast)

Use this when a QA project for the same app or site already exists (look for its folder before creating one; never run
`init-project` / `init-android` over it). It replaces the first-time crawl and full exploration. The safety rules and
the asked scope still apply.

## 1. Load the memory (read, do not rebuild)
The project's `CLAUDE.md`, `PLAN.md`, `GUIDELINES.md`, site map (`docs/analysis/`), test cases, page objects or flows,
`docs/defects/`, the last final report and `reports/history.json`. Say in one line what is reused: "N cases, M open bugs,
last run on <date>".

Memory can be old. Trust it for where to look, not for what passes: every result in the new report comes from this run.

## 2. Let the user choose (one question; skip it if the request already says)
| Choice | What runs |
|---|---|
| New additions only | What was added or changed since the last run, and what it directly touches. A **focused** run (`focused-task.md`) |
| New additions + regression (suggest this) | The same, plus the smoke suite and a retest of open bugs |
| Full again | Every case and every chosen type |

Choose the regression cases by the impact check of `workflow.md`. Tests wear out: vary the data, and in the area with the most past bugs add one
short exploratory session (not with "New additions only").

Name what you know is new (build notes, ticket, new pages or screens). If you cannot tell, ask, or compare after a
quick look. The report says which choice was taken and what was therefore not tested.

## 3. Start at once, in parallel
- The suites below follow the choice: with "New additions only" run just the cases of the touched modules.

- Web: copy `test-data/site-map.json` and `docs/analysis/site-map.md` with the date in the name, then start
  `npm run test:smoke` (or the existing suite) in the background.
- Android: check the version (`preflight.py`, `apk-audit`), then start the existing smoke flows.
- While they run: retest the open bugs and explore only what changed (new build notes, new or missing pages and screens
  from a new crawl after the suite ends, failed cases).

Parallel means different work at the same time, inside the same limits: keep the configured Playwright workers on
shared and live sites (no second crawl or suite against the same site at once), one run per Android device (more devices
= one run each), one test account per parallel flow so they do not disturb each other.

## 4. Update the cases while testing (in parallel)
A new addition is tested and written down at the same time: add its cases and automation as soon as it is understood,
while the existing suite runs in the background. Do not leave the updating for the end.

| Seen at runtime | Do |
|---|---|
| New page, screen, field or flow | Add cases with the next free ID, then run them |
| Locator, label, wait or step changed, behaviour the same | Fix the page object or step and the case text, run again |
| Feature removed | Mark the case "Obsolete" with the date; do not delete it or reuse the ID |
| Behaviour or expected result changed | **Do not** change the expected result to match the app. Ask: intended change or bug? Until answered, report it as a failure or "needs confirmation" |
| Test fails | Look at the evidence first: app bug, changed app or weak test. Never make a case pass by removing its check |
| Old bug gone | Retest by `test-types.md`, then status `Closed (build, date, evidence)`; its case stays in regression |
| Old bug still there | Keep the same defect ID; do not log it again |

## 5. Finish
New dated reports (older ones stay). Run the traceability check again (new requirements need cases). Add a "Since last run" part: new, fixed, still open, cases added / updated /
obsolete, and what was not re-tested. Update `GUIDELINES.md` and `PLAN.md` so the next run starts from here.
