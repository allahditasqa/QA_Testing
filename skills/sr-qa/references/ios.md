# iOS checklist

Running iOS tests needs a real iPhone / simulator with a Mac (Xcode, XCUITest, Appium or Maestro) or a TestFlight
build on the user's device. Without that, write the cases, guide the user's manual run and record only what they
report. Never mark an iOS case passed without evidence.

## Functional and device
Install from TestFlight, update keeps data, launch time, main flows, interrupts, background and kill, offline and slow
network, rotation, dark mode, Dynamic Type, VoiceOver, safe area, small iPhone and iPad, oldest supported iOS and latest,
deep / universal links, push, widgets, memory and crashes (Xcode Organizer, Crashlytics).

## Permissions and privacy
Each permission with a clear usage description; deny and allow later from Settings; ATT before tracking;
privacy manifest (`PrivacyInfo.xcprivacy`); App Privacy labels match behaviour; privacy policy link.

## App Store policy (App Review Guidelines)
Read on developer.apple.com/app-store/review/guidelines on 2026-12-23 (page updated 2026-10-16). Policies change: open the
page again before a release and before logging a policy bug. Quote the guideline number in the bug. QA reports the risk;
Apple decides approval.

| Guideline | Rule | QA checks |
|---|---|---|
| 1.2 User / AI content | Filter, report, block abusive users, published contact | Report and block exist and work |
| 1.3 Kids category | No external links or purchases without a parental gate; no third party analytics or ads (narrow exceptions) | Gate, network log |
| 2.1 Completeness | Final build, working URLs, no placeholder text, demo account for review | Every link, review login, backend up |
| 2.3 Accurate metadata | Name, screenshots, description and privacy details match the app | Compare store listing with the app |
| 2.5.14 Recording | Explicit consent and a clear indicator when camera, microphone, screen or input is recorded | Consent before recording, indicator visible |
| 2.5.18 Ads | Main app only (not widgets, extensions, notifications, keyboards, App Clips, watch); fit age rating; user can see targeting info; no sensitive data targeting; interstitials marked as ads with a clear, large close / skip button; a way to report a bad ad | Every placement, close button, report option |
| 3.1.1 In-app purchase | Digital features and content unlock only with in-app purchase; bought credits do not expire; restore exists; loot box odds shown. External purchase links: allowed on the US storefront, elsewhere only with an entitlement | Paywall, restore, odds, links per storefront |
| 3.1.2 Subscriptions | Ongoing value, at least 7 days, works on all the user devices, clear before purchase | Paywall text, second device |
| 4.2 Minimum functionality | More than a repackaged website or a list of links | App like features |
| 4.3 Spam | No copies under several bundle IDs, no app indistinguishable from existing ones | Ask the owner |
| 4.8 Login services | With third party or social login, also offer a login that collects only name and email, can hide the email and does not track for ads without consent (exceptions exist) | Login screen |
| 5.1.1 Data and consent | Privacy policy in the app and store (data, third parties, retention, deletion); consent and a way to withdraw it; only needed permissions; usable without login when accounts are not core; account deletion inside the app | Policy link, deny paths, delete account |
| 5.1.2 Data use | Permission before sharing data, including with third party AI; ATT before tracking; do not force push, location or tracking to use the app | AI consent text, ATT refused path |
| 5.6.1 Reviews | Rating prompt only through the Apple API | No custom rating popup |

## SDK and build
Built with the current required Xcode and iOS SDK: check developer.apple.com/support/upcoming-requirements.
