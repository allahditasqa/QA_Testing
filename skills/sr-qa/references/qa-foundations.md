# QA foundations: principles, levels, quality model, words

The common language of all QA skills and agents. Terms follow ISTQB (`policies.md`, STD rows). Use a term here with this meaning only.
How to design cases: `test-design.md`. Types and run labels: `test-types.md`. Process: `workflow.md`. Product view: `product-quality.md`.

## 1. The seven principles, and what each one makes us do
| Principle | What we do because of it |
|---|---|
| Testing shows that defects are present, not that they are absent | Never write "bug free". Write what was tested, what was not, and the remaining risk |
| Exhaustive testing is impossible | Choose by risk and by technique; name what is left out |
| Early testing saves time and money | Review requirements, designs and API documents before any case is written (static testing, below) |
| Defects cluster together | After 2 or more bugs in one area, test that area deeper: more variants and one exploratory session |
| Tests wear out | The scripted rerun proves old features still work; it finds few new bugs. So every change gets new cases, and a big round ("Poori testing" again) one charter (`rerun.md`) |
| Testing depends on the context | Domain, product stage and platform decide the depth: a bank transfer and a wallpaper app are not tested alike |
| "No defects" does not mean a useful product | Verify against the requirements **and** validate against the need of the user (`product-quality.md`) |

## 2. Static and dynamic testing
**Static** = find defects without running the product: requirements, user stories, designs, API documents, store texts, test cases, code.
**Dynamic** = run the product and compare the result. Static comes first, because a wrong requirement gives a wrong test and a wrong app.

Requirement review. For each requirement or story ask:
| Question | Typical defect |
|---|---|
| Clear: can two people read it in two ways? | "fast", "easy", "etc.", "as usual" |
| Complete: who, what, limits, errors, empty state, permissions, other languages, offline? | Only the happy path is written |
| Consistent with the other requirements, the design and the current product? | Two different limits for one field |
| Testable: is there a result that can be measured? | "User friendly" without a measure |
| Needed: which user need or business goal does it serve? | Feature without an owner or a goal |

Log a problem as a question in `01-analysis.md` (ID `Q1`, `Q2` ...), with who can answer. Do not decide the answer yourself.
Good acceptance criterion: "Given <state>, when <action>, then <result that can be checked>". A story without any: write a proposal, mark it
"Proposed by QA", and ask the owner to confirm. Until confirmed, results against it are **Observed**.

## 3. Test levels
| Level | Question | Who normally | What these skills do |
|---|---|---|---|
| Component (unit) | Does one function work alone? | Developer | Run and review existing tests when code is given |
| Component integration | Do the modules work together? | Developer | Name missing cases |
| System | Does the whole product work, functional and non-functional? | QA | **Main work** of `web-qa`, `android-qa` and `game-qa` |
| System integration | Do payment, login, maps, ads, analytics and API partners work with it? | QA + developer | Sandbox or read-only |
| Acceptance (UAT, operational, regulatory, alpha, beta) | Is it right for the user and the business, and ready to run? | Product owner, real users | Prepare scenarios and evidence; **the person decides** |

Test at the lowest level that can catch the bug. Test pyramid: many component tests, fewer API tests, few UI tests for critical journeys.

## 4. Views of testing
- **Functional**: what it does. **Non-functional**: how well (speed, security, usability, reliability ...).
- **Black-box**: from the requirement, without looking inside. **White-box**: from the code or structure. **Grey-box**: black-box tests
  with some inside knowledge (logs, API, database), the usual way of these skills.
- **Change-related**: confirmation testing (retest: is the bug fixed?) and regression testing (did the change break something else?).
  They are two different jobs, and a fix needs both.
- **Manual or automated**: a way of running, not a type. Automate what is stable, repeated and risky.
- **Verification**: built as specified? **Validation**: is it what the user needs? A release needs both answers.

## 5. Quality model (ISO/IEC 25010:2023) mapped to our Types
Use it once per plan as a gap check: for each row write "tested", "not selected" or "not relevant, because ...".
| Quality characteristic | Our Types |
|---|---|
| Functional suitability (complete, correct, appropriate) | Functional, API, Unit, Content, Subscription, Analytics |
| Performance efficiency | Performance, Load |
| Compatibility | Compatibility |
| Interaction capability (usability) | Usability, UI, Accessibility, Localization, Content |
| Reliability | Stability (crash, recovery, bad network) |
| Security | Security, Permission |
| Maintainability | Not testable from outside; with code: Unit results, static analysis |
| Flexibility (portability) | Install/Update, Compatibility, Localization, Remote Config |
| Safety | Domain rule when people can be harmed (health, driving, devices); see `domains.md` |

Policy, Ads and SEO come from the store, the business model and the market, not from this model.

## 6. Words that are often mixed
| Word | Meaning |
|---|---|
| Error, defect, failure | A person makes an **error**; it puts a **defect** (bug) into the product; running it causes a **failure** that we see |
| Severity, priority | **Severity** = damage (QA proposes). **Priority** = how soon to fix (product owner decides). `defects-metrics.md` |
| QA, testing | Testing finds defects in the product (quality control). QA improves the process so that fewer are made |
| Test basis, test oracle | **Basis** = where tests come from (requirement, design). **Oracle** = how we know the right result. The app itself is never its own oracle |
| Test condition, case, suite | What to test; the exact steps, data and expected result; a set of cases |
| Smoke, sanity, regression | Is the build testable (wide, shallow)? Does the changed part make sense (narrow)? Did old features survive (wide)? |
| Entry, exit criteria | What must be true to start, and to stop. In agile teams: Definition of Ready, Definition of Done |
| False positive, false negative | Test fails but the product is right; test passes but the product is wrong (worse: nobody looks) |
| Residual risk | What can still go wrong after testing; always in the report |

## 7. How a tester behaves
- Report facts, not blame: "Total is 90, expected 100", never "the developer forgot".
- Look for evidence against your own belief, also when a result looks good (confirmation bias).
- Independent eyes find more: who wrote the cases or the change should not be the only one who checks them.
- Say "I do not know" and "not tested". A guess that is written as a result is the worst QA defect.
