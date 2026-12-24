# Accessibility - Test Cases

**Automation:** `tests/accessibility/a11y.spec.ts`  |  Run: `npm run test:a11y`

## Scope and notes
- Pages come from `test-data/site-map.json` (first 15). Read-only: only GET.
- axe-core finds only part of the problems. A clean scan does not mean the site is accessible.
- Manual, not automated: screen reader (NVDA, VoiceOver, TalkBack), colour contrast of images and text on images, captions, meaningful alt text, error messages read aloud, 400% zoom and text spacing.
- Expected results come from WCAG 2.2 AA (`sr-qa` `references/policies.md`, A11Y-01).
- Limits: TC_A11Y_02 counts any outline or box shadow as a visible focus style, so a decorative shadow can pass it: check focus by eye on key pages. TC_A11Y_03 uses a narrow window, not real browser zoom.

## A. Accessibility

| ID | Type | Title | Priority | Preconditions | Steps | Expected result |
| --- | --- | --- | --- | --- | --- | --- |
| TC_A11Y_01 | Accessibility | Scan every page with axe-core (WCAG 2.2 AA) and check there are no serious or critical violations | High | Site map is filled | 1. Open every page. 2. Run the axe-core scan. | No serious or critical violation on any page. |
| TC_A11Y_02 | Accessibility | Move through every page with the Tab key and check the focus is always visible and never trapped | High | Site map is filled | 1. Open a page. 2. Press Tab 25 times. 3. Watch the focus. | Focus moves on, every focused item shows a visible focus style. |
| TC_A11Y_03 | Accessibility | Zoom every page to 200 percent (a 640 px wide window) and check the content still fits without sideways scrolling | Medium | Site map is filled | 1. Set the window to 640 px wide. 2. Open every page. | No sideways scrolling on any page. |
