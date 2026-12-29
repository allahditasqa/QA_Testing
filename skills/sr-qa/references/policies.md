# Policies and standards register

What a Sr QA must know, with a date on every row. QA reports a **risk with evidence**; legal compliance is decided by
the owner or their lawyer. Never write "GDPR compliant" or "PCI compliant" in a report.

Rules for this file
- `Checked` = the day the source page was opened. `Recheck` = after this day the row may not be used without opening the source.
- Status: **Confirmed** (read on the official page), **Secondary** (seen in search or other sources only: confirm before
  reporting a bug from it).
- `skill-audit.js` reports every row whose `Recheck` date has passed. Dates are `YYYY-MM-DD`.

## Google Play
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| PLAY-01 | New mobile apps and updates target API 36 (Wear, Automotive: 35; TV, XR: 34, see the page for their dates). Existing mobile apps need API 35 (other devices: lower, see the page) to stay available to new users on newer Android | 2026-08-31 | `apk-audit` target SDK | Confirmed | 2026-12-23 | 2027-03-23 | support.google.com/googleplay/android-developer/answer/11926878 |
| PLAY-02 | Updates must support 16 KB pages (apps targeting API 35+ with native code) | 2027-02-01 | ZIP: `zipalign -c -P 16 -v 4 app.apk`. ELF: every LOAD segment of each 64-bit `.so` aligned to at least 2**14 (`llvm-objdump -p`). Also the RELRO end alignment check of the source page. All must pass; then run on a 16 KB emulator (`getconf PAGE_SIZE` = 16384) | Confirmed | 2026-12-23 | 2027-02-01 | developer.android.com/guide/practices/page-sizes |
| PLAY-03 | Memory limits: P90 of anonymous RSS + swap and bitmap memory by RAM size. Example 4 GB phone, app: 2 GB foreground, 1 GB background. Bitmaps: 200 MB background, 400 MB cached | 2027-02-15 | `device-perf` memory for a trend; the verdict comes from Android vitals (Android 16+ devices; the vitals page says 13+ for memory). Games: GAME-07 | Confirmed | 2026-12-23 | 2027-02-15 | support.google.com/googleplay/android-developer/answer/18852573 |
| PLAY-04 | DEX over 10 MB (games 50 MB): at least 25% obfuscation, optimization and shrinking | 2027-02-15 | DEX size in the APK; ask the developer for the R8 setup | Confirmed | 2026-12-23 | 2027-02-15 | support.google.com/googleplay/android-developer/answer/18852573 |
| PLAY-05 | Contacts: use the contact picker unless broad access is core | 2027-01-27 | Manifest `READ_CONTACTS` compared with the features | Confirmed | 2026-12-23 | 2027-01-27 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-06 | Precise location needs a declaration; API 37+ uses the location button for one-time requests | 2027-01-27 | Manifest `ACCESS_FINE_LOCATION`, permission flow, ask for the declaration | Confirmed | 2026-12-23 | 2027-01-27 | support.google.com/googleplay/android-developer/answer/18100766 |
| PLAY-07 | `READ_CALL_LOG` not allowed for phone-call account verification | 2027-01-27 | Manifest and sign-up flow | Confirmed | 2026-12-23 | 2027-01-27 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-08 | Geofencing is no longer an approved foreground service use | 2027-01-27 | Foreground service types in the manifest | Confirmed | 2026-12-23 | 2027-01-27 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-09 | Eligibility discounts (e.g. student plan) state who qualifies, how it is verified and the later price | 2027-01-27 | Paywall text | Confirmed | 2026-12-23 | 2027-01-27 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-10 | Local network (API 37+) and manage-contacts permissions: core use only, with a declaration | 2027-08-25 | Manifest, ask for the declaration | Confirmed | 2026-12-23 | 2027-06-23 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-12 | AppFunctions follow all Play policies and do not deceive AI agents or bypass security | 2027-04-14 | Ask if the app exposes AppFunctions; review their names, descriptions and effects | Confirmed | 2026-12-23 | 2027-04-14 | support.google.com/googleplay/android-developer/table/12921780 |
| PLAY-11 | Developer verification and app registration | 2026-09-30 | Needs Play Console: ask the user | Confirmed | 2026-12-23 | 2027-03-23 | support.google.com/googleplay/android-developer/table/12921780 |

