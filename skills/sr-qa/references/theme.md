# Theme testing (light, dark, system)

Run it on every web, Android and iOS project. No theme option and no reaction to the system setting: write
"no dark theme" in the report. That is an observation, not a bug, unless a requirement or design asks for it.

## Cases
| Check | Expected |
|---|---|
| Every main screen in light and in dark | Text, icons, borders and focus are visible; no white block in dark, no invisible text |
| Also: dialogs, sheets, menus, toasts, keyboard, empty, loading, error, disabled states, forms, tables, charts | Same theme as the screen |
| Splash / first paint, web views, legal pages, emails or exported files shown in the app | No bright flash in dark; content readable |
| Theme option Light / Dark / System (if offered) | Applies at once; "System" follows the device or browser |
| Change the theme while a screen is open, with typed data | Screen updates; data, scroll position and dialog are kept; no crash |
| Reload, restart, log out and in, new tab | The chosen theme stays |
| Contrast in both themes | 4.5:1 for normal text, 3:1 for large text and controls |
| Logos, images, illustrations, ads | Visible on both backgrounds; no white box around them |
| Design (Figma) has both themes | Compare each theme with its own design |

## How to switch
- **Web:** `page.emulateMedia({ colorScheme: 'dark' })` or `test.use({ colorScheme: 'dark' })`, and the site's own
  toggle too: they can disagree. Screenshot each page in both themes.
- **Android:** read the current value with `adb shell cmd uimode night`, set `adb shell cmd uimode night yes` / `no`,
  and restore the noted value at the end.
- **iOS simulator:** `xcrun simctl ui booted appearance dark` / `light`. Real device: Settings, Display.

Bug title says the theme, e.g. `[Settings] text invisible in dark theme`. Type: UI (Accessibility for contrast).
Screenshot of the failing theme, and of the other theme when it helps.
