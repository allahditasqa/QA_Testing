# {{SITE_NAME}} - QA Plan

**Site:** {{BASE_URL}}  |  **Created:** {{DATE}}

## Goal
Is site ki module-wise automated QA: test plan, test cases, Playwright automation, reports, defects, sign-off.

## Module tracker

| Module | Plan | Cases doc | Automation | Executed | Sign-off | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| site-health | - | done (8) | done | pending | pending | Generic checks, har page par |

(Crawl ke baad yahan har module ki row jodo: auth, navigation, forms, search, ...)

## Next steps
1. `npm run crawl` aur `docs/analysis/site-map.md` review; `docs/product-brief.md` aur `docs/requirements.md` bharo.
2. Login chahiye to `.env` mein test account, phir `npm run setup`.
3. Modules risk ke hisab se chuno (critical journeys pehle), phir `npm run module:new -- <module>`.

## Handoff checklist (session khatam karne se pehle)
- [ ] Module tracker aur `CLAUDE.md` Status update
- [ ] `GUIDELINES.md` mein naye learnings
- [ ] `npm run check` pass
- [ ] `.env`, reports, evidence commit nahi hue
