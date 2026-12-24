# QA_Testing

A QA team for Claude Code. Give it a website link or an Android app (APK): it plans, writes test cases, runs them, logs bugs with proof and
makes the report. You choose the scope and approve; it does the work.

**New here?** [Install](#1-install) -> [Your first test](#2-your-first-test) -> [What to type](#3-what-to-type).
Everything else is for later.

## 1. Install
You need:

| For | Tools |
|---|---|
| Everyone | [Claude Code](https://claude.com/claude-code), Git, Node.js (current LTS) |
| Android apps | Android SDK platform-tools (`adb`) and build-tools, Python 3 with `pillow` (`python -m pip install pillow`), a phone with USB debugging or an emulator |

Run once, in any folder:
```
git clone https://github.com/allahditasqa/QA_Testing
cd QA_Testing
node install.js
```
Open a **new** Claude Code session and type `/`. You should see `sr-qa`, `web-qa` and `android-qa`.
The installer keeps a copy of older versions in `~/.claude/skills-backup`.

## 2. Your first test
1. Open Claude Code in the folder where your QA projects should live.
2. Type `/sr-qa https://your-site.example` or `/sr-qa C:\builds\app.apk`.
3. You get a checklist of test types. Answer with numbers (`1,2,5`), `recommended` or `poori testing` (everything).
4. Say what must not be touched and what must never go wrong. Put a test account in the project's `.env` file, not in the chat.
5. The tests run. You are asked before anything risky (uninstall, clearing data, live settings, creating tickets).
6. Read the report in `<project>/docs/final-report/`. It recommends; the product owner decides about the release.

## 3. What to type
Any language works. Not sure which skill? Use `/sr-qa`, it chooses.

| You want | Type |
|---|---|
| Test a whole website | `/web-qa https://your-site.example poori testing` |
| Test a whole Android app | `/android-qa app.apk poori testing` |
| Only one screen or feature | `sirf login screen test karo` |
| Check requirements before development | `ye requirements review karo` |
| Test cases only, no run | `is feature ke test cases design karo` |
| **New build of an app tested before** | `naya build aya hai, second cycle chalao` |
| Go on after an interruption | `testing wahin se continue karo` |
| Check fixed bugs | `open bugs retest karo` |
| Compare with the design | `Figma se UI match karo` + link to the frame |
| Ads, subscription, Remote Config | `ads test karo`, `subscription check karo`, `flag on/off check karo` |
| Release decision | `release sign-off ki recommendation do` |
| Improve these skills after a project | `QA skills ka review karo` |

## 4. First cycle and next cycles
The first cycle costs time, the next ones should not: everything that was learned stays in the project folder.

| | First cycle | Second cycle and later |
|---|---|---|
| App | Explored screen by screen | Not explored again |
| Test cases | Written, with exact steps: positive, negative and edge | The same cases run again; only additions and changes are updated |
| Android | Steps saved in `device/*.steps` | `python scripts/device.py build`, then `python scripts/device.py run` |
| Web | Playwright tests saved in `tests/` | `npm run test:bugs`, then `npm run test:regression` |
| Bugs | Logged with proof | Open bugs are retested first, then closed or reopened |
| Design | Frames saved in `docs/design/` | Compared with the saved frames; Figma is read again only for changed frames |

Results of an old Android build never count for the new one. Details: [rerun.md](skills/sr-qa/references/rerun.md).

**Interrupted?** Phone unplugged, internet gone, computer or session closed: testing goes on where it stopped, not from the start. The scripts wait up to
10 minutes by themselves. After that, or in a new session, type `testing wahin se continue karo`, or give the same command again.

## 5. Where things are in a project
| Folder | What is inside |
|---|---|
| `docs/product-brief.md`, `docs/requirements.md` | Main user, critical journeys; requirements with their test cases |
| `docs/test-plans/` | Scope, risks, techniques |
| `docs/test-cases/` | Cases (`.md` is edited, `.csv` is generated) |
| `docs/defects/` | Bugs with severity, status and proof |
| `docs/design/` | Saved design frames |
| `device/` (Android), `tests/` and `pages/` (web) | The automated steps |
| `docs/final-report/` | Report for the team: HTML, Excel, CSV |
| `reports/` | Raw results of every run, with date and time |

## 6. Team roles
Skills **test products**. Agents **improve the skills**. People **decide**.

| Skill | Role | Does | Does not | Start it with |
|---|---|---|---|---|
| `sr-qa` | QA lead | Scope, requirement review, risks, strategy, bug triage, report, recommendation; chooses the right skill | Platform automation, the release decision | `/sr-qa` |
| `web-qa` | Web SDET | Explores the site, designs cases, Playwright tests, API, ads and health checks, bugs with proof | Mobile apps, load on shared servers | `/web-qa <URL>` |
| `android-qa` | Android QA engineer | Tests on a real phone: functions, UI, permissions, ads, sandbox purchases, performance, Play policy | Live ad clicks, real purchases | `/android-qa <APK or package>` |

| Agent | Role | Does | Does not |
|---|---|---|---|
| `qa-skill-coach` | Process improvement lead | Scores the skills after a project, finds gaps, improves them; leads the three below | Test apps, commit |
| `qa-evidence-reviewer` | Test auditor | Reads finished runs and finds what was missed and why | Change files, run tests |
| `qa-policy-watcher` | Compliance researcher | Checks store, security, privacy and testing standards on the official pages | Give legal advice |
| `qa-skill-verifier` | Independent reviewer | Checks a change to the skills before it is published: PASS or BLOCK | Fix what it finds |

| Person | Decides |
|---|---|
| Product owner | Scope, meaning of a requirement, bug priority, accepted risk, **release** |
| QA lead / tester (you) | The plan, every "ask first" step, tickets, publishing |
| Developer | Cause and fix of a bug, unit tests |

Full job descriptions, who does what per stage, and handover: [team-roles.md](skills/sr-qa/references/team-roles.md).

## 7. How it tests
Product brief -> requirement review -> risk score -> cases by technique -> smoke, High risk, regression -> bug triage -> report -> decision of
the product owner.

- **Every High risk requirement** needs a positive, a negative and an edge case. `node scripts/traceability.js` fails if one is missing.
- **Test types:** functional, UI, usability, content, accessibility, localization, compatibility, performance, stability, security, permission,
  policy, install / update, ads, subscription, analytics, API; load, unit and SEO on request.
- **A bug marked "Fixed" stays open** until it is retested on the new build.
- **What was not tested is always named** in the report.

More: [workflow](skills/sr-qa/references/workflow.md), [test techniques](skills/sr-qa/references/test-design.md),
[bugs and metrics](skills/sr-qa/references/defects-metrics.md), [QA guidelines](GUIDELINES.md).

## 8. Safety rules
- Test only apps you own or have permission to test.
- Never click a live ad, never make a real purchase. The device script avoids the ads it recognises; use a build with test ads.
- No passwords or keys in chat, code, reports or Git. This repository is public: no app, company or person names either.
- Load tests only on your own test server with written permission.

## 9. Problems
| You see | Do |
|---|---|
| `/sr-qa` is not in the list | Run `node install.js` again, open a new session |
| `adb` shows no device, or "unauthorized" | USB debugging on, accept the question on the phone, `adb devices` |
| Black screenshots, "phone is locked" | Unlock the phone and keep the screen on |
| "WAIT the phone is not connected" | Plug it in (or unlock it, or bring the network back): the run goes on by itself |
| Two phones are connected | Put the serial from `adb devices` in `run.json`, `device_serial` |
| "the phone has build ..., run.json says ..." | A new build is installed: `python scripts/device.py build` |
| Website answers 403 or 429 | Wait 10 minutes, crawl slower (`npm run crawl -- --delay 8000`) or ask the owner to allow your IP |
| An older project misses a script | In PowerShell or Git Bash. Web: `node "$HOME/.claude/skills/web-qa/scripts/init-project.js" --update "<project>"`. Android: `node "$HOME/.claude/skills/android-qa/scripts/init-android.js" --update "<project>"`. Cases, bugs and settings stay. Web: then `npm install` if it asks for it |
| "an ad lies over this element" | The script does not tap there. Check the screen: an ad over a button is a finding |
| "NOT RESTORED on the phone" | Set Wi-Fi, mobile data or rotation by hand, or connect the phone and run any `device.py` command |

## 10. Update
`sr-qa` tells you when a new version exists. Then, in the `QA_Testing` folder:
```
git checkout main
git pull
node install.js
```

## 11. Change the skills (maintainers)
Branches: `qa_testing` -> `development` -> `release` -> `main`. Work starts on `qa_testing`, no branch is skipped, users install from `main`.
1. Edit in this repository, not in `~/.claude`.
2. `node scripts/verify.js` must say OK before each push (syntax, private data, job descriptions).
3. Let `qa-skill-verifier` check the change before it goes to `release`.

No write access? Open a pull request to `qa_testing`. Scores and history of the skills: [MATURITY.md](skills/sr-qa/MATURITY.md).
