// Traceability check: requirement -> test cases -> latest result -> defects (docs/requirements.md).
//   npm run trace            (Android project: node scripts/traceability.js)
// Input : docs/requirements.md, docs/test-cases/*.csv, reports/history.json (optional), docs/defects/*.md
// Output: docs/final-report/traceability_<date_time>.md (a new file each run)
// Exit 1: an in-scope requirement without a case, an unknown case ID, a duplicate or badly written row.
const fs = require('fs');
const path = require('path');
const { parseCsv, expandIds, isClosedDefect } = require('./export-test-cases.js');

const ROOT = path.resolve(__dirname, '..');
const at = (...p) => path.join(ROOT, ...p);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const list = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f)) : []);

// Requirements: | Req | Requirement | Source | Risk | Scope | Test cases |
const problems = [];
const reqs = [];
for (const line of read(at('docs', 'requirements.md')).split(/\r?\n/)) {
  if (!/^\|\s*(REQ|JRN)_/.test(line)) continue;
  const c = line.split('|').slice(1, -1).map((x) => x.trim());
  if (c.length !== 6) { problems.push(`${c[0]}: ${c.length} columns instead of 6 (no "|" inside a cell)`); continue; }
  const [id, text, source, risk, scope, cell] = c;
  if (reqs.some((r) => r.id === id)) problems.push(`${id}: used twice`);
  if (!/^(High|Medium|Low)$/.test(risk)) problems.push(`${id}: Risk must be High, Medium or Low`);
  if (!/^(In|Out: ?\S.*)$/.test(scope)) problems.push(`${id}: Scope must be "In" or "Out: reason"`);
  reqs.push({ id, text, source, risk, inScope: !/^Out/i.test(scope), scope, ids: expandIds(cell) });
}
if (!reqs.length && !problems.length) {
  console.log('No requirement in docs/requirements.md: coverage cannot be measured and results are "Observed".');
  process.exit(0);
}

// Cases with their latest result
const latest = new Map();
const history = JSON.parse(read(at('reports', 'history.json')) || '[]');
for (const e of history) {
  const k = `${e.module}/${e.sub}`;
  if (!latest.has(k) || String(e.ts) > String(latest.get(k).ts)) latest.set(k, e);
}
const NAMES = { passed: 'Pass', failed: 'Fail', timedOut: 'Fail', observed: 'Observed' };
const cases = new Map();
for (const f of list(at('docs', 'test-cases'), '.csv')) {
  const [h, ...rows] = parseCsv(read(f));
  const ix = Object.fromEntries(h.map((n, i) => [n, i]));
  for (const r of rows) {
    const run = latest.get(`${r[ix.Module]}/${r[ix['Sub-module']]}`);
    cases.set(r[0], NAMES[run && run.results && run.results[r[0]]] || 'Not run');
  }
}

// Open defects per case
const defects = new Map();
for (const f of list(at('docs', 'defects'), '.md'))
  for (const line of read(f).split(/\r?\n/)) {
    if (!/^\|\s*DEF_/.test(line)) continue;
    const c = line.split('|').slice(1, -1).map((x) => x.trim());
    if (c.length < 9 || isClosedDefect(c[4])) continue;
    for (const id of expandIds(c[8])) defects.set(id, [...(defects.get(id) || []), `${c[0]} (${c[3]})`]);
  }

const notes = [];
for (const r of reqs) {
  const unknown = r.ids.filter((id) => !cases.has(id));
  if (unknown.length) problems.push(`${r.id}: case not found in docs/test-cases: ${unknown.join(', ')} (run the CSV export after adding cases)`);
  const res = r.ids.filter((id) => cases.has(id)).map((id) => cases.get(id));
  r.defects = [...new Set(r.ids.flatMap((id) => defects.get(id) || []))];
  if (!r.inScope) { r.result = 'Out of scope'; continue; }
  if (!r.ids.length) problems.push(`${r.id}: in scope but has no test case`);
  if (r.risk === 'High' && r.ids.length === 1) notes.push(`${r.id}: High risk with only one case, add a negative or boundary case`);
  r.result = !res.length ? 'Not covered'
    : res.includes('Fail') ? 'Failed'
    : res.includes('Not run') || unknown.length ? 'Not complete'
    : res.includes('Observed') ? 'Observed' : 'Passed';
  if (r.result === 'Passed' && r.defects.length) notes.push(`${r.id}: passed, but an open defect names its cases: ${r.defects.join(', ')}`);
}
const linked = new Set(reqs.flatMap((r) => r.ids));
const loose = [...cases.keys()].filter((id) => !linked.has(id));
const scoped = reqs.filter((r) => r.inScope);
const n = (s) => scoped.filter((r) => r.result === s).length;
const run = scoped.length - n('Not covered') - n('Not complete');
const summary = `${scoped.length} in scope: ${n('Passed')} passed, ${n('Failed')} failed, ${n('Observed')} observed, ${n('Not complete')} not complete, ${n('Not covered')} not covered. Coverage (completely run): ${run} of ${scoped.length}.`;

const stamp = new Date().toLocaleString('en-GB').replace(/\//g, '-').replace(', ', '_').replace(/:/g, '-');
const out = at('docs', 'final-report', `traceability_${stamp}.md`);
const block = (title, items) => (items.length ? `\n## ${title}\n${items.map((x) => `- ${x}`).join('\n')}\n` : '');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `# Traceability matrix

${summary}

| Req | Requirement | Source | Risk | Test cases | Result | Open defects |
| --- | --- | --- | --- | --- | --- | --- |
${reqs.map((r) => `| ${r.id} | ${r.text} | ${r.source} | ${r.risk} | ${r.ids.join(', ') || '-'} | ${r.result}${r.inScope ? '' : ` (${r.scope.replace(/^Out: ?/i, '')})`} | ${r.defects.join(', ') || '-'} |`).join('\n')}
${block('Problems', problems)}${block('Notes', notes)}${block('Cases without a requirement (general checks, or a missing link)', loose)}`, 'utf8');

console.log(summary);
for (const p of problems) console.log(`ERROR ${p}`);
for (const x of notes) console.log(`NOTE  ${x}`);
if (loose.length) console.log(`NOTE  ${loose.length} case(s) without a requirement, listed in the file`);
console.log(path.relative(ROOT, out));
process.exitCode = problems.length ? 1 : 0;
