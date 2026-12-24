// Test cases ki CSV ke helpers. docs/test-cases/*.md ke tables parh kar test case ki details (steps, expected...) deta hai.
//
// 1) MASTER CSV (regression ke liye): docs/test-cases/<module>-<submodule>.csv  (naam mein date nahi, ek hi file)
//    - Ye file tab hi update hoti hai jab koi test case badle ya naya aaye: `npm run cases:csv`
//    - Jo rows nahi badli unki "Last Updated" date wahi rehti hai.
//    - `npm run cases:check` batata hai ke docs aur master CSV mein farq hai ya nahi.
// 2) RUN CSV (har run se pehle): reporters/offline-report.ts jo test cases chalne wale hain unki CSV
//    reports/<module>/<submodule> test cases <DD-MM-YYYY>_<HH-mm>.csv mein bana deta hai (buildRows + toCsv).
//
// CSV Excel mein seedha khulti hai (UTF-8 BOM). Test cases haath se CSV mein nahi, .md doc mein badlo.
const fs = require('fs');
const path = require('path');

const DOCS = path.resolve(__dirname, '..', 'docs', 'test-cases');
const HEADER = ['ID', 'Type', 'Module', 'Sub-module', 'Group', 'Title', 'Priority', 'Preconditions', 'Steps', 'Expected Result', 'Automation'];
const MASTER_HEADER = [...HEADER, 'Regression', 'Last Updated'];
const quote = (v) => `"${String(v).replace(/"/g, '""')}"`;
const clean = (v) => v.trim().replace(/`/g, '');
// Feature hata di gayi: title "Obsolete (24-12-2026): ...". Case doc mein rehta hai, par na chalta hai na ginti mein aata hai.
const isObsolete = (title) => /^\W*obsolete\b/i.test(String(title || ''));
const byId = (a, b) => a[0].localeCompare(b[0], undefined, { numeric: true });

function today() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// Rows that start with a case ID but could not be read (wrong number of columns, bad ID): never drop them silently
const unread = new Set();

// Har .md doc ko parh kar { base, module, sub, rows } deta hai
function listDocs() {
  const out = [];
  if (!fs.existsSync(DOCS)) return out;
  for (const file of fs.readdirSync(DOCS).filter((f) => f.endsWith('.md'))) {
    const lines = fs.readFileSync(path.join(DOCS, file), 'utf8').split(/\r?\n/);
    const auto = lines.join('\n').match(/tests\/([\w-]+)\/([\w-]+)\.spec\.ts/);
    const base = path.basename(file, '.md');
    const module = auto ? auto[1] : base;
    const sub = auto ? auto[2] : module;
    const rows = [];
    let group = '';
    for (const line of lines) {
      const h = line.match(/^##\s+(?:[A-Z]\.\s*)?(.*)$/);
      if (h) { group = h[1].trim(); continue; }
      const m = line.match(/^\|\s*(TC_[A-Z0-9_.]+)\s*\|(.*)\|\s*$/);
      if (!m) { if (/^\s*\|?\s*[*`]*TC[_-][\w.-]+[*`]*\s*\|/.test(line)) unread.add(`${file}: ${line.slice(0, 60)}`); continue; }
      const cells = m[2].split('|').map(clean);
      if (cells.length !== 5 && cells.length !== 6) { unread.add(`${file}: ${m[1]} has ${cells.length + 1} columns instead of 7 (no pipe sign inside a cell)`); continue; }
      // Type column ID ke foran baad (cells.length 6); purane 5-column docs ka type khali rehta hai
      const [type, title, priority, pre, steps, expected] = cells.length === 6 ? cells : ['', ...cells];
      rows.push([m[1], type, module, sub, group, title, priority, pre, steps, expected,
        isObsolete(title) ? 'No (obsolete)' : /\(Opt-in\)/i.test(title) ? 'Opt-in (skipped by default)' : 'Yes']);
    }
    if (rows.length) out.push({ base, module, sub, rows });
  }
  return out;
}

// "<module>/<sub>/<ID>" -> row
function loadDocs() {
  const map = new Map();
  for (const d of listDocs()) for (const r of d.rows) map.set(`${d.module}/${d.sub}/${r[0]}`, r);
  return map;
}

// ───────────── RUN CSV (har run se pehle, sirf jo chalne wale hain) ─────────────

// tests = [{ id, title }]. Doc mein na mile to "Not documented yet" ke saath row.
function buildRows(module, sub, tests) {
  const docs = loadDocs();
  const rows = tests.map((t) => docs.get(`${module}/${sub}/${t.id}`) ??
    [t.id, '', module, sub, '', t.title, '', '', '', 'Not documented yet (add it to docs/test-cases)', 'Yes']);
  return rows.sort(byId);
}

function toCsv(rows, header = HEADER) {
  return '﻿' + [header, ...rows].map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n';
}

// ───────────── MASTER CSV (regression ke liye, update sirf test case badalne par) ─────────────

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQ = false;
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const regressionFlag = (auto) => (auto === 'Yes' ? 'Yes' : /^No\b/.test(auto) ? 'No' : 'Optional (RUN_LOCKOUT_TESTS=1)');
const masterPath = (base) => path.join(DOCS, `${base}.csv`);

function readMaster(base) {
  const f = masterPath(base);
  if (!fs.existsSync(f)) return new Map();
  const [, ...rows] = parseCsv(fs.readFileSync(f, 'utf8'));
  return new Map(rows.map((r) => [r[0], r]));
}

// Docs ke mutabiq jo row honi chahiye (Last Updated ke baghair)
const expectedRow = (r) => [...r, regressionFlag(r[10])];

// Master CSV banata/update karta hai. Jo rows nahi badli unki Last Updated date nahi badalti.
function exportMaster() {
  const summary = [];
  for (const d of listDocs()) {
    const old = readMaster(d.base);
    let added = 0, changed = 0;
    const rows = d.rows.slice().sort(byId).map((r) => {
      const exp = expectedRow(r);
      const prev = old.get(r[0]);
      if (!prev) { added++; return [...exp, today()]; }
      const same = exp.every((v, i) => v === prev[i]);
      if (!same) changed++;
      return [...exp, same ? prev[12] || today() : today()];
    });
    const removed = [...old.keys()].filter((id) => !d.rows.some((r) => r[0] === id)).length;
    fs.writeFileSync(masterPath(d.base), toCsv(rows, MASTER_HEADER), 'utf8');
    summary.push({ file: `${d.base}.csv`, total: rows.length, added, changed, removed });
  }
  return summary;
}

// Docs aur master CSV ka farq: out of date files ke naam deta hai (khali = sab theek)
function checkMaster() {
  const stale = [];
  for (const d of listDocs()) {
    const old = readMaster(d.base);
    const same = old.size === d.rows.length && d.rows.every((r) => {
      const prev = old.get(r[0]);
      return prev && expectedRow(r).every((v, i) => v === prev[i]);
    });
    if (!same) stale.push(`${d.base}.csv`);
  }
  return stale;
}

// ───────────── TRACEABILITY: docs ke test case ID <-> spec files ke test title ─────────────
// docs mein ID hai par code mein nahi  -> ERROR (test likhna reh gaya)
// code mein test hai par doc mein nahi -> WARNING (undocumented)
// ek ID do baar                        -> ERROR (duplicate)
function traceability() {
  const root = path.resolve(__dirname, '..', 'tests');
  const exact = new Map(); // id -> count
  const prefixes = []; // TC_X_16.${i + 1} jaise data-driven IDs ka prefix
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'setup') walk(f); continue; }
      if (!e.name.endsWith('.spec.ts')) continue;
      // Poori file par regex: Prettier lambe title ko agli line par le jata hai (test(\n  'TC_...'). Comment mein band test nahi gina jata
      const text = fs.readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '');
      for (const m of text.matchAll(/\btest(?:\.\w+)?\(\s*[`'"](TC_[A-Z0-9]+_\d+(?:\.\d+|\.\$\{[^}]*\})?)/g)) {
        if (m[1].includes('${')) prefixes.push(m[1].split('${')[0]);
        else exact.set(m[1], (exact.get(m[1]) || 0) + 1);
      }
      // Loop se banne wale tests, test(`${id} - ...`): IDs list mein quotes ke andar likhi hoti hain
      if (/\btest(?:\.\w+)?\(\s*(?:`\$\{|title\b)/.test(text))
        for (const m of text.matchAll(/['"`](TC_[A-Z0-9]+_\d+)['"`]/g)) if (!exact.has(m[1])) exact.set(m[1], 1);
    }
  };
  if (fs.existsSync(root)) walk(root);
  const docIds = new Set();
  const obsolete = new Set();
  for (const d of listDocs()) for (const r of d.rows) { docIds.add(r[0]); if (isObsolete(r[5])) obsolete.add(r[0]); }
  const inSpec = (id) => exact.has(id) || prefixes.some((p) => id.startsWith(p));
  return {
    missingInSpec: [...docIds].filter((id) => !inSpec(id) && !obsolete.has(id)),
    undocumented: [...exact.keys()].filter((id) => !docIds.has(id)),
    duplicates: [...exact.entries()].filter(([, n]) => n > 1).map(([id]) => id),
  };
}