Checks per app (privacy, ads, payments, listing) are in the `android-qa` skill, `references/policy.md`.

## Apple App Store
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| IOS-01 | Built with Xcode 26 and the iOS 26 SDK or later | 2026-04-28 | Ask the developer; `DTSDKName` in Info.plist | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/support/upcoming-requirements |
| IOS-02 | iOS 27 SDK and minimum target iOS 15 (day not published) | 2027-04 | Same; `MinimumOSVersion` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/submitting |
| IOS-03 | Minimum target iOS 13 or later | 2026-09-09 | `MinimumOSVersion` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/support/upcoming-requirements |
| IOS-04 | New age rating questions answered | 2026-01-31 | Needs App Store Connect: ask the user | Confirmed | 2026-12-23 | 2027-06-23 | developer.apple.com/support/upcoming-requirements |
| IOS-05 | Guideline 1.2 and 1.3: user or AI content has filter, report, block and contact; Kids apps gate links and purchases | 2026-10-16 (page) | Report / block paths, parental gate. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-06 | Guideline 2.1 and 2.3: final build, working links, demo account, store metadata matches the app | 2026-10-16 (page) | Links, review login, listing against app. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-07 | Guideline 2.5.14: explicit consent and a clear indicator when the user is recorded | 2026-10-16 (page) | Consent before camera, microphone or screen recording. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-08 | Guideline 2.5.18: ads only in the main app, age fit, targeting info, no sensitive data, visible close button, report option | 2026-10-16 (page) | Each placement. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-09 | Guideline 3.1.1 and 3.1.2: digital unlocks use in-app purchase with restore; subscriptions last 7+ days and are clear; external links depend on the storefront | 2026-10-16 (page) | Paywall, restore, links. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-10 | Guideline 4.2 and 4.3: more than a repackaged website, no duplicate apps | 2026-10-16 (page) | Features; ask the owner. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-11 | Guideline 4.8: third party or social login needs an equivalent private login option (exceptions exist) | 2026-10-16 (page) | Login screen. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-12 | Guideline 5.1.1: privacy policy, consent and withdrawal, needed permissions only, account deletion in the app | 2026-10-16 (page) | Policy link, deny paths, delete account. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-13 | Guideline 5.1.2: permission before sharing data, also with third party AI; ATT before tracking | 2026-10-16 (page) | AI consent text, ATT refused path. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |
| IOS-14 | Guideline 5.6.1: rating prompt only through the Apple API | 2026-10-16 (page) | No custom rating popup. Details: `ios.md` | Confirmed | 2026-12-23 | 2027-03-23 | developer.apple.com/app-store/review/guidelines |

## Security
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| SEC-01 | OWASP Top 10:2025. A01 Access Control (now includes SSRF), A02 Misconfiguration, A03 Supply Chain, A04 Cryptography, A05 Injection, A06 Insecure Design, A07 Authentication, A08 Integrity, A09 Logging and Alerting, A10 Exceptional Conditions | 2025 | Tag each security case with its category; look for categories with no case | Confirmed | 2026-12-23 | 2027-06-23 | owasp.org/Top10/2025 |
| SEC-02 | Mobile: OWASP MASVS groups (storage, crypto, auth, network, platform, code, resilience, privacy) | - | Tag mobile security cases by group | Confirmed | 2026-12-24 | 2027-06-24 | mas.owasp.org/MASVS |
| SEC-03 | PCI DSS 4.0.1: payment page scripts are inventoried, authorized and checked (6.4.3) and tampering is detected (11.6.1). Removed from SAQ A only, with a script-attack condition | 2025-03-31 | List third party scripts on the payment page; card number never in URL, logs, storage or our own API | Secondary | 2026-12-23 | 2027-06-23 | pcisecuritystandards.org |

## Accessibility
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| A11Y-01 | Test against WCAG 2.2 AA (W3C Recommendation, 2024-12-12). ETSI lists EN 301 549 v4.1.1 (2026-09-02). Which EN version EU law cites was not found on an official page: ask the owner, do not assume | - | axe-core plus manual keyboard, zoom and screen reader | Confirmed | 2026-12-24 | 2027-06-24 | w3.org/TR/WCAG22; etsi.org/deliver/etsi_en/301500_301599/301549 |
| A11Y-02 | European Accessibility Act (Article 2): services to consumers after 2025-06-28 include e-commerce, consumer banking, e-books, passenger transport (website, app, ticketing), electronic communications and audiovisual media access; products include phones, computers, e-readers, payment and ticketing terminals. Exemptions not checked | 2025-06-28 | Ask if the product sells to EU consumers; then accessibility bugs in buy and login flows are at least High (our severity rule, not the Directive) | Confirmed | 2026-12-24 | 2027-06-24 | eur-lex.europa.eu (Directive 2019/882) |

