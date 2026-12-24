# Requirements and traceability

One row per requirement, acceptance criterion or critical journey. Check with `npm run trace` (Android: `node scripts/traceability.js`).

- **Req:** `REQ_<AREA>_NN` for a requirement, `JRN_NN` for a critical journey. An ID is never reused. Any other ID is an error.
- **Source:** document and section, ticket or design. "Proposed by QA" or "Assumed" until the owner confirms it; its results are Observed.
- **Risk:** High, Medium or Low (likelihood x impact). **Scope:** `In`, or `Out: reason`.
- **Test cases:** IDs, short form allowed: `TC_LOGIN_01, 02, 05`. No ranges. High risk needs a positive, a negative and an edge case; if one kind cannot
  exist, give the reason: `TC_LOGIN_01, 02 (no edge: one fixed button)`.
- A module that comes in a later cycle: Scope `Out: next cycle`, or its missing cases keep every sign-off Conditional.

| Req | Requirement / acceptance criterion | Source | Risk | Scope | Test cases |
| --- | --- | --- | --- | --- | --- |
