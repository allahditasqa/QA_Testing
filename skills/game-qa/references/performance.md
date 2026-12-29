# Performance of a game (TC_PERF_)

Players leave because of heat, lag and crashes. Measured on the **weakest supported phone** first, release build, real play. An emulator gives no performance verdict.

## 1. Measure
```
node scripts/game-perf.js <package> 15 --target=60
```
Start it when play has begun, then play; it only reads. One line every 30 seconds, all saved. Frames come from SurfaceFlinger: `dumpsys gfxinfo` and the jank number of `device-perf.js` do not see
engine frames, so **do not use them for a game**. Cold start, crash and ANR: `device-perf.js` is right.

| Number | Meaning | Judge |
|---|---|---|
| Slow session 20 and 30 FPS | Share of slow frames; over 25% = slow session (GAME-05) | Over 25% at 20 FPS = bug. At 30 FPS = warning, bug if the target is 30 or more |
| Median, P90, P99 FPS | Normal, bad and worst moments | Against the target of the owner. No target: report, no verdict |
| First and last third | Falls over 15% = heat or leak | Same scene in both, or it proves nothing |
| Memory | Anonymous memory and swap of the main process, as Android vitals counts | Trend over time; limits by phone memory in GAME-07 |
| Thermal status | 0 none to 3 severe and higher | 3 in 15 minutes of normal play = finding |
| Battery % per hour | Only without cable | Compare with the last build and one similar game |

Fair comparison: same phone, same room, same start temperature (cool for 15 minutes), same level, same brightness, no other apps. Three runs, take the middle one. Charging makes heat.

## 2. Scenes that matter
Fullest fight, biggest map, most effects, first minutes after install (shaders), menu left open 10 minutes, 20 levels in a row, 20 ads, return from background, all in 30 minutes. A game that is smooth in level 1 says nothing.

## 3. Memory
- Leak: enter and leave the same level 10 times, note memory each time on the menu. Rises each time = leak. A first rise is normal (cache).
- Killed in the background: open the camera and 3 apps, come back. A cold start is allowed, lost progress is not.
- `adb shell dumpsys activity exit-info <package>` (Android 11+) names the reason of the last exits: low memory, crash, ANR.

## 4. Loading and size
Start to menu, menu to play, retry: with a clock from a video, three times. Download size and later data: shown before, with mobile data asked. Storage after 1 hour of play.

## 5. Heat and power modes
- Simulate heat (own test phone, Android 10+): `adb shell cmd thermalservice override-status 3`, watch if the game lowers its quality, **always end with** `adb shell cmd thermalservice reset`.
- Game modes (Android 13+, some Android 12): `adb shell cmd game mode performance <package>`, `battery`, back to `standard`. The game must stay playable, text readable, no broken picture.
- Battery saver, 60, 90 and 120 Hz screens: the game speed stays the same, the frame limit is as designed.

## 6. Devices
One weak phone (least memory of the supported list), one of the most used, one with another GPU maker (Adreno, Mali, PowerVR, Xclipse), one new with high refresh rate, one tablet or foldable. Ask for the list
from the store console: real players, not taste. Different phone = different graphics preset: note which one the game chose.

## 7. Deeper tools (ask the developer)
Unity Profiler or Unreal Insights on a development build, Android GPU Inspector, Perfetto, Xcode Instruments (iOS). QA gives scene, phone, time and numbers; the developer finds the cause. Real players: Android vitals and
Crashlytics after the release, by phone model.
