// Frame rate, slow sessions, memory, heat and battery while somebody PLAYS the game. Reads only, taps nothing.
//   node scripts/game-perf.js <package> [minutes=15] [--target=60] [--every=30]
// Frames come from SurfaceFlinger (as in Android vitals): gfxinfo does not see the frames of a game engine.
const fs = require('fs');
const path = require('path');
// In a project the helper lies next to this file, in the skill folder it belongs to android-qa
const helper = path.join(__dirname, 'tools.js');
const { adb } = require(fs.existsSync(helper) ? helper : path.join(__dirname, '..', '..', 'android-qa', 'scripts', 'tools.js'));

const args = process.argv.slice(2);
const num = (name, def) => Number((args.find((a) => a.startsWith(`--${name}=`)) || '').split('=')[1] || def);
const [pkg, minutesArg] = args.filter((a) => !a.startsWith('--'));
const minutes = Number(minutesArg || 15);
const target = num('target', 60);
const every = num('every', 30);
if (!/^[A-Za-z][\w]*(\.\w+)+$/.test(pkg || '') || !(minutes > 0) || !(target > 0) || !(every >= 5))
  throw new Error('Usage: node scripts/game-perf.js <package> [minutes] [--target=60] [--every=30]');
// More than one phone: the one of run.json
const cfg = fs.existsSync('run.json') ? JSON.parse(fs.readFileSync('run.json', 'utf8').replace(/^\uFEFF/, '')) : {};
if (cfg.device_serial) process.env.ANDROID_SERIAL = cfg.device_serial;

const sh = (cmd) => adb('shell', cmd);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const match = (text, re) => Number((text.match(re) || [])[1] ?? NaN);
const round = (n, d = 1) => (Number.isFinite(n) ? +n.toFixed(d) : null);
const inFront = () => (sh('dumpsys window').match(/mCurrentFocus=.*/) || [''])[0].includes(` ${pkg}/`);

// The layer of the game with the most frames -> { frames, bins: { ms: count } }
function frames() {
  const dump = sh('dumpsys SurfaceFlinger --timestats -dump');
  const layers = new Map();
  for (const block of dump.split(/^(?=layerName = )/m).slice(1)) {
    const name = block.match(/^layerName = (.*)/)[1].trim();
    if (!name.includes(pkg)) continue;
    const line = (block.match(/^present(?:2p|ToP)resent histogram is as below:\s*\r?\n(.*)/m) || [])[1] || '';
    const layer = layers.get(name) || { frames: 0, bins: {} }; // one layer can have several blocks (refresh rate, game mode)
    for (const [, ms, n] of line.matchAll(/(\d+)ms=(\d+)/g)) {
      layer.bins[ms] = (layer.bins[ms] || 0) + Number(n);
      layer.frames += Number(n);
    }
    layers.set(name, layer);
  }
  return [...layers.values()].sort((a, b) => b.frames - a.frames)[0] || { frames: 0, bins: {} };
}

function stats(bins) {
  const list = Object.entries(bins).map(([ms, n]) => [Number(ms), n]).sort((a, b) => a[0] - b[0]);
  const total = list.reduce((s, [, n]) => s + n, 0);
  if (!total) return null;
  const share = (from) => round((100 * list.filter(([ms]) => ms >= from).reduce((s, [, n]) => s + n, 0)) / total);
  const fps = (q) => {
    let sum = 0;
    for (const [ms, n] of list) if ((sum += n) >= total * q) return round(1000 / Math.max(ms, 1));
    return null;
  };
  // Bins above 34 ms are 2 to 4 ms wide: 36 and 54 are the first ones that are surely slower than 30 and 20 FPS
  return { frames: total, medianFps: fps(0.5), p90Fps: fps(0.9), p99Fps: fps(0.99), slow30: share(36), slow20: share(54), freezes: list.filter(([ms]) => ms >= 700).reduce((s, [, n]) => s + n, 0) };
}
const add = (samples) => samples.reduce((all, s) => { for (const [ms, n] of Object.entries(s.bins)) all[ms] = (all[ms] || 0) + n; return all; }, {});

