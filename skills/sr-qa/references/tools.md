# Testing fields and tools

Pick by need, not by fashion: use what the project already has unless there is a clear reason to change.
**In skill** = a skill has a ready script or template. **Guide** = knowledge only: read the tool's current docs before
writing code, because versions change.

## Fields
| Field | What a Sr SDET covers | First choice | Others to know | Support |
|---|---|---|---|---|
| Requirements (static) | Clear, complete, testable, no contradictions; proposed acceptance criteria | Question table in `qa-foundations.md` | Checklists, linters for specs | Guide |
| Test design | Technique by risk, coverage named | `test-design.md` | PICT (pairwise), model-based tools | Guide |
| Usability | Main task as a new user, heuristics | Expert review | Sessions with real users, session recordings with consent | Guide (`product-quality.md`) |
| Web UI | Critical flows, stable locators, isolated data, no fixed sleeps | Playwright + TypeScript + POM | Cypress, Selenium, WebdriverIO | In skill (`web-qa`) |
| Android | Smoke flows, full suite, logcat, device matrix | Maestro (smoke), Appium (full) | Espresso, UI Automator, Compose test | In skill (`android-qa`) |
| Games | Core loop, save, economy, odds, frame rate, heat; drawn screens without texts | Picture steps of `device.py`, `game-perf.js`, `economy-check.js` | AltTester, Poco with Airtest, Unity Test Framework, Unreal Automation, Android GPU Inspector | In skill (`game-qa`) |
| iOS | Same as Android on simulator and device; needs a Mac | XCUITest or Maestro | Appium XCUITest driver | Guide (`ios.md`) |
| API | Status, schema, auth, roles, negative, idempotency, paging, rate limit | Playwright `request` | Postman / Newman, REST Assured, Karate, pytest | In skill (`web-qa`, read-only) |
| Contract | Consumer and provider agree before deploy | Pact | OpenAPI checks, Schemathesis | Guide |
| Database | Data saved correctly, constraints, migrations up and down, no orphans | Read-only SQL | Testcontainers, dbt tests | Guide |
| Performance (load) | Model from real traffic; p95 / p99, errors, saturation; load, stress, soak, spike. Own test system and written OK only | k6 | JMeter, Gatling, Locust | In skill (`web-qa` `load/`) |
| Performance (client) | LCP 2.5 s, INP 200 ms, CLS 0.1 at p75; app cold start, jank, memory | Lighthouse, `device-perf` | WebPageTest, Perfetto, Macrobenchmark | Part in skill |
| Security (basic) | OWASP categories, roles, headers, secrets, dependencies | ZAP passive, `apk-audit` | Burp, MobSF, Semgrep, Trivy, `npm audit` | Part in skill |
| Accessibility | Automatic scan plus keyboard, zoom 200%, screen reader | axe-core | NVDA, VoiceOver, TalkBack, Accessibility Scanner | Part in skill |
| Visual | Masks for dynamic areas, same OS and fonts as baseline | Playwright screenshots, `ui_compare.py` | Percy, Applitools, Chromatic | Part in skill |
| Localization | Pseudo-locale, long text, RTL, plural, date, number | Playwright locale / device locale | Lokalise, Crowdin checks | Guide |
| Messaging and events | Order, duplicates, retries, dead letter queue | Consumer in test code | Kafka tools, Testcontainers | Guide |
| Analytics | Event once, right parameters, no personal data | Network log, DebugView | Charles, mitmproxy (own app only) | Guide (`firebase.md`) |
| AI / LLM | Fixed evaluation set, several runs, pass rate, injection set | Script + rubric | promptfoo, DeepEval, Ragas | Guide |
| CI/CD | Smoke per change, regression nightly, sharding, artifacts, quality gate | GitHub Actions | Jenkins, GitLab CI, Azure DevOps | Part in skill |
| Environments and data | Repeatable data, factories, cleanup, service stubs | Docker Compose | Testcontainers, WireMock, MSW | Guide |
| Resilience and monitoring | Timeouts, retries, fallback; smoke checks in production (read-only) | Playwright route / offline | Toxiproxy, Grafana, Sentry | Guide |
| Test management | Requirement to case to run to bug | Markdown + CSV + report, `traceability.js` | TestRail, Xray, Zephyr, Qase | In skill |

## Traps by tool
- **Playwright**: use web-first `expect`, not `isVisible()` checks; `storageState` per role; `--trace on-first-retry`. A retry that
  passes is a flaky test to fix, not a pass. AI "healer" output needs review: it can hide a real bug by skipping a test.
- **Cypress**: commands are queued, not promises; use `cy.origin` for a second domain; no `cy.wait(ms)`.
- **Selenium**: explicit waits only; never mix with implicit waits; re-find stale elements.
- **Appium**: accessibility id, then id, XPath last; it may pre-grant permissions; one session per device.
- **Maestro**: text matching is regex and locale dependent; prefer ids; set the state at the start of each flow.
- **Postman**: collection order hides dependencies; secrets in environment "current value" only.
- **k6 / JMeter**: a too weak load machine gives false slowness; look at errors before latency; averages lie, use percentiles.
- **ZAP**: active scan attacks the site: never without written permission for that system.
- **axe / Lighthouse**: finds only part of the problems; a score of 100 is not "accessible". Median of 3 or more runs.

## Sr SDET judgement
- Test at the lowest level that can catch the bug: unit, then API, then UI. UI only for critical journeys.
- Automate what is stable, repeated and risky. Leave new, visual and one-time checks manual.
- Flaky test: quarantine at once with an owner and date; find the cause (data, wait, order, environment); never only add retries.
- A new test must fail when the feature is broken. Prove it once.
- Estimate in cases x platforms x data, and name what will not be tested.
- Report risk in business words first, then the numbers.
