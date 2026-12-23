# App QA hooks (give this file to the developer)

Small additions for **debug builds only** (`src/debug` or `debugImplementation`). Nothing of this may ship in release:
check it with `apk-audit` on the release build. Without them flags are slow to test and the ads JSON lane is SKIPPED.

## 1. Remote Config without cache
```kotlin
Firebase.remoteConfig.setConfigSettingsAsync(remoteConfigSettings { minimumFetchIntervalInSeconds = 0 })
```
Otherwise the client keeps values for 12 hours and a changed flag seems to do nothing.

## 2. Ads config override
Read this file before Remote Config or the bundled asset:
```kotlin
object AdsConfigOverride {
    fun read(context: Context): String? {
        val f = File(context.getExternalFilesDir(null), "qa/ads_override.json")
        return if (f.exists()) f.readText() else null
    }
}
val overrideJson = if (BuildConfig.DEBUG) AdsConfigOverride.read(ctx) else null
val cfg = parse(overrideJson ?: remoteJson)
// Only when the override is really used: the test script takes this line as proof.
if (overrideJson != null) Log.i("QA", "ads_config source=override version=${cfg.version} placements=${cfg.placements.size}")
```
Path on the device: `/sdcard/Android/data/<pkg>/files/qa/ads_override.json`

## 3. QA status receiver (optional, makes every lane faster)
```kotlin
class QaReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (i.getStringExtra("cmd")) {
            "flags" -> Log.i("QA", "flags=" + Firebase.remoteConfig.all.entries.joinToString { "${it.key}=${it.value.asString()}" })
            "ads" -> Log.i("QA", "ads=" + AdsRegistry.dump())
            "fetch" -> Firebase.remoteConfig.fetchAndActivate().addOnCompleteListener { Log.i("QA", "fetch=${it.isSuccessful}") }
        }
    }
}
```
```xml
<!-- src/debug/AndroidManifest.xml -->
<receiver android:name=".QaReceiver" android:exported="true">
    <intent-filter><action android:name="com.example.qa.CMD"/></intent-filter>
</receiver>
```
Call it with the package (`-p`): since Android 8 a manifest receiver does not get a broadcast without a target.
```
adb shell am broadcast -a com.example.qa.CMD -p <pkg> --es cmd flags
adb logcat -d -s QA:I
```
"Broadcast completed" alone is no proof: the `QA` log line is. Open the app once first: a force-stopped app may not answer. Never log tokens or personal data here.

## 4. Stable ids
`android:id` on interactive views, `contentDescription` on icon buttons. Compose: `Modifier.testTag("home_cta")` with
`semantics { testTagsAsResourceId = true }` on the root.

## Before a run
Debug build installed, fetch interval 0, override file read and logged, ids on the screens under test.
`python scripts/preflight.py` checks what can be seen from outside.
