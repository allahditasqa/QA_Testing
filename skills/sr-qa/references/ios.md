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

## App Store review
- Built with the current required Xcode / iOS SDK (check developer.apple.com/support/upcoming-requirements).
- Digital goods use in-app purchase; restore works; price, period and trial clear; manage subscription.
- Account deletion inside the app when accounts can be created; a privacy focused login option next to social login.
- Ads only in the main app, closable, not targeted with sensitive data (guideline 2.5.18).
- No placeholder content, crashes or broken links; review login given to Apple works.
