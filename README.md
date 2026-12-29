# QA Testing Skills and Agents

A QA team for Claude Code. Give it a website link, an Android app (APK) or a mobile game: it plans, writes test cases, runs them, logs bugs with proof and
makes the report. You choose the scope and approve; it does the work.

**New here?** [Install](#1-install) -> [Your first test](#2-your-first-test) -> [What to type](#3-what-to-type).
Everything else is for later.

## 1. Install
You need:

| For | Tools |
|---|---|
| Everyone | [Claude Code](https://claude.com/claude-code), Git, Node.js (current LTS) |
| Android apps and games | Android SDK platform-tools (`adb`) and build-tools, Python 3 with `pillow` (`python -m pip install pillow`), a phone with USB debugging or an emulator |

Run once, in any folder:
```
git clone https://github.com/allahditasqa/QA_Testing
cd QA_Testing
node install.js
```
Open a **new** Claude Code session and type `/`. You should see `sr-qa`, `web-qa`, `android-qa` and `game-qa`.
The installer keeps a copy of older versions in `~/.claude/skills-backup`.

This installs the **stable** version of all skills and agents. There is also a beta:

| Version | Branch | For whom |
|---|---|---|
| **Stable** | `main` | Everyone, daily work |
| **Beta** | `release` | Those who want new features early and report problems. It can still have bugs |

`development` is work in progress, not a version to install.

### Install the beta (skills and agents)
**First time on this computer:**
```
git clone -b release https://github.com/allahditasqa/QA_Testing
cd QA_Testing
node install.js
```
**You already have the `QA_Testing` folder:** run this in it:
```
git fetch
git checkout release
git pull
node install.js
```
- The last line must say `Version: BETA (branch release)`. Then open a **new** Claude Code session.
- You get the beta of the skills (`sr-qa`, `web-qa`, `android-qa`, `game-qa`) and of the agents (`qa-skill-coach`, `qa-evidence-reviewer`, `qa-policy-watcher`,
  `qa-skill-verifier`). It replaces the stable version: only one of them is installed at a time.
- `sr-qa` tells you when a new beta is out.
- Found a problem? Open an [issue](https://github.com/allahditasqa/QA_Testing/issues) with "Beta" in the title: what you typed, what happened, what
  you expected. The repository is public: no app names, links, passwords or screenshots of a real project.

**Back to stable**, in the same folder:
```
git checkout main
git pull
node install.js
```
Files that exist only in the beta stay in `~/.claude`; the installer does not delete anything.

## 2. Your first test
1. Open Claude Code in the folder where your QA projects should live.
2. Type `/sr-qa https://your-site.example` or `/sr-qa C:\builds\app.apk`.
3. You get a checklist of test types. Answer with numbers (`1,2,5`), `recommended` or `poori testing` (everything).
4. Say what must not be touched and what must never go wrong. Put a test account in the project's `.env` file, not in the chat.
5. The tests run. You are asked before anything risky (uninstall, clearing data, live settings, creating tickets).
   Live websites are only read. If the main job of the site needs a form, an upload or a payment, you are asked for a test server; without it
   that journey is reported as "Not tested".
6. Read the report in `<project>/docs/final-report/`. It recommends; the product owner decides about the release.

## 3. What to type
Any language works. Not sure which skill? Use `/sr-qa`, it chooses.

| You want | Type |
|---|---|
| Test a whole website | `/web-qa https://your-site.example poori testing` |
| Test a whole Android app | `/android-qa app.apk poori testing` |
| Test a mobile game | `/game-qa game.apk poori testing` |
| One part of a game | `level 5 test karo`, `game economy check karo`, `loot box odds check karo`, `game ka FPS check karo` |
| Playtest with real players | `playtest plan banao` |
| Only one screen or feature | `sirf login screen test karo` |
| Check requirements before development | `ye requirements review karo` |
| Test cases only, no run | `is feature ke test cases design karo` |
| **New build of an app tested before** | `naya build aya hai, second cycle chalao` |
| Go on after an interruption | `testing wahin se continue karo` |
| Check fixed bugs | `open bugs retest karo` |
| Accessibility or speed of a website | `accessibility check karo`, `site ki speed check karo` |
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

### Interrupted? It goes on where it stopped
Phone unplugged, screen locked, internet or website gone, computer or session closed: finished cases stay finished. Only the case that was cut runs again.

| What happened | What to do |
|---|---|
| Phone, internet or website is back within 10 minutes | Nothing, the run waits and goes on by itself |
| The run stopped, or the computer or session was closed | Give the same command again, or type `testing wahin se continue karo` in a new session. Web: within 24 hours, later it starts again |
| You want to start again from the first case | Android: add `--fresh`. Web: `npm run test:regression -- --fresh` |
| A new build came in between | Android: `python scripts/device.py build`, old results do not count. Web cannot see a new version: use `--fresh` |

Testing by hand keeps its place in `reports/progress.md` (last line `NEXT: ...`). On the web only `npm run test:regression`, `test:smoke` and
`test:bugs` can continue; the short ready checks (`test:a11y`, `test:ads` and so on) and `npx playwright test` start again.

### Commands in a project
Claude runs these for you. You can run them too, in the project folder.

| Web | Does |
|---|---|
| `npm run test:regression`, `test:smoke`, `test:bugs` | All cases, only High priority, only cases of open bugs |
| `npm run test:site-health`, `test:ads`, `test:api` | Ready checks: broken pages and links, ads, API (read-only) |
| `npm run test:a11y` | Accessibility: axe-core (WCAG 2.2 AA), keyboard focus, 200% zoom |
| `npm run perf` | Speed with Lighthouse, result in `docs/analysis/lighthouse.md`. Lab numbers, not real users |
| `npm run trace`, `npm run signoff -- <module>` | Requirements without a case or result; sign-off draft of a module |
| `npm run final-report`, `npm run reports` | Report for the team; history of all runs |

| Android | Does |
|---|---|
| `python scripts/preflight.py` | Checks phone, app and settings before the start |
| `python scripts/device.py build` | Saves the installed build as the build under test |
| `python scripts/device.py check` | Checks the written steps, no phone needed |
| `python scripts/device.py run` | Runs all cases: open bugs first, then High, Medium, Low. `--bugs`: only open bugs. `--only TC_FUNC_01`: only these |
| `python scripts/device.py run --accept` | Screens changed on purpose: saves them as the new normal |
| `node scripts/traceability.js`, `node scripts/build-final-report.js` | Requirements without a case or result; report for the team |

| Game (also all Android commands) | Does |
|---|---|
| `node scripts/game-info.js game.apk` | Engine, processors, size, and how the game can be automated |
| `node scripts/game-perf.js <package> 15` | While you play: FPS, slow sessions, memory, heat, crashes |
| `node scripts/economy-check.js ledger docs/economy/ledger.csv` | Coins: wrong sums, double rewards, negative balance |
| `node scripts/economy-check.js odds docs/economy/odds.csv` | Do the drops fit the published loot box odds? |
| `python scripts/device.py picture play_button 35,80,65,90` | Saves a piece of the screen, then `see pic:play_button` and `tap pic:play_button` work in the steps |

## 5. Where things are in a project
| Folder | What is inside |
|---|---|
| `docs/product-brief.md`, `docs/requirements.md` | Main user, critical journeys; requirements with their test cases |
| `docs/test-plans/` | Scope, risks, techniques |
| `docs/test-cases/` | Cases (`.md` is edited, `.csv` is generated) |
| `docs/defects/` | Bugs with severity, status and proof |
| `docs/design/` | Saved design frames |
| `docs/game-brief.md`, `docs/economy/` (game) | Core loop, currencies, levels played; odds and ledger tables |
| `docs/analysis/` (web) | Site map, notes, Lighthouse result |
| `docs/signoff/` (web) | Sign-off per module |
| `device/` (Android), `tests/` and `pages/` (web) | The automated steps |
| `docs/final-report/` | Report for the team: HTML, Excel, CSV |
| `reports/` | Raw results of every run, with date and time; the place where an interrupted run goes on |

## 6. Team roles
Skills **test products**. Agents **improve the skills**. People **decide**.

| Skill | Role | Does | Does not | Start it with |
|---|---|---|---|---|
| `sr-qa` | QA lead | Scope, requirement review, risks, strategy, bug triage, report, recommendation; chooses the right skill | Platform automation, the release decision | `/sr-qa` |
| `web-qa` | Web SDET | Explores the site, designs cases, Playwright tests; API, ads, accessibility, speed and health checks; bugs with proof | Mobile apps, load on shared servers | `/web-qa <URL>` |
| `android-qa` | Android QA engineer | Tests on a real phone: functions, UI, permissions, ads, sandbox purchases, performance, Play policy | Live ad clicks, real purchases | `/android-qa <APK or package>` |
| `game-qa` | Sr game tester | Core loop, levels, save, economy, loot odds, live events, multiplayer, FPS, heat, audio, game store rules, playtest plan; for every genre. Uses `android-qa` for the phone | Judge fun or balance, cheat or play with real people without your yes | `/game-qa <APK or package>` |

Each platform skill has specialists inside it, read when their area is in scope: `android-qa` has `functional`, `ui`, `ads`, `image-inputs` and `pentest`; `web-qa` has `image-inputs` and `pentest`. Image-input checks are **short** for an existing, unchanged feature and **complete** for a new or changed one. The skill's own `SKILL.md` has the table of when each is called.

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
  policy, install / update, ads, subscription, analytics, API; for games gameplay, economy, multiplayer, audio; load, unit and SEO on request.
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
| "WAIT site or internet not reachable" | Bring the network or VPN back: the run goes on by itself |
| "STOP ..." | Fix what the line names, then give the same command again |
| "lighthouse is not installed" | `npm install` in the project folder |
| Two phones are connected | Put the serial from `adb devices` in `run.json`, `device_serial` |
| "the phone has build ..., run.json says ..." | A new build is installed: `python scripts/device.py build` |
| Website answers 403 or 429 | Wait 10 minutes, crawl slower (`npm run crawl -- --delay 8000`) or ask the owner to allow your IP |
| Game: "taps on a place or picture need ads_in_build" | Write `"test"` or `"none"` in `run.json`, only if it is true. With live ads the game is tapped by hand |
| An older project misses a script | In PowerShell or Git Bash. Web: `node "$HOME/.claude/skills/web-qa/scripts/init-project.js" --update "<project>"`. Android: `node "$HOME/.claude/skills/android-qa/scripts/init-android.js" --update "<project>"`. Game: `node "$HOME/.claude/skills/game-qa/scripts/init-game.js" --update "<project>"`. Cases, bugs and settings stay. Web: then `npm install` if it asks for it |
| "an ad lies over this element" | The script does not tap there. Check the screen: an ad over a button is a finding |
| "NOT RESTORED on the phone" | Set Wi-Fi, mobile data or rotation by hand, or connect the phone and run any `device.py` command |

## 10. Update
`sr-qa` tells you when a new version exists: beta users hear about new betas, all others about new stable versions. Run the commands of your
version in the `QA_Testing` folder. They update the skills and the agents.

**Stable** (`main`):
```
git checkout main
git pull
node install.js
```

**Beta** (`release`), to update it or to change from stable to beta:
```
git fetch
git checkout release
git pull
node install.js
```
The last line of the installer shows the version: `Version: BETA (branch release)` or `Version: branch main, updates from main`. Then open a **new**
Claude Code session. No `QA_Testing` folder yet? See [Install](#1-install).

Projects you already have keep their old scripts: update each one once (table above, "An older project misses a script").

## 11. Change the skills (maintainers)
Flow: `development` -> `release` -> `main`. No branch is skipped. `release` is the beta version, `main` the stable one.

| Branch | Who writes and merges | Code comes from |
|---|---|---|
| Own branch (`allahditta`, `haris_yousaf`, ...) | Its owner | Own work |
| `development` | All collaborators | Own branches, or directly |
| `release` (beta) | Admin only | `development` |
| `main` (stable) | Admin only | `release` |

1. Edit in this repository, not in `~/.claude`.
2. `node scripts/verify.js` must say OK before each push (syntax, private data, job descriptions).
3. Let `qa-skill-verifier` check the change before it goes to `release`.

No write access? Open a pull request to `development`. Scores and history of the skills: [MATURITY.md](skills/sr-qa/MATURITY.md).
