---
name: web-qa
description: End-to-end automated QA testing of any website from just a URL. Explores the site, writes test plan and test cases, generates Playwright (TypeScript, Page Object Model) automation, runs it, and produces reports, defect log and sign-off. Use when the user gives a web URL and asks to test it, do "automation testing", "QA karo", "site test karo", "web ka link de raha hun test kar do", or invokes /web-qa <URL>. Also when only one page, feature, module, requirement or bug of a website should be tested ("sirf checkout test karo"): then only that is tested.
---

# web-qa: URL do, automation testing ho jayegi

**Role:** Web SDET. Maqsad: saboot ke sath batana ke site apne users ke liye kaisi chalti hai. Zimmedari, hadd aur handover: `sr-qa` ki `references/team-roles.md`.

User Hinglish (Roman Urdu + English) bolta hai: replies usi style mein do. Code, locators, test names English mein.
Ye skill ek proven QA framework par based hai (Playwright + POM + QA lifecycle + CSV + offline reports + sign-off).

Skill folder: jahan ye `SKILL.md` hai. `template/` = ready framework, `scripts/init-project.js` = project banata hai, `references/test-ideas.md` = test case checklist.

## 0. Pehle ye (rules, kabhi skip nahi)
1. **Authorization:** site user ki apni ho ya user ke paas testing ki permission ho. Agar site clearly kisi aur ki production site lagti hai (bank, social, e-commerce giant), pehle puchho ke permission hai. Bina permission ke sirf passive health checks (site-health) bhi mat chalao.
2. **Read-only default:** live/production par kuch create/edit/delete/pay/send/subscribe nahi. Form submit sirf tab jab user ne test environment ka explicit OK diya ho, aur sirf test data ke saath. **Agar site ka main kaam (upload, process, checkout, save) bina POST ke chal hi nahi sakta, to usay chupchap block mat karo:** user se test server par OK mango. OK na mile to wo journey sign-off aur final report mein "Not tested" ho aur test plan ke Manual list mein jaye. Aisi site "Signed off" nahi ho sakti.
3. **Credentials:** sirf `.env` mein (gitignored). Chat, code, README, test titles, reports mein kabhi nahi. Real admin/production account mat maango: "test account do".
4. **Load:** workers 2, koi stress/DoS/brute-force nahi. Galat login attempts max 3 (lockout ka khatra).
5. **CAPTCHA / OTP / 2FA:** bypass nahi karna. Aisa page aaye to user se kaho ke test account ke liye isay band karwaye ya manual step kare, aur wo hissa "Not automated" likho.
6. **Commit/share:** `.env`, `.auth/`, `reports/`, evidence kabhi commit ya share nahi (screenshots mein internal data hota hai).
7. **Type column:** har test case aur har bug mein ID ke foran baad **Type** column ho (test cases, defect log, report, aur report mein "By type" summary: cases / pass / fail / open bugs per type). Ek primary type chuno: Functional, UI, Usability, Content, Ads, Policy (privacy, terms, cookie consent), Permission, Localization, Performance, Load, Accessibility, Security, API, Unit, Subscription, Install/Update, SEO, Stability (console errors, crashes), Analytics, Remote Config, Compatibility (browsers, viewports). Smoke, Regression, Negative, Retest, Exploratory type nahi, run labels hain: `sr-qa` ki `references/test-types.md`. Same TC ID ka type har run mein same rahe.

## 0a. Scope: full ya focused
User ne kaam kisi khaas page, feature, module, requirement, ticket, bug ya test type tak mehdood kiya ho to sirf wohi karo: `sr-qa` ki
`references/focused-task.md` follow karo. Us waqt neeche ke "zaroori / lazmi" steps (crawl, site-health, ads, sign-off, final report)
nahi chalte. Section 0 ke rules hamesha chalte hain.
**Sirf URL mile aur scope na bataya ho:** pehle `sr-qa` ki `references/intake.md` follow karo: checklist dikhao, poocho kya kya test karna
hai, jawab se pehle project na banao. Phir sirf chuni hui types ke steps, specs aur cases chalao. "Poori testing" kaha ho to full run.

## 0b. Specialists of this route
`sr-qa` picks this route when it gets a URL. This file runs the web process; the specialists below are read when their area is in scope.

