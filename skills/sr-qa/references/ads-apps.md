# Ads-based apps: what a Sr QA tests (Android, iOS, web)

Run the common list on every platform, then the platform part. IDs `TC_ADS_NN`, Type Ads (Policy for store/network rules).

## Safety first
- Never click a live ad. Use test units, a registered test device, or web test mode (`data-adtest="on"`, GPT test units).
- No automated clicking or repeated reloading of live ads: it is invalid traffic and can get the account suspended.
- Never complete a purchase or install from an ad.

## Evidence rules
- No ad log lines is **not** a pass: it means blocked or not verified (release build, DNS ad block, wrong filter).
- Never tap blindly to close an ad; find the close button on screen first, otherwise use back.
- Check for repeated requests of one placement and one unit ID shared by several placements (compare with the Ads Plan).
- Screen dumps can fail on constantly animating screens: use screenshots.

## Common (all platforms)
| Area | Check |
|---|---|
| Inventory | One table of every placement: screen, format, trigger, unit ID, frequency cap, premium behaviour |
| Load | Request, fill, no-fill, timeout, offline: no blank gap, spinner or blocked screen |
| Show | Right screen and moment; natural breaks only; never on launch before content, on exit or during a task |
| Close | Close button visible and works; back gesture; app returns to the right screen and state |
| Interrupts | Background, call, rotation, lock while an ad shows: no freeze, black screen or double reward |
| Audio | App audio pauses during the ad and resumes; mute / silent mode respected |
| Accidental clicks | No ad next to buttons, under thumbs, or moving content at tap time |
| Rewarded | Clear opt-in, reward only after completion, only once, survives app kill |
| Caps | Interval and per-session limits, counters after restart, no two full screen ads in a row |
| Remote control | Ads on/off, per placement flags and caps from remote config; safe default when fetch fails; kill switch |
| Premium | Purchased and restored users see no ads and no ad requests; expired users see ads again |
| Consent | Shown before the first request where required; accept, reject and manage all work; choice is saved and changeable |
| Children | Child directed tags set; only suitable ad content; no personalized ads |
| Mediation | Every network adapter initializes and fills in test mode (ad inspector / mediation test suite) |
| Revenue and analytics | Impression, click, reward and paid-revenue events fire once with correct placement |
| Quality | Start time, memory, battery, data and crashes compared with ads on and off; repeat full screen ads 10 times |
| Content | No inappropriate or misleading ads; a way to report a bad ad and the unit / creative ID to give the network |

## Android
Ad inspector, logcat, `AD_ID` permission matches Data safety, `APPLICATION_ID` in the manifest, ANR / crashes from ad
SDKs in Play vitals or Crashlytics, app open ad with splash, process death during a full screen ad. Details: `android-qa`. Games: also GAME-03 and `references/checklists.md` section 9 of `game-qa`.

## iOS
ATT prompt before tracking (allow and ask-not-to-track both work and show ads), usage description text,
`SKAdNetworkItems`, privacy manifest and App Privacy labels match the SDKs, safe area and notch, iPad layout,
no ads in widgets, extensions or notifications. Details: `ios.md`.

## Web
- `ads.txt` (and `app-ads.txt` for apps) present with correct publisher IDs.
- Consent banner (CMP) blocks ad and tracking requests until consent; reject works.
- Ad slots reserve space: no layout shift (CLS); ads load lazily below the fold and do not slow LCP / INP.
- Desktop, tablet and phone sizes: no overflow, covered content or sticky ads that hide buttons.
- Interstitials and popups follow Better Ads Standards (web ads only, `policies.md` ADS-01); no auto playing sound; no forced redirects or popunders.
- With an ad blocker or failed ad script the site still works.
- SPA route changes do not duplicate slots or refresh ads too often.
- Console and network: ad errors, mixed content, unexpected third party requests.