// Test case ka Type (docs se): { 'module/sub/ID': 'Functional' }. Report ke "By type" summary ke liye.
function typeMap() {
  const out = {};
  for (const d of listDocs()) for (const r of d.rows) out[`${d.module}/${d.sub}/${r[0]}`] = r[1] || 'Unspecified';
  return out;
}

// "TC_A_16, 17, TC_B_02.1" -> ["TC_A_16", "TC_A_17", "TC_B_02.1"]
function expandIds(text) {
  const out = [];
  let prefix = '';
  for (const tok of String(text || '').replace(/`/g, '').split(/[,\s]+/)) {
    const full = tok.match(/^(TC_[A-Z0-9_]+_)(\d+(?:\.\d+)?)$/);
    if (full) { prefix = full[1]; out.push(tok); }
    else if (prefix && /^\d+(\.\d+)?$/.test(tok)) out.push(prefix + tok.padStart(2, '0'));
  }
  return [...new Set(out)];
}

// A defect leaves the open list only when it is Closed, Rejected or Duplicate.
// "Fixed (retest pending)", "Not fixed" and "Deferred" are still open: a fix counts after the retest.
const isClosedDefect = (status) => /^\W*(closed|rejected|duplicate)\b/i.test(String(status || ''));

// Group heading -> kind of check: "## B. Negative", "## C. Edge", "## D. Security (negative)". Everything else is positive.
const kindOf = (group) => (/\bnegative\b/i.test(group) ? 'Negative' : /\b(edge|boundary|boundaries)\b/i.test(group) ? 'Edge' : 'Positive');

// Results of an older build are not proof for the new one. Android keeps the build in run.json ("build_label");
// without it (web, older projects) every run counts.
function currentBuild() {
  try { return JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'run.json'), 'utf8').replace(/^\uFEFF/, '')).build_label || ''; } catch { return ''; }
}
function runsOfBuild(history) {
  const build = currentBuild();
  return build ? history.filter((e) => e.build === build) : history;
}

// Steps that two people would do differently cannot be rerun or scripted
const VAGUE = /\b(etc|somehow|properly|correctly|as expected|works? fine|appropriate(ly)?|and so on|if needed|some (text|value|data|item)s?|valid data|invalid data)\b/i;
function vagueCases() {
  const out = [];
  for (const d of listDocs()) for (const r of d.rows) {
    if (isObsolete(r[5])) continue;
    const why = [];
    if (!/^\s*1[.)]\s/.test(r[8])) why.push('steps are not numbered');
    if (!r[9].trim()) why.push('no expected result');
    const word = `${r[8]} ${r[9]}`.match(VAGUE);
    if (word) why.push(`"${word[0]}" is not exact`);
    if (why.length) out.push(`${r[0]}: ${why.join(', ')}`);
  }
  return out;
}
function printVague() {
  const list = vagueCases();
  for (const u of unread) console.log(`NOTE  row not read as a test case: ${u}`);
  if (list.length) console.log(`NOTE  ${list.length} case(s) not exact enough to repeat (exact labels, exact data, one checkable result):\n  ${list.slice(0, 15).join('\n  ')}${list.length > 15 ? '\n  ...' : ''}`);
}

// What expandIds cannot read ("TC_A_02-09", "TC-A-1"): must be reported, not ignored
function unreadIds(text) {
  let prefix = false;
  return String(text || '').replace(/`/g, '').split(/[,\s]+/).filter((tok) => {
    if (!tok || tok === '-') return false;
    if (/^TC_[A-Z0-9_]+_\d+(\.\d+)?$/.test(tok)) { prefix = true; return false; }
    return !(prefix && /^\d+(\.\d+)?$/.test(tok));
  });
}

// Defect log rows. A row with other than 9 columns (often a "|" inside a cell) could hide a Critical bug, so it is an error.
const DEFECT_COLUMNS = ['id', 'type', 'title', 'severity', 'status', 'steps', 'expected', 'actual', 'evidence'];
function parseDefects(text, name = '') {
  const rows = [], bad = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!/^\s*\|?\s*[*`]*(DEF|OBS)[_-][^|]*\|/.test(line)) continue;
    const c = line.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    const id = c[0].replace(/[*`]/g, '');
    if (c.length !== 9) bad.push(`${name}: ${id} has ${c.length} columns instead of 9 (no pipe sign inside a cell)`);
    else if (!/^(DEF|OBS)_[A-Z0-9_]+$/.test(id)) bad.push(`${name}: ${id} is not a valid ID (DEF_<MODULE>_NN)`);
    else rows.push(Object.fromEntries(DEFECT_COLUMNS.map((k, i) => [k, i ? c[i] : id])));
  }
  return { rows, bad };
}