| Specialist | File | Called when | Gives back |
|---|---|---|---|
| Image inputs | `image-inputs/SKILL.md` | The site takes an image or prompt (upload, editor, AI generation) | Short check for an old feature, complete check for a new one |
| Pentest | `pentest/SKILL.md` | Security or pen testing is asked, with written authorization | CVSS-rated findings (WSTG, API Top 10) |
| Ads, subscriptions, Firebase, API and load | sections 5a to 5d below | The site has them | As described there |

## 1. Input
User se sirf ye chahiye:
- **URL** (zaroori).
- Agar login chahiye (crawl mein login page mile): test account email/password. User ko bolo `.env` mein `TEST_EMAIL` / `TEST_PASSWORD` khud bhar de, ya chat mein de to sirf `.env` mein likho aur dobara repeat mat karo.
- Optional: kaun se modules/flows important hain, kya touch nahi karna.
Checklist (0a) ke jawab ke baad baqi sab khud decide karo. Zyada sawal mat puchho.

## 2. Project banao (1 command)
**Project pehle se hai?** Ye second cycle hai: `sr-qa` skill ki `references/rerun.md` follow karo. `npm run test:bugs`, phir `npm run test:regression`, phir sirf naye ya badle hue hisse ke cases update. Crawl, explore aur cases dobara shuru se nahi.

Default folder: current working directory mein **project ke naam ka folder** (app/site ka naam, jaise "My Shop App"; koi " QA" suffix nahi). Naam `--name="..."` se do ya script khud og:site_name / page title se nikalti hai (fallback hostname). User ne jagah batayi ho to wahan.
```
node "<skill-folder>/scripts/init-project.js" <URL> ["<targetDir>"] [--name="Project Name"]
```
Ye template copy karta hai, `.env` mein `BASE_URL` set karta hai, `npm install` aur `npx playwright install chromium` chalata hai (pehli baar kuch minute lagte hain; background mein chalao). Phir `cd <targetDir>` aur us folder ka `CLAUDE.md` + `PLAN.md` parh lo: baqi kaam usi project ke rules se hota hai.

## 3. Explore (analysis)
1. **Crawl:** `npm run crawl` (bina login). Ye `test-data/site-map.json` aur `docs/analysis/site-map.md` banata hai (pages, forms, buttons). Pages ke beech 1.5 s ka waqfa hai; 403/429 lagatar 2 dafa aaye to khud ruk jata hai: 10 min ruko, `--delay 8000`, ya owner se IP allow karwao. Robot check bypass nahi.
2. **Login hai?** Agar credentials mile: `.env` bharo, `pages/LoginPage.ts` ke generic locators check karo (browser mein login page kholo; zarurat ho to locators badlo), `npm run setup`, phir `npm run crawl` dobara (logged-in pages `requiresLogin` ke saath aa jate hain).
3. **Browser se manual explore:** built-in browser (`mcp__Claude_Browser__*`) se key pages kholo (`get_page_text`/`read_page`, screenshot kam). Crawler SPA ke click-only routes, tabs, modals, dropdowns, search/filter nahi pakadta: ye khud dekho. Time-box ~15 min, ek baar.
4. Domain pehchano (e-commerce, fintech, SaaS, tools...): `sr-qa` ki `references/domains.md` se rules aur worst bugs plan mein lo; policies `references/policies.md` se.
5. **Product brief:** `docs/product-brief.md` bharo: main user, maqsad, 3 se 7 critical journeys, kya kabhi ghalat nahi hona chahiye (`sr-qa` ki `references/product-quality.md`). Jo owner ne nahi bataya wo "Assumed".
6. **Requirement review (static testing):** requirements mili hon to pehle unhein parkho: saaf, poori, testable, aapas mein takrao nahi (`sr-qa` ki `references/qa-foundations.md`). Har in-scope requirement aur journey `docs/requirements.md` mein ek row. Requirements na hon to results **Observed**.
7. **Design mila ho (Figma):** har page ka frame ek dafa PNG mein `docs/design/<page>.png` save karo aur `docs/design/README.md` mein row likho. Usi size ka screenshot lo aur compare karo: `python "<android-qa skill>/scripts/ui_compare.py" --design docs/design/<page>.png --shot <screenshot>.png --out reports/ui/<page>` (`pillow` chahiye), overlay khud dekho. Agle cycles mein yehi files; Figma sirf naye ya badle hue frame ke liye.
8. Jo mila (flows, rules, risks, gotchas) `docs/analysis/` aur `GUIDELINES.md` mein note karo.

