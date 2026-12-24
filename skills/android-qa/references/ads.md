# Ads testing

This file: quick checks and the proof table, used in every lane run. The full procedure against an Ads Plan (placement matrix, suites S1-S10, log analysis, report) is `ads/SKILL.md`; pushing an ads JSON is the "Ads JSON" lane in `references/lanes.md` (`scripts/ads_push.py`). Android-wide ad rules for any app: `references/ads-apps.md` of `sr-qa`.

First confirm the build uses **test ad units** or the device is a registered test device. If neither is true,
load and look only; never tap an ad.

## Watch the ad log
`adb logcat -c`, walk the app, then `adb logcat -d | findstr /i "Ads onAd MobileAds AppLovin ca-app-pub"`.
The current screen: `adb shell dumpsys activity activities` (ad activity on top = full screen ad showing).

## Per placement (table: placement, type, screen/trigger, requested, filled, shown, verdict)
- Banner: correct screen and position, does not cover content or buttons, survives rotation and resume.
- Native: matches the design, has the "Ad" label, not clickable outside its own area, loading placeholder.
- Interstitial: only at natural breaks, frequency cap honoured, close works, app continues to the right screen.
- Rewarded: reward given only after completion, not given when closed early, clear opt-in.
- App open: on cold start / return only, not over another ad, not on top of permission or purchase dialogs.

## Proof per placement (from the log and a screenshot)
| Check | Evidence |
|---|---|
| Requested | A request / `loadAd` line with its unit ID |
| Filled | `onAdLoaded`, or `onAdFailedToLoad` with the code |
| Rendered | Slot filled on the screenshot, `onAdImpression` |
| Disabled | No request at all |
| Frequency cap | Second trigger inside the cap shows no ad |

AdMob load errors: 0 internal, 1 invalid request (often a wrong unit ID: always a bug), 2 network, 3 no fill (note it, retry once,
not a bug by itself on a live unit).

## Always check
- No ad, no-fill and offline: no blank gap, no freeze, the user is never blocked.
- Loading does not delay the first screen noticeably; no interstitial on app exit or on every tap.
- No ad near buttons that causes accidental taps.
- Premium / purchased user sees no ads. Consent form appears before the first request where required.
- Test unit IDs are not shipped in the release build, and live IDs are not used in debug builds.
- With an ads list or ads JSON: every enabled placement requests, disabled ones never do, nothing extra shows.
