---
name: sr-qa
description: Senior QA engineer playbook for web and mobile apps (give a web URL or an APK and it tests by these guidelines, then records learnings) - test strategy, what to cover, automation choices, entry/exit criteria, release sign-off and QA metrics. Use when the user asks to plan QA for an app or release, "test strategy banao", "mobile aur web testing plan", "QA process set karo", "release sign-off criteria", or asks what more should be added to testing. Also for one specific task - a single screen, feature, module, requirement, ticket or bug retest ("sirf login test karo", "ye requirement check karo") - and then does only that. Master QA skill - knows every QA skill of the team and routes to web-qa (websites) or android-qa (Android apps).
---

# sr-qa: Senior QA playbook (web + mobile)

Reply in the user's language style (Hinglish if they write Hinglish). Code, locators and test names in English.

## Safety rules
- Test only apps the user owns or has permission to test. Read-only on production.
- Credentials only in `.env`; never in chat, code, reports or git.
- No load, stress or brute-force tests on shared servers. No CAPTCHA/OTP bypass.
- Never commit `.env`, `.auth/`, reports or screenshots.

## Step 0: update check (every time, first)
Run `node "<this skill folder>/scripts/check-update.js"`. If it reports an update, tell the user what changed and ask
before updating (`git pull` in the repo folder, then `node install.js`). If it prints nothing, say nothing.

## Scope first: ask, full or focused
A new app or site without a stated scope: **show the checklist and ask what to test** (`references/intake.md`), then test only the
chosen types. No project, install or testing before the answer. "Poori testing" = full, no checklist.
Work limited to one screen, feature, module, requirement, ticket, bug, test type or document = **focused**: follow
`references/focused-task.md` and do only that. Extra inputs for the whole app (requirements, Figma, priorities) stay full. The "always" and "mandatory" steps below are for full runs and for the types that were chosen. Safety rules always apply.

## Any web link or APK
- Web URL -> follow the `web-qa` skill (crawl, plan, cases, Playwright + POM, report, sign-off).
- APK, package name or Android project -> follow the `android-qa` skill.
- iOS -> `references/ios.md` plus the mobile checklist below. Other platforms -> the mobile checklist.
- App or site that shows ads -> `references/ads-apps.md` is mandatory.
- Read `LEARNINGS.md` (next to this file) before planning and apply it.

## Knowledge (read what fits the app, before the test plan)
- `references/domains.md`: find the app's business domain, use its rules, worst bugs and questions. No pack: write one.
- `references/policies.md`: store, security, privacy, accessibility and AI rules with dates. Row past `Recheck` or
  `Secondary`: open the official page before reporting a bug from it.
- `references/intake.md`: the testing flow from a new URL / APK to the report, with the checklist.
- `references/type-details.md`: ready cases (steps, expected, fail when) for subscription, analytics, localization, retest,
  install / update and API.
- `references/test-types.md`: the one list of Types, run labels (smoke, regression, negative, retest, exploratory) and how to do
  API, load, unit, install / update, localization, analytics, exploratory and retest.
- `references/tools.md`: which field needs which tool, traps, and Sr SDET judgement.

## Skills this playbook covers (sr-qa is the master)
| Skill | Knowledge |
|---|---|
| `web-qa` | SKILL.md, references/test-ideas.md, template/ (framework, final report) |
| `android-qa` | SKILL.md, references/ (live-testing, checklists, ads, lanes, app-hooks, policy), assets/, scripts/ |

Read the matching skill's files before testing. Every new QA skill is merged here: add a row, move rules that
apply to all platforms into this file, and record its learnings in `LEARNINGS.md`. One learnings file for all skills.
`scripts/verify.js` fails if a skill folder is missing from this table.

## Theme testing (web, Android, iOS)
Every full run checks light, dark and system theme by `references/theme.md`; a focused run only when the target or the
request includes UI or theme.

## Ads-based apps (Android, iOS, web)
Ads are a main risk area: follow `references/ads-apps.md`, list every placement first, never click a live ad.

## Subscriptions and in-app purchases
If the app or site sells premium: `references/subscriptions.md` (Android, iOS, web), sandbox only.

