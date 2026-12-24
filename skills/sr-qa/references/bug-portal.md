# Reporting bugs to the team bug portal

After **every** testing run that found bugs (full or focused), ask at the end whether to add them to the portal, in the
relevant project, current sprint, **To Do**. Creating tickets is visible to the whole team:
never create one without a clear yes for the exact list.

## Consent first (always)
Two separate yes answers, every time:
1. **Before opening the portal:** ask "Testing ho gai, N bugs mile. Inhein <portal name> mein <project> ke current sprint
   ke To Do mein add kar doon?" (portal name from the config file).
   No, unclear or no answer -> do not open the portal and do not report. Keep the bugs in `docs/defects/`.
2. **Before pressing Generate:** show the exact ticket list and ask again. The user may drop or edit bugs.
A yes from an earlier project, session or a config file never counts.

## Setup (once per computer)
`~/.claude/qa-portal.json` (local only, never in git):
```json
{ "name": "<portal name>", "url": "<portal address>", "status": "To Do", "qa": "<reporting QA name as shown in the portal>" }
```
If the file is missing, ask the user for these values and write it.

## Browser
Use **Claude in Chrome** (the user's own Chrome, already signed in). If it shows a login page, ask the user to sign
in themselves; never type a password. If Chrome is not connected, tell the user to connect the extension.

## Ask before reporting
1. Which project? Take the one that matches the tested app or site and name it in the question; ask if unsure.
2. Which sprint? Default: the current (active) sprint. A finished sprint takes no new tickets.
3. Which developer? Default: the developer listed in the sprint's Team.
4. Reporting QA: default from the config file.

## Where
- Android / iOS app -> **Mobile apps**; website or web app -> **Web apps**; game -> **Games**.
- Find the project with the filter box -> open it -> current sprint -> **View tickets** -> **Add ticket**.
- Project or active sprint not found: stop and ask. Do not create projects or sprints.

## Ticket fields
| Field | Value |
| --- | --- |
| Title (first screen, one line per ticket) | `[Screen or feature] what is wrong` |
| Description | Steps to reproduce, Expected, Actual, user impact, URL or build, device/browser, defect ID |
| Type | **Bug** |
| Severity (the priority) | Priority agreed in triage: P1 -> Urgent, P2 -> High, P3 -> Normal, P4 -> Low. None agreed: Critical -> Urgent, High -> High, Medium -> Normal, Low -> Low |
| Tag | the test type (Functional, UI, Performance ...) |
| Developer | chosen developer |
| QA | reporting QA |
| Status | from the config file (default **To Do**) |
| Start / End | today |
| Attach files | the bug screenshot from `docs/final-report/screenshots/` |

The form has two steps: titles, then **Next** shows the fields. Nothing is created until **Generate**.

## Steps
1. Read `docs/defects/*.md`. Only open confirmed `DEF_` bugs; `OBS_` only if the user asks.
2. Check the project's existing tickets; skip duplicates and say which.
3. Show a table (title, severity, test type, developer, QA, sprint, screenshot) and ask to create exactly these.
4. After a yes, fill the form, check every field, press **Generate** once.
5. Confirm the tickets appear, and write each ticket number in the defect log status (e.g. `Open (ticket #12)`).
Never press Delete, Start timer or change other people's tickets.

## Moving tickets to another status
Verification and status changes are separate steps.
1. Verify on the current build first; write the result per ticket ("verified on <build>, evidence <file>").
2. Show two lists: "verified, to move" and "not verified, stays". Ask for a yes for the exact list.
3. Move only that list, one by one. A ticket that was verified on an older build only stays where it is.
4. After moving, read the board again and report the count per status. If a ticket was moved by mistake, say so at once and move it back.
