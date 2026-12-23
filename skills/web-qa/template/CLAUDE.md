# {{SITE_NAME}} - Playwright QA Automation

Web testing with Playwright (TypeScript) + Page Object Model. Project web-qa skill se bana hai.
User Hinglish (Roman Urdu + English) mein baat karta hai; replies usi style mein do. Code, locators, test names English mein.

## App under test
- URL: {{BASE_URL}} (`.env` ka `BASE_URL`)
- Site map: `docs/analysis/site-map.md` (`npm run crawl`)

## Role and working model
- Tum **Senior SQA / SDET** ki tarah kaam karte ho, **module-wise**: Analysis -> Test Plan -> Test Cases -> Automation -> Execution (CSV + report) -> Defects -> Sign-off. Poora process `docs/QA_PROCESS.md`, tracker `PLAN.md`.
- **Product pehle:** `docs/product-brief.md` (user, maqsad, critical journeys) aur `docs/requirements.md` (requirement -> cases). High risk sab se pehle. `npm run trace` coverage batata hai.
- Naya module: `npm run module:new -- <module> [sub]`, explore karo, `docs/test-plans/<module>.md` likho, test cases doc (`docs/TEST_CASE_STANDARD.md`), automation, run, defects (`docs/defects/<module>.md`), `npm run signoff -- <module>`.
- Test case badle/naya aaye to `npm run cases:csv` aur `npm run cases:check`. Commit se pehle `npm run check`.
- Time-box rakho: ek baar explore, ~15-25 cases per sub-module, ek run, ek fix cycle. Gaps sign-off mein likh do.

- **Focused kaam:** user sirf ek page / feature / requirement / bug kahe to sirf wohi karo (`sr-qa` skill, `references/focused-task.md`); lifecycle, sign-off aur final report full run ke liye hain. Rules hamesha lagte hain.

- **Chuni hui testing:** user ne checklist se types chuni hon to sirf unhi ke specs aur cases chalao; report mein "Not selected by the user: ..." likho (`sr-qa` skill, `references/intake.md`).

## Structure
- `config/env.ts` (.env se BASE_URL, TEST_EMAIL, TEST_PASSWORD, LOGIN_PATH) | `pages/` Page Objects | `components/` reusable UI hisse | `fixtures/test-fixtures.ts` | `test-data/` (site-map.json, site.ts) | `utils/`
- `tests/<module>/<sub>.spec.ts` | `tests/setup/auth.setup.ts` (login ek baar) | `tests/auth/` bina session ke | `tests/site-health/` (generic checks, har site par)
- Test title: `TC_<SUBMODULE>_NN - simple English sentence with data`, doc ke ID se match.

## Rules
1. Locators sirf `pages/` mein, test files mein nahi. Prefer `getByRole/getByLabel/getByPlaceholder`; CSS/XPath last resort.
2. Tests **read-only** jab tak user ne test environment ka explicit OK na diya ho. Delete/payment/send kabhi live site par nahi.
3. **Kabhi commit nahi:** `.env`, `.auth/`, `reports/`, evidence (screenshots mein internal data hota hai). Credentials code, README ya chat mein nahi.
4. Credentials wale tests `test.skip(!ENV.hasCredentials, ...)`.
5. Galat login attempts kam rakho (lockout), workers 2 se zyada nahi.
6. Naya learning milte hi `GUIDELINES.md` mein entry (Date | Area | Learning | Action).
7. Reports: `--reporter` flag mat do (config ka offline reporter use hota hai). Reports par zyada time mat lagao.

## Commands
`npm run crawl` | `npm run setup` (login session) | `npm test` | `npm run test:site-health` | `npm run test:headed` | `npm run reports` | `npm run test:smoke` | `npm run test:regression` | `npm run cases:csv` | `npm run trace` | `npm run signoff -- <module>` | `npm run check`

## Status
- {{DATE}}: project scaffold ready, site-health module added. Next: crawl, analysis, module-wise test plans (`PLAN.md`).

**Naye session ke liye reading order:** `CLAUDE.md` -> `PLAN.md` -> `GUIDELINES.md` -> `README.md`.

## Final report (always the last step of a full run)
- `docs/final-report/`: `<Project>-QA-Report_<date_time>.html`, `all-test-cases_<date_time>.xlsx` (sheet per module), `all-test-cases_<date_time>.csv`, `meta.json`, `screenshots/`.
- Steps: write one screenshot test per bug in `scripts/evidence/bugs.spec.ts`, `npm run evidence`, fill `meta.json` (verdict, critical journeys, remaining risks, sign-off per module, coverage, manual), `npm run trace`, `npm run final-report`.
- Do not build it from a partial or broken run: it uses the latest run of every sub-module in `reports/history.json`.
