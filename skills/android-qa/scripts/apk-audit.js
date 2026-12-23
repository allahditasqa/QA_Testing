// Static security and release checks of an APK.   node apk-audit.js <apk-or-package>
const fs = require('fs');
const path = require('path');
const { run, buildTool, resolveApk, win } = require('./tools.js');

const MIN_TARGET_SDK = 36; // Google Play, from 31-08-2026; raise when the requirement changes
const DANGEROUS = /(CAMERA|RECORD_AUDIO|CONTACTS|ACCOUNTS|LOCATION|SMS|CALL_LOG|PHONE_STATE|CALL_PHONE|EXTERNAL_STORAGE|MEDIA_|CALENDAR|BODY_SENSORS|SYSTEM_ALERT_WINDOW|QUERY_ALL_PACKAGES|REQUEST_INSTALL_PACKAGES|POST_NOTIFICATIONS)/;

const apk = resolveApk(process.argv[2] || '');
const aapt2 = buildTool(win ? 'aapt2.exe' : 'aapt2');
const badging = run(aapt2, ['dump', 'badging', apk]);
const tree = run(aapt2, ['dump', 'xmltree', apk, '--file', 'AndroidManifest.xml']);

// Manifest tree -> list of elements with their attributes
const elements = [];
let current;
for (const line of tree.split(/\r?\n/)) {
  const el = line.match(/^\s*E: ([\w-]+)/);
  if (el) { current = { tag: el[1], attrs: {}, children: [] }; elements.push(current); current.indent = line.search(/\S/); continue; }
  const at = line.match(/^\s*A: (?:http[^ ]*:)?(\w+)(?:\(0x[0-9a-f]+\))?=("([^"]*)"|\S+)/);
  if (at && current) current.attrs[at[1]] = at[3] !== undefined ? at[3] : at[2];
}
const isTrue = (v) => v === 'true' || v === '0xffffffff' || v === '-1';
const app = elements.find((e) => e.tag === 'application')?.attrs || {};
const pick = (re) => (badging.match(re) || [])[1] || '';
const info = {
  package: pick(/package: name='([^']+)'/),
  version: `${pick(/versionName='([^']*)'/)} (${pick(/versionCode='(\d+)'/)})`,
  minSdk: Number(pick(/(?:minSdkVersion|sdkVersion):'(\d+)'/)),
  targetSdk: Number(pick(/targetSdkVersion:'(\d+)'/)),
  sizeMB: +(fs.statSync(apk).size / 1048576).toFixed(1),
};
const findings = [];
const add = (severity, title, detail = '') => findings.push({ severity, title, detail });

if (isTrue(app.debuggable)) add('Critical', 'App is debuggable', 'Must be off in a release build');
if (isTrue(app.testOnly)) add('High', 'App is marked testOnly');
if (app.allowBackup === undefined || isTrue(app.allowBackup)) add('Medium', 'Backup is allowed (allowBackup)', 'Check that no sensitive data is backed up');
if (isTrue(app.usesCleartextTraffic)) add('High', 'Cleartext HTTP traffic is allowed');
if (info.targetSdk && info.targetSdk < MIN_TARGET_SDK) add('High', `targetSdk ${info.targetSdk} is below ${MIN_TARGET_SDK}`);

for (const e of elements) {
  if (!['activity', 'activity-alias', 'service', 'receiver', 'provider'].includes(e.tag)) continue;
  if (!isTrue(e.attrs.exported) || e.attrs.permission) continue;
  const name = e.attrs.name || '';
  if (/MainActivity|Splash|Launcher/i.test(name)) continue;
  add(e.tag === 'provider' ? 'High' : 'Low', `Exported ${e.tag} without permission`, name);
}

const permissions = [...badging.matchAll(/uses-permission: name='([^']+)'/g)].map((m) => m[1]);
if (permissions.some((p) => /(READ_SMS|RECEIVE_SMS|SEND_SMS|CALL_LOG|MANAGE_EXTERNAL_STORAGE|QUERY_ALL_PACKAGES|REQUEST_INSTALL_PACKAGES|ACCESS_BACKGROUND_LOCATION|READ_MEDIA_IMAGES|READ_MEDIA_VIDEO|READ_CONTACTS|USE_FULL_SCREEN_INTENT|BIND_ACCESSIBILITY)/.test(p)))
  add('Medium', 'Restricted permission: Play policy needs a core use and often a declaration', permissions.filter((p) => /SMS|CALL_LOG|MANAGE_EXTERNAL|QUERY_ALL|INSTALL_PACKAGES|BACKGROUND_LOCATION|READ_MEDIA_(IMAGES|VIDEO)|READ_CONTACTS|FULL_SCREEN|ACCESSIBILITY/.test(p)).map((p) => p.split('.').pop()).join(', '));
try {
  run(buildTool(win ? 'zipalign.exe' : 'zipalign'), ['-c', '-P', '16', '4', apk]);
} catch {
  add('Medium', 'Native libraries are not 16 KB zip aligned', 'Play requires 16 KB page support; confirm in Play Console');
}

const sensitive = permissions.filter((p) => DANGEROUS.test(p)).map((p) => p.split('.').pop());
if (sensitive.length) add('Info', `${sensitive.length} sensitive permissions, confirm each is needed`, sensitive.join(', '));

try {
  const signer = buildTool(win ? 'apksigner.bat' : 'apksigner');
  const out = win
    ? run('cmd', ['/c', signer, 'verify', '--print-certs', apk])
    : run(signer, ['verify', '--print-certs', apk]);
  if (/CN=Android Debug/i.test(out)) add('High', 'Signed with the debug certificate');
} catch (e) {
  add('High', 'Signature could not be verified', String(e.stderr || e.message).split('\n')[0]);
}

fs.mkdirSync('reports', { recursive: true });
const STAMP = new Date().toLocaleString('en-GB').replace(/\//g, '-').replace(', ', '_').replace(/:/g, '-');
fs.writeFileSync(path.join('reports', `apk-audit_${STAMP}.json`), JSON.stringify({ info, permissions, findings }, null, 2));
console.log(`${info.package} ${info.version} | minSdk ${info.minSdk} targetSdk ${info.targetSdk} | ${info.sizeMB} MB`);
// One line per kind of finding; every component is listed in the JSON
const grouped = new Map();
for (const f of findings) {
  const key = `[${f.severity}] ${f.title}`;
  grouped.set(key, [...(grouped.get(key) || []), f.detail].filter(Boolean));
}
for (const [key, details] of grouped)
  console.log(details.length > 5 ? `${key} x${details.length}: ${details.slice(0, 5).join(', ')} ...` : `${key}${details.length ? `: ${details.join(', ')}` : ''}`);
console.log(`${findings.length} finding(s) -> reports/apk-audit_${STAMP}.json (confirm each before logging it as a bug)`);
