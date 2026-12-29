# Multiplayer and online play (TC_MP_)

Only on a test server or private rooms with test accounts. A match with real players needs the user's yes, and nothing is ever written to them. No load, no bots on live servers.

## Needs
Two phones (or phone and emulator) with two accounts; four or a developer's bots for team modes. Who decides what (server or phone), tick rate, rules for leaving, rank formula, regions. One phone only: test the
own side, mark the rest "Not tested, one device".

## Cases
| Area | Check |
|---|---|
| Matchmaking | Found, cancelled in the last second, nobody there (time limit and message), both press at once, party of mixed ranks, blocked players, other version of the game |
| Start | One loads slowly, one leaves while loading, one has no data for the map |
| Same truth | Both screens filmed side by side: position, hit, score, timer, result. A difference that stays = desync |
| Delay | 50, 150, 300 ms, 2% and 10% loss: playable, shown, never unfair to the one with the good network |
| Network change | Wi-Fi to mobile data, 5, 20, 60 seconds without: reconnect into the same state, or a clear end |
| Leave | Close, kill, call, battery empty, on purpose: rule for leaver, team and enemy. Match ends for all |
| End | Win, loss, draw, surrender, both leave, time over: result, reward and rank once, same in history on both |
| Turn based | Turn timer over, opponent away for days, two devices same account |
| Friends, guild | Invite, join while in a match, kicked, leader leaves, last member leaves, full |
| Chat, voice | Block, mute, report, filter, microphone permission denied, voice off in the background |
| Ranking | Equal points, new season, deleted account, own place below the list, impossible score rejected |
| Server | Down, maintenance in a match, full, slow login. Message and a way back, never an endless circle |
| Versions | Old and new client together, forced update |
| Cross play | Phone against tablet, PC, controller: matched by the written rule |

## Bad network without tools
- Real: walk away from the Wi-Fi, lift, mobile data with 3G only (network settings of the phone).
- Emulator: `-netdelay` and `-netspeed` options, or its extended controls (cellular). Good for comparison, not for feel.
- A proxy or router with delay and loss: own test network only. Write the values with the result.
- `offline` and `online` steps of `device.py` cut everything at once: right for reconnect, not for a bad line.

## Reading a result
Lag has three places: phone (frames, see `performance.md`), network, server. Note FPS, ping shown and time at the same moment, or the bug goes to the wrong team. "Bad hit" needs video of both phones and the delay.
