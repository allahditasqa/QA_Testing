# Domain knowledge packs

Pick the domain in the analysis stage and add its cases to the plan. A product can match several (a shop with AI chat =
E-commerce + AI). Domain rules give **risks and questions**; the expected result still comes from the requirements.
No pack for the domain: write one here first (same five columns), then test.

| Domain | Business rules to test | Worst bugs (Critical / High) | Ask the owner | Policies |
|---|---|---|---|---|
| E-commerce | Price = item + tax + shipping - discount at every step; stock at add, checkout and pay; coupon stacking, expiry, minimum; guest and login cart merge; partial refund and return | Wrong charge, oversell, order without payment or payment without order, another user's order visible | Tax and rounding rules, coupon rules, refund rules | SEC-03, A11Y-02, PRIV-01 |
| Payments / fintech / banking | Decimal money, rounding and currency; idempotent transfer (double tap, retry, timeout); limits per day and transaction; ledger = balance; pending, failed and reversed states; session timeout and step-up login; audit trail | Double debit, lost money, balance mismatch, access to another account | Limits, fees, cut-off times, KYC levels, regulator | SEC-01, SEC-03, A11Y-02 |
| Healthcare | Right patient on every screen; units and dose limits; allergy and interaction alerts; role access; appointment time zones; consent | Wrong patient data, wrong unit, data leak | Roles, regions, clinical owner who approves expected values | HEALTH-01, PRIV-01 |
| Education | Attempt limits, timer after reload or offline, autosave, grading and weights, roles (student, teacher, parent), certificates | Lost answers, wrong grade, answers visible before submit | Grading rules, age of students | PRIV-03, A11Y-01 |
| SaaS / B2B / CRM / ERP / HR | Tenant isolation, role matrix (every role x action, in UI and API), plan limits and seats, import / export, approval states, audit log | Data of another tenant, privilege escalation, lost bulk import | Role matrix, plan limits, workflow states | SEC-01, PRIV-01 |
| Social / chat / user content | Block, mute, report; privacy settings; delete everywhere; message order, duplicates and offline send; media limits; notification content | Private content visible, blocked user can contact, no report option | Moderation rules, age limits | PRIV-01, PRIV-03 |
| Media / streaming | Start time, quality change, resume position, subtitles, background and picture in picture, download expiry, device limit, region | Paid content free or blocked for payers, playback crash | Rights by region, plan limits | A11Y-01 |
| Games | Save and restore, economy (coins never negative or duplicated), rewards once, clock change, interrupts, fair matchmaking, frame rate and heat | Lost progress, item duplication, purchase not delivered | Economy table, loot odds, target devices. Rules per genre: `references/genres.md` of `game-qa` | GAME-01, GAME-02, GAME-03, GAME-04, GAME-05, GAME-06, GAME-07, PRIV-03 |
| Travel / booking | Time zones and daylight saving, last seat race, hold expiry, price change before pay, passenger name rules, cancel fee, multi-leg | Double booking, wrong date, wrong fee | Fare and cancel rules, suppliers' test systems | SEC-03, A11Y-02 |
| Delivery / logistics / ride | State machine (ordered to delivered), live location, address edge cases, reassign, offline driver, proof of delivery, fee by distance | Order lost, wrong address, driver tracked when off duty | State list, fee rules, zones | PLAY-06, PLAY-08 |
| Utility tools (PDF, photo, file, scanner) | Output opened and checked, not only the success message; big, corrupt, locked and odd-name files; quality and size; original not changed; temp files removed | Corrupt output, redacted text still in the file, user file lost or public | Size limits, where files are processed and when deleted; upload to an AI or cloud server: storage, deletion, location data in the photo (EXIF), server-side type and size checks (not only the browser). The main output must be tested: without it the sign-off is never "Signed off" | PRIV-01 |
| AI features | Result comes from the input; empty, noisy and wrong-language input; prompt injection through files and pages; refusal of unsafe requests; credits; same case repeated several times with a pass rate | Invented facts shown as true, leak of system prompt or another user's data, unsafe output | Quality bar and examples, model, limits, human review | AI-01, SEC-01, PRIV-01 |
| VPN / security / cleaner apps | Real IP and DNS changed, leak when the network drops, honest claims, protocol fallback, background permission use | Traffic leak, fake scan results | Server list, logging policy | PRIV-01 |
| IoT / smart device | Pairing, firmware update and interrupted update, offline device, several users, stale state | Device unusable after update, stranger controls it | Device matrix, recovery steps | PLAY-10, SEC-01 |
| Government / public service | Long forms with save, document upload, languages, old browsers, receipts and reference numbers | Submission lost, personal data exposed | Accessibility law, retention rules | A11Y-01, PRIV-01 |
| Real estate / classifieds | Search by map and filters, listing states, duplicate and fake listings, contact privacy, lead delivery | Seller contact leaked, sold item bookable | Listing states, verification | PRIV-01 |

## For every domain
1. Name the one thing the business cannot survive (lost money, leaked data, lost file). It gets the first and deepest tests.
2. Draw the states of the main object and test every allowed **and** forbidden move.
3. Money, time zones, roles and concurrency hide the worst bugs: at least one case each when present.
4. Test on test systems only; money, medical and personal data are always synthetic.
