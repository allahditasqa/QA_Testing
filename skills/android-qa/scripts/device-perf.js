// Cold start, memory, jank and crashes of an installed app.   node device-perf.js <package> [runs]
// Only force-stops and launches the app; it never clears data.
const fs = require('fs');
const path = require('path');
const { adb } = require('./tools.js');

const pkg = process.argv[2] || '';
const runs = Number(process.argv[3]) || 5;
if (!/^[\w.]+$/.test(pkg)) throw new Error('Usage: node device-perf.js <package> [runs]');

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// A locked or sleeping screen gives empty launch times and black screenshots
if (/isKeyguardShowing=true|mDreamingLockscreen=true/.test(adb('shell', 'dumpsys', 'window')))
  throw new Error('The phone is locked: unlock it, keep the screen on, then run again');

const activity = adb('shell', 'cmd', 'package', 'resolve-activity', '--brief', pkg).trim().split(/\r?\n/).pop();
if (!activity.includes('/')) throw new Error(`No launcher activity for ${pkg}`);
const since = adb('shell', 'date', '+%s').trim();

const starts = [];
for (let i = 0; i < runs; i++) {
  adb('shell', 'am', 'force-stop', pkg);
  sleep(2000);
  const out = adb('shell', 'am', 'start', '-W', '-n', activity);
  const total = Number((out.match(/TotalTime: (\d+)/) || [])[1]);
  if (total) starts.push(total);
  sleep(3000);
}
const sorted = [...starts].sort((a, b) => a - b);
const coldStartMs = sorted[Math.floor(sorted.length / 2)] || null;
const mem = adb('shell', 'dumpsys', 'meminfo', pkg);
const pssKb = Number((mem.match(/TOTAL PSS:\s+(\d+)/) || mem.match(/^\s*TOTAL\s+(\d+)/m) || [])[1]);
const gfx = adb('shell', 'dumpsys', 'gfxinfo', pkg);
const frames = Number((gfx.match(/Total frames rendered: (\d+)/) || [])[1] || 0);
const jankPercent = Number((gfx.match(/Janky frames: \d+ \(([\d.]+)%\)/) || [])[1] || 0);
const log = adb('logcat', '-d', '-v', 'brief', '-T', `${since}.000`);
const crashes = log.split('FATAL EXCEPTION').slice(1).filter((b) => b.slice(0, 600).includes(pkg)).length;
const anrs = (log.match(new RegExp(`ANR in ${pkg.replace(/\./g, '\\.')}`, 'g')) || []).length;

const result = {
  package: pkg,
  device: adb('shell', 'getprop', 'ro.product.model').trim(),
  android: adb('shell', 'getprop', 'ro.build.version.release').trim(),
  coldStartMs, coldStartRuns: starts, memoryMB: pssKb ? Math.round(pssKb / 1024) : null,
  frames, jankPercent, crashes, anrs,
};
fs.mkdirSync('reports', { recursive: true });
const STAMP = new Date().toLocaleString('en-GB').replace(/\//g, '-').replace(', ', '_').replace(/:/g, '-');
fs.writeFileSync(path.join('reports', `perf_${STAMP}.json`), JSON.stringify(result, null, 2));
console.log(result);
if (coldStartMs >= 5000) console.log('FAIL cold start is 5 s or more (Android vitals: excessive)');
else if (coldStartMs >= 2000) console.log('WARN cold start is 2 s or more');
if (frames < 100) console.log('NOTE too few frames for a jank verdict: scroll through the app and check gfxinfo again');
if (crashes || anrs) console.log('FAIL crash or ANR during the launches, see adb logcat');
