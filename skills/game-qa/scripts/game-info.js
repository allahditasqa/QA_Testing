// What kind of build is this? Engine, processor types, size, leftovers.   node scripts/game-info.js <apk-or-package>
// Reads only file names (and the Unity version). It decides the automation route, it is not a bug list.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
// In a project the helper lies next to this file, in the skill folder it belongs to android-qa
const helper = path.join(__dirname, 'tools.js');
const { adb } = require(fs.existsSync(helper) ? helper : path.join(__dirname, '..', '..', 'android-qa', 'scripts', 'tools.js'));

const target = process.argv[2] || '';
if (fs.existsSync('run.json')) {
  const serial = JSON.parse(fs.readFileSync('run.json', 'utf8').replace(/^\uFEFF/, '')).device_serial;
  if (serial) process.env.ANDROID_SERIAL = serial;
}

// Central directory of a ZIP: names, sizes, and a reader for one entry. APKs over 2 GB are read in pieces, never as a whole
function zip(file) {
  const fd = fs.openSync(file, 'r');
  const read = (pos, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, pos); return b; };
  const size = fs.fstatSync(fd).size;
  const tail = read(Math.max(0, size - 66000), Math.min(size, 66000));
  const end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error(`${file} is not an APK`);
  const dir = read(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
  const list = [];
  for (let p = 0; p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50; ) {
    const [n, x, c] = [dir.readUInt16LE(p + 28), dir.readUInt16LE(p + 30), dir.readUInt16LE(p + 32)];
    list.push({ name: dir.toString('utf8', p + 46, p + 46 + n), method: dir.readUInt16LE(p + 10), packed: dir.readUInt32LE(p + 20), size: dir.readUInt32LE(p + 24), at: dir.readUInt32LE(p + 42) });
    p += 46 + n + x + c;
  }
  const open = (e) => { const h = read(e.at, 30); const b = read(e.at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), e.packed); return e.method ? zlib.inflateRawSync(b) : b; };
  return { list, open };
}

let entries = [];
let totalMB = 0;
let unity = '';
if (/\.apk$/i.test(target)) {
  if (!fs.existsSync(target)) throw new Error(`APK not found: ${target}`);
  const z = zip(target);
  entries = z.list;
  totalMB = fs.statSync(target).size / 1048576;
  const data = entries.find((e) => /assets\/bin\/Data\/(globalgamemanagers|data\.unity3d|mainData)$/.test(e.name) && e.size < 3e8);
  if (data) unity = (z.open(data).subarray(0, 4096).toString('latin1').match(/\b(?:20\d\d|\d{4})\.\d+\.\d+[abfp]\d+/) || [''])[0];
} else if (/^[A-Za-z]\w*(\.\w+)+$/.test(target)) {
  const parts = adb('shell', `pm path ${target} || true`).split(/\r?\n/).filter(Boolean).map((l) => l.replace('package:', '').trim());
  if (!parts.length) throw new Error(`${target} is not installed on the phone`);
  for (const p of parts) {
    totalMB += Number(adb('shell', `stat -c %s '${p}'`)) / 1048576;
    for (const l of adb('shell', `unzip -l '${p}'`).split(/\r?\n/)) { const m = l.match(/^\s*(\d+)\s+\S+\s+\S+\s+(.+)$/); if (m) entries.push({ name: m[2], size: Number(m[1]) }); }
  }
  console.log(`${parts.length} APK part(s) on the phone`);
} else throw new Error('Usage: node scripts/game-info.js <file.apk or package>');

const libs = entries.filter((e) => /(^|\/)lib\/[^/]+\/[^/]+\.so$/.test(e.name));
const has = (re) => entries.some((e) => re.test(e.name));
const ENGINES = [
  ['Unity', /\/libunity\.so$/], ['Unreal Engine', /\/lib(UE4|Unreal|UnrealGame)\.so$/], ['Godot', /\/libgodot_android\.so$/], ['Cocos', /\/lib(cocos|cocos2d\w*|cocos2dlua|cocos2djs)\.so$/],
  ['GameMaker', /\/libyoyo\.so$/], ['libGDX', /\/libgdx\.so$/], ['Solar2D (Corona)', /\/libcorona\.so$/], ['Flutter (Flame?)', /\/libflutter\.so$/],
];
const engine = ENGINES.filter(([, re]) => has(re)).map(([n]) => n);
if (!engine.length && has(/^assets\/.*\.html$/)) engine.push('maybe a web game in a WebView');
const abis = [...new Set(libs.map((e) => e.name.match(/lib\/([^/]+)\//)[1]))];
const il2cpp = has(/\/libil2cpp\.so$/), mono = has(/assets\/bin\/Data\/Managed\/.*\.dll$/) || has(/\/libmono/);

console.log(`Engine     ${engine.join(' + ') || 'not recognised (own engine or plain Android views)'}${unity ? ` ${unity}` : ''}${il2cpp ? ', IL2CPP' : mono ? ', Mono' : ''}`);
console.log(`Processors ${abis.join(', ') || 'no native code'}`);
console.log(`Size       ${totalMB.toFixed(0)} MB${/\.apk$/i.test(target) ? ' (this file; Play delivers splits)' : ' installed APK parts, without data downloaded later'}`);
const big = [...entries].sort((a, b) => b.size - a.size).slice(0, 5).filter((e) => e.size > 1048576);
if (big.length) console.log(`Largest    ${big.map((e) => `${e.name} ${(e.size / 1048576).toFixed(0)} MB`).join(', ')}`);
const look = [];
if (abis.length && !abis.includes('arm64-v8a')) look.push('no arm64-v8a library in what was read: Play needs 64-bit (a split APK can hold it)');
if (mono && !il2cpp) look.push('Mono build: the C# code is readable in the APK. Coins, damage and purchases must be checked on a server, ask the owner');
if (has(/(alttester|altunity|poco|airtest)/i)) look.push('a test driver (AltTester or Poco) is inside: good for a test build, a High finding in a release build');
if (has(/\.pdb$|\.debug$|\.sym\.so$|BurstDebugInformation|BackUpThisFolder/i)) look.push('debug symbols or debug folders are packed: ask if this is the release build');
for (const l of look) console.log(`LOOK       ${l}`);
const view = !engine.length ? 'Look at `python scripts/device.py ui`: with texts the normal steps work' : /Flutter/.test(engine.join()) ? 'Texts may be readable: try `python scripts/device.py ui` first' : 'Drawn screens: picture steps (`pic:`), or a test build with a driver, see references/automation.md of the game-qa skill';
console.log(`Automation ${view}`);
