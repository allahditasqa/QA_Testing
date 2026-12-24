---
name: android-qa-functional
description: Functional testing of an Android app on a real device or emulator for the android-qa route - flows, install and update, permissions, interrupts, offline, crashes. Use when sr-qa calls it or the user names it.
---

# Functional testing (Android)

## Needs (ask during Analysis, only what is missing)
Requirements, build (APK or installed package), device serial, test account (`.env`), sandbox purchase account
if purchases are in scope, what changed in this build.

## Exact inputs and missing inputs
Never stop because an input is missing or different. With written requirements, follow them exactly. Without
them, or with partial ones: explore the app first (walk every reachable screen and flow on the device, read the
store listing or `docs/product-brief.md` if present), list the features found as `REQ-F-001`..., and test those. Record each
assumption in the plan. Without a written expectation a case can only be "observed" or "failed" (crash, freeze,
dead end), never "passed". A feature that differs from the usual (a missing login, an extra step, fewer
screens) is tested as it is. Ask the user only when genuinely unsure whether something is intended, in one batch,
and keep testing meanwhile. Ads and design matching belong to other skills: note them, do not test them here.

## Design the cases
For every feature in the requirements (or found while exploring) write: the normal path, one wrong or empty input, one interruption and one
offline case. Then add the interaction and logic pass from `functional/references/interaction-checklist.md`, tailored to the app
(selection vs navigation, pickers, locked/earned states, toggles with real effect, counters, permission prompts,
lifecycle, notifications after reboot, multi-device social features, create vs edit consistency, spec gaps). Then add the app-wide checks from `references/checklists.md` (section Functional and stability: install and update, back, permissions, interrupts, process death, offline, rapid taps). Two the lab adds: settings kept after restart, and a failed step retried after the network returns.

## Execute
The device loop, `scripts/device.py`, `.steps` files and commands are in `references/live-testing.md`. Tooling lessons from real runs (launching, pickers, stale dumps, notifications, date travel, several phones) are in the section "Tooling lessons" of the same file. `functional/scripts/drive.py` and `setdate.py` are a fallback when `device.py` cannot read the screen.

## Pass criteria and false alarms
Passed = the written expected result was seen, with no crash or ANR.
Before logging a bug: re-run it, and rule out a server outage, slow network, DNS ad blocking, permissions
pre-granted by the automation tool, and a stale screen dump.

## Apps that take images
Mandatory: run `image-inputs/SKILL.md` (file size, resolution, types, damaged files, NSFW moderation)
from gallery, camera and share-to entry points, and watch for crash, ANR and memory use.