module.exports = { unreadIds, parseDefects, kindOf, isObsolete, currentBuild, runsOfBuild, vagueCases, expandIds, isClosedDefect, typeMap, buildRows, toCsv, exportMaster, checkMaster, traceability, parseCsv };

if (require.main === module) {
  if (process.argv.includes('--check')) {
    let bad = false;
    const stale = checkMaster();
    if (stale.length) { console.log(`ERROR master CSV out of date: ${stale.join(', ')}  ->  run: npm run cases:csv`); bad = true; }
    else console.log('OK   master CSV files match docs/test-cases.');
    const t = traceability();
    if (t.missingInSpec.length) { console.log(`ERROR in docs but no test in code: ${t.missingInSpec.join(', ')}`); bad = true; }
    if (t.duplicates.length) { console.log(`ERROR duplicate test IDs in code: ${t.duplicates.join(', ')}`); bad = true; }
    if (t.undocumented.length) console.log(`WARN  tests without a doc entry (${t.undocumented.length}): ${t.undocumented.join(', ')}`);
    printVague();
    if (!bad) console.log('OK   every documented case has a test, no duplicate IDs.');
    process.exit(bad ? 1 : 0);
  } else {
    for (const s of exportMaster()) {
      console.log(`${s.file}: ${s.total} cases (new ${s.added}, changed ${s.changed}, removed ${s.removed})`);
    }
    printVague();
  }
}