## Privacy, AI and children
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| PRIV-01 | GDPR / ePrivacy (EU, UK): consent before non-essential cookies, reject as easy as accept, export and delete data | - | Network log before consent; reject path; deletion flow | Secondary | 2026-12-23 | 2027-06-23 | eur-lex.europa.eu (Regulation 2016/679) |
| PRIV-02 | US state laws (CCPA and others): opt out of sale or sharing, Global Privacy Control respected | - | Opt-out link; send the GPC header and compare trackers | Secondary | 2026-12-23 | 2027-06-23 | oag.ca.gov/privacy/ccpa |
| PRIV-03 | Children: COPPA (US, under 13), GDPR child consent, Play Families, Apple Kids | - | Age gate is neutral; no personalized ads or tracking for children. COPPA under 13 and the Rule amendment of 2025-04-22 are on ftc.gov; compliance dates, GDPR child age, Play Families and Apple Kids not checked | Secondary | 2026-12-24 | 2027-06-24 | ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa |
| AI-01 | EU AI Act Article 50: users are told they talk to an AI; AI content and deep fakes are disclosed. Applies from 2026-08-02 (Commission page, Article 113). A marking grace period for older systems to 2026-12-02 is reported only by secondary sources and is now past | 2026-08-02 | Disclosure visible before first use; label or metadata on generated files | Secondary | 2026-12-24 | 2027-03-24 | eur-lex.europa.eu (Regulation 2024/1689); digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai |
| HEALTH-01 | HIPAA (US health data): access limited, access logged, no patient data in logs, notifications or test data | - | Role checks, log review, lock screen notifications | Secondary | 2026-12-23 | 2027-06-23 | hhs.gov/hipaa |

