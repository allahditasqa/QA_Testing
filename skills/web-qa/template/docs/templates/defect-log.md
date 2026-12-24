# <Module> - Defects and Observations

**Last updated:** DD-MM-YYYY

IDs: `DEF_<MODULE>_NN` (confirmed bug), `OBS_<MODULE>_NN` (observation: product team se confirm karna hai). Purane ID kabhi reuse nahi hote.

| ID | Type | Title | Severity | Status | Steps to reproduce | Expected | Actual | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

Example (copy without the backticks): `| DEF_MODULE_01 | Functional | [Screen] what is wrong, when | High | Open | Build, browser, role. 1. ... 2. ... | ... (source: REQ_...) | ... Impact: who cannot do what | (failed case IDs) |`

**Type** = test type (Functional, UI, Security ...), same list as the test cases. **Evidence** = failed case IDs (the report links them); screenshots are named by the defect ID.

**Status values:** Open, Confirmed, Fixed (retest pending), Closed (build, date, evidence), Reopened, Deferred (who, until when), Rejected (reason), Duplicate (of ID), Needs product input. Agreed priority goes behind it: `Open, P1`.
Only Closed, Rejected and Duplicate count as closed: a fix is open until QA has retested it.