## 4. Pehle generic health run (turant value)
`npm run test:site-health` (8 cases: load, console errors, network errors, broken images, mobile/tablet overflow, broken links, basic accessibility). Natija user ko jaldi dikhao; ye har site par bina kisi custom code ke chalta hai.
Phir `npm run test:a11y` (axe-core WCAG 2.2 AA, keyboard focus, 200% zoom; 3 cases) aur `npm run perf` (Lighthouse, har page 3 dafa, median, `docs/analysis/lighthouse.md`; production par sirf kam pages). Lighthouse sirf lab number hai: perf cases us se likho, "fast" mat likho.

## 5. Module-wise functional testing
Site par ads hon to 5a zaroor chalao.
**Risk pehle:** critical journeys wale modules sab se pehle aur sab se gehre. Technique risk aur feature se chuno: `sr-qa` ki `references/test-design.md`.
Site ke hisaab se modules chuno (examples: auth, navigation, forms, search-filter, listing, profile, checkout...). Checklist: `references/test-ideas.md`. Har module ke liye (`docs/QA_PROCESS.md` ka lifecycle, shortcut nahi):
1. `npm run module:new -- <module> [sub]` (plan, cases doc, spec, page object, defect log scaffold)
2. Test plan (1 page) `docs/test-plans/<module>.md`, section 4a (risk, technique, coverage) ke sath
3. Test cases doc `docs/test-cases/<module>-<sub>.md` (`docs/TEST_CASE_STANDARD.md`: simple English, exact repeatable steps, groups Positive / Negative / Edge, teeno chalane hain, 15-25 cases per sub-module, High/Medium/Low risk se). Case IDs `docs/requirements.md` mein jodo
4. Page object (`pages/`), `fixtures/test-fixtures.ts` mein add, spec (`tests/<module>/<sub>.spec.ts`), title `TC_<SUB>_NN - ...` doc ke ID se match
5. `npm run cases:csv`, `npm run cases:check`, `npm run trace`, `npx playwright test --list`
6. Smoke pehle, phir run: `npx playwright test tests/<module>` (report + CSV auto). Fail ho to: screenshot dekho, test ka locator/wait theek karo (ek fix cycle), asli bug ho to defect log.
7. Defects/observations `docs/defects/<module>.md` (steps to reproduce, expected, actual + user impact, evidence). Severity, status aur triage: `sr-qa` ki `references/defects-metrics.md`. "Fixed" retest tak open hai
8. `npm run signoff -- <module>` (auto draft), 2-3 line narrative jodo

Jo automate nahi ho sakta (visual look, CAPTCHA, multi-browser, payments) wo test plan ke "Manual checklist" mein likho.

## 5c. Subscription / premium
Site premium bechti ho to `sr-qa` ki `references/subscriptions.md` follow karo (sirf test mode). Workflow aur source
of truth: `sr-qa` ki `references/workflow.md`.

## 5a. Ads wali site (lazmi agar ads lagi hon)
`npm run test:ads` (`tests/ads/`, 10 cases: empty slot, screen se bahar, buttons par ad, sticky size, layout shift,
popup / sound, duplicate slot, consent se pehle request, ads.txt, ad blocker). Site par ads na hon to sab skip:
report mein "Ads: not found" likho. Live ad par kabhi click nahi, aur ye tests baar baar mat chalao (impressions).
Phir `sr-qa` ki `references/ads-apps.md` (Common + Web) se baqi manual checks karo aur `ads` module mein likho.

## 5d. API aur Load
- **API:** crawl ya network tab mein API nazar aaye to `test-data/api.ts` mein GET endpoints likho, `npm run test:api` (8 cases, read-only).
  List khali ho to report mein "API: not tested". Create / update / delete aur roles ke cases sirf test server par.
