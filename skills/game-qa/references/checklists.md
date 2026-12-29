# Checklists for game lanes

Ideas to choose from by risk, not a list to finish. Each line becomes an exact case (state, steps, numbers) or is left out with a reason.

## 1. Core loop and rules (TC_PLAY_)
- One full loop: start, play, win, reward, next. The same with losing, leaving, and doing nothing for 5 minutes.
- Win and lose in the same moment (last life and last goal). Time over exactly at the goal. Score equal to the record.
- Score, combo, damage and timer against the design table: low, middle, limit, one above.
- Pause freezes everything: enemies, timers, sound, physics, buffs. Resume does not give a free hit. Pause cannot be used to see the solution (if that matters).
- Retry resets everything that belongs to the try and nothing else.
- Game speed does not depend on the frame rate: same jump, same time at 30, 60 and 120 FPS, and in battery saver.
- Objects: pick up two at once, use while another is active, use at the moment of death, drop where it cannot be reached.
- Enemies and AI: stuck, outside the map, no target, spawn on top of the player, still attacking after the end.
- Collision: walk along every wall, corners, slopes, moving platforms, very high speed, between two moving objects. Look for falling out and getting stuck.
- Camera: never inside a wall, no player lost from view, works at the edge of the level and after rotation.
- Randomness: same seed = same result if the design says so; no impossible combination.

## 2. Controls and feel (TC_CTRL_)
- Touch: tap, hold, drag out of the button, two and three fingers, finger resting on the edge, both thumbs. No ghost input after a pause, an ad or a call.
- System gestures (back, home, notification shade) do not lose the game: a swipe from the edge during play needs a pause, not an exit.
- One hand and two hands, left hand option, tablet and foldable: buttons can be reached, notch and rounded corners hide nothing.
- Sensitivity, button layout and inverted axis are saved. Haptics can be switched off.
- Tilt and gyro: calibration, sensor missing. Game controller and keyboard (also Chromebook, PC): connect, disconnect in play, button names.
- Delay from touch to effect: film phone and finger at 120 or 240 FPS and count frames. Never measured through adb.

## 3. Levels, difficulty, tutorial (TC_LVL_)
- **Every level can be finished.** List: level, played by whom, build, result. Not played = "Not tested", with a number in the report.
- Finish with the weakest allowed equipment and without boosters or payment, if the design promises it.
- Progression blockers: a door, key, quest, tutorial step or timer that can end in a state without a way on. Save and load at each such place.
- Unlock order, stars, gates ("20 stars needed": 19, 20, 21). Last level, and what comes after it.
- Tutorial: new player without reading; tap somewhere else; kill the app at every step; skip; no network; it does not come back when finished; old players after an update.
- Difficulty: tries per level by real players against the plan. Jumps of difficulty are data for the designer, not a bug.
- Text of objectives matches what is counted.

## 4. Progress and save (TC_SAVE_), always High
| Case | Must hold |
|---|---|
| Kill the app: in play, on the win screen, on the reward screen, during save, during a purchase | Last confirmed progress kept, reward once |
| Restart of the phone, battery empty, storage full while saving | Old or new save, never a broken one; clear message |
| Update over the last live version, and over an old one | Level, currency, purchases, settings kept; compare numbers before and after |
| Guest, then linked account (Play Games, Game Center, own login) | Nothing lost, warning before one save replaces another |
| Two phones, same account, both offline, both played, then online | The player is asked or the documented rule is used; no mix of both |
| Reinstall, new phone | Cloud save or a clear statement before the first start |
| Other account on the same phone | Progress of the first is not visible |
| Clock of the phone changed, time zone, summer time | No lost save, no free rewards |
| Delete account | Progress is gone as promised, also in rankings and guilds |
| Save file edited or copied (own test build, only when security is in scope) | Detected, or without effect on online parts |

Method: photo or note of level, currencies, inventory and settings before, the same list after. "Looks fine" is not a result.

