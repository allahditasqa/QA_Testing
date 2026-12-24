# {{SITE_NAME}} - QA Automation

Playwright + TypeScript + Page Object Model. Site: {{BASE_URL}}

## Quick start
```
npm install
npx playwright install chromium
copy .env.example .env      # BASE_URL (aur login chahiye to TEST_EMAIL / TEST_PASSWORD) bharo
npm run crawl               # site ke pages dhoondho -> test-data/site-map.json
npm test                    # sab tests, report reports/index.html mein
```

## Layers
`tests/` -> `fixtures/` -> `pages/` + `components/` -> `config/`, `test-data/`, `utils/`. Reporting: `reporters/offline-report.ts`. Process docs: `docs/QA_PROCESS.md`, `docs/TEST_CASE_STANDARD.md`.

## Commands
| Command | Kya karta hai |
| --- | --- |
| `npm run crawl` | Site crawl: pages, forms, buttons ki list |
| `npm run setup` | Login karke session save (`.auth/user.json`) |
| `npm test` / `npm run test:headed` | Sab tests (headless / browser dikhe) |
| `npm run test:site-health` | Generic health checks |
| `npm run test:a11y` | axe-core, keyboard focus, 200% zoom |
| `npm run perf` | Lighthouse (3 runs, median) -> `docs/analysis/lighthouse.md` |
| `npm run module:new -- <module> [sub]` | Naya module scaffold |
| `npm run test:smoke` / `test:regression` / `test:bugs` | Master CSV se High / sab / sirf open bugs ke cases. Ruk jaye to wahi command dobara (24 ghante ke andar): baqi cases se aage. Shuru se: `-- --fresh` |
| `npm run test:ads` / `test:api` | Ads (10 cases) / API (8 cases, read-only) |
| `npm run cases:csv` / `cases:check` | Master CSV update / traceability check |
| `npm run trace` | Requirement -> cases -> result -> open bugs (`docs/requirements.md`) |
| `npm run signoff -- <module>` | Sign-off report draft |
| `npm run evidence` / `final-report` | Bugs ke screenshots / team ke liye HTML, Excel, CSV report (`docs/final-report/`) |
| `npm run reports` | Reports history kholo |
| `npm run check` | typecheck + lint + format + cases:check |

## Reports
`reports/<module>/<sub> test <DD-MM-YYYY>_<HH-mm>.html` (har run ki nayi file, screenshots embedded) aur `reports/index.html` (history). Reports aur `.env` kabhi commit nahi karna.