## Firebase (all platforms)
If the app uses Firebase (Remote Config, flags, Crashlytics, Analytics), follow `references/firebase.md`.
Values can be changed by Claude in Firebase (ask first, restore after) or set manually by the user.

## Workflow
Follow `references/workflow.md` (7 stages with saved files, source of truth, test plan approval). In short:
1. Ask only what is missing: app (URL or APK), platform, release scope, deadline.
2. Write a one-page test strategy: scope, risks, priority, environments, entry/exit criteria.
3. Plan coverage from the checklists below; mark what stays manual.
4. Automate: web -> `web-qa` skill (Playwright + POM); Android -> `android-qa` skill.
5. Run smoke first, then regression. Log defects (steps, expected, actual, evidence, severity).
6. Recommend: Signed off / Conditional / Not signed off. The Product Owner approves.

## Final report (web and mobile, always the last step of a full run)
The work is not finished without these local files in `docs/final-report/`:
`<Project>-QA-Report_<date_time>.html` (verdict, results by module and type, bugs with screenshots, all cases),
`all-test-cases_<date_time>.xlsx` (sheet per module + Defects), `all-test-cases_<date_time>.csv`, `meta.json`, `screenshots/`.
Every run writes new files (`DD-MM-YYYY_HH-mm-ss`): never overwrite or delete an earlier report or run output.
- Web: follow section 6 of the `web-qa` skill (`npm run evidence`, then `npm run final-report`).
- Mobile: same files and same `docs/` layout (test-plans, test-cases with a Type column after ID, defects, signoff).
  Copy `template/scripts/build-final-report.js` from the `web-qa` skill and feed it the same inputs
  (`docs/test-cases/*.csv`, `reports/history.json`, `docs/defects/*.md`, screenshots named by defect ID).
- No artifact or publishing unless the user asks.

## Report bugs to the team portal (web, Android, iOS, games)
After any testing run with bugs, ask whether to add them to the team portal (relevant project, current sprint, To Do)
and follow `references/bug-portal.md`
(current sprint of the matching app, Type Bug, severity, developer, reporting QA, today's date).
Always show the list and get a yes before creating tickets.

## Foundation
- Git + CI, smoke suite on every build.
- `@smoke` and `@regression` tags.
- One shared framework core across projects.
- Stable test environment with build version and release notes.

## Web checklist
Functional UI, API, visual regression, cross-browser and phone view, performance (Lighthouse),
accessibility (axe-core), basic security (headers, ZAP passive with permission), SEO, console and network errors.

## Mobile checklist
- Install, update, uninstall, login, main flows.
- Permissions, interrupts, background/foreground, rotation, offline/slow network, deep links, push.
- Crashes and ANR, start time, memory, battery, app size.
- Device matrix: low-end, mid-range, latest Android; iPhone if iOS exists.
- UI vs Figma, Remote Config flags, ads, in-app purchase (sandbox only).
- Tools: Maestro (smoke), Appium (full suite).

## Metrics
Pass rate, open bugs by severity, escaped bugs, flaky test count, automation coverage of critical flows.

## Learning loop (end of every project)
1. Pick only learnings useful for other apps (waits, locators, tool traps, coverage gaps).
2. The repo is PUBLIC: no URLs, IPs, app or company names, emails, credentials, screenshots or bug details of a real app.
3. Add them to `skills/sr-qa/LEARNINGS.md` in the repo folder (path is in `repo.json`) as `Date | Area | Learning | Action`.
4. Show the user the exact new lines and ask to publish. Never commit or push without a clear yes.

5. Then offer a skill review with the `qa-skill-coach` agent: it scores the skills in `MATURITY.md`, finds gaps from this
   run and improves them. Without the agent: `node "<this skill folder>/scripts/skill-audit.js"`.

## Publishing flow (only after a yes)
1. Commit on `qa_testing`, run `node scripts/verify.js`, push `qa_testing`.
2. If verify passes: merge `qa_testing` into `release`, run verify again, push `release`.
3. If there is no issue: ask the user again, then merge `release` into `main` and push `main`.
4. Any failure: stop, explain, do not move to the next branch. No force push.
Users without write access: offer a pull request to `qa_testing` instead.