## 5. Live operations, events, notifications (TC_OPS_)
- Event starts, runs, ends at server time: one minute before and after, during play, other time zones, phone clock wrong.
- Points earned at the last second; reward claimed after the end; event off by remote switch while the player is inside.
- Daily bonus: day 1, day 2, day missed, day 7, month end, twice a day by the clock.
- Season pass: free and paid track, bought late (earlier levels given), claimed at the end, next season starts clean.
- Limited offers: the timer is true, the price is the same in the store dialog, the offer is really gone at zero.
- Data downloaded later: on mobile data asked first, size shown, cut off and continued, no space, changed while playing.
- Forced update and maintenance: message before the match, not in it. Old client against a new server.
- Notifications: right time, off when switched off, not at night if promised, opens the right place, text without a spoiler of private data.
- Remote values: extreme (0, negative, missing) must not break the game. Restore every value.
- Kill switch for each event and offer exists and works.

## 6. Graphics (TC_GFX_)
Missing texture (pink or black), flicker of overlapping surfaces, objects popping in, holes in the level, wrong layer order, broken shadow, stretched picture on 20:9, 4:3 and foldables,
text over the edge, wrong animation or T pose, effect that stays after its end, colour banding, wrong language in a picture, placeholder art. Check every graphics quality step, HDR and dark
mode off, both graphics APIs if the build has them (Vulkan and OpenGL ES), GPUs of two makers. First minutes: stutter while shaders are built.

## 7. Audio and haptics (TC_AUD_)
Music and effects have own switches and are saved. Silent mode as designed. Own music or a podcast of the player goes on, or is paused on purpose. Call, alarm, assistant, headset pulled out, Bluetooth
connected: right output, right level, sound returns. Loops without a gap, no sound after pause or in the background, 20 effects at once do not crackle, voice and subtitles match, ad sound does not stay.
A tool cannot hear: these cases are played by a person, and the result says who listened.

## 8. Interrupts during play
Call, alarm, notification, home and back after 5 seconds, 5 minutes and after the system removed the game; lock; low battery dialog; split screen; screenshot; cable in and out; Wi-Fi to mobile data; airplane
mode; permission dialog. In each: single player is paused, no unfair death, no lost reward, sound right. Online: the match goes on by the written rule.

## 9. Ads in a game (with `ads-apps.md` of `sr-qa`)
- Only at natural breaks: never at the start of a level or during play (GAME-03). Not after each short try.
- Rewarded: button only when an ad is loaded; reward after the end, once, also when the game was killed on the last second; closed early = no reward and a clear text; no ad = message, never a dead button.
- Revive by ad: state of the level is unchanged, enemies do not hit at once.
- "Remove ads" bought: which ads stay (rewarded) is written in the shop. Sound of the game stops and returns.
- Banner never over game controls, in every aspect ratio. Memory and FPS after 20 ads.

## 10. Accessibility and language
Colour is not the only sign (colour blind modes for match and team games); text size; subtitles with speaker; hold instead of quick tapping; no strong flashing (more than three flashes per second: warn the owner);
screen shake off; one hand play. Languages: long German words on buttons, Arabic and Urdu right to left with the game world unchanged, fonts with all letters, numbers and dates, voice and text the same.

## 11. Social, safety, children
Names, chat, guild names and drawings: filter in the languages of the game, block, mute, report, and what happens after a report. A blocked player cannot reach the player by another way (guild, gift, match).
No exact location, no real name by default. Child account or unknown age: no open chat, ads by the family rules (GAME-06), purchases behind the parents.

## 12. Tours for exploratory sessions
| Tour | Goal |
|---|---|
| Greedy | Get currency or items without paying or playing |
| Lazy | Do nothing, skip everything, take the first button |
| Impatient | Tap everything twice, during every animation and loading |
| Wall hugger | Leave the map |
| Clumsy | Wrong order, wrong item, lose on purpose in every way |
| Returning player | 1, 7, 30 days later, after an update |
| Bad network | 2G speed, tunnel (off and on every 20 seconds), Wi-Fi with login page |
| Old phone | Smallest memory of the supported list, 5% storage, battery saver |
