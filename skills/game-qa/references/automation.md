# Automation of games: what a tool can and cannot do

A game draws its own screen: no texts, no ids. `scripts/game-info.js` names the engine; `python scripts/device.py ui` shows if there is anything to read (menus of some games are normal Android).

## Choose the route
| Route | Needs | Good for | Not for |
|---|---|---|---|
| Picture steps of `device.py` | Test ads or no ads in the build; `pillow` | Menus, shop, rewards, restart, offline, interrupts, smoke | Moving targets, fast play |
| AltTester SDK (Unity, Unreal) | Instrumented **test build** from the developer | Objects by name, reading values, long loops, all levels | Release build; it must not contain the driver |
| Poco with Airtest (Unity, Cocos and others) | Poco SDK in the game, Python | The same; Airtest also finds pictures | Release build |
| Tests inside the engine (Unity Test Framework, Unreal Automation) | Source code, developer | Rules, economy, save format, level can be finished | Phone problems |
| Bot or autoplay by the developer | Hook in a test build | Endurance, crash search, balance numbers | Judging fun |
| Hands with a list | A person | Feel, sound, fast play, difficulty | Repeating 100 times |

Economy and drop logic belong into tests inside the engine: thousands of draws in a second. Ask for them before counting by hand.

## Picture steps
```
python scripts/device.py picture play_button 35,80,65,90     # left,top,right,bottom in percent; then look at the saved file
```
```
TC_SAVE_01
see pic:play_button 60
tap pic:play_button
see pic:pause_button 30
restart
see pic:play_button 60
shot menu_after_restart
```
- Choose a **small, quiet piece**: a button or title, not the moving background, no counters or timers in it. Up to 12% may differ.
- `see pic:` is the check, `shot` alone proves nothing. In a game `shot` saves no texts: look at the pictures of a run yourself.
- Numbers (coins, level) are read by looking at the screenshot. Write them down, then `economy-check.js ledger`.
- `tap at:50,88` only right after a `see pic:` of the same screen. `drag 20,60 80,60 400` for swipes and simple aiming.
- Wait with `see ... 60` for loading. `wait` is only for animations.
- Pictures fit phones of the same screen shape. Another shape or a new design of the button: save them again.
- Every case begins with a new start of the game: 10 to 40 seconds each. First line `keep` for short cases that begin where the last one ended, and mark them as a chain.
- Language of the phone and game changes the pictures: note it in the plan.
- An ad opened: the case is blocked, not failed. Close it by hand, on a build with test ads.

## Limits, say them in the report
- Screenshot, compare and tap need about one second. Everything faster is played by hand, by a bot in the build, or in slow motion by a debug command.
- A picture that matches does not prove that the feature works. After each action check the effect (balance, level, item).
- The tool does not hear, feel or enjoy.

## Hooks to ask the developer for (test builds only, never in a release)
| Hook | Saves |
|---|---|
| Set level, currency, energy, items; unlock all; reset account | Hours per cycle |
| Own time in the game (add 1 day) | Changing the clock of the phone |
| Fixed random seed, "draw N times and write a file" with the real drop code | Loot test |
| Win now, lose now, invincible, slow motion | Reaching late levels and screens |
| Log line for each currency change: event, amount, balance (tag `QA`) | The ledger |
| Autoplay | Endurance over night |
| FPS and memory on the screen, version and server in the menu | Better bug reports |
| Stable names of objects and buttons | AltTester, Poco |
A release build is checked for leftovers: `game-info.js` looks for test drivers, and by hand: secret taps on the logo or version, debug menus, console.
