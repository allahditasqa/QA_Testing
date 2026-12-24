---
name: android-qa-ui
description: UI testing of an Android app against its designs (Figma via Figwright, or images), plus layout checks, for the android-qa route. Works with exact designs, partial designs or none. Use when sr-qa calls it or the user names it.
---

# UI testing (Android)

Never stop because an input is missing or different. Follow what is given exactly; where something is missing,
adapt, write the assumption in the plan, and finish the testing. Ask only when genuinely unsure, batch the
questions, and never block the run on them.

## Needs
Designs (Figma link, or PNGs), build, device serial. Pick the path by what exists:

| Given | Path |
|---|---|
| Figma link or open Figma file, Figwright connected | **Figma path**: expected values come from Figwright |
| Figma given, Figwright not connected | Say so, use the image path or the no-design path, continue |
| PNG or screenshot designs only | **Image path**: compare by eye; values are "approx", never "passed" at pixel level |
| No designs | Layout checks and the consistency audit; design match is "not tested", with the reason |

Figma path setup: `ping`, then `list_files`. With more than one file open, claim the right one with `use_file`
before reading, or reads follow whichever tab was touched last. Use read tools only; never write to the user's
Figma file. If the user names a screen, not a node, find it with `search_nodes`.

## Analysis
- Figma path: `get_pages` and `search_nodes` list the design frames. Each frame is a requirement (`REQ-UI-001`...)
  with its node id. Note the frame width: it is the scale base.
- Map each app screen to a frame by name and content. A screen without a frame, or a frame without a screen, is a
  question; keep testing the rest. A different theme, language or extra screens: test what exists and record it.

## Test design: ground the expectations
Per frame, one screen per call: `get_design_context` for text, font family, size, weight and line height, colours
(token name and hex), padding, gap, direction, alignment, radius, borders and shadows. `get_component_api` for
component variants and states (default, pressed, disabled, selected, empty, error). `get_variable_defs` for light
and dark values. Measure from `get_design_context`, never off the image: `get_screenshot` is for the visual
comparison only. Put the values in the case's Expected column.

## Design match
For each designed screen, put the app in the same state, screenshot it with adb, and compare element by element:
present, text, colour, font, icon, spacing, corner radius, states. Real data in place of placeholder text is not a
bug.
- Scale: device width in px / design frame width in px. Compare in the same unit. Tolerance is +-2 px after
  scaling; beyond that is a mismatch. If the scale rule is unclear, record the assumption and continue.
  Verify the factor on the first run with two fixed values (for example the side margin and a button height) on
  each device, and record the factor in the project's `docs/product-brief.md`. Do not assume it.
- Platform differences are not mismatches: a design made for another platform (for example iOS) differs in status
  bar, home indicator, system font, navigation and tab names. Note them once, do not log them as bugs.
- Budget: the plan lists which screens get a numeric Figma comparison and which are visual only, so no screen is
  left visual by accident. Compare fixed values (margins, heights, radius, font size); widths flex.
- Design side: `get_screenshot` of the same node, and `save_screenshots` for evidence. Real pixels (logos,
  photos) from `save_image_fills`.
- App side: if a UI dump works, read bounds, text and colours from it; if it fails (animated screens), measure on
  the screenshot.
- Evidence: `evidence/ui/<screen>_app.png`, `<screen>_design.png`, `<screen>_values.md` (expected, actual, delta).
- Status: written Figma value and the app matches, with evidence: **passed**. No Figma value (image path, or
  nothing in the frame): **observed**. No design, or no way to read one: **not run**, with the reason.

## Presence-check mode
When the owner says the UI will differ from the design and only wants to know that nothing is missing or cut: do not
compare numbers. Build a feature-level table per Figma section (read-only `scan_text_nodes`; use the text diff only as a
helper because designs hold sample data): element, status (present, missing, not reached, not run), note. Open every
design feature in the app, scroll to the bottom of each screen, check nothing is cut or overlapping on every device,
and check every button works. Each missing element is its own bug or question; extra elements in the app are notes.
Save the table as `evidence/ui/presence.md`.

## Layout checks (no designs needed)
- Nothing cut or overlapping; keyboard does not hide inputs or buttons; content clear of system bars.
- Pickers and wheels: no duplicated items, smooth scrolling, each column moves alone (see `functional/references/interaction-checklist.md`).
- Small and large screen, font scale 1.3, large display size, dark and light theme. Restore each setting after.
- Every supported language: untranslated or truncated text, right-to-left layout.

## Consistency audit (no designs needed)
Same element type has the same size, colour and font across screens; spacing follows one rhythm (multiples of 4
or 8 dp); text is readable in both themes; touch targets are at least 48 dp. With no rule given, these are
"observed" or recommendations, not bugs.

## Judging
A difference from the design or broken layout is a bug. A usability opinion is a recommendation, listed apart.
Known false alarms before logging a bug: font rendering and weight rounding on Android, status bar, navigation
bar and cutout (not in the frame), scale rounding at non-integer densities, network images and ads, a design file
older than the build (ask the user once, in the batched questions).
