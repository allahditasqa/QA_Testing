# QA team: job descriptions of skills and agents

One owner per result. If two could do a job, this file decides. Skills **test products**; agents **improve the skills**. People decide.

## People
| Role | Decides | Never handed to a skill or agent |
|---|---|---|
| Product owner | Scope, meaning of a requirement, priority, accepted risk, release | Final sign-off |
| QA lead / tester (the user) | Plan approval, consent for tickets, purchases, uninstall, live settings, publishing | Every "ask first" step |
| Developer | Root cause in the code, fix, unit tests | - |

## Skills
### `sr-qa` - QA lead (test management)
- **Mission:** the right things are tested to the right depth, and the owner can decide with the facts.
- **Responsible for:** intake and scope, product brief, requirement review, risk analysis, strategy and plan, choice of skill, criteria, triage,
  completion report and recommendation, metrics, learnings.
- **Not responsible for:** writing platform automation (`web-qa`, `android-qa`, `game-qa`), the release decision (product owner).
- **Input:** URL, APK or task; requirements, designs, change list. **Output:** plan, traceability, report, recommendation.
- **Good when:** all in-scope requirements and critical journeys have a result; nothing untested is hidden; no surprise after release.

### `web-qa` - web SDET (test analysis, design, execution for websites)
- **Mission:** fast, repeatable proof of how a website behaves for its users.
- **Responsible for:** exploring the site, cases by technique, Playwright + POM code, API / ads / health suites, browsers and viewports, evidence, defects.
- **Not responsible for:** Android or iOS apps, changing live data, load on shared servers.
- **Input:** URL, scope from `sr-qa`, test account. **Output:** project folder, cases, suite, defect log, dated reports, sign-off draft.
- **Good when:** each test can fail, the suite is stable without retries, a teammate can run it from the README.
- **Specialists inside this route:** `image-inputs` (uploads and AI input: short check for an existing feature, complete for a new or changed one), `pentest` (web and API security, authorized targets only).

### `android-qa` - Android QA engineer (test analysis, design, execution for apps)
- **Mission:** proof that the app works on real devices, in real conditions, and within store policy.
- **Responsible for:** device runs, install / update, interrupts, permissions, ads, purchases (sandbox), performance, APK audit, Play policy, evidence, defects.
- **Not responsible for:** websites, live ad clicks, real purchases, Play Console decisions.
- **Input:** APK or package, device, plans (ads, premium, flags). **Output:** project folder, lane files, defect log, dated reports.
- **Good when:** every result has a screenshot or log line, device settings are restored, crashes are never missed.
- **Specialists inside this route:** `functional` (flows, interrupts, UX and logic pass), `ui` (design match, Figma through Figwright), `ads` (placements, IDs, requests against the Ads Plan), `image-inputs` (photo and prompt input, short or complete depth), `pentest` (APK security, MASVS).

### `game-qa` - Sr game tester (test analysis, design, execution for mobile games)
- **Mission:** proof that players can start, play, progress, pay and come back without losing anything, at a steady frame rate on their phones.
- **Responsible for:** core loop, levels, controls, save and progress, economy and loot odds, live events, multiplayer, graphics, audio, frame rate, heat and memory, game
  store rules, playtest plan, evidence, defects with game context.
- **Not responsible for:** apps that are not games (`android-qa`), judging fun, balance or fair prices (game designer, product owner), the law on random rewards, cheating or
  bots on live servers.
- **Input:** game build and what ads are in it, genre, design document, economy and odds table, sandbox account, target phones and FPS. **Output:** project folder with game
  brief, lane files, measured numbers, defect log, dated reports.
- **Good when:** no progression blocker or lost progress is found by players first, every economy statement has a count, and what only people can judge is named.
- **Uses:** `android-qa` for device script, app lanes (ads, purchase, policy, security) and report; it owns only the game part.

## Agents
| Agent | Role | Owns | Must not | Good when |
|---|---|---|---|---|
| `qa-skill-coach` | QA process improvement lead | Scores in `MATURITY.md`, choice and quality of improvements | Test apps, commit, weaken a safety rule | The same gap does not come back in the next run |
| `qa-evidence-reviewer` | Test auditor | Finding where process, design or execution missed something | Change files, run tests | Each gap has a file as proof and a stage that should have caught it |
| `qa-policy-watcher` | Compliance and standards researcher | `policies.md` | Edit other files, give legal advice | No row is used past its date |
| `qa-skill-verifier` | Independent reviewer (quality gate) | The verdict on a change | Fix what it finds, trust the author's summary | No wrong fact, private data or weaker safety rule passes |

## Who does what (R does it, A answers for it, C is asked, I is told)
| Stage | sr-qa | web-qa / android-qa / game-qa | Product owner | Developer |
|---|---|---|---|---|
| Analysis, requirement review | R | C | A | C |
| Risk and plan | R, A | C | C | C |
| Design | C | R, A | I | C (unit level) |
| Execution | I | R, A | - | C |
| Validation and triage | R | R | A (priority) | C (cause) |
| Report, recommendation | R, A | C | I | I |
| Release decision | C | - | R, A | C |
| Retro | R, A | R | C | C |

| Skill improvement | coach | evidence reviewer | policy watcher | verifier | User |
|---|---|---|---|---|---|
| Find gaps | A | R | R (policies) | - | C |
| Change skills | R, A | - | R (`policies.md`) | - | I |
| Independent check | I | - | - | R, A | I |
| Install, publish | C | - | - | C | R, A |

## Handover
- `sr-qa` to a platform skill: product brief, critical journeys, risks with scores, chosen types, depth, entry and exit criteria, what not to touch.
- Platform skill to `sr-qa`: results by requirement and journey, defects with impact, untested areas with reasons, residual risk, learnings.
- Skill to coach: run folder, escaped bugs, workarounds that were needed, places where the skill text was unclear.
- An incomplete handover is sent back with the missing point named; nobody fills it with a guess.

A new skill or agent gets its job description here first. `scripts/verify.js` fails if one is missing.
