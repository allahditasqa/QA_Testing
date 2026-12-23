# Focused task: do only what was asked

Decide the scope **before** any other step of a skill.

| The user asks for | Mode |
|---|---|
| Only a URL / APK, or the whole app without saying which testing | **Ask first**: `intake.md` shows the checklist, then only the chosen types are tested |
| "Poori testing", "sab test karo", a release sign-off | **Full**: all types that fit, no checklist |
| The same, plus inputs or priorities for the whole app (requirements document, Figma, ads list, important modules) | Does not limit the work: same row as above decides |
| Work limited to one screen, feature, module, flow, requirement, ticket, bug, test type or document ("sirf ...", "only ...") | **Focused**: this file |
| Not clear which | Ask one question: whole app or only this? |

In focused mode this file wins over every "always", "mandatory", "lazmi" and "first" step of the skills (crawl, site-health,
`apk-audit`, ads, policy, all lanes, 7-stage files, plan approval, sign-off, final report, learning loop) and over the same
steps in the test project's own `CLAUDE.md` and `docs/QA_PROCESS.md`.

**Never switched off:** every rule in the "Safety rules" / section 0 of the skills, and every ask-first, consent, backup and
restore step in any reference file. Examples: permission, read-only production, no live ads, sandbox purchases, credentials,
load, no CAPTCHA / OTP bypass, ask before `pm clear` or uninstall, restore device settings and Remote Config. If bugs were
found, ask at the end about the bug portal; tickets need both yes answers of `references/bug-portal.md`.

## Rules
1. Say the scope in one line, then start: "Scope: Login screen, functional + UI. Not included: everything else."
2. Ask only if the target is unclear or something needed is missing (URL or build, account, requirement). One message.
3. Requirements given: each one becomes a numbered item (R1, R2 ...) with at least one positive and one negative or
   boundary case, chosen by the technique table of `test-design.md`. Unclear, contradicting or untestable requirement: say so before testing it.
   They are the expected result. Not given: report **Observed**, not Passed, and say what to confirm.
4. Open other screens only to reach the target or to see its direct result (login first; the saved item appears in the list).
5. Read only the knowledge that fits: the domain row, the policy rows and the checklist part for this target.
6. Use the existing project, page objects and cases if there are any; continue their IDs. No project: do not build a framework
   for a one-time check, test live and write the result.
7. Problem seen outside the scope: one line under "Also noticed". Do not investigate it. A crash, data leak or wrong charge
   is told at once.
8. Stop when the asked items are done. Offer at most one next step; do not start it.

## What to do per request
| Request | Do | Do not |
|---|---|---|
| Test one screen | Elements, states (empty, loading, error), input limits, actions, back / reload, phone size | Other screens |
| Test one feature or module | Main flow, negatives, limits, permissions, result saved, direct neighbours that use its data | Whole regression |
| Check requirements or a ticket | One result per R item with evidence | Cases without a link to an item, except obvious risks marked as such |
| Retest a bug | `references/test-types.md`, Retest: original steps, one or two close variants, the same area quickly | New full test |
| Review requirements, a story or a design | Static test with the question table of `qa-foundations.md`: questions, gaps, proposed acceptance criteria | Running the app |
| Check usability of a flow | `product-quality.md` section 4 on that flow; findings as observations with a proposal | Visual redesign |
| Explore an area | One time-boxed session with a charter (`references/test-types.md`) | Writing a full case set |
| Only write test cases / a plan | The document | Running or automating it |
| Only automate given cases | Page object, spec, run of those specs | New cases, other modules |
| Only one test type (e.g. accessibility, ads) | That type on the named target | Other types |
| Fix a failing or flaky test | Find the cause, fix, run it several times | Rewriting other tests |

Useful commands: web `npx playwright test tests/<module>/<sub>.spec.ts` or `-g "TC_LOGIN_03"`; Android one Maestro flow, or the
steps on the device with `adb exec-out screencap -p`.

## Result (in chat; a file only when the user asks or the project already keeps cases and defects)
1. Verdict for this target only: works / works with problems / broken / blocked. Never a release sign-off.
2. Table: item or case | result | evidence.
3. Bugs: steps, expected, actual, impact on the user, severity, screenshot.
4. Not tested inside the scope and why. "Also noticed" lines.
