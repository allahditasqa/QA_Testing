// Creates the QA project folder of an Android app.   node init-android.js <apk-or-package> [targetDir] [--name="App"]
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const args = process.argv.slice(2);
const named = (args.find((a) => a.startsWith('--name=')) || '').slice(7);
const [target, dirArg] = args.filter((a) => !a.startsWith('--'));
if (!target) throw new Error('Usage: node init-android.js <apk-or-package> [targetDir] [--name="App"]');
const name = (named || path.basename(target).replace(/\.apk$/i, '')).replace(/[\\/:*?"<>|]/g, '').trim();
const dir = path.resolve(dirArg || name);
const web = path.join(__dirname, '..', '..', 'web-qa', 'template', 'scripts');
if (!fs.existsSync(web)) throw new Error('The web-qa skill must be installed next to android-qa (node install.js)');

for (const d of ['docs/test-plans', 'docs/test-cases', 'docs/defects', 'docs/final-report/screenshots', 'reports', 'scripts'])
  fs.mkdirSync(path.join(dir, d), { recursive: true });
for (const f of ['build-final-report.js', 'export-test-cases.js', 'traceability.js']) fs.copyFileSync(path.join(web, f), path.join(dir, 'scripts', f));
for (const f of ['record.js', 'apk-audit.js', 'device-perf.js', 'tools.js', 'ui_compare.py', 'logcat_watch.py', 'common.py', 'ads_push.py', 'preflight.py']) fs.copyFileSync(path.join(__dirname, f), path.join(dir, 'scripts', f));

// Product brief, requirements with traceability, and the plan and defect log formats are the same as on the web
const webDocs = path.join(web, '..', 'docs');
fs.mkdirSync(path.join(dir, 'docs', 'templates'), { recursive: true });
for (const f of ['product-brief.md', 'requirements.md', 'templates/test-plan.md', 'templates/defect-log.md'])
  if (!fs.existsSync(path.join(dir, 'docs', f))) fs.copyFileSync(path.join(webDocs, f), path.join(dir, 'docs', f));

const write = (file, text) => { const p = path.join(dir, file); if (!fs.existsSync(p)) fs.writeFileSync(p, text); };
write('package.json', JSON.stringify({ private: true, dependencies: { exceljs: '^4.4.0' } }, null, 2));
write('.env', `BASE_URL=${/\.apk$/i.test(target) ? path.basename(target) : target}\n`);
const isApk = /\.apk$/i.test(target);
write('run.json', JSON.stringify({ app_name: name, package: isApk ? '' : target, apk_path: isApk ? path.resolve(target) : '' }, null, 2));
write('.gitignore', '.env\nnode_modules/\nreports/\n*.apk\n');
write('docs/final-report/meta.json', JSON.stringify({ target: 'Android', tool: 'adb / Maestro / Appium' }, null, 2));
execSync('npm install --no-audit --no-fund', { cwd: dir, stdio: 'inherit' });
console.log(`Project ready: ${dir}`);
