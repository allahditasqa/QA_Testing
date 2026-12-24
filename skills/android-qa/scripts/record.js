// Records results for the final report.   node scripts/record.js <lane> TC_X_01=pass TC_X_02=fail TC_X_03=skip
const fs = require('fs');
const path = require('path');

const [lane, ...pairs] = process.argv.slice(2);
const STATUS = { pass: 'passed', fail: 'failed', skip: 'skipped', obs: 'observed' };
if (!lane || !pairs.length) throw new Error('Usage: node scripts/record.js <lane> ID=pass|fail|skip ...');

const file = path.join(__dirname, '..', 'reports', 'history.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
const history = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
// Results of this lane add up, but only inside one build: a pass of the old build says nothing about the new one
const runFile = path.join(__dirname, '..', 'run.json');
const build = (fs.existsSync(runFile) && JSON.parse(fs.readFileSync(runFile, 'utf8').replace(/^\uFEFF/, '')).build_label) || '';
const previous = [...history].reverse().find((e) => e.module === lane && e.sub === lane && (e.build || '') === build);
const results = { ...(previous ? previous.results : {}) };
for (const pair of pairs) {
  const [id, status] = pair.split('=');
  if (!STATUS[status]) throw new Error(`Bad result "${pair}" (use pass, fail, skip or obs)`);
  results[id] = STATUS[status];
}
const now = new Date();
const two = (n) => String(n).padStart(2, '0');
const values = Object.values(results);
const n = (s) => values.filter((v) => v === s).length;
history.push({
  module: lane, sub: lane, results, build, file: '', ts: now.toISOString(),
  date: `${two(now.getDate())}-${two(now.getMonth() + 1)}-${now.getFullYear()}`,
  time: `${two(now.getHours())}:${two(now.getMinutes())}`,
  total: values.length, passed: n('passed'), failed: n('failed'), skipped: n('skipped'),
});
// Written in two steps: a computer that stops here must not leave half a file
fs.writeFileSync(`${file}.part`, JSON.stringify(history, null, 2));
fs.renameSync(`${file}.part`, file);
console.log(`${lane}: ${n('passed')} pass, ${n('failed')} fail, ${n('skipped')} skip, ${n('observed')} observed`);
