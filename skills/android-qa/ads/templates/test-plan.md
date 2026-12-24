# Ads Test Plan - <app> <version>
Build: <flavor/variant, versionName> | Devices: <large / medium / small> | Config: <Remote Config version or override file> | Date: <>

## Scope source
Ads Plan: <link>. Every row of the plan becomes a case below; rows with no code placement or code placements with no plan row go in "Mismatches".

## Matrix (one row per placement from the Ads Plan)
| # | Screen | Placement | Format | Plan says | Unit ID (plan) | Unit ID (build) | Result |
|---|--------|-----------|--------|-----------|----------------|-----------------|--------|

## Suites (tick when run; details in reference.md)
- [ ] S1 Unit-ID audit (plan vs build resources)
- [ ] S2 Happy path per placement (shows, correct format, no cut/overlap, UI still works)
- [ ] S3 Request hygiene (1 request per placement per visit, none on scroll, none overlapping)
- [ ] S4 Ads-off configs (all off / per-format off): no request, no gap
- [ ] S5 Fail cases (no fill, bad unit): collapse, fail-cap, no retry storm, screen works
- [ ] S6 Offline + network change (offline start, drop mid-load, restore)
- [ ] S7 Premium: ZERO ad requests
- [ ] S8 Small / medium / large screens (fallback formats)
- [ ] S9 Full-screen ads: frequency/counters, app-open, back/exit, no ad on splash/permission flows
- [ ] S10 Regression: rotate/resume/kill-restart

## Mismatches (plan vs remote config vs code)
## Not covered (and why)
