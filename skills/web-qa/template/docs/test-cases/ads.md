# Ads - Test Cases

**Automation:** `tests/ads/ads.spec.ts`  |  Run: `npm run test:ads`

## Scope and notes
- All cases are skipped when no ads are found, and the report should then say "Ads: not found".
- No ad is ever clicked. Every load of a live ad counts as an impression: each page is opened once per screen size
  and at most 5 pages are checked. Prefer a staging site with test ads.
- Manual: close button of interstitial or popup ads, sound, redirects after some time, wrong or inappropriate ads.

## A. Ads

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_ADS_01 | Ads | Open pages with ads and check no ad slot is left as an empty box | High | Site shows ads | 1. Open the pages on desktop and mobile size. | Every slot shows an ad or is collapsed. |
| TC_ADS_02 | Ads | Check ads fit inside the screen on desktop and mobile | Medium | Site shows ads | 1. Open the pages on desktop and mobile size. | No ad goes outside the screen. |
| TC_ADS_03 | Policy | Check ads do not cover links, buttons or fields | High | Site shows ads | 1. Open the pages on desktop and mobile size. | All controls stay clickable. |
| TC_ADS_04 | Policy | Check a sticky ad covers no more than 30 percent of the screen height | Medium | Site shows ads | 1. Open the pages on desktop and mobile size. | Sticky ads cover 30 percent or less. |
| TC_ADS_05 | Performance | Check the page does not jump while ads load (layout shift 0.1 or less) | Medium | Site shows ads | 1. Open the pages on desktop and mobile size. | Layout shift is 0.1 or less. |
| TC_ADS_06 | Policy | Check no popup or new tab opens and no media plays with sound on page load | High | Site shows ads | 1. Open the pages on desktop and mobile size. | No popup and no sound. |
| TC_ADS_07 | Ads | Check no ad slot ID is used twice on a page | Low | Site shows ads | 1. Open the pages on desktop and mobile size. | Every slot ID is unique. |
| TC_ADS_08 | Policy | Check no ad request is sent before the visitor answers the consent banner | High | Site shows ads | 1. Open the pages on desktop and mobile size. | No ad request before consent. |
| TC_ADS_09 | Ads | Open /ads.txt and check it lists the authorised ad sellers | Medium | Site shows ads | 1. Open the pages on desktop and mobile size. | ads.txt answers 200 with seller lines. |
| TC_ADS_10 | Stability | Block the ad networks and check the page still works | High | Site shows ads | 1. Open the pages on desktop and mobile size. | Page shows content without script errors. |
