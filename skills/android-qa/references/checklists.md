# Android checklists

What can be tested. How deep comes from the risk, how to choose values from the technique: `references/test-design.md` of the `sr-qa` skill.

## Functional and stability
- Install, first launch, onboarding, update over the previous version (data kept), uninstall/reinstall
  (steps and `adb` errors: `references/test-types.md` of the `sr-qa` skill).
- Every screen, tab, drawer item and button; back button and gesture; no dead ends.
- Main user journeys end to end; create, edit, delete, save, share, search, settings persist after restart.
- Empty, loading and error states; invalid, empty, very long and emoji input.
- Interrupts: home and resume, recents, incoming call or notification, screen lock, rotation.
- Process death (`adb shell am kill <pkg>` while in background), then reopen.
- Double and rapid taps, repeated open/close of the same screen.
- Deep links, push notifications (foreground, background, killed), widgets if present.
- No crash, ANR or exception in logcat for any of the above.
- UX and logic pass (selection vs navigation, pickers, locked and earned states, toggles with a real effect, counters, notifications after reboot, create vs edit): `functional/references/interaction-checklist.md`. How the functional specialist designs and runs cases: `functional/SKILL.md`.

## UI, content, localization, accessibility
- Against Figma when a link is given: layout, spacing, colors, fonts, icons, states. Never judge missing design as a bug.
- No overlap, clipping or cut text; keyboard does not hide inputs or buttons; status/navigation bar (edge to edge).
- Theme: light, dark and system on every main screen, switch while open, choice kept after restart, contrast
  (full list: `references/theme.md` of the `sr-qa` skill).
- Small and large screen; font scale 1.3 and display size large.
- Every supported language: untranslated strings, truncation, RTL layout, date and number formats.
- Spelling, placeholder text, broken images, correct app name and icon.
- Usability: main task as a new user, one hand, small phone; steps, wrong turns, dead ends (`references/product-quality.md` of the `sr-qa` skill).
- Touch targets at least 48dp, contrast, content descriptions, TalkBack order on main screens.

## Security, permissions, policy
- `apk-audit` findings: debuggable, backup, cleartext, exported components, signing, target SDK.
- Each runtime permission: asked in context, deny, deny twice ("don't ask again"), allow later from Settings.
- No permission the features do not need.
- No tokens, passwords, emails or personal data in logcat or in shared storage.
- HTTPS only; login/session expiry; logout clears data; screenshots blocked on sensitive screens if required.
- Privacy policy and terms reachable; consent dialog (UMP) before ads where required; account deletion if accounts exist.
- Deeper static/dynamic analysis (MobSF, jadx) only if installed and the user asks.

## Performance
- `device-perf`: cold start (median of 5), memory, janky frames, crashes.
- Memory after repeating the main flow 10 times (growth that never comes back = suspected leak).
- Smooth scrolling on long lists; heavy actions show progress; battery and heat over a 10 minute session.
- APK/AAB size compared with the previous release.
- Test on a low-end device as well as a new one.

## Network
- Offline at launch and during a flow (`adb shell svc wifi disable` / `svc data disable`, restore after).
- Slow network, network switch Wi-Fi to mobile, retry after failure, no infinite spinner.

## Compatibility, flags, analytics, purchases
- Android versions from minSdk to latest; at least low, mid and latest device. Choose combinations pairwise (version x screen x language x
  theme) and prefer the devices the real users have (ask for the Play Console or analytics list).
- Remote Config: each flag on and off, default when fetch fails, restore the original values.
- Analytics events fire once for key actions (`adb shell setprop debug.firebase.analytics.app <pkg>`).
- In-app purchase/subscription (sandbox): buy, cancel, restore, pending, expired; premium removes ads.
