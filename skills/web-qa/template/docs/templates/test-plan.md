# <Module> - Test Plan

**Version:** 1.0  |  **Date:** DD-MM-YYYY  |  **Prepared by:** QA (SDET)  |  **Status:** Draft / Approved

## 1. Objective
Ek ya do sentence: is module ko test karne ka maqsad kya hai, aur ye kis critical journey (`docs/product-brief.md`) ka hissa hai.

## 2. Understanding of the module
Module kya karta hai, user flow, important rules (explore karke jo samajh aaya). Page/URL, roles, dependencies.
Requirement review ke sawal: kya saaf nahi, adhoora hai ya test nahi ho sakta (`Q1`, `Q2` ..., kaun jawab dega).

## 3. Scope
**In scope:** (sub-modules aur features ki list)
**Out of scope:** (jo is round mein nahi hoga aur kyun)

## 4. Sub-modules and test case documents

| Sub-module | Test case doc | Spec file | Cases |
| --- | --- | --- | --- |
| | `docs/test-cases/<module>-<sub>.md` | `tests/<module>/<sub>.spec.ts` (web) or `device/<lane>.steps` (Android) | |

## 4a. Risk and test design
Score 1 se 3. Likelihood x impact: 6 ya 9 = High, 3 ya 4 = Medium, 1 ya 2 = Low. Owner ne na bataya ho to "Assumed" likho.

| Feature / condition | Requirement | Likelihood | Impact | Risk | Technique | Coverage target |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

## 5. Test approach

| Type | Approach | Automated / Manual |
| --- | --- | --- |
| Functional (positive / negative / edge) | | |
| Validation | | |
| Security basics | | |
| UI / usability | | |
| Compatibility | | |
| Performance, accessibility | | |
| Regression (what could this change break?) | | |

## 6. Test environment and data
- **URL / build:**
- **Browser / device:**
- **Accounts and data:** (sirf naam, credentials kabhi nahi likhne)
- **Constraints:** (live data, lockout, network)

## 7. Entry and exit criteria
**Entry:**
**Exit:**
**Suspend / resume:** (kab ruk jana hai, kab dobara shuru)

## 8. Risks and mitigation

| Risk | Impact | Mitigation |
| --- | --- | --- |
| | | |

## 9. Deliverables
Test cases doc, automation, CSV aur reports, defect log, sign-off report.

## 10. Manual checklist (jo automate nahi hota)
Section 5 ki har "Manual" row yahan likho; ho jaye to `- [x]`. Checklist mein items Manual rows se kam hon to signoff un rows ko pending ginta hai.
- [ ]