(async () => {
  if (/isKeyguardShowing=true|mDreamingLockscreen=true/.test(sh('dumpsys window'))) throw new Error('The phone is locked: unlock it and keep the screen on');
  if (!inFront()) throw new Error(`${pkg} is not in front: start the game, begin to play, then run this`);
  const result = {
    package: pkg, version: (sh(`dumpsys package ${pkg}`).match(/versionName=(\S+)/) || [])[1],
    device: sh('getprop ro.product.model').trim(), android: sh('getprop ro.build.version.release').trim(),
    ramGB: round(match(sh('cat /proc/meminfo'), /MemTotal:\s+(\d+)/) / 1048576), targetFps: target, minutes, samples: [],
  };
  const two = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const file = path.join('reports', `game-perf_${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}.json`);
  fs.mkdirSync('reports', { recursive: true });
  let stop = '';
  process.on('SIGINT', () => { stop = 'stopped by hand'; });
  const since = sh('date +%s').trim();
  let pid = sh(`pidof ${pkg} || true`).trim().split(' ')[0];
  sh('dumpsys SurfaceFlinger --timestats -clear -enable');
  const began = Date.now();
  console.log(`Play now: ${minutes} min on ${result.device}. One line every ${every} s.`);
  try {
    while (!stop && Date.now() - began < minutes * 60000) {
      const from = (Date.now() - began) / 1000;
      const before = inFront();
      for (const end = Date.now() + every * 1000; Date.now() < end && !stop; ) await sleep(200);
      const layer = frames();
      sh('dumpsys SurfaceFlinger --timestats -clear');
      const now = sh(`pidof ${pkg} || true`).trim().split(' ')[0];
      if (!now || now !== pid) { stop = `the game process ended after ${Math.round((Date.now() - began) / 1000)} s (crash, kill or restart)`; }
      const status = now ? sh(`cat /proc/${now}/status`) : '';
      const battery = sh('dumpsys battery');
      const s = {
        fromSec: Math.round(from), playing: before && inFront(), ...stats(layer.bins), bins: layer.bins,
        memoryMB: round((match(status, /RssAnon:\s+(\d+)/) + match(status, /VmSwap:\s+(\d+)/)) / 1024, 0), // what Android vitals counts
        batteryC: round(match(battery, /^\s*temperature: (\d+)/m) / 10), batteryPercent: round(match(battery, /^\s*level: (\d+)/m), 0),
        charging: /(AC|USB|Wireless) powered: true/.test(battery), thermal: round(match(sh('dumpsys thermalservice'), /Thermal Status: (\d)/), 0),
      };
      result.samples.push(s);
      fs.writeFileSync(file, JSON.stringify(result, null, 1)); // every sample at once: a cut run keeps what it has
      console.log(`${String(s.fromSec).padStart(5)} s  ${s.playing ? '' : 'NOT IN FRONT, not counted  '}median ${s.medianFps ?? '-'} FPS, P99 ${s.p99Fps ?? '-'}, slow<30 ${s.slow30 ?? '-'}%, ${s.memoryMB ?? '-'} MB, ${s.batteryC ?? '-'} C, heat ${s.thermal ?? '-'}, battery ${s.batteryPercent ?? '-'}%`);
    }
  } catch (e) {
    stop = `the phone does not answer (${String(e.stderr || e.message).trim().split('\n')[0]})`;
  }
  try { sh('dumpsys SurfaceFlinger --timestats -disable'); } catch { console.log('NOT RESTORED: adb shell dumpsys SurfaceFlinger --timestats -disable'); }

  // Verdicts. Android vitals starts to count after one minute of play
  const good = result.samples.filter((s) => s.playing && s.frames);
  const counted = good.filter((s) => s.fromSec >= 60);
  const out = [];
  const say = (level, text) => out.push(`${level.padEnd(5)}${text}`);
  const all = stats(add(counted));
  if (!all || counted.length * every < 120) say('NOTE', 'less than 2 minutes counted after the first minute: no verdict on the frame rate, play longer');
  else {
    result.total = all;
    say(all.slow20 > 25 ? 'FAIL' : 'OK', `slow session at 20 FPS: ${all.slow20}% slow frames (limit 25%)`);
    say(all.slow30 > 25 ? 'WARN' : 'OK', `slow session at 30 FPS: ${all.slow30}% slow frames (limit 25%)`);
    say(all.medianFps < target * 0.9 ? 'WARN' : 'OK', `median ${all.medianFps} FPS, P90 ${all.p90Fps}, P99 ${all.p99Fps}, target ${target}; ${all.freezes} freezes of 0.7 s or more`);
    const third = Math.floor(counted.length / 3);
    if (third >= 2) {
      const a = counted.slice(0, third), b = counted.slice(-third);
      const [f1, f2] = [stats(add(a)).p90Fps, stats(add(b)).p90Fps];
      say(f2 < f1 * 0.85 ? 'WARN' : 'OK', `P90 FPS first third ${f1}, last third ${f2}${f2 < f1 * 0.85 ? ': it gets slower with time (heat or a leak?)' : ''}`);
      const mean = (l) => l.reduce((x, s) => x + (s.memoryMB || 0), 0) / l.length;
      const grow = mean(b) - mean(a);
      say(grow > 100 && grow > mean(a) * 0.15 ? 'WARN' : 'OK', `memory first third ${round(mean(a), 0)} MB, last third ${round(mean(b), 0)} MB${grow > 100 && grow > mean(a) * 0.15 ? ': grows. Replay the same level 10 times to prove a leak' : ''}`);
    } else say('NOTE', 'too short for heat and memory growth: 15 minutes or more');
  }
  const hot = Math.max(...result.samples.map((s) => s.thermal || 0));
  if (hot >= 3) say('WARN', `thermal status reached ${hot} (3 = severe): the phone slows the game down`);
  if (result.samples.some((s) => s.charging)) say('NOTE', 'the phone was charging: battery use is not measured and the heat is higher (adb over Wi-Fi without a cable for this)');
  try {
    const log = sh(`logcat -d -b crash,system -T '${since}.000'`);
    if (log.includes(`Process: ${pkg}`) || log.includes(`>>> ${pkg} <<<`)) say('FAIL', 'crash during play: adb logcat -b crash -d');
    if (log.includes(`ANR in ${pkg}`)) say('FAIL', 'ANR during play');
  } catch { say('NOTE', 'log not read: crashes not checked'); }
  if (stop) say('STOP', `${stop}. The samples until then are saved; a heat run cannot be continued, start it again`);
  result.verdicts = out;
  fs.writeFileSync(file, JSON.stringify(result, null, 1));
  console.log(`\n${out.join('\n')}\n${file}`);
  process.exitCode = stop || out.some((l) => l.startsWith('FAIL')) ? 1 : 0;
})().catch((e) => { console.error(`ERROR ${e.message}`); process.exit(1); });
