# Extra lanes (run when the input is given, otherwise SKIPPED)

## UI vs Figma
One link per screen, to the exact frame. In the URL `node-id=12-34` is node `12:34` for the API.
1. Read the frame from the Figma link (Figma MCP): size, every visible element, colors, text styles, spacing, radius,
   states. This list is what the app is judged against. Export the frame as PNG. No access to the design: SKIPPED, never draw a substitute.
   **Save it for the next cycles:** PNG as `docs/design/<screen>.png`, link, theme, size, date and the exact values as a row in `docs/design/README.md`. Later
   cycles use these files; Figma is read again only for a new or changed frame.
2. Put the app in the same state (tab, data, theme, no dialog; clean status bar: `references/live-testing.md`). Screenshot with `adb exec-out screencap -p`.
3. With the step `shot <screen>` in `device/*.steps`, `device.py run` compares with the saved frame by itself. By hand:
   `python scripts/ui_compare.py --design docs/design/<screen>.png --shot shot.png --out reports/ui/<screen>` (needs `pillow`).
4. Look at the diff yourself; the score only shows where to look. Report missing/extra element, wrong color, font,
   spacing (more than 2 px), radius, text, icon or state. Real data instead of dummy text is not a bug (mark it `DATA`).
5. Result per screen: `| Element | Design | App | Verdict |`, for example `Header spacing | 24 px | 16 px | FAIL`.

## Firebase: Remote Config, Crashlytics, Analytics
Follow `references/firebase.md` of the `sr-qa` skill (both modes: Claude changes the values, or the user sets them).
Result rows go in `compatibility.md` (Type Remote Config, Analytics or Stability), one per value:
`| Key | Value set | Fetched (log) | Expected effect | Observed | Screenshot | Verdict |`.

## Ads JSON
Needs the override hook (`references/app-hooks.md`). Shape of the file: `assets/ads.example.json` (each placement: `id`, `type`,
`unit_id`, `enabled`). `python scripts/ads_push.py --json ads.json`, open every placement,
then `python scripts/ads_push.py --json ads.json --verify`, and always `python scripts/ads_push.py --cleanup`.
Fail: an enabled placement never requested, a disabled one requested, or a unit ID that is not in the JSON.
Checks per placement and error codes: `references/ads.md`.

## App QA hooks (debug builds only)
Give `references/app-hooks.md` to the developer: fetch interval 0, ads override file, QA status receiver, stable ids. Without them, say before starting which lane is slow or skipped.

## AI features (when the app generates content)
- Output must come from the input: compare summary / result with what was given; invented facts are a High bug.
- Silence, noise, empty or wrong-language input must not produce made-up text.
- Credits / usage limits: cancelled or failed actions must not consume them.
- A way to report offensive generated content exists (Play policy).
