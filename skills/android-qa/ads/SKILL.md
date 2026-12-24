---
name: android-qa-ads
description: Ads testing specialist of the android-qa route. Plan, run and report QA testing of ads in an Android app against its Ads Plan (AdMob/Google Mobile Ads and wrappers). Covers placement and unit-ID verification, UI cut/overlap, duplicate or scroll-triggered requests, fail handling, ads-off, offline/network change, premium (no request), small-screen fallbacks and full-screen ad frequency, using adb devices and logcat. Use when asked to test, verify, audit or regression-test ads, an ads plan, ad placements or ad IDs.
---

# Ads Testing (Android)

Tests an app's ads against the **Ads Plan** (the source of truth) and produces a short dev-ready report. Works for any app: app-specific facts live in a **profile** (`templates/app-profile.json` (custom ad wrappers: `templates/wrapper-profile.example.json`)), never in this file.

## Related files of this route
Quick checks and the per-placement proof table: `references/ads.md`. Ads JSON push and verify (debug override hook): `references/lanes.md` and `scripts/ads_push.py`; its helpers do not replace `scripts/adtest.py` here (adb helpers, small-screen emulation, log analysis).

## Ground rules
- Test against the Ads Plan, not against what the code happens to do; log every difference as a mismatch.
- **Never modify the app's repo or live backends.** Build a throwaway copy (or use debug overrides) if a config must be forced; if a live service was touched, restore it and say so.
- Use only the user's/QA's registered test devices. Never click real ads. Real-ID builds on non-registered devices risk account invalidation; get explicit confirmation.
- Treat keys/secrets found in code as private: flag them, never reuse or copy them.
- Stop only processes you started. Run long walks in the background, one runner per device.

## Exact plan and missing or different plan
Never stop because the plan is missing or differs from the usual. Two cases:
- **Ads Plan given in the usual form** (the newer apps number their ad types 1-7): follow it exactly.
- **No plan, a partial plan, or a different scheme** (older apps use other type values, fewer ad types or other
  formats): adapt for that app. Build the matrix from the plan as written, and where the plan is absent derive it
  from the code, config and a walk of every screen. Map the app's own ad types to the formats in `reference.md`;
  a format the app does not use is "not applicable", not a failure. Run every suite that applies, using the
  app's own scheme for unit IDs, frequency and fallbacks. Without a written plan row, a result is "observed";
  only a row in a plan gives "passed".
- Record each assumption in the test plan. Ask the user only when genuinely unsure (for example whether a
  deviation from the usual scheme is intended or a bug), in one batch, and keep testing meanwhile.
- Only ads: layout of the rest of the screen, app features and design matching belong to `android-qa/ui` and
  `android-qa/functional`. A cut or overlapping ad is an ads finding; other layout issues go to `android-qa` as notes.
- Analyse and plan first (steps 1-3) before any device action. That is also the rule when called by `sr-qa`.

## Workflow (copy this checklist)
```
- [ ] 1. Intake   - Ads Plan, build/APK, devices, remote-config access, premium/ads-off switches. Ask if missing.
- [ ] 2. Analyse  - Read plan + code/config; build placement matrix; list plan/config/code mismatches
- [ ] 3. Plan     - Fill templates/test-plan.md; show the user BEFORE running; wait for OK on scope
- [ ] 4. Prepare  - Profile, devices, install, clear data, grant perms, force config (see reference.md#setup)
- [ ] 5. Execute  - Suites S1-S10 in order; save a log + screenshot per screen visit
- [ ] 6. Analyse  - scripts/analyze_logs.py on saved logs + review screenshots
- [ ] 7. Report   - templates/report.md, single-statement bullets
- [ ] 8. Cleanup  - restore device state (density, wifi), mention anything changed; update learnings.md
```

### 1-2. Intake and analysis
1. Ask for anything missing, but do not wait on it (see "Exact plan and missing or different plan"): Ads Plan link/file, app package + flavors (test-ID vs real-ID build), device serials, how to force ad config (Remote Config, debug flag, dev build), how to become premium, how to turn ads off.
2. Read the plan into a matrix: screen, placement, format, unit ID, frequency rule, on/off. Read the code/config to find every placement, unit ID, format fallback (small screen, in-scroll) and fail/cap logic. Note plan rows with no placement and placements with no plan row.
3. Create the profile from `templates/app-profile.json` (log patterns, home markers, screens). Detail: `reference.md#profile`.

### 3. Plan
Fill `templates/test-plan.md`, present it, and confirm scope. Don't skip: the user wants to see the plan first.

### 4-5. Prepare and execute
Run suites (full steps and pass criteria in `reference.md`, thresholds in `benchmarks.md`):
S1 unit-ID audit - S2 happy path/layout - S3 request hygiene - S4 ads-off - S5 fail cases - S6 offline/network - S7 premium - S8 screen sizes - S9 full-screen ads - S10 regression.
- Clear logs before each screen, wait the settle time, scroll 10 cycles, then save log + screenshot (`templates/walk_template.py`).
- Ad presence on modern devices is **not visible in uiautomator dumps**; judge from screenshots and logs.
- Verify with the **test-ID build first** (ads fill), then the **real-ID build** only for ID/fill verification.

### 6. Analyse
`python scripts/analyze_logs.py <profile.json> logs/*.txt` flags DUPLICATE, OVERLAP, LATE-REQUEST (scroll/refresh), UNRESOLVED, FAILED and NO-ACTIVITY. Add `--expect none` for ads-off/premium logs and `--expect fail` for forced-failure logs. Then view every screenshot for cut, overlap, blank gaps, ads over buttons/system bars.

### 7. Report
Use `templates/report.md`: Passed / Failed-Bugs / Mismatches / Not covered. **One statement per line**, short, concrete (screen, placement, observed vs expected, repro). Include severity. Never claim a case passed unless it was run; list unrun cases under Not covered with the reason. Example: `examples.md`.

### 8. Cleanup
Reset screen size/density, re-enable network, stop your processes, say which build is left on each device, and append new lessons to `learnings.md`.

## Scripts (Python 3 + adb; Windows/macOS/Linux)
- `scripts/adtest.py` - adb helpers + CLI (`devices`, `info`, `small`, `reset-screen`, `offline`, `online`, `shot`).
- `scripts/analyze_logs.py` - request-hygiene audit from a profile's `log_patterns`.
- `templates/walk_template.py` - per-screen walker to adapt.

## Files
- `reference.md` - suite steps, formats, adb recipes, log patterns, pitfalls
- `benchmarks.md` - pass/fail thresholds and severity guide
- `examples.md` - sample plan rows, sample report, profile example
- `learnings.md` - lessons from past runs (read first; append when you learn something)
