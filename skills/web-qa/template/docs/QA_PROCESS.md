# QA Process: har module ke liye same lifecycle (Framework se Sign-off tak)

**Role:** Senior SQA / SDET (10+ years, manual + automation, multi-domain). Har kaam is process ke hisab se module-wise hota hai.
Kisi bhi module mein shortcut nahi: pehle plan, phir test cases, phir automation, phir execution, phir sign-off.
Ye full module testing ke liye hai. User sirf ek chhota kaam kahe (ek page, requirement, bug retest) to sirf wohi hota hai.

## 1. Lifecycle aur deliverables (har module ke liye)

| # | Phase | Kya hota hai | Deliverable (file) |
| --- | --- | --- | --- |
| 0 | Framework (ek baar) | Playwright + TypeScript + Page Object Model, reporters, CSV, history | `README.md`, `playwright.config.ts`, `pages/`, `fixtures/`, `reporters/` |
| 1 | Analysis | Product brief aur critical journeys, requirement review (static testing: saaf, poori, testable?), app ko explore karna, rules aur risks | `docs/product-brief.md`, `docs/requirements.md`, `GUIDELINES.md` (learnings), analysis notes test plan ke "Understanding" mein |
| 2 | Test Plan | Scope, risk score (likelihood x impact), technique har risk ke liye, approach, environment, data, entry/exit criteria | `docs/test-plans/<module>.md` ([template](templates/test-plan.md)) |
| 3 | Test Design | Test cases simple English mein, standard format, techniques lagake | `docs/test-cases/<module>-<submodule>.md` aur master CSV `...csv` ([standard](TEST_CASE_STANDARD.md)) |
| 4 | Automation | Page objects, spec files; sirf stable aur repeatable cases automate | `pages/`, `tests/<module>/<submodule>.spec.ts` |
| 5 | Execution | Pehle smoke, phir High risk; retest aur regression; run se pehle CSV, run ke baad report, history | `reports/<module>/<sub> test cases <date>_<time>.csv`, `... test <date>_<time>.html`, `reports/index.html` |
| 6 | Defects / Observations | Pehle sort (app bug, test ka masla, environment), phir log: evidence aur user impact ke saath, triage | `docs/defects/<module>.md` ([template](templates/defect-log.md)) |
| 7 | Sign-off | Module ka final report: requirement coverage (`npm run trace`), results, defects, baqi risk, recommendation | `docs/signoff/<module> signoff <DD-MM-YYYY>.md` ([template](templates/signoff-report.md)) |
| 8 | Handoff | Plan/status/learnings update, commit, push | `PLAN.md`, `GUIDELINES.md`, `CLAUDE.md` |

Module ke andar sub-modules ek ek karke test hote hain. Module ka sign-off tab hota hai jab sab sub-modules ka execution ho chuka ho.

## 2. Test design techniques (test cases likhte waqt)
Technique feature dekh kar chuno; High risk par kam se kam do. Examples aur coverage: `sr-qa` skill, `references/test-design.md`.

| Feature mein kya hai | Technique | Kam se kam |
| --- | --- | --- |
| Values ke groups | **Equivalence partitioning** | Har valid aur invalid group se ek value |
| Limit (length, amount, date) | **Boundary values** | Limit aur uske bahar wali value; High risk: har limit value aur uske dono taraf |
| Kai conditions mil kar faisla (coupon, fee, role) | **Decision table** | Har mumkin rule ek dafa |
| States (login, order, subscription, theme) | **State transition** | Har sahi move, aur mehngi ghalat moves |
| Bohot settings (browser x language x plan) | **Pairwise** | Har do values ka jora ek dafa |
| Records bante aur badalte hain | **CRUD** | Create, read, update, delete har role ke liye |
| User ka poora maqsad | **Scenario / use case** | Main path, alternatives, exceptions |
| Exact expected value nahi (search, AI, filter) | **Metamorphic** | Aisa relation jo hamesha sach ho (sakht filter = zyada results kabhi nahi) |
| Purane bugs, naya ilaqa | **Error guessing**, **exploratory** | Checklist ya ek charter |

- **Positive, negative aur edge** teeno likho aur chalao (`docs/TEST_CASE_STANDARD.md` 3b); ek negative case mein sirf ek ghalat value.
- **Security basics** (injection text, script text, access without login, lockout / rate limit).
- **Persistence** (reload, doosra page, nayi session) aur **cross-page consistency**.
- **UI checks** (elements visible, text sahi, keyboard use).
- Jahan automation mushkil ho (visual look, accessibility, kai browsers) wahan **manual checklist** test plan mein likho.

## 3. Entry aur exit criteria (default, module ke plan mein badal sakte hain)

**Entry (execution shuru karne se pehle):**
- Build maloom ho aur **smoke pass** ho; fail ho to ruko aur batao.
- Test plan aur test case docs ready aur review ho chuke hon.
- App reachable ho (`BASE_URL`), credentials `.env` mein hon.
- Automation ka code compile ho (`npx playwright test --list`).

