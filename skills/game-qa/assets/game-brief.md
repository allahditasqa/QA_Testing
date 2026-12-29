# Game brief

Fill before writing cases. Unknown = "Ask", never a guess. Facts from the owner and things seen in play are marked (O) and (S).

| Point | Answer |
|---|---|
| Genre, one sentence | |
| Players: age, children?, countries | |
| Engine (`node scripts/game-info.js <apk>`), online or offline | |
| Earns money by | |
| Ads in this build: test, live or none (also in `run.json`) | |
| Target phones, target FPS, least memory | |
| Accounts, cloud save, how a guest is kept | |
| Cheat menu, test server | |

## Core loop
Start -> ... -> reward -> spend -> start

One session lasts about ... minutes. Win: ... Lose: ... What brings the player back tomorrow: ...

## States
Boot, menu, loading, playing, paused, won, lost, reward, shop, ad, offline. Allowed moves: ... Moves that must never happen: ...

## Economy
| Currency or item | Sources | Sinks | Cap | Can be bought | Stored on |
|---|---|---|---|---|---|
| | | | | | |

## Content
| Kind | Number | Played by whom, build | Not tested |
|---|---|---|---|
| Levels | | | |
| Characters, items | | | |
| Events | | | |

## Random, timed, online
What is random and with which odds: ...
What runs on time, and on which clock (phone or server): ...
What needs the network, and what happens without: ...

## Must never go wrong
1. Progress lost
2. Purchase not delivered
3.
