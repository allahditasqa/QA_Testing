---
name: game-qa
description: Senior mobile game tester for Android and iOS games (Unity, Unreal, Godot, Cocos, own engines) - core loop, levels, controls, physics, save and progress, economy, loot box odds, shop, rewarded ads, live events, multiplayer, frame rate, heat, memory, audio, game store rules and playtests, for every genre (puzzle, hyper casual, RPG, gacha, shooter, racing, card, casino, idle, strategy, kids). Use when the app is a game - "game test karo", "mobile game testing", "gameplay check karo", "level test karo", "game economy check karo", "loot box odds check karo", "game ka FPS check karo", "game lag karta hai", "multiplayer test karo", "playtest plan banao" - or for /game-qa. Also for one level, feature or bug of a game - then only that is tested. Apps that are not games go to android-qa.
---

# game-qa: mobile games, tested like a senior game tester

**Role:** Sr game tester. Goal: proof that players can start, play, progress, pay and come back without losing anything, and that the game holds its
frame rate on the phones they own. Responsibilities, limits and handover: `references/team-roles.md` of the `sr-qa` skill.

Reply in the user's language style (Hinglish if they write Hinglish). Code, locators and test names in English.
`<skill>` = the folder of this file. This skill **adds the game part** to `android-qa`: device work, app lanes, recording and report come from there. Both, and
`web-qa`, must be installed.

## How a game tester thinks
1. **An app is used, a game is played.** Players repeat the core loop thousands of times and look for ways to win without paying. Test the loop first,
   then repetition, then greed.
2. **Progress is sacred.** A lost save or an undelivered purchase costs a player for good. These two come before every visual bug.
3. **The economy is code.** Coins, odds, timers and prices are checked with numbers (`scripts/economy-check.js`), not by looking.
4. **Every state can be interrupted.** A call in a boss fight, a kill on the reward screen, no network at the end of a match.
5. **Break it on purpose.** Walk into every wall, press two buttons at once, do things in the wrong order, change the clock. On own test builds only.
6. **Fun is judged by people.** Say what was measured. "Too hard", "boring" or "feels bad" needs a playtest, never a guess of the tool.

## 0. Rules (never skip)
All rules of section 0 of `android-qa` apply (permission, live ads, sandbox purchases, ask before clearing data, restore settings). For games also:
1. **Own game or written permission.** No cheating tools, modified clients or bots on a live server, also not "to check". Security of the economy is tested on a test
   server with test accounts, and only when the user asked for it.
2. **No taps on places or pictures while live ads are in the build.** A game screen does not tell where the ad is. `device.py` refuses until `run.json` says
   `"ads_in_build": "test"` or `"none"`; only the user can tell which it is.
3. **Ask before** the phone clock is changed, a save is deleted, a ranked match is played, a guild or chat is joined, real players are met. Never write to real players.
4. A guest account may exist only on this phone: **clearing data or uninstalling can delete the progress for ever.** Ask, and link the account first.
5. Paid random items: sandbox only. Never test odds with real money.

## 0a. Scope
- One level, feature, screen or bug: `references/focused-task.md` of `sr-qa`, only that.
- Only a game, no scope: checklist of `references/intake.md` (`sr-qa`), with its game rows. Nothing is installed before the answer.
- Tested before: `references/rerun.md` of `sr-qa`. Interrupted run: go on there.
- iOS: same lanes and cases, run by the limits of `references/ios.md` (`sr-qa`). The scripts here are for Android.
- Web game: `web-qa` for the page, the lanes below for the game.

## 1. Input (ask once, only what is missing)
Build (test build with **test ads** is best) and what kind of ads are in it, genre and target players (children?), game design document or level list, **economy table and published odds**, sandbox
account, target devices and FPS, test server and second account (multiplayer), cheat menu or debug console, list of changes. A lane without its input is SKIPPED and named, never guessed.
Without a design document: play, note the rules as `REQ-` rows marked "Assumed", ask the owner once. Results are then Observed.

## 2. Project
```
node "<skill>/scripts/game-info.js" game.apk          # engine, processors, size: decides how it can be automated
node "<skill>/scripts/init-game.js" game.apk --name="Game Name"
```
It creates the `android-qa` project plus `docs/game-brief.md`, `docs/economy/` and the game scripts. Older project: `init-game.js --update <folder>`.
Fill `run.json` (`package`, `device_serial`, `ads_in_build`), then `python scripts/preflight.py` and `python scripts/device.py build`.

