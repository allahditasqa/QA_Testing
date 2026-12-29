// Traceability check: requirement -> test cases -> latest result -> defects (docs/requirements.md).
//   npm run trace            (Android project: node scripts/traceability.js; --json adds one line for signoff.js)
// Input : docs/requirements.md, docs/test-cases/*.csv, reports/history.json (optional), docs/defects/*.md
// Output: docs/final-report/traceability_<date_time>.md (a new file each run)
// Exit 1: an in-scope requirement without a case, a High risk one without a positive, negative and edge case, an unknown case ID,
// a duplicate or badly written row. A kind that cannot exist: write the reason in the cell, "TC_X_01, 02 (no edge: one fixed button)".
const fs = require('fs');
const path = require('path');
const { parseCsv, expandIds, unreadIds, parseDefects, isClosedDefect, kindOf, isObsolete, runsOfBuild } = require('./export-test-cases.js');

const ROOT = path.resolve(__dirname, '..');
const at = (...p) => path.join(ROOT, ...p);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const list = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f)) : []);

// Requirements: | Req | Requirement | Source | Risk | Scope | Test cases |
const problems = [];
const reqs = [];
const isRule = (l) => /^\|[\s:|-]+$/.test(l || '');
const lines = read(at('docs', 'requirements.md')).split(/\r?\n/).map((l) => l.trim());
for (const [i, line] of lines.entries()) {
  if (!/^\||^[*`]*(REQ|JRN)[_-][^|]*\|/.test(line) || isRule(line) || isRule(lines[i + 1])) continue; // the row above |---| is the header
  const c = line.replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
  if (!/^(REQ|JRN)_[A-Z0-9_]+$/.test(c[0])) { problems.push(`"${c[0]}": not a valid ID (REQ_<AREA>_NN or JRN_NN)`); continue; }
  if (c.length !== 6) { problems.push(`${c[0]}: ${c.length} columns instead of 6 (no pipe sign inside a cell)`); continue; }
  const [id, text, source, risk, scope, cell] = c;
  if (reqs.some((r) => r.id === id)) problems.push(`${id}: used twice`);
  if (!/^(High|Medium|Low)$/.test(risk)) problems.push(`${id}: Risk must be High, Medium or Low`);
  if (!/^(In|Out: ?\S.*)$/.test(scope)) problems.push(`${id}: Scope must be "In" or "Out: reason"`);
  const unreadable = unreadIds(cell.replace(/\([^)]*\)/g, ' '));
  const odd = [...cell.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).filter((x) => !/^\s*no (positive|negative|edge): *\w/i.test(x));
  if (odd.length) problems.push(`${id}: brackets are only for "(no edge: reason)", found "(${odd[0]})"`);
  if (unreadable.length) problems.push(`${id}: cannot read "${unreadable.join(' ')}" (write TC_LOGIN_01, 02, 05; no ranges)`);
  reqs.push({ id, text, source, risk, inScope: !/^Out/i.test(scope), scope,
    ids: expandIds(cell.replace(/\([^)]*\)/g, ' ')), excused: [...cell.matchAll(/\bno (positive|negative|edge): *\w/gi)].map((m) => m[1].toLowerCase()) });
}
// Cases with their latest result
const latest = new Map();
const history = runsOfBuild(JSON.parse(read(at('reports', 'history.json')) || '[]'));
for (const e of history) {
  const k = `${e.module}/${e.sub}`;
  if (!latest.has(k) || String(e.ts) > String(latest.get(k).ts)) latest.set(k, e);
}
const NAMES = { passed: 'Pass', failed: 'Fail', timedOut: 'Fail', observed: 'Observed' };
const KINDS = ['Positive', 'Negative', 'Edge'];
const cases = new Map();
const kinds = new Map();
const lanes = new Map(); // file -> kinds it has
const obsolete = new Set();
for (const f of list(at('docs', 'test-cases'), '.csv')) {
  const [h, ...rows] = parseCsv(read(f));
  if (!h) continue;
  const ix = Object.fromEntries(h.map((n, i) => [n, i]));
  for (const r of rows) {
    if (isObsolete(r[ix.Title])) { obsolete.add(r[0]); continue; }
    kinds.set(r[0], kindOf(r[ix.Group]));
    if (/^(Functional|Subscription|Permission|Gameplay|Economy|Multiplayer)$/i.test(r[ix.Type])) lanes.set(path.basename(f, '.csv'), (lanes.get(path.basename(f, '.csv')) || new Set()).add(kinds.get(r[0])));
    const run = latest.get(`${r[ix.Module]}/${r[ix['Sub-module']]}`);
    cases.set(r[0], NAMES[run && run.results && run.results[r[0]]] || 'Not run');
  }
}

// Positive, negative and edge: written and really run
const kindNotes = [];
const kindLine = KINDS.map((k) => {
  const ids = [...kinds].filter(([, v]) => v === k).map(([id]) => id);
  return `${k} ${ids.length} (${ids.filter((id) => cases.get(id) !== 'Not run').length} run)`;
}).join(', ');
for (const [lane, has] of lanes) {
  const missing = KINDS.filter((k) => !has.has(k));
  if (missing.length) kindNotes.push(`${lane}: no ${missing.join(' and no ').toLowerCase()} case (group headings "Positive", "Negative", "Edge")`);
}
if (cases.size) console.log(`Cases: ${kindLine}`);
if (!reqs.length && !problems.length) {
  for (const x of kindNotes) console.log(`NOTE  ${x}`);
  if (process.argv.includes('--json')) console.log('JSON {"reqs":[]}');
  console.log('No requirement in docs/requirements.md: coverage cannot be measured and results are "Observed".');
  process.exit(0);
}

// Open defects per case
const defects = new Map();
for (const f of list(at('docs', 'defects'), '.md')) {
  const { rows, bad } = parseDefects(read(f), `docs/defects/${path.basename(f)}`);
  problems.push(...bad);
  for (const d of rows.filter((x) => x.id.startsWith('DEF') && !isClosedDefect(x.status)))
    for (const id of expandIds(d.evidence)) defects.set(id, [...(defects.get(id) || []), `${d.id} (${d.severity})`]);
}

const notes = [...kindNotes];
for (const r of reqs) {
  const old = r.ids.filter((id) => obsolete.has(id));
  if (old.length) notes.push(`${r.id}: obsolete case, take it out of the row: ${old.join(', ')}`);
  r.ids = r.ids.filter((id) => !obsolete.has(id));
  const unknown = r.ids.filter((id) => !cases.has(id));
  if (unknown.length) problems.push(`${r.id}: case not found in docs/test-cases: ${unknown.join(', ')} (run the CSV export after adding cases)`);
  const res = r.ids.filter((id) => cases.has(id)).map((id) => cases.get(id));
  r.defects = [...new Set(r.ids.flatMap((id) => defects.get(id) || []))];
  if (!r.inScope) { r.result = 'Out of scope'; continue; }
  if (!r.ids.length) problems.push(`${r.id}: in scope but has no test case`);
  const has = new Set(r.ids.map((id) => kinds.get(id)));
  const missing = r.ids.length ? KINDS.filter((k) => !has.has(k) && !r.excused.includes(k.toLowerCase())) : [];
  if (missing.length && r.risk === 'High') problems.push(`${r.id}: High risk without ${missing.join(' and ').toLowerCase()} case (or write "(no ${missing[0].toLowerCase()}: reason)")`);
  else if (missing.includes('Negative') && r.risk === 'Medium') notes.push(`${r.id}: Medium risk without a negative case`);
  r.result = !res.length ? 'Not covered'
    : res.includes('Fail') ? 'Failed'
    : res.includes('Not run') || unknown.length ? 'Not complete'
    : res.includes('Observed') || /\b(proposed by qa|assumed)\b/i.test(r.source) ? 'Observed' : 'Passed'; // nobody confirmed what is right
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

Cases: ${kindLine}

| Req | Requirement | Source | Risk | Test cases | Result | Open defects |
| --- | --- | --- | --- | --- | --- | --- |
${reqs.map((r) => `| ${r.id} | ${r.text} | ${r.source} | ${r.risk} | ${r.ids.join(', ') || '-'} | ${r.result}${r.inScope ? '' : ` (${r.scope.replace(/^Out: ?/i, '')})`} | ${r.defects.join(', ') || '-'} |`).join('\n')}
${block('Problems', problems)}${block('Notes', notes)}${block('Cases without a requirement (general checks, or a missing link)', loose)}`, 'utf8');

console.log(summary);
for (const p of problems) console.log(`ERROR ${p}`);
for (const x of notes) console.log(`NOTE  ${x}`);
if (loose.length) console.log(`NOTE  ${loose.length} case(s) without a requirement, listed in the file`);
console.log(path.relative(ROOT, out));
if (process.argv.includes('--json')) console.log(`JSON ${JSON.stringify({ reqs: scoped.map(({ id, ids, result }) => ({ id, ids, result })) })}`);
process.exitCode = problems.length ? 1 : 0;
