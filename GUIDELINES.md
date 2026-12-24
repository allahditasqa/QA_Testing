# QA Guidelines (all web and mobile projects)

Folder-level guidelines. Each project also has its own `GUIDELINES.md` for app-specific learnings.
The reusable version of these rules is the global skill `sr-qa` (`~/.claude/skills/sr-qa/SKILL.md`).

## Foundation (do first)
1. Git + CI: every project in version control, smoke suite runs on every new build.
2. Tags: `@smoke` (10-15 min, "is this build testable?") and `@regression` (before release).
3. One shared framework (reporters, scripts, templates) instead of a copy per project.
4. Stable test environment: fixed URL, HTTPS, build version and release notes from developers.

## Web
| Area | Tool |
| --- | --- |
| Functional UI | Playwright + Page Object Model |
| API testing | Playwright `request` |
| Visual regression | Playwright screenshots |
| Cross-browser and phone view | Playwright projects |
| Performance | Lighthouse |
| Accessibility | axe-core |
| Basic security (only with permission) | OWASP ZAP passive scan |

## Mobile
- Automation: Maestro for smoke flows, Appium for full suites.
- Functional: install, update, uninstall, login, main flows.
- Mobile-only: permissions, call/notification interrupts, background/foreground, rotation, offline and slow network, deep links, push.
- Stability and performance: crashes and ANR (Crashlytics), start time, memory, battery, APK size.
- Device matrix: low-end, mid-range and latest Android; one iPhone if there is an iOS app.
- Business: UI vs Figma, Remote Config flags, ads, in-app purchase (sandbox only).

## Sr QA process
Details are in `skills/sr-qa/references/` (file names in brackets).
- Product first: main user, goal, critical journeys, what must never go wrong (`product-quality.md`).
- Requirement review before testing: clear, complete, testable (`qa-foundations.md`).
- One-page test strategy per release, risk = likelihood x impact (`workflow.md`).
- Cases by technique: partitions, boundaries, decision table, state transition, pairwise, CRUD, scenario, exploratory (`test-design.md`).
- Positive, negative and edge cases for every feature, with exact steps that a script or another person can repeat (`test-design.md`).
- Second cycle: run the saved cases on the new build, retest open bugs, update only additions and changes (`rerun.md`).
- Interrupted testing goes on where it stopped; only the case that was cut runs again (`workflow.md`).
- Traceability: requirement -> case -> result -> bug (`npm run trace`).
- Entry and exit criteria (example: no sign-off while a High defect is open).
- Bugs tracked with severity (QA), priority (product owner) and retest status; "Fixed" is open until retested (`defects-metrics.md`).
- Metrics: critical journeys passed, requirement coverage, pass rate, bugs by severity, escaped bugs, flaky tests.
- Short exploratory testing charters besides automation.
- Final approval belongs to the Product Owner; QA recommends.
