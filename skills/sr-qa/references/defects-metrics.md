# Defects and metrics

One defect process for web, Android and iOS. The log format is fixed (9 columns):
`| ID | Type | Title | Severity | Status | Steps to reproduce | Expected | Actual | Evidence |`

## 1. Before it is a defect
A failed check is an **anomaly**. Sort it first: app defect, test problem (locator, wait, wrong expectation), data problem, environment
problem, change request, or duplicate. Reproduce it from a clean start. Only app defects get a `DEF_` ID. Unclear if intended = `OBS_`.
Not steady: note how often ("3 of 10 tries") and the conditions; a rare crash or wrong payment is still a defect.

## 2. A report the developer can use without asking
| Part | Rule |
|---|---|
| Title | `[Screen] what is wrong, when`: "[Checkout] total ignores the coupon after the quantity changes" |
| Steps | From a known state, shortest path, exact data |
| Expected | With its source: requirement ID, design, policy row, platform rule |
| Actual | What was seen, exact message. End with `Impact:` who is affected and what they cannot do |
| Evidence | Failed case IDs; screenshot, log line. Build, device, browser and account role in the steps |
| One defect, one report | Two problems = two IDs. Same cause on five screens = one ID that names the five |

No passwords, tokens or personal data in text or pictures. Facts, no blame.

## 3. Severity and priority
**Severity** = damage to the user or business. QA sets it by this table, not by feeling:
| Severity | Meaning | Example |
|---|---|---|
| Critical | Core flow blocked for everyone, data or money lost, security hole, no workaround | Double charge; data of another user visible |
| High | Important function broken, or a critical journey broken for a group of users | Card payment fails on Safari |
| Medium | Works partly, or there is a reasonable workaround | Filter resets after back |
| Low | Cosmetic or very small effect | Wrong alignment |

**Priority** = how soon to fix. QA proposes, the product owner decides in triage: P1 now, P2 before release, P3 next, P4 when possible.
They can differ: a wrong company name on the start page is Low severity and P1; a crash in a screen that is removed next week is High severity and P4.
Write the agreed priority in the Status cell: `Open, P1`.

## 4. Life of a defect
```
Open -> Confirmed -> Fixed (retest pending) -> Closed
  |         |                  |
  |         +-> Deferred       +-> Reopened -> ...
  +-> Rejected / Duplicate / Needs product input
```
| Status | Who sets it | Rule |
|---|---|---|
| Open | QA | Reproduced, reported |
| Confirmed | Developer or owner | Accepted as a defect |
| Fixed (retest pending) | Developer | **Still open for the sign-off** until QA has retested it |
| Closed (build, date, evidence) | QA only | Retest passed in the new build (`test-types.md`, Retest) and the neighbours were checked |
| Reopened | QA | Same problem again; keeps its ID |
| Deferred (who, until when) | Owner only | The risk is accepted; stays open in the numbers and in the residual risk |
| Rejected, Duplicate (of ID) | Agreed by QA and owner | With the reason. "Cannot reproduce" alone is not a reason |

The scripts read the **start** of the status: only `Closed`, `Rejected` and `Duplicate` leave the open list.

## 5. Triage (each round, 10 minutes)
Order: Critical and High, then broken critical journeys, then the rest. Decide for each: is it a defect, severity, priority, who fixes it, in which build.
QA prepares the list with a proposal; the team decides. A disagreement is written down with both reasons, not hidden by lowering the severity.

## 6. Root cause and escaped defects
For every Critical and High defect, and every defect found after release, add the cause to the closing status, e.g.
`Closed (1.4.2, 23-12-2026, TC_PAY_07; cause: requirement)`. Causes: requirement, design, code logic, integration, data, configuration, environment, third party.
Only the developer knows the real cause in the code; without their word write "cause: not known".

Escaped defect (found by users): 1. Reproduce. 2. Which stage should have caught it: review, plan, design, execution or validation? 3. Was there a case?
No case = which technique would have given one? Case passed = why can it not fail? 4. Look for the same mistake elsewhere.
5. Add the case and fix the process: a line in `GUIDELINES.md`, and in the skill when it helps every project.

## 7. Metrics
Show a number only with its meaning and the decision it supports. Always give the counts, not only a percent.
| Metric | Formula | Tells | Trap |
|---|---|---|---|
| Execution progress | executed / planned | Are we on plan? | Easy cases first looks like progress |
| Pass rate | passed / executed | State of the build | 98% with a broken payment is a no-go |
| Requirement coverage | in-scope requirements with a run case / all in-scope | What is untested | Covered once is not covered well |
| Critical journey result | journeys passed / journeys | Can users do their job? | Main number for the owner |
| Open defects | by severity and age | Release risk | Counting Low like Critical |
| Reopen rate | reopened / retested | Quality of fixes | - |
| Rejected rate | rejected / reported | Quality of our reports | Pushing testers not to report |
| Defect detection percentage | found before release / (before + after release) | How good testing was | Only known some weeks after release |
| Defect clusters | defects per module | Where to test deeper | Not a rating of people |
| Flaky rate | tests that change result without a change / all | Can we trust the suite? | Hidden by retries |
| Automation of critical journeys | automated / all critical journeys | Speed of regression | Percent of all cases says little |

Never use a metric to rate a person. Never publish a number that was not counted.
