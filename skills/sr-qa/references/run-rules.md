# Run rules (from real Android and web runs)

Generic rules for any run. They add to `workflow.md`; read them at Analysis and again before Validation.

## Earlier bug list
When the owner names an earlier bug report, re-verify every bug in it and give each one a status: **fixed**, **still present**, **not reproduced** (the
state that triggers it was not reached: this is not "fixed") or **not run** (device or build missing).

## Owner review before the developer report
Before the report for the developer, list every candidate bug and question to the owner, one line each, and ask for each: **bug**, **not a bug** or
**ask the developer**. Write the developer report only from those answers and keep "not a bug" items out of it (note them for the next run). Findings the owner adds by hand go in as reported.

## Documents that disagree
When two documents disagree, the one the owner names as required wins. List each conflict (C1, C2, ...) in the analysis. A document the owner calls
accidental, or one written by another tool, is kept as ideas only, and the analysis says so. Source code and project notes only help find screens,
flows and risks; they never give the expected result.

## Missing or different inputs
Never stop the run because a requirement, plan or design is missing or unusual. Use the exact input where it exists. Where it is missing, derive the
scope from the app itself, write each assumption in the plan, and finish the testing. A missing input lowers what can be called "passed" ("observed"
instead), never whether the area is tested. Ask only when genuinely unsure whether something is intended, all questions in one batch, and keep testing meanwhile.

## Devices
- At the start record on every device: lock state, notification permission, font scale, display size, date and time zone, rotation, Wi-Fi and airplane state, night mode, language.
  Restore every setting a test changed and check it at the end.
- Use every connected device. Features with several users (friends, sharing, groups) are tested with one account per phone; record each phone's role.
- Date travel without a Settings screen: `adb shell settings put global auto_time 0`, then `adb shell cmd alarm set-time <epoch_ms>`; restore with `auto_time 1` and `auto_time_zone 1`.
  List the cases that need it in the plan: they change the app's data, and restoring automatic time is the last step.
- Keep a "Reproduced n of n" column in the results from the first run, so Validation only classifies.

## Requests in the middle of a run
A new build or a changed scope that arrives mid-run is decided by a rule written in the plan (for example "a new build is installed only between loops"),
and the decision is recorded in the analysis.
