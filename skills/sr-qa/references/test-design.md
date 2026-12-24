# Test design: from risk to test cases

For every platform. Read it before writing cases. Terms: `qa-foundations.md`.

```
test basis -> test conditions (what) -> risk level -> technique -> coverage items -> cases (how) -> traceability
```

## 1. Risk first
Score each feature or condition with the product owner's facts, or mark the score "Assumed".
**Likelihood** 1 to 3: new or changed code, complex rules, many integrations, earlier bugs, little time.
**Impact** 1 to 3: money, data, trust, law, number of users, no workaround.

| Likelihood x impact | Risk = case priority | Test depth |
|---|---|---|
| 6, 9 | **High** | Two techniques or more, positive + negative + edge, all roles and states, automate |
| 3, 4 | **Medium** | One technique, main positive and negative, limits as edge |
| 1, 2 | **Low** | One check or a checklist; may be skipped if the report says so |

Run order: High risk first. Something that would stop all other tests (login, start, install) goes before everything.

## 2. Choose the technique by what the feature looks like
| The feature has | Technique | Minimum coverage |
|---|---|---|
| An input with groups of values that behave the same | **Equivalence partitioning** | One value of every valid **and** invalid group; only one invalid value per case |
| A limit: length, amount, date, count, size | **Boundary value analysis** | 2-value: each limit and its neighbour outside. High risk, 3-value: each of these with both neighbours |
| Several conditions that decide together (coupon, fee, permission) | **Decision table** | Every possible rule (column) once |
| States or a lifecycle (order, subscription, login, player) | **State transition** | Every valid move, and every forbidden move that could cost something |
| Many settings to combine (browser x language x plan) | **Pairwise** (combinatorial) | Every pair of values once, plus combinations known to fail |
| Records that are made and changed | **CRUD matrix** | Create, read, update, delete for each record type and role; read again after every change |
| A user goal over several screens | **Scenario / use case** | Main path, each alternative path, each exception |
| No exact expected value (AI, search, ranking, filters) | **Metamorphic** | A relation that must hold: a stricter filter never gives more results; same input in another order gives the same total |
| Known weak points, earlier bugs | **Error guessing**, checklist | The list of section 4 |
| Little documentation, new or strange area | **Exploratory** with a charter | Time-boxed session (`test-types.md`) |
| Code is available | **White-box**: statement and branch coverage | Every branch of risky logic (money, dates, rights) |

Combine them: a scenario gives the path, partitions and limits give its data, a decision table gives its rules.

## 3. Short examples
**Partitions and boundaries.** Password 8 to 64 characters. Groups: too short, valid, too long, empty, not allowed characters.
2-value boundaries: 7, 8, 64, 65. 3-value: 6, 7, 8, 9, 63, 64, 65, 66. A test with 20 characters alone would miss `<` written instead of `<=`.

**Decision table.** Coupon, minimum cart value:
| | Rule 1 | Rule 2 | Rule 3 |
|---|---|---|---|
| Coupon valid | Yes | Yes | No |
| Cart reaches the minimum | Yes | No | - |
| **Result** | Discount | Message: minimum not reached | Message: coupon not valid |

"-" = does not matter. Check: is any possible combination missing, do two rules contradict? A gap here is a requirement defect: ask.
High risk: do not merge with "-", test every column of the full table.

**State transition.** Order: Created -> Paid -> Shipped -> Delivered, Paid -> Refunded, Created -> Cancelled.
Valid: 5 moves = at least 5 checks. Forbidden and expensive: refund twice, cancel after shipping, pay a cancelled order.
Also try each with back button, double tap, second tab or device.

**Pairwise.** 3 browsers x 2 languages x 2 plans = 12 combinations, but 6 cases cover every pair:
Chrome-en-free, Chrome-ar-premium, Safari-en-premium, Safari-ar-free, Firefox-en-free, Firefox-ar-premium.
More than 4 settings: use a tool (for example PICT) instead of doing it by hand. Remove impossible combinations first.

**CRUD.** Rows = actions, columns = record types, cells = C, R, U, D. An empty cell is a question: "Can a user never delete an address?"

**Use case.** Buy as a guest. Main: add, address, pay, confirmation. Alternatives: coupon, other delivery, log in on the way.
Exceptions: card declined, item sold out while paying, network lost after Pay.

## 3a. Positive, negative, edge and every corner
High risk features get all three kinds, Medium at least positive and negative, Low one check, **written and run**. When in doubt write all three. Case groups are named "Positive", "Negative" and "Edge"; the traceability script counts them and
fails when a High risk requirement misses one.

Then go through the corners once per feature. Each corner is a case, or one line in the plan why it does not apply:
| Corner | Ask |
|---|---|
| Data | Valid, invalid, empty, limit, too long, special characters, duplicate |
| Order and time | Wrong order, double tap, back in the middle, expired, other time zone |
| State | First use, returning, logged out, expired plan, nothing there, very many |
| Rights | Each role, no permission, permission taken away later |
| Interruption | Background, call, rotation, app killed, reload, second tab |
| Network | Offline, slow, lost while saving |
| Environment | Small and large screen, oldest and newest version, theme, language, large font |
| After the action | Saved after a restart, right on the other screens, no duplicate, undo or delete works |
| Around it | Ads, purchase, analytics, notification that the feature touches |

"All corners" means every row was decided, not every combination was run: exhaustive testing is impossible, so risk sets the depth (section 1).

## 4. Error guessing list (use on every form and flow)
Empty, only spaces, spaces around, very long, 0, negative, decimals, leading zero, emoji, accents, right to left text, `<script>`, quotes, copy and
paste, autofill, 29 February, end of month, midnight, other time zone, wrong clock, double tap, back, refresh, two tabs, session expired,
network lost at the worst moment, permission taken away, storage full, first item, last item, no item, many items.

## 5. A good test case
- One goal, one reason to fail. Steps that another person can repeat without asking.
- Exact data and an **expected result that can be checked**, taken from the test basis. "Works correctly" is not a result.
- Independent: sets its own state, does not need another case to run first.
- Linked to a requirement, a journey or a risk. No link = why does it exist?
- For every High condition a positive, a negative and an edge case. A set of only happy paths is not finished.
- **Exact and repeatable:** start state, labels in quotes, real data, one action per step, a result that can be read on the screen. The next cycle is run
  by a script from these steps (`rerun.md`). It must also work when it is started again after being cut in the middle.
- It can fail: think of the bug it would catch. No answer = delete it.

## 6. Test data
List what is needed before execution: accounts per role and state (new, active, expired, premium), limits, languages, files (normal, empty, huge,
corrupt). Synthetic only, never copied from real users. Say who creates it, how it is reset, and what must not be shared between parallel runs.

## 7. Review the set before running it (5 minutes)
1. Every in-scope requirement and critical journey has a case (`npm run trace`, Android: `node scripts/traceability.js`).
2. The worst bugs of the domain (`domains.md`) each have a case.
3. Technique and coverage are written in the plan ("Risk and test design"), so another tester sees why these cases were chosen.
4. No duplicates, no case whose expected result was read from the app.
