// Creates the QA project folder of an Android app.   node init-android.js <apk-or-package> [targetDir] [--name="App"]
// Newer scripts for an existing project (cases, steps, bugs, run.json stay as they are):   node init-android.js --update <projectDir>
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const args = process.argv.slice(2);
const named = (args.find((a) => a.startsWith('--name=')) || '').slice(7);
const [target, dirArg] = args.filter((a) => !a.startsWith('--'));
const update = args.includes('--update');
if (!target) throw new Error('Usage: node init-android.js <apk-or-package> [targetDir] [--name="App"]');
const name = (named || path.basename(target).replace(/\.apk$/i, '')).replace(/[\\/:*?"<>|]/g, '').trim();
const dir = path.resolve(update ? target : dirArg || name);
if (update && !fs.existsSync(path.join(dir, 'docs'))) throw new Error(`No QA project in ${dir}`);
const web = path.join(__dirname, '..', '..', 'web-qa', 'template', 'scripts');
if (!fs.existsSync(web)) throw new Error('The web-qa skill must be installed next to android-qa (node install.js)');

for (const d of ['docs/test-plans', 'docs/test-cases', 'docs/defects', 'docs/design', 'device', 'docs/final-report/screenshots', 'reports', 'scripts'])
  fs.mkdirSync(path.join(dir, d), { recursive: true });
// Existing project: a script that was changed there is kept in reports/ before it is replaced
const backup = path.join(dir, 'reports', `old-scripts_${new Date().toISOString().replace(/[:.]/g, '-')}`);
const copyScript = (from, f) => {
  const to = path.join(dir, 'scripts', f);
  const text = (p) => fs.readFileSync(p, 'utf8').replace(/\r/g, '');
  if (fs.existsSync(to) && text(to) !== text(path.join(from, f))) {
    fs.mkdirSync(backup, { recursive: true });
    fs.copyFileSync(to, path.join(backup, f));
  }
  fs.copyFileSync(path.join(from, f), to);
};
for (const f of ['build-final-report.js', 'export-test-cases.js', 'traceability.js']) copyScript(web, f);
for (const f of ['device.py', 'record.js', 'apk-audit.js', 'device-perf.js', 'tools.js', 'ui_compare.py', 'logcat_watch.py', 'common.py', 'ads_push.py', 'preflight.py']) copyScript(__dirname, f);

// Product brief, requirements with traceability, and the plan and defect log formats are the same as on the web
const webDocs = path.join(web, '..', 'docs');
fs.mkdirSync(path.join(dir, 'docs', 'templates'), { recursive: true });
for (const f of ['design/README.md', 'product-brief.md', 'requirements.md', 'templates/test-plan.md', 'templates/defect-log.md'])
  if (!fs.existsSync(path.join(dir, 'docs', f))) fs.copyFileSync(path.join(webDocs, f), path.join(dir, 'docs', f));

const write = (file, text) => { const p = path.join(dir, file); if (!fs.existsSync(p)) fs.writeFileSync(p, text); };
if (update) { console.log(`Scripts updated: ${dir}`); process.exit(0); }
write('package.json', JSON.stringify({ private: true, dependencies: { exceljs: '^4.4.0' } }, null, 2));
write('.env', `BASE_URL=${/\.apk$/i.test(target) ? path.basename(target) : target}\n`);
const isApk = /\.apk$/i.test(target);
write('run.json', JSON.stringify({ app_name: name, package: isApk ? '' : target, apk_path: isApk ? path.resolve(target) : '' }, null, 2));
write('.gitignore', '.env\nnode_modules/\nreports/\n*.apk\n');
write('docs/final-report/meta.json', JSON.stringify({ target: 'Android', tool: 'adb / Maestro / Appium' }, null, 2));
execSync('npm install --no-audit --no-fund', { cwd: dir, stdio: 'inherit' });
console.log(`Project ready: ${dir}`);
