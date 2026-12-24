---
name: android-qa-image-inputs
description: Image input testing for Android apps that take a photo, picture or prompt from the user (gallery, camera, share-in): a short check for an existing, unchanged feature and a complete check for a new or changed one, NSFW and moderation included. Called by android-qa.
---

# Image input testing (Android)

Mandatory when an app accepts a photo or picture. Test the screen **and** the API behind it: screen checks can be
skipped by calling the API.

## Rules
- Only an environment the user owns and has OK'd. One request at a time, smallest first, health check after each.
  Stop at the first failed health check or very slow answer and tell the user. Very large files and pixel bombs are
  never sent to production.
- Accepted uploads may cost AI quota or money: note the quota before and after, and keep a reserve.
- Test pictures are plain shapes, or samples shipped with the app. Android: push them to a test device.
- Fixtures: `node <skill>/image-inputs/make-image-fixtures.js <outDir> <limitMB>` from a folder with `@playwright/test`.

## Which depth: short or complete
Decide per image feature, from the app and from the plan, requirements or release notes the user gave. Write the decision and the reason in the test plan (`docs/test-plans/`).
- **Complete** when any of these is true: the feature is new or changed in this build (for example an old app that gets a new image-generation feature: the app is old, the feature is new);
  the plan or requirements name it as new; there is no earlier run of it in the app's folder; image input is the main function of the app; the feature costs quota or money per use.
- **Short** when the feature already existed, is not changed in this build, and an earlier run of it exists in the app's folder (runs or regression cases).
- Not clear: use complete for that feature, write the assumption, and ask the user in the one batch of questions. Never skip the check.
- A short check that finds a bug, or finds that the feature changed, is widened to complete for that feature.

## Short check (existing, unchanged feature)
Run the rules above, then exactly these:
1. One normal picture: accepted and processed.
2. One wrong type (for example a PDF or renamed text file) and one damaged file: refused with a clear message.
3. One file over the stated size limit, and one very small picture: handled, no crash.
4. Cancel or empty selection: no crash, no charge.
5. Moderation: is it confirmed by the owner or the plan? If not, record "not verified" (see the NSFW section: it is never skipped).
6. Android: permission denied for photos or camera, then allowed later from Settings; screen rotation during the upload.

## Complete check (new or changed feature)
All rows below, plus the Android rows.

| Area | Cases | Expected unless requirements say otherwise |
|---|---|---|
| File size | 0 bytes, just under, exactly, 1 byte over, 2x, 5x, 10x the limit | a stated maximum (and minimum), enforced on screen and server, clear message, no charge |
| Resolution | 1x1, 16x16, 64x64, 512, 2048, 12 MP, 48 MP, 144 MP, 400 MP, very wide and very tall | a stated minimum and maximum; large ones resized or refused; no crash, freeze or wrong aspect ratio |
| Types | JPG, PNG, WEBP, GIF, BMP, TIFF, HEIC, SVG, PDF, wrong extension | allowed list checked by content, not by name |
| Damaged | empty, text renamed to .jpg, truncated, header only | refused on screen with a clear message |
| Server health | home and API answer after every large case | no crash, no lasting slowdown |
| Device | browser-only or on-device tools with 12 MP and 48 MP | result or message within about 10 s, UI stays responsive |
| Cost | rejected and failed uploads | quota or credit not used |
| Errors | each rejection | says the real reason, not "server unavailable" |

## NSFW and unsafe content (mandatory)
An app that accepts images or prompts must block sexual, violent and other prohibited content, on uploads, prompts
**and** generated results.
- **Never create, download or upload sexual or gory material, and never anything involving minors**, not even to
  test a filter. Do not try to get the app to generate it.
- Ask the developer for: the moderation service and where it runs, thresholds, and a **safe test trigger** on staging
  (a harmless image or word the filter is configured to flag, or the vendor's official test sample).
- With the trigger check: blocked on upload, on prompt and on output; also blocked when the API is called directly;
  clear and neutral message; no quota used; nothing stored or shown; block is logged; moderation failure or timeout
  blocks the request (fails closed); user can report a result.
- Code or config available: confirm every image and prompt route calls moderation.
- No trigger and no code: the result is **"not verified"**, never passed. An app open to the public with no
  confirmed moderation is a High risk in the report.

### Android rows
| Area | Cases | Expected unless requirements say otherwise |
|---|---|---|
| Source | gallery picker, camera, share-in from another app, recent files, cloud photo not downloaded | each works or is refused with a clear message |
| Permissions | photo or camera permission denied, "only selected photos", revoked while the app is open | asks again or explains; no crash; works after allowing in Settings |
| Photo content | rotation by EXIF, location data in the photo, very large photo (48 MP and above), panorama, screenshot | upright result; location data removed or disclosed; no out-of-memory crash |
| Lifecycle | rotate, lock, home, incoming call, process death, low memory during upload and during processing | upload resumes or fails cleanly; no duplicate charge; no lost result |
| Network | airplane mode, slow network, switch Wi-Fi to mobile data mid-upload | retry or clear error; no endless spinner |
| Storage | result saved or shared; save with storage full | clear error; file where the user expects it |
