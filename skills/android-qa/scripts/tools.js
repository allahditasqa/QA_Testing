// Finds adb and the newest Android build-tools.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT,
  path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk'),
  path.join(os.homedir(), 'Library', 'Android', 'sdk'),
  path.join(os.homedir(), 'Android', 'Sdk')].find((d) => d && fs.existsSync(d));
const win = process.platform === 'win32';
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
const adbBin = sdk ? path.join(sdk, 'platform-tools', win ? 'adb.exe' : 'adb') : 'adb';
const adb = (...args) => run(adbBin, args);

function buildTool(name) {
  const root = sdk && path.join(sdk, 'build-tools');
  if (!root || !fs.existsSync(root)) throw new Error('Android build-tools not found (set ANDROID_HOME)');
  const latest = fs.readdirSync(root).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
  return path.join(root, latest, name);
}

// An APK file is used as is; a package name is pulled from the connected device into a temp folder.
function resolveApk(target) {
  if (/\.apk$/i.test(target)) {
    if (!fs.existsSync(target)) throw new Error(`APK not found: ${target}`);
    return path.resolve(target);
  }
  if (!/^[\w.]+$/.test(target)) throw new Error(`Not an APK path or package name: ${target}`);
  const lines = adb('shell', 'pm', 'path', target).split(/\r?\n/).filter(Boolean);
  const remote = (lines.find((l) => l.endsWith('base.apk')) || lines[0] || '').replace('package:', '');
  if (!remote) throw new Error(`${target} is not installed on the device`);
  const local = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'apk-')), 'base.apk');
  adb('pull', remote, local);
  return local;
}

module.exports = { run, adb, buildTool, resolveApk, win };