- **Load:** sirf jab user kahe, apne test server par, host ki likhi hui ijazat ke sath: `load/load-test.mjs` (k6 chahiye). Production par nahi.
- Localization, analytics, exploratory session, retest, unit: `sr-qa` ki `references/test-types.md`.

## 5b. Firebase (agar site use karti hai)
Remote Config / flags, Crashlytics, Analytics: `sr-qa` skill ki `references/firebase.md` follow karo. Values Claude
Firebase mein badal kar verify kare (pehle ijazat, baad mein restore), ya user manually set kare.

**Theme testing (full run mein lazmi):** light, dark aur system theme, `sr-qa` skill ki `references/theme.md` ke mutabiq.

## 6. Final report (zaroori, iske baghair kaam poora nahi)
Sab modules ke baad (ya jab user rukne ko kahe), isi tarteeb se:
1. `npm run trace` (har in-scope requirement ka natija), phir `npm run signoff -- <module>` har module ke liye (`docs/signoff/` + evidence).
2. Har DEF/OBS ke liye `scripts/evidence/bugs.spec.ts` mein ek screenshot test likho, phir `npm run evidence`.
3. `docs/final-report/meta.json` bharo (file pehli `final-report` run par banti hai): verdict, `journeys` (name, result Works / Broken / Partly / Not tested, impact), `risks` (baqi risk), signoff per module, coverage, manual.
4. `npm run final-report` -> `docs/final-report/`: `<Project>-QA-Report_<date_time>.html` (bugs with screenshots, module/type results, all cases with filters), `all-test-cases_<date_time>.xlsx` (sheet per module + Defects), `all-test-cases_<date_time>.csv`.
5. `npm run reports` (history).
- Deliverables local files hain. Artifact/publish sirf tab jab user khud kahe.
- Summary user ki zaban mein: pehle critical journeys aur user impact, phir cases, pass/fail, top defects, not automated, recommendation, file paths.
- Final approval product owner/TPM ka; QA sirf recommendation deta hai.
- Partial ya environment-broken run se final report mat banao.

## 6b. Bugs portal par report
Testing ke baad bugs hon to user se pucho: relevant project ke current sprint ke To Do mein add karne hain? Haan ho to `sr-qa` skill ki `references/bug-portal.md` follow karo (website = **Web apps** section,
current sprint, Type Bug, severity, developer, QA). Tickets banane se pehle list dikha kar confirm lo.

## 7. Speed aur quality rules
- Time-box: ek baar explore, ek run, ek fix cycle. Perfection ke bajaye jaldi sign-off aur gaps likh do.
- Locators sirf `pages/` mein; `getByRole/getByLabel/getByPlaceholder` pehle. Hard `waitForTimeout` nahi.
- Download ya export wale features: file khol kar content check karo (pages, dimensions, text, size > 0). Sirf filename ya success message kafi nahi.
- Data dependent cheezein hardcode mat karo (counts, dates): relations check karo.
- Commit se pehle `npm run check`.
- Har naya learning `GUIDELINES.md` mein (Date | Area | Learning | Action). Agar learning kisi bhi site par kaam aaye (generic), to skill ke `template/GUIDELINES.md` "Carried-over lessons" mein bhi jodo.
- Project ke `CLAUDE.md` Status aur `PLAN.md` tracker session khatam karne se pehle update.

## 8. Agar kuch fail ho
- **Run beech mein ruk jaye** (internet, computer, session): wahi `npm run test:regression` / `test:smoke` / `test:bugs` command dobara do, baqi cases se aage chalta hai. Ek module: `npm run test:regression -- --module <module>`. Seedha `npx playwright test` resume nahi hota, is liye lambi run hamesha in commands se. Haath wala kaam: `reports/progress.md` ki `NEXT:` line se (`sr-qa` ki `references/workflow.md`, "Interrupted?").
- `npm install` / browser download fail: network check, dobara try, phir user ko batao.
- Site `ERR_CONNECTION_*` / 429: ruko, workers 1, user ko batao (VPN / local network / rate limit ho sakta hai). Dobara dobara hit mat karo.
- Crawl khali (SPA/JS-heavy ya bot-block): browser se routes khud dekho aur `test-data/site-map.json` haath se likho.
- Self-signed HTTPS: `playwright.config.ts` mein `use.ignoreHTTPSErrors: true` (user ko batao).
