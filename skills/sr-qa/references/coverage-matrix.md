# Coverage matrix: "is X done?" has one answer place

Keep `coverage.md` in the app folder from the first run. Update it at the end of every run. When the owner asks "was UI / functional / localization / offline testing done?",
answer from this file first, in the owner's words, and say plainly what was not covered.

| Area | Last build checked | Result | Not run, and why |
|---|---|---|---|
| Functional (main flows) | | | |
| Functional (notifications, reboot re-arm, time zone, date travel) | | | |
| UI (every screen, small screen, dark mode, large text) | | | |
| Localization (a sample of languages, one right-to-left, date and time format, plurals) | | | |
| Offline (cold start, use, sync, AI and social features, return of the connection) | | | |
| Devices (each vendor / OS version in scope) | | | |
| Accessibility | | | |
| Privacy and consent (data sent to a service, permissions) | | | |
| Install, update, data migration | | | |
| Regression of the last build | | | |

Rules:
- A row says what was done, never "done" alone: a count, the builds, the languages, the devices.
- A fix check of N bugs is not a regression pass. Write it as "fix check only".
- Skipped by the owner is written as "skipped by owner (date)". It stays visible.
- Never mark a row from memory of an older build: take it from the run's results file.
