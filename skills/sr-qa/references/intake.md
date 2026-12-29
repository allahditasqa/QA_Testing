# Testing flow: ask first, then test only what was chosen

Used every time an app or a website arrives.

```
URL / APK arrives
  -> 1. Is the work already limited? ("sirf login", a requirement, a bug)  yes -> focused-task.md, no checklist
  -> 2. "Poori testing" / "sab test karo" said?                            yes -> all types that fit, no checklist
  -> 3. Quick look (max 2 minutes, read-only)
  -> 4. Show the checklist, wait for the answer
  -> 5. Confirm the plan in 3 lines
  -> 6. Test only the chosen types
  -> 7. Report: chosen types with results, the rest as "Not selected"
```

## 1. Quick look (only to make the checklist useful, no testing yet)
First the permission rule: is it the user's own product, or do they have permission? If that is unclear, ask before you open anything.
- **Web**: open the start page once. Note: login, ads, payment or premium, languages, forms, API calls in the network tab.
- **APK**: read it on the computer, nothing on the phone: `aapt dump badging app.apk` (in the Android build-tools) shows package, version, languages,
  permissions. `com.android.vending.BILLING` = sells something. `com.google.android.gms.permission.AD_ID` = ads or analytics likely.
- A game (engine library such as `libunity.so`, `application-isGame`): `game-qa`; show rows 17 to 22 too.
- Find the domain in `domains.md`. Guess the main user and the 3 to 7 critical journeys (`product-quality.md`): they decide which types get **R**.

## 2. Checklist
Show it in the user's language, in one message, with one line on top: what the product is and what was found.
Mark each type: **R** recommended (with the reason found), empty = possible, **-** = not found in this product.

| No | Type | What is tested |
|---|---|---|
| | **A. Basics** | |
| 1 | Functional | Main flows, forms, buttons, wrong input |
| 2 | UI and usability | Layout, states, design (Figma if given); can a new user finish the main task? |
| 3 | Content | Text, images, links, placeholders |
| 4 | Stability | Crashes, ANR, console errors, bad network |
| | **B. Users and devices** | |
| 5 | Compatibility | Browsers, screen sizes, OS versions |
| 6 | Accessibility | Keyboard, screen reader, contrast |
| 7 | Localization | Languages, right to left, dates, currency |
| 8 | Permission | Allow, deny, change later (mobile; web: camera, location, notifications) |
| | **C. Quality and risk** | |
| 9 | Performance | Start and load time, memory, smoothness |
| 10 | Security (basic) | Headers, access, data leaks, release settings |
| 11 | Policy | Play Store / App Store, privacy, consent |
| 12 | Install / Update | Fresh install, update keeps data |
| | **D. Business** | |
| 13 | Ads | Placement, loading, closing (never a live click) |
| 14 | Subscription | Paywall, purchase, restore (sandbox only) |
| 15 | Analytics | Events right and once |
| 16 | API | Status, fields, access, errors |
| | **E. Games** (only when the product is a game) | |
| 17 | Gameplay and levels | Core loop, controls, physics, every level can be finished, tutorial |
| 18 | Save and progress | Kill, update, new phone, two devices: nothing lost |
| 19 | Economy and loot | Coins, rewards once, shop, odds against the published table |
| 20 | Live events and multiplayer | Timers, season pass, matches, reconnect (two phones, test server) |
| 21 | Graphics, audio, frame rate | FPS, heat, memory while playing, sound, picture errors |
| 22 | Playtest | Plan and sheet for real players: difficulty and fun are judged by people |

Below the table: "Only on request: Load, Unit, SEO, Exploratory session, Retest of old bugs."
Then ask three things in the same message:
1. Which numbers? ("1,2,5", "recommended", or "sab")
2. Depth: **Smoke** (only the most important cases) or **Full**?
3. Anything to leave alone, what must never go wrong in this product, and what is missing for the chosen types (table below).

If a question tool with buttons is available (`AskUserQuestion`): show the table in chat first, then one multi-select question per group A to D (games: A to E), with
the recommended options first. No button tool: the numbered table is enough.

Rules
- Do not start testing, create a project or install anything before the answer.
- Ask once. An unclear answer gets one short question, not the whole list again.
- "Recommended" or "jo theek lage" = the R types. No answer possible (scheduled or automatic run) = the R types that need no
  missing input, and say so at the top of the report.
- A type marked "-" can still be chosen: test it and report what was found.
- Do not push for more. If a skipped type has a serious risk (payments without Security or Subscription), say it in one line, once.

## 3. Needed input per type
| Type | Ask for | Without it |
|---|---|---|
| Functional | Requirements, test account | Results are Observed; screens behind login not tested |
| UI | Figma link | General UI checks only |
| Localization | Language list | Languages found in the product |
| Install / Update | Old live build and new build | Only fresh install |
| Ads | Ads plan, test build | Look only, no clicks |
| Subscription | Plans, sandbox account | Paywall text only |
| Analytics | Event plan, debug access | Observed only |
| API | Endpoint list, test server, two test users | Read-only checks |
| Policy | Store console facts | Those rows are "Not verified" |
| Load | Test server, written yes, goal in numbers | Not done |
| Gameplay, levels | Design document or level list, cheat menu | Observed; only the levels that were reached |
| Economy, loot | Economy table, published odds, draw log or debug command | Sums and double rewards only, odds "Not verified" |
| Multiplayer | Two phones, two accounts, test server | One side only |

## 4. Confirm in 3 lines, then start
"Test hoga: Functional, UI, Ads (Full). Sab se pehle: signup aur payment (High risk). Nahi hoga: baqi sab. Chahiye: test account; baghair us ke login ke andar wale screens Not tested."
This confirmation is the plan approval of `workflow.md`; the user's choice was the yes, so go on without another question unless
something needed is missing or a step needs its own consent.

## 5. Testing the chosen types
- Follow `web-qa`, `android-qa` or `game-qa`, but run only the lanes, scripts and case files of the chosen types. "Mandatory" lanes (policy, ads,
  audit, site-health) run only when their type was chosen or all types were chosen. **Safety rules and consent steps are never optional.**
- Exploring screens is allowed as far as the chosen types need it.
- Order: Stability and Functional smoke first, then by risk (`test-design.md` section 1). If the build is unusable, stop and tell the user.
- Smoke = High cases of the chosen types. Full = all their cases.
- How to test each type: `test-types.md`, `type-details.md`, `ads-apps.md`, `subscriptions.md`, `firebase.md`, `policies.md`.
- A problem of a type that was not chosen: one line under "Also noticed". A crash, data leak or wrong charge is told at once.
- The user may add or drop a type at any time: update the plan line and go on.

## 6. Report
- Critical journeys first (works / broken / not tested), then results by chosen type, bugs with user impact, and what could not be tested and why.
- A line "Not selected by the user: ..." with all other types, so nobody thinks they passed.
- The verdict names its scope: "Signed off for Functional and UI only". A release sign-off needs all types that fit the product.
