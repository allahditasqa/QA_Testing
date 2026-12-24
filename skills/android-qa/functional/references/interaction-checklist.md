# Interaction and logic checklist (adapt to each app)

Owners judge an app against common sense and well-known app patterns, not only the written spec. Text, validation and
flow completion are not enough. At Test Design, pick the groups that fit this app's features, write cases for them, and
mark the rest "not applicable" with a reason. Never limit yourself to bug types found in earlier runs: look for every kind.

## Navigation
- A tap on a selection item only selects it; the user moves on with Next/Continue. Auto-navigation on tap is a bug.
- Back button and gesture on every screen, dialog, sheet and after process death. No dead ends, no loops, no duplicated screens in the back stack.
- Deep links and notification taps open the right screen; state kept on rotate, language change, background.

## Inputs and pickers
- Wheels, dials, date and time pickers: smooth scroll, no duplicated or missing items (for example AM listed 3 times), each column scrolls only itself, AM/PM once, 12/24 h follows the system, min/max, month ends, leap year.
- Keyboard type per field, keyboard covering a field or button, IME action key, paste, emoji, very long text, RTL text, trimmed spaces, duplicates, blank.

## Earned and locked states
- Badges, milestones, levels, achievements and share cards must match real progress for a fresh user, after reset, after delete, after date change. No early unlock, no share for a locked item, no double celebration.

## Settings and toggles
- Every switch changes behaviour or a visible number. Labels, counters and helper text follow its state. It persists after restart.
- Meaning matches reference apps (streak freeze, do not disturb, auto-renew): ask the owner when unsure.

## Counters and derived values
- Same number on every screen (streak, days, totals, percent). Plurals (1 day / 2 days). "Since" and start dates. Dates and months in the right language.
- Date travel forward and back, midnight, time zone, DST, clock changes.

## Permissions and prompts
- Asked at the right moment, once for a first-time user, a lighter prompt for a returning user. After deny, deny-forever, allow later.
- Repeated dialogs or priming screens; dialogs at every launch.

## Lifecycle
- Kill and restore, low memory, background and foreground, rotation, split screen, offline/online switch mid-action, slow network, reinstall, upgrade over the old version (data kept), clear data, log out and in, delete account end state.

## Notifications and alarms
- Times match settings; survive reboot (also vendor auto-start limits on OPPO/Xiaomi/others), time zone change, DND. Channels, tap target, language, no duplicates.
- Read the schedule with `dumpsys alarm` and `dumpsys notification`; inexact windows mean waiting is not a test.

## Multi-user and social
- Use all connected phones as different users. Add and remove (mutual?), own/invalid/duplicate code, daily limits, counts agree on every device, history and status labels, offline behaviour, what other users see (privacy of names).

## Money and numbers
- Rounding, currency format, large values, zero or negative, edit after progress, reset or archive, text wrapping of big amounts.

## Content and wording
- Gender or track wording, tone, untranslated or mixed-language strings, truncation, placeholders and sample data left in.

## UI states
- Empty, loading, error, offline and success states. Disabled and enabled buttons. Double and rapid taps. Long lists. Touch targets, contrast, font and display size, dark mode, screen-reader labels and focus order.
- Scroll every screen to the bottom and capture it (content below the fold is easy to miss).

## Consistency
- Same data edited in two flows with different controls; same label with different meaning; create flow vs edit flow.

## Security and privacy hygiene (note only; pentest is a separate skill)
- Personal data or tokens in logs, test hooks in a release build, exported components, backup flags.

## Spec gaps
- Elements in the design or doc that the app lacks, each listed separately; and the reverse (extra elements: note only).

## Added from the 24 Dec 2026 run (generic)
- **Changes without user action:** an icon, flag, label or count that differs between launches or tab switches. Relaunch and switch tabs several times and compare.
- **Personal text sent to a service:** a consent notice must appear before anything is sent. Test Allow, Not now, and the setting switched off.
- **Plans that split an amount or time:** the parts must add up to the total, or the screen must say why not.
- **Release or change notes:** every stated behaviour is a test case (for example "opens Home after the tick").
- **Time and date format after a language switch:** labels and times follow the language.
- **Log out and Delete:** a confirmation, then a clear signed-out screen, not a toast on the same screen.
- **Cold start while signed in:** must not show an entry screen again. Test guest and signed in separately.
- **Day 1 and empty-data screens:** no trend or percentage figure with nothing to compare.
- **Dates for one item must agree** in title, range and label.