## Games
Used by the `game-qa` skill, together with the store rows above.
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| GAME-01 | Google Play: odds of random virtual items from a purchase (loot boxes) are clearly shown before and close to the purchase. Bought in-app currency is used only in the game it was bought for | - | Every paid random item: odds text near the button, sum 100%, all languages; `economy-check.js odds` | Confirmed | 2026-12-29 | 2027-03-29 | support.google.com/googleplay/android-developer/answer/9858738 |
| GAME-02 | Apple 3.1.1: odds of each type of item shown before the purchase of random items; credits and in-game currency bought in the app do not expire; restore for restorable purchases | 2026-10-16 (page) | Odds text, currency after a long pause and an update, restore | Confirmed | 2026-12-29 | 2027-03-29 | developer.apple.com/app-store/review/guidelines |
| GAME-03 | Google Play ads: no full screen interstitial during play at the beginning of a level or content segment, none before the loading screen; closeable after 15 seconds. Rewarded ads the player chose are excepted, also ads that do not interrupt (after the score screen) | - | Every placement by state of the game; time until close | Confirmed | 2026-12-29 | 2027-03-29 | support.google.com/googleplay/android-developer/answer/9857753 |
| GAME-04 | Google Play: no payment (also items bought with money) for a chance to win a prize of real value, except licensed gambling apps. Loyalty points in games: fixed ratio only, not by chance or performance | - | Prizes, tournaments, exchange of coins into anything real | Confirmed | 2026-12-29 | 2027-03-29 | support.google.com/googleplay/android-developer/answer/9877032 |
| GAME-05 | Android vitals slow session: more than 25% of frames slower than 20 FPS (a second value uses 30 FPS), counted after the first minute. Not a core vital on the pages read; Google writes that Play will later steer players away from games that miss 20 FPS | - | `game-perf.js` on the weakest supported phone; real players: Play Console | Confirmed | 2026-12-29 | 2027-03-29 | developer.android.com/games/optimize/vitals/slow-session; support.google.com/googleplay/android-developer/answer/9844486 |
| GAME-06 | Google Play Families, ads shown to children or to players of unknown age: only self-certified ad SDKs, no personalized ads, no gambling content; ads that interrupt play, also rewarded ones, closeable after 5 seconds; neutral age screen for mixed audiences | - | Age screen, every ad format as a child, network log | Confirmed | 2026-12-29 | 2027-03-29 | support.google.com/googleplay/android-developer/answer/9893335 |
| GAME-07 | Memory limits for games (P90 of anonymous RSS + swap): foreground 2.25 GB on 4 GB phones, 2.75 on 6 GB, 3.5 on 8 GB, 4 on 12 GB. Can affect store visibility. The Google pages differ on the Android version (13+ or 16+) | 2027-02-15 | `game-perf.js` for a trend, verdict from Android vitals | Confirmed | 2026-12-29 | 2027-02-15 | developer.android.com/topic/performance/vitals; support.google.com/googleplay/android-developer/answer/18852573 |
| GAME-08 | Google Play Games Services, if used: sign-in, progress kept by cloud save, 10 or more achievements that can all be reached, 4 of them within an hour | - | Play the list; ask for the Play Console setup | Confirmed | 2026-12-29 | 2027-06-29 | developer.android.com/games/pgs/quality |
| GAME-09 | Apple 5.3: contests run by the developer with rules in the app; no in-app purchase of credit for real money gaming; such games need a licence and a limit by country. Read in a summary only | 2026-10-16 (page) | Contests, prizes, countries | Secondary | 2026-12-29 | 2027-03-29 | developer.apple.com/app-store/review/guidelines |
| GAME-10 | PEGI (Europe) since June 2026: paid random items lead to PEGI 16 or higher, time-limited offers and pressure to come back also count. Existing digital games are re-rated since October 2026. Read in a summary only | 2026-06 | Ask for the rating and the answers given; compare with shop, offers and chat in the build | Secondary | 2026-12-29 | 2027-03-29 | pegi.info/what-do-the-labels-mean |
| GAME-11 | ESRB (North America): label "In-Game Purchases (Includes Random Items)" when the player does not know before what a purchase gives, also when paid with bought currency | - | Store listing against the shop | Confirmed | 2026-12-29 | 2027-06-29 | esrb.org/ratings-guide |
| GAME-12 | EU consumer authorities, principles on in-game currency (not a law of their own): clear price before the purchase, no hidden costs or forced purchase of currency, right of withdrawal, care for children | 2025-03-21 | Can the player see what an item costs in real money? Note, the owner or lawyer decides | Confirmed | 2026-12-29 | 2027-06-29 | commission.europa.eu (coordinated actions: social media, online games and search engines) |

## Web ads
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| ADS-01 | Better Ads Standards (web only): pop-ups, prestitials, auto-play video with sound, large sticky ads, ad density over 30% (mobile) or 50% (desktop), and others on the page. `ads.txt` 1.1 and `app-ads.txt` 1.0 (IAB Tech Lab) list authorized sellers. Invalid traffic rules not checked | - | `references/ads-apps.md` | Confirmed | 2026-12-24 | 2027-06-24 | betterads.org/standards; iabtechlab.com/ads-txt |

## Testing standards
Used for words and methods (`qa-foundations.md`, `test-design.md`), not for bugs in a product.
| ID | Rule | In force | How QA checks | Status | Checked | Recheck | Source |
|---|---|---|---|---|---|---|---|
| STD-01 | ISTQB Foundation Level syllabus v4.0.1: principles, test activities, levels, types, techniques, risk, defect reports | 2024-09-15 | Our terms keep its meaning; a new version = compare the two foundation files | Confirmed | 2026-12-23 | 2027-06-23 | istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf |
| STD-02 | ISTQB Advanced Test Analyst syllabus v4.0: domain, combinatorial, CRUD, scenario, metamorphic testing, usability | v4.0 | Technique table of `test-design.md` | Confirmed | 2026-12-23 | 2027-06-23 | astqb.org/assets/documents/ISTQB-CTAL-TA-Syllabus-v4.0-EN-4.pdf |
| STD-03 | ISO/IEC 25010:2023 product quality model, 9 characteristics. Names read in STD-01 and STD-02, the paid ISO text was not opened | 2023 | Gap check in the plan | Secondary | 2026-12-23 | 2027-06-23 | iso.org/standard/78176.html |

## Using a row in a bug
Write the ID, the rule, what was seen, and the source link. If the row is **Secondary** or past `Recheck`, open the
official page first and update the row. No official text found = log it as an observation (`OBS_`), not a defect.
