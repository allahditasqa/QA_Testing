# Bugs in games: names, severity, proof

Base rules: `references/defects-metrics.md` of `sr-qa`. Severity = harm for the player, priority = the owner.

| Severity | In a game | Examples |
|---|---|---|
| **Critical** | Progress or money lost, game cannot be played, cheating for all | Save gone after an update; purchase not delivered; crash at start or on a main level; currency for nothing, repeatable; private data of players visible |
| **High** | A way on is blocked, unfair result, many players | Level cannot be finished; quest stuck; reward given twice or not at all; published odds wrong; slow session on a common phone; match result wrong; ad during play (GAME-03) |
| **Medium** | Annoying, a way around exists | Stuck in a wall but restart helps; wrong text of a goal; sound missing; FPS drops in one scene; colour blind players cannot tell pieces apart |
| **Low** | Beauty | Flicker of a shadow, small overlap, animation jumps |

## Words
| Word | Meaning |
|---|---|
| Progression blocker (hard lock) | No way on, restart does not help. At least High |
| Soft lock | The game runs, but nothing leads on; restart helps, often with loss. High if progress is lost, else Medium |
| Exploit | A rule or bug that gives more than planned. Severity by worth and how easy |
| Clipping | Parts go through each other. Low, unless the player falls out or sees through walls |
| Desync | Two players see different truths |
| Regression in balance | A value changed that nobody wanted to change: compare the tables of both builds |

## A report another person can use
Title: what, where, when ("Coins doubled when the reward screen is killed, level 12"). Then: build, phone and Android version, graphics preset, account kind, level and place, equipment, balance before and after,
minutes since start, network, **steps**, expected with the source (design table, rule), actual, `n of m tries`, impact, video or screenshot, log.
- Happens sometimes: 10 tries, write 3 of 10. Vary one thing at a time: phone, FPS, speed, order.
- Physics and moving things: video with a visible touch point (developer options, "Show taps"; put it back after).
- Crash: `adb logcat -b crash -d` at once, native crash with the first lines of the stack. Without symbols the developer must resolve it: say the exact build.

## Bug or design?
Compare with the design document, then with the rest of the game, then with players' habit in this genre. Still open: `OBS_` with a question to the owner. "Too hard", "ugly", "greedy" are opinions: they go to the playtest part
with numbers (tries, time, people), not to the defect log.
