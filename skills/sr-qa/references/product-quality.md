# Product view: test what matters to the user and the business

A product can pass every requirement and still fail its users. This file keeps the work pointed at the product. For full runs and
release decisions; in a focused task use only section 2 for the target. **Never invent users, numbers, goals or KPIs:** they come from
the owner, or are marked "Assumed" and confirmed later.

## 1. Product brief (one page, before the plan)
File: `docs/product-brief.md` (ready in every new project). Fill it from the quick look, the store page, the site and `domains.md`. Ask the owner
at most three questions in one message, only for what cannot be found and would change the plan:
1. Who is the main user, and what must they be able to do?
2. How does the product earn or save money, or what is it judged by?
3. What must never go wrong?

No answer: go on with "Assumed" lines and show them in the plan confirmation.

## 2. Critical journeys
A journey = a user reaches a goal, across screens. Usually 3 to 7 per product. They decide smoke, automation and the verdict.
| Journey | User | Why it matters | Risk | Covers |
|---|---|---|---|---|
| New user reaches the first result | First-time user | No second chance | High | Install or landing, sign-up, first success |
| User pays | Buyer | Income | High | Price, payment, confirmation, receipt, access |
| User comes back | Returning user | Retention | Medium | Login, saved data, notifications |

Each journey: main path end to end, its worst exception, a slow network, and the smallest supported device or screen.
A bug that breaks a critical journey for normal users is at least **High**, even if it looks small.

## 3. Focus by product stage
| Stage | Test most | Can be lighter |
|---|---|---|
| Idea or prototype | Requirement review, usability of the main task | Automation, full compatibility |
| First release (MVP) | Main journey, crash, data loss, security basics, store policy | Rare settings, visual detail |
| Growth | Regression, performance, payment, analytics, new devices and languages | - |
| Mature | Update and migration, old users' data, regression by impact, accessibility | Exploring unchanged areas |
| Hotfix | The fix, its neighbours, smoke of all critical journeys, rollback | Everything else: named in the report |
| End of life | Export of data, refunds, clear messages | New feature depth |

## 4. Is it usable? (Type Usability, IDs `TC_USE_`)
Walk the main task as a new user, without the documents. Note: steps, wrong turns, places where you had to guess, dead ends.
This is an **expert review**, not a test with real users: say so in the report. A problem without a requirement is an observation (`OBS_`)
with a proposal; it is a defect when the user cannot finish the task, loses data, or pays by mistake.

| Heuristic (Nielsen) | Check |
|---|---|
| System status is visible | Loading, progress, saved, failed: the user always knows |
| Words of the real world | No codes or internal terms; known icons |
| Control and freedom | Undo, cancel, back, close; no trap |
| Consistency and standards | Same word and place for the same action; platform habits |
| Error prevention | Limits shown before typing; confirmation before a loss |
| Recognition, not memory | Options visible; earlier input kept |
| Flexible and efficient | Shortcuts, search, defaults for frequent users |
| Simple design | Main action is clear; nothing competes with it |
| Errors can be repaired | Plain text: what happened, what to do; input is kept |
| Help | Findable where the question comes up |

Also check for dark patterns: hidden cost, forced continuity, hard cancel, guilt text, pre-ticked options. They cost trust and can break store or consumer rules.

## 5. User situations that teams forget
First use with no data; one item; thousands of items; user returns after months; user on an old version; expired premium; shared device; two
devices at once; left hand and small screen; sunlight; screen reader; slow phone; no network; another language; interrupted in the middle.

## 6. Release decision (go / no-go)
QA recommends, the product owner decides. Give them this, in business words first:
| Question | Answer in the report |
|---|---|
| Which critical journeys work? | Journey, result, evidence |
| What is broken, for whom, how often, is there a workaround? | Open defects with user impact |
| What was not tested, and what could happen? | Residual risk, one line each |
| What is the safest way to release? | Full, staged rollout, behind a flag, or wait |
| How do we go back? | Rollback or kill switch, and whether it was tried |
| Who accepts the open risk? | Name and date: filled in by the person, never by QA |

Do not write "40% of users are affected" without data. Write "every user who pays by card" or "number not known".

## 7. After the release (shift right)
- Smoke of the critical journeys on production, **read-only**, no real purchases, only with permission.
- Agree before release who watches what in the first 24 to 72 hours: crash-free users, errors, payment success, reviews, support tickets, and the
  value at which the rollout stops.
- Each production problem: could a test have found it? Which stage missed it? Follow the escaped defect steps in `defects-metrics.md`.
- Reviews and support tickets are a test basis: repeated complaints become journeys, risks or cases.