## 3. Learn the game (before any case)
1. Play the first 15 to 30 minutes **as a new player**, without reading help. Note every moment of "what now?": you have this view only once.
2. Fill `docs/game-brief.md`: core loop, session, win and lose, currencies with sources and sinks, timers, what is random, what is online.
3. Read the row of the genre in `references/genres.md` (a game can have two) and the Games row of `domains.md` (`sr-qa`).
4. Draw the states: boot, menu, loading, playing, paused, won, lost, reward, shop, ad, offline. Every arrow, also the forbidden ones, is a condition to test.
5. Risk score (`references/test-design.md` of `sr-qa`). Without other facts these are High: save, purchase, currency, start, progression blockers.

Critical journeys of most games (`JRN_NN`): first start to first win; return after a day with everything kept; earn and spend; buy (sandbox) and receive;
lose and retry; watch a rewarded ad and receive.

## 4. Lanes
Checklists: `references/checklists.md`. One file per lane in `docs/test-cases/`, columns and rules of `android-qa` section 5.

| File | ID prefix | Type | Read |
|---|---|---|---|
| `gameplay.md` | TC_PLAY_, TC_CTRL_ | Gameplay | checklists 1, 2; `genres.md` |
| `levels.md` | TC_LVL_ | Gameplay | checklists 3 |
| `progress.md` | TC_SAVE_ | Functional | checklists 4 |
| `economy.md` | TC_ECO_, TC_LOOT_ | Economy | `economy.md` |
| `liveops.md` | TC_OPS_ | Functional, Remote Config | checklists 5 |
| `multiplayer.md` | TC_MP_ | Multiplayer | `multiplayer.md` |
| `graphics.md` | TC_GFX_, TC_AUD_ | UI, Audio | checklists 6, 7 |
| `performance.md` | TC_PERF_ | Performance | `performance.md` |
| `ui`, `ads`, `subscription`, `security`, `policy`, `compatibility`, `functional` | as in `android-qa` | as there | there, plus checklists 8 to 11 |

Store rules for games: rows GAME-01 and following in `references/policies.md` of `sr-qa`. In a full run they are mandatory.
Depth: High risk gets positive, negative and edge. A game has endless combinations: write the technique and what was left out.

## 5. Automate what repeats, play what needs hands
Routes and their limits: `references/automation.md`. Short version:
- **Pictures and places** (any build): `python scripts/device.py picture play_button 35,80,65,90`, then in `device/<lane>.steps`: `see pic:play_button 60`, `tap pic:play_button`.
  Right for menus, shop, rewards, interrupts, restarts, offline.
- **A driver in a test build** (AltTester, Poco): object names, real values, long loops.
- **A cheat menu or debug console**: reach level 80 or an empty wallet in seconds. Ask the developer for the hooks of `automation.md` early.
- **Hands**: fast or precise play. A tap through adb arrives about a second late: never report "too hard" or "controls lag" from it.
  Give the user a short list of what to play and what to watch, and record what they saw as theirs.

## 6. Run
Order: smoke (start, first level, save after restart, shop opens), then progress and economy, core loop, interrupts, levels, performance, the rest.
```
python scripts/device.py run                                   # scripted cases, goes on after an interruption
node scripts/game-perf.js <package> 15 --target=60             # while somebody plays: FPS, slow sessions, memory, heat
node scripts/economy-check.js ledger docs/economy/ledger.csv   # every balance change noted during play
node scripts/economy-check.js odds docs/economy/odds.csv       # drops against published odds
node scripts/record.js gameplay TC_PLAY_01=pass TC_PLAY_02=fail
```
Hand work: a line in `reports/progress.md` after each case (`references/workflow.md` of `sr-qa`). Note level, time in session, balance and account with every result.
Longer play: `adb shell screenrecord --time-limit 180 /sdcard/qa.mp4` for the moment before a bug (pull it, then delete it from the phone).
One exploratory session per riskiest area with a tour of `references/checklists.md` section 12.

## 7. Bugs
Severity and examples for games: `references/bugs.md`. Log as in `android-qa` section 6. A game bug also needs: level or place, character and equipment, balance, how often of how many tries, time
in session, video when it moves. Sort first: app bug, design question (ask the owner), or missing server.

## 8. Report and learning
Report, verdict and portal as in `android-qa` section 7 (portal group **Games**). In `meta.json` add per lane: levels played of all levels, genre, devices, minutes of
measured play, draws counted, and what only people can judge. Playtest result (`docs/templates/playtest.md`) is its own part, never a pass.
Not Signed off with: an open progression blocker, lost progress, a purchase not delivered, a way to get currency for nothing.
Learnings: the loop of `sr-qa` (public repo: no game or company names).
