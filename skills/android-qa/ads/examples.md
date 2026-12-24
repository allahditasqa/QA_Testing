# Examples

## Placement matrix rows
| Screen | Placement | Format | Plan says | Unit (plan) | Result |
|---|---|---|---|---|---|
| Home | HOME_BOTTOM | anchored banner | ON | ca-app-pub-.../1111111111 | Pass (1 request, no overlap with nav) |
| List screen | LIST_BOTTOM | banner | ON | ca-app-pub-.../2222222222 | Fail: "No fill" on real ID, passes with test ID |

## Report (style to copy)
```
# Ads Test Report - Sample App 4.2 (2026-12-18)
Build appProd debug, Pixel 7 (large), a mid-range phone (medium), config v401.

## Passed
- All 16 unit IDs in the plan match the real-ID build exactly.
- Splash native and interstitial show; app-open is suppressed on splash.
- Offline: no interstitial, screens open, slots collapse without a gap.
- Each inner screen makes exactly one ad request per visit; 10 scroll cycles trigger none.

## Failed / Bugs
1. [High] List screen: Banner_Inside unit returns "No fill" on both devices, so no inner banner shows. Check unit status in AdMob.
2. [Med] Home: sticky upgrade card covers the scroll native and its CTA on large phones.
3. [Low] Pixel: ghost icon artefact on native.

## Plan vs Config vs Code mismatches
- Plan: app-open ON; live config has it false.
- Plan has a Drawer native; code has no placement for it.

## Not covered
- Premium: purchase flow unavailable on test account.
- Release build: not provided.
```

## Wrapper-SDK profile
See `templates/wrapper-profile.example.json` for a profile whose `log_patterns` match a custom ad wrapper.