**Exit (sign-off ke liye):**
- Sab **High priority** cases execute hue aur pass.
- Overall pass rate **95% ya zyada** (executed cases par).
- Koi **Critical ya High** defect open nahi.
- Har in-scope requirement aur critical journey ke cases chale hon (`npm run trace`). Requirement na ho, ya source "Proposed by QA" / "Assumed" ho, to results Observed hain: tab Conditional.
- Sab cases chale hon. Koi Medium ya Low case skip hua ho to wajah likho: natija Conditional hai.
- Sign-off report likhi ho.

## 4. Severity aur priority

| Severity | Matlab | Example |
| --- | --- | --- |
| Critical | App ya core flow band, data loss, security hole | Login bypass ho jana |
| High | Major feature kaam nahi karta, workaround nahi | Valid user login nahi kar pa raha |
| Medium | Feature aanshik kaam karta hai ya workaround hai | Autofill par login fail |
| Low | Cosmetic ya chhoti baat | Spelling, alignment |

Bug ki **severity** = nuqsan (QA likhta hai). Bug ki **priority** (P1 se P4) = kitni jaldi theek ho (product owner triage mein tay karta hai), Status mein likho: `Open, P1`.
Critical journey tootay to severity kam se kam High.

Priority (test cases mein, risk se aati hai): **High** = core flow, fail ho to app unusable; **Medium**; **Low** = cosmetic.
**Observation** = jo defect nahi lagta par product team se confirm karna hai (expected behaviour poochni hai).

**Bug ki zindagi:** Open → Confirmed → Fixed (retest pending) → Closed. Ya Reopened, Deferred, Rejected, Duplicate.
"Fixed" bug sign-off mein **open** ginta hai jab tak QA retest karke `Closed (build, date, evidence)` na likhe. Sirf Closed, Rejected aur Duplicate band hain.

## 5. Sign-off decision ke 3 natije
- **Signed off:** exit criteria poore, koi blocker nahi.
- **Conditional sign-off:** exit criteria lagbhag poore, par kuch known gaps hain: pending manual checks, open observations, na chale hue Medium / Low cases, ya aisi requirements jo owner ne confirm nahi ki. Jab ye sab band ho jayein to Signed off.
- **Not signed off:** Critical/High defect open, High case fail **ya chala hi nahi**, ya defect log ki koi row parhi na ja sake.

Final approval product owner / TPM ka hota hai. QA sirf recommendation deta hai.

## 6. Speed rules (kaam mein time kam lage)
10 saal ka QA kaam tez karta hai: tools se repeat kaam khatam, docs chhote, ek hi baar sahi.
- **Scaffold:** naya module `npm run module:new -- <module> [sub]`: plan, test case doc, spec, page object, defect log ek command mein.
- **Sign-off draft khud banta hai:** `npm run signoff -- <module>`: numbers, High-priority check, exit criteria, defects, evidence archive, recommendation. QA sirf review aur 2-3 line narrative jodta hai.
- **Regression / smoke master CSV se:** `npm run test:smoke` (sirf High, jaldi check), `npm run test:regression` (sab Regression = Yes), `npm run test:bugs` (sirf open bugs ka retest). Beech mein ruk jaye to wahi command dobara: baqi cases se aage chalta hai (`-- --fresh` = shuru se).
- **Time-box:** ek baar explore (zyada se zyada ~15 min per sub-module), test plan 1 page, ek sub-module mein ~15 se 25 cases, ek run, ek fix cycle. Perfect banane ke bajaye jaldi sign-off, gaps likh do.
- **Run tez:** retries 0, trace/video band, workers 2, serial sirf login ke liye. Sirf wahi chalao jo badla (`npm run test:<module>` ya `-g`).
- **Docs chhote:** jo cheez automation ya generator se aati hai (counts, results) haath se mat likho.

## 7. Quality gates (commit se pehle, 10 second ka kaam)
- [ ] `npm run check` (typecheck + lint + format check + cases:check) ek command mein
- [ ] `npm run cases:check` (docs, master CSV, code ke test IDs ek jaise; duplicate ID nahi)
- [ ] Sirf wahi module chala kar pass dekha jo badla

## 8. Roz ka rule (checklist)
- [ ] Naya module: pehle requirements (`docs/requirements.md`) aur test plan likho.
- [ ] Test cases doc standard format mein, simple English, titles mein data.
- [ ] Test case badla ya naya aaya to `npm run cases:csv` (master CSV), phir `npm run cases:check`.
- [ ] Automation ke baad `npx playwright test --list` aur safe run.
- [ ] Live app hai: read-only tests, galat login attempts kam (lockout 15 min).
- [ ] Run ke baad CSV + report + index check, defects/observations likho.
- [ ] Sign-off report, `PLAN.md` ka module tracker, `GUIDELINES.md` update, commit aur push.
