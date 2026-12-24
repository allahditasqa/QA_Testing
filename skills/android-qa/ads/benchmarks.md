# Benchmarks (default thresholds; override in the test plan if the Ads Plan says otherwise)

| Check | Pass | Fail |
|---|---|---|
| Unit IDs vs plan | 100% exact match | any mismatch/blank/wrong format |
| Requests per placement per screen visit | exactly 1 | >=2, or request during scroll/idle after load |
| Overlapping requests for same slot | 0 | >=1 |
| Banner/native load time (test IDs, good network) | <= 5 s typical, <= 15 s max | no ad after 15 s with fill expected |
| Layout | no clipping, overlap, covered CTA/controls, blank gap | any |
| Ads off | 0 requests, 0 empty gap | any request or gap |
| Premium | 0 ad requests anywhere | any request |
| Offline | no crash, screens usable, slot collapsed, no full-screen ad | any block/crash |
| Fail | collapse + 1 logged error + cap/backoff respected | crash, retry storm, empty box, blocked navigation |
| Interstitial close | closable <= 2 taps, no stuck screen | stuck/ANR |
| Small screen (<640 dp height) | uses the smaller fallback, fully visible | cut/overlap/media ad too tall |
| Crashes during run | 0 | any |

## Severity
- **High**: crash/ANR, blocked navigation or content, premium user sees/requests ads, wrong unit ID in release build, ads shown where forbidden, repeated request storm.
- **Medium**: ad clipped/overlapping content, missing planned ad, wrong format/frequency, plan/config mismatch affecting revenue.
- **Low**: cosmetic (padding, tight spacing, artefacts), log noise.
