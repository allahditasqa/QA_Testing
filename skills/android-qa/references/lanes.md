# Extra lanes (run when the input is given, otherwise SKIPPED)

## UI vs Figma
1. Read the frame from the Figma link (Figma MCP): size, elements, colors, text styles, spacing, radius. Export it as PNG.
2. Put the app in the same state (tab, data, theme). Screenshot with `adb exec-out screencap -p`.
3. `python scripts/ui_compare.py --design design.png --shot shot.png --out reports/ui/<screen>` (needs `pillow`).
4. Look at the diff yourself; the score only shows where to look. Report missing/extra element, wrong color, font,
   spacing (more than 2 px), radius, text, icon or state. Real data instead of dummy text is not a bug.

## Firebase: Remote Config, Crashlytics, Analytics
Follow `references/firebase.md` of the `sr-qa` skill (both modes: Claude changes the values, or the user sets them).
Result rows go in `compatibility.md` (Type Remote Config, Analytics or Stability).

## Ads JSON
Needs the override hook below. `python scripts/ads_push.py --json ads.json`, open every placement,
then `python scripts/ads_push.py --json ads.json --verify`, and always `python scripts/ads_push.py --cleanup`.
Fail: an enabled placement never requested, a disabled one requested, or a unit ID that is not in the JSON.

## App QA hooks (give this to the developer; debug builds only)
- Remote Config `minimumFetchIntervalInSeconds = 0`.
- Read `getExternalFilesDir(null)/qa/ads_override.json` before the remote ads config, and log
  `Log.i("QA", "ads_config source=override")`.
- `android:id` / `testTag` on interactive views and `contentDescription` on icon buttons.
Without them, say before starting which lane is slow or skipped.

## AI features (when the app generates content)
- Output must come from the input: compare summary / result with what was given; invented facts are a High bug.
- Silence, noise, empty or wrong-language input must not produce made-up text.
- Credits / usage limits: cancelled or failed actions must not consume them.
- A way to report offensive generated content exists (Play policy).
