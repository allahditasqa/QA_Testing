// Final report: ek CSV + ek Excel (module-wise sheets) + ek standalone HTML report.
//   node scripts/build-final-report.js
// Input : docs/test-cases/*.csv (master), reports/history.json (latest run), docs/defects/*.md
// Output: docs/final-report/all-test-cases.csv, all-test-cases.xlsx (sheet per module), <Project>-QA-Report.html
const fs = require('fs');
const ExcelJS = require('exceljs');
const path = require('path');
const { parseCsv, isClosedDefect } = require('./export-test-cases.js');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'final-report');
// Each build writes new files (DD-MM-YYYY_HH-mm-ss), older reports are kept
const STAMP = new Date().toLocaleString('en-GB').replace(/\//g, '-').replace(', ', '_').replace(/:/g, '-');
fs.mkdirSync(OUT, { recursive: true });

// Report text that depends on the results: edit docs/final-report/meta.json (created on the first run)
const META_FILE = path.join(OUT, 'meta.json');
// Project name = folder name, site = BASE_URL from .env; both can be overridden in meta.json
const PROJECT = path.basename(ROOT);
const envFile = path.join(ROOT, '.env');
const BASE = fs.existsSync(envFile) ? (fs.readFileSync(envFile, 'utf8').match(/^BASE_URL=(.*)$/m) || [])[1] : '';
const today = () => new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
const META_DEFAULT = {
  site: (BASE || '').trim(),
  title: `${PROJECT} - QA Automation Report`,
  date: today(),
  verdict: '<b>QA recommendation: not written yet.</b> Edit docs/final-report/meta.json. Final approval belongs to the Product Owner.',
  journeys: [], // [{ name, result: 'Works' | 'Broken' | 'Partly' | 'Not tested', impact }]
  risks: [], // residual risk, one sentence each
  signoff: {},
  cross: '',
  target: 'Chromium',
  tool: 'Playwright (TypeScript, Page Object Model)',
  coverage: [],
  manual: [],
};
if (!fs.existsSync(META_FILE)) fs.writeFileSync(META_FILE, JSON.stringify({ ...META_DEFAULT, date: undefined }, null, 2));
const META = { ...META_DEFAULT, ...JSON.parse(fs.readFileSync(META_FILE, 'utf8')) };
const FILE = `${PROJECT.replace(/[^A-Za-z0-9]+/g, '-')}-QA-Report_${STAMP}.html`;
const pretty = (s) => s.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const sortKey = (e) => `${e.date.split('-').reverse().join('')}${e.time}`;

// ── latest results per (module, sub)
const HISTORY = path.join(ROOT, 'reports', 'history.json');
if (!fs.existsSync(HISTORY)) {
  console.error('No test run yet (reports/history.json is missing). Run the tests first.');
  process.exit(1);
}
const history = JSON.parse(fs.readFileSync(HISTORY, 'utf8'));
const latest = new Map();
for (const e of history.sort((a, b) => sortKey(b).localeCompare(sortKey(a)) || b.ts.localeCompare(a.ts))) {
  const k = `${e.module}/${e.sub}`;
  if (!latest.has(k)) latest.set(k, e);
}

// ── defects (docs/defects/*.md)
const defects = [];
const defOf = new Map(); // TC id -> [defect ids]
const defDir = path.join(ROOT, 'docs', 'defects');
for (const f of (fs.existsSync(defDir) ? fs.readdirSync(defDir) : []).filter((x) => x.endsWith('.md'))) {
  for (const ln of fs.readFileSync(path.join(defDir, f), 'utf8').split(/\r?\n/)) {
    const m = ln.match(/^\|\s*((?:DEF|OBS)_[A-Z0-9_]+)\s*\|(.*)\|\s*$/);
    if (!m) continue;
    const c = m[2].split('|').map((x) => x.trim());
    const d = {
      id: m[1],
      type: c[0],
      title: c[1],
      severity: c[2],
      status: c[3],
      steps: c[4],
      expected: c[5],
      actual: c[6],
      evidence: c[7],
      module: f.replace('.md', ''),
    };
    defects.push(d);
    // evidence: "TC_A_16, 17, 18" jaise short form bhi
    let prefix = '';
    for (const tok of d.evidence.split(/[,\s]+/).filter(Boolean)) {
      let mm = tok.match(/^(TC_[A-Z0-9]+_)(\d+)$/);
      if (mm) {
        prefix = mm[1];
        add(prefix + mm[2], d.id);
        continue;
      }
      mm = tok.match(/^(\d+)$/);
      if (mm && prefix) add(prefix + mm[1].padStart(2, '0'), d.id);
    }
  }
}
function add(tc, id) {
  if (!defOf.has(tc)) defOf.set(tc, []);
  if (!defOf.get(tc).includes(id)) defOf.get(tc).push(id);
}

// ── all test cases
const DOCS = path.join(ROOT, 'docs', 'test-cases');
const cases = [];
for (const f of fs.readdirSync(DOCS).filter((x) => x.endsWith('.csv'))) {
  const [h, ...rows] = parseCsv(fs.readFileSync(path.join(DOCS, f), 'utf8').replace(/^﻿/, ''));
  const ix = Object.fromEntries(h.map((n, i) => [n, i]));
  for (const r of rows) {
    const module = r[ix['Module']];
    const sub = r[ix['Sub-module']];
    const e = latest.get(`${module}/${sub}`);
    const st = e && e.results ? e.results[r[0]] : undefined;
    const result = st === 'passed' ? 'Pass' : st === 'failed' || st === 'timedOut' ? 'Fail' : st === 'observed' ? 'Observed' : 'Not run';
    cases.push({
      module,
      sub,
      group: r[ix['Group']],
      id: r[0],
      type: r[ix['Type']],
      title: r[ix['Title']],
      priority: r[ix['Priority']],
      pre: r[ix['Preconditions']],
      steps: r[ix['Steps']],
      expected: r[ix['Expected Result']],
      result,
      defects: (defOf.get(r[0]) || []).join(' '),
    });
  }
}
// Modules in alphabetical order, site-health last
const MODULE_ORDER = [...new Set(cases.map((c) => c.module))].sort((a, b) => (a === 'site-health') - (b === 'site-health') || a.localeCompare(b));
const mi = (m) => (MODULE_ORDER.includes(m) ? MODULE_ORDER.indexOf(m) : 99);
cases.sort(
  (a, b) =>
    mi(a.module) - mi(b.module) || a.sub.localeCompare(b.sub) || a.id.localeCompare(b.id, undefined, { numeric: true }),
);

// ── CSV
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const head = [
  'Module',
  'Sub-module',
  'ID',
  'Type',
  'Group',
  'Title',
  'Priority',
  'Preconditions',
  'Steps',
  'Expected Result',
  'Latest Result (' + META.target + ', ' + META.date + ')',
  'Defect / Observation',
];
const csv = [head.map(q).join(',')]
  .concat(
    cases.map((c) =>
      [
        pretty(c.module),
        pretty(c.sub),
        c.id,
        c.type,
        c.group,
        c.title,
        c.priority,
        c.pre,
        c.steps,
        c.expected,
        c.result,
        c.defects,
      ]
        .map(q)
        .join(','),
    ),
  )
  .join('\r\n');
// Excel mein khuli file lock hoti hai (EBUSY): warning de kar aage badho
const safeWrite = (file, data) => {
  try {
    fs.writeFileSync(file, data);
  } catch (e) {
    console.warn(`WARN ${path.basename(file)} likh nahi saka (${e.code}). File band karke dobara chalao.`);
  }
};
safeWrite(path.join(OUT, `all-test-cases_${STAMP}.csv`), '\uFEFF' + csv);

// ── numbers
const count = (arr, fn) => arr.filter(fn).length;
const total = cases.length;
const pass = count(cases, (c) => c.result === 'Pass');
const fail = count(cases, (c) => c.result === 'Fail');
const rate = Math.round((pass / (pass + fail || 1)) * 100);
const modules = MODULE_ORDER.map((m) => {
  const cs = cases.filter((c) => c.module === m);
  const p = count(cs, (c) => c.result === 'Pass');
  const f = count(cs, (c) => c.result === 'Fail');
  return { m, total: cs.length, p, f, rate: Math.round((p / (p + f || 1)) * 100) };
});
const SIGNOFF = new Proxy(META.signoff, { get: (t, k) => t[k] || 'Not signed off' });
const types = [...new Set(cases.map((c) => c.type))].sort().map((t) => {
  const cs = cases.filter((c) => c.type === t);
  return {
    t,
    total: cs.length,
    p: count(cs, (c) => c.result === 'Pass'),
    f: count(cs, (c) => c.result === 'Fail'),
    bugs: defects.filter((d) => d.type === t && !isClosedDefect(d.status)).length,
  };
});
const subRows = [];
for (const m of MODULE_ORDER) {
  for (const s of [...new Set(cases.filter((c) => c.module === m).map((c) => c.sub))].sort()) {
    const cs = cases.filter((c) => c.module === m && c.sub === s);
    subRows.push({
      m,
      s,
      total: cs.length,
      p: count(cs, (c) => c.result === 'Pass'),
      f: count(cs, (c) => c.result === 'Fail'),
    });
  }
}
const sevOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const defSorted = [...defects].sort(
  (a, b) =>
    (a.id.startsWith('DEF') ? 0 : 1) - (b.id.startsWith('DEF') ? 0 : 1) ||
    (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9),
);
const failed = cases.filter((c) => c.result === 'Fail');

// ── bug screenshots (npm run evidence -> docs/final-report/screenshots/<ID>[_n].jpg)
const SHOTS = path.join(OUT, 'screenshots');
const shotsOf = (id) =>
  fs.existsSync(SHOTS)
    ? fs
        .readdirSync(SHOTS)
        .filter((f) => new RegExp(`^${id}(_\\d)?\\.(jpg|png)$`).test(f))
        .sort()
    : [];
const shotData = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(path.join(SHOTS, f)).toString('base64');

const badge = (txt, cls) => `<span class="b ${cls}">${esc(txt)}</span>`;
const resBadge = (r) => badge(r, r === 'Pass' ? 'ok' : r === 'Fail' ? 'bad' : 'na');
const sevBadge = (s) => badge(s, /high|critical/i.test(s) ? 'bad' : /medium/i.test(s) ? 'warn' : 'na');
const sgBadge = (s) => badge(s, s === 'Signed off' ? 'ok' : s === 'Conditional' ? 'warn' : 'bad');
const bar = (p, f) =>
  `<div class="bar"><i class="p" style="width:${(p / (p + f || 1)) * 100}%"></i><i class="f" style="width:${(f / (p + f || 1)) * 100}%"></i></div>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(META.title)}</title>
<style>
:root{--ink:#1f2933;--mute:#5f6c7b;--line:#e3e8ee;--bg:#f6f8fa;--ok:#1a7f4b;--okbg:#e3f5ec;--bad:#b42318;--badbg:#fdebea;--warn:#9a5b00;--warnbg:#fff3d6;--na:#52606d;--nabg:#eceff3;--acc:#2457c5}
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg)}
header.top{background:#fff;border-bottom:1px solid var(--line);padding:24px 32px}
h1{margin:0 0 4px;font-size:24px}h2{font-size:18px;margin:36px 0 12px}h3{font-size:15px;margin:20px 0 8px}
.sub{color:var(--mute)}main{max-width:1280px;margin:0 auto;padding:8px 32px 64px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:20px}
.card{background:#fff;border:1px solid var(--line);border-radius:8px;padding:14px 16px}.card b{display:block;font-size:26px}.card span{color:var(--mute);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:8px;overflow:hidden}
th,td{padding:8px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}th{background:#f0f3f7;font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--mute)}
tr:last-child td{border-bottom:0}td.n,th.n{text-align:right;white-space:nowrap}
.b{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;font-weight:600;white-space:nowrap}
.ok{background:var(--okbg);color:var(--ok)}.bad{background:var(--badbg);color:var(--bad)}.warn{background:var(--warnbg);color:var(--warn)}.na{background:var(--nabg);color:var(--na)}
.bar{display:flex;height:8px;min-width:90px;background:var(--nabg);border-radius:4px;overflow:hidden}.bar .p{background:#2fa36b}.bar .f{background:#d9483b}
.verdict{background:#fff;border:1px solid var(--line);border-left:4px solid var(--bad);border-radius:8px;padding:14px 18px;margin-top:20px}
code{background:#eef1f5;padding:1px 5px;border-radius:4px;font-size:12px}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 12px}.filters input,.filters select{padding:7px 10px;border:1px solid var(--line);border-radius:6px;font:inherit;background:#fff}.filters input{min-width:280px}
details.case{background:#fff;border:1px solid var(--line);border-radius:6px;margin-bottom:6px}details.case summary{cursor:pointer;padding:8px 12px;display:flex;gap:10px;align-items:baseline}
details.case .body{padding:4px 14px 12px 14px;color:#323f4b}details.case .body p{margin:4px 0}.id{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--mute);white-space:nowrap}
.t{flex:1}.small{font-size:12px;color:var(--mute)}
.bugs{background:#fff5f4;border:2px solid #d9483b;border-radius:10px;padding:6px 22px 22px;margin-top:36px}
.bugs-h{margin:16px 0 8px;font-size:22px;font-weight:800;color:#b42318;text-transform:uppercase;letter-spacing:.02em}
.bugs p{margin:6px 0}.bugsum td,.bugsum th{font-weight:600}
.bug{background:#fff;border:1px solid #f1c5c0;border-left:6px solid #d9483b;border-radius:8px;padding:12px 16px;margin-top:18px}
.bug.obs{border-left-color:#e0a100}.bh{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.idb{font:700 13px ui-monospace,Consolas,monospace;background:#1f2933;color:#fff;padding:2px 8px;border-radius:4px}
.bt{font-size:17px;font-weight:800;margin:8px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}.grid p{margin:2px 0}
.shots{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px}.shots img{max-width:420px;width:100%;border:2px solid #d9483b;border-radius:6px;cursor:zoom-in}.shots img.big{max-width:100%;cursor:zoom-out}
.nav{margin-top:10px}.nav a{display:inline-block;margin-right:14px;color:var(--acc);font-weight:600;text-decoration:none}.nav a.bugl{color:#fff;background:#d9483b;padding:2px 10px;border-radius:12px}.scroll{overflow-x:auto}
@media(max-width:700px){header.top,main{padding-left:14px;padding-right:14px}}
</style></head><body>
<header class="top"><h1>${esc(META.title)}</h1>
<div class="sub">${esc(META.site)} &nbsp;|&nbsp; ${esc(META.tool)} &nbsp;|&nbsp; Date: ${esc(META.date)} &nbsp;|&nbsp; Prepared by: QA (SDET)</div>
<div class="nav"><a href="#bugs" class="bugl">BUGS (${defects.length})</a><a href="#res">Results</a><a href="#failed">Failed cases</a><a href="#all">All test cases</a></div></header>
<main>
<div class="verdict">${META.verdict}</div>
<div class="cards">
<div class="card"><b>${total}</b><span>Test cases</span></div>
<div class="card"><b style="color:var(--ok)">${pass}</b><span>Passed</span></div>
<div class="card"><b style="color:var(--bad)">${fail}</b><span>Failed (product issues)</span></div>
<div class="card"><b>${rate}%</b><span>Pass rate</span></div>
<div class="card"><b>${count(defects, (d) => d.id.startsWith('DEF'))} / ${count(defects, (d) => d.id.startsWith('OBS'))}</b><span>Defects / Observations</span></div>
${META.cross ? `<div class="card"><b>${esc(META.cross)}</b><span>Cross-browser smoke</span></div>` : ''}
</div>

${
  META.journeys.length
    ? `<h2>Critical user journeys</h2>
<table><tr><th>Journey</th><th>Result</th><th>What it means for the user</th></tr>
${META.journeys.map((j) => `<tr><td><b>${esc(j.name)}</b></td><td>${badge(j.result, { Works: 'ok', Broken: 'bad', Partly: 'warn' }[j.result] || 'na')}</td><td>${esc(j.impact || '-')}</td></tr>`).join('')}</table>`
    : ''
}
${META.risks.length ? `<h2>Remaining risk</h2>\n<ul>${META.risks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}

<h2 id="res">1. Results by module</h2>
<table><tr><th>Module</th><th class="n">Cases</th><th class="n">Pass</th><th class="n">Fail</th><th>Pass rate</th><th>Sign-off</th></tr>
${modules.map((x) => `<tr><td><b>${pretty(x.m)}</b></td><td class="n">${x.total}</td><td class="n">${x.p}</td><td class="n">${x.f}</td><td>${bar(x.p, x.f)}<span class="small">${x.rate}%</span></td><td>${sgBadge(SIGNOFF[x.m])}</td></tr>`).join('')}
<tr><td><b>Total</b></td><td class="n"><b>${total}</b></td><td class="n"><b>${pass}</b></td><td class="n"><b>${fail}</b></td><td>${bar(pass, fail)}<span class="small">${rate}%</span></td><td></td></tr></table>

<h3>Sub-modules</h3>
<div class="scroll"><table><tr><th>Module</th><th>Sub-module</th><th class="n">Cases</th><th class="n">Pass</th><th class="n">Fail</th><th>Result</th></tr>
${subRows.map((x) => `<tr><td>${pretty(x.m)}</td><td>${pretty(x.s)}</td><td class="n">${x.total}</td><td class="n">${x.p}</td><td class="n">${x.f}</td><td>${bar(x.p, x.f)}</td></tr>`).join('')}</table></div>

<h2>2. Results by type</h2>
<table><tr><th>Type</th><th class="n">Cases</th><th class="n">Pass</th><th class="n">Fail</th><th class="n">Open bugs</th></tr>
${types.map((x) => `<tr><td>${esc(x.t)}</td><td class="n">${x.total}</td><td class="n">${x.p}</td><td class="n">${x.f}</td><td class="n">${x.bugs}</td></tr>`).join('')}</table>

<section id="bugs" class="bugs">
<h2 class="bugs-h">3. BUGS AND OBSERVATIONS (${defects.length})</h2>
<p><b>${count(defects, (d) => d.id.startsWith('DEF'))} confirmed defects (DEF)</b> and <b>${count(defects, (d) => d.id.startsWith('OBS'))} observations (OBS)</b>. DEF = confirmed bug. OBS = product team to confirm. Each bug has a screenshot taken from the live site (red bar at the bottom of a screenshot = what to look at). Click a screenshot to enlarge it.</p>
<table class="bugsum"><tr><th>ID</th><th>Severity</th><th>Title</th><th>Status</th></tr>
${defSorted.map((d) => `<tr><td class="id"><b><a href="#${d.id}">${esc(d.id)}</a></b></td><td>${sevBadge(d.severity)}</td><td><b>${esc(d.title)}</b></td><td><b>${esc(d.status)}</b></td></tr>`).join('')}</table>
${defSorted
  .map(
    (d) => `<article class="bug ${d.id.startsWith('DEF') ? 'def' : 'obs'}" id="${d.id}">
<div class="bh"><span class="idb">${esc(d.id)}</span> ${sevBadge(d.severity)} <span class="b na">${esc(d.type)}</span> <span class="b na">${esc(d.status)}</span></div>
<h3 class="bt">${esc(d.title)}</h3>
<div class="grid"><div><b>Steps to reproduce</b><p>${esc(d.steps)}</p></div><div><b>Expected</b><p>${esc(d.expected)}</p></div><div><b>Actual</b><p>${esc(d.actual)}</p></div></div>
<p class="small"><b>Failed / related test cases:</b> ${esc(d.evidence)}</p>
${
  shotsOf(d.id).length
    ? `<div class="shots">${shotsOf(d.id)
        .map((f) => `<img src="${shotData(f)}" alt="Screenshot ${esc(d.id)}" onclick="this.classList.toggle('big')">`)
        .join('')}</div>`
    : '<p class="small">(no screenshot)</p>'
}
</article>`,
  )
  .join('\n')}
</section>

<h2 id="failed">4. Failed test cases (${failed.length})</h2>
<div class="scroll"><table><tr><th>ID</th><th>Module</th><th>Title</th><th>Priority</th><th>Defect</th></tr>
${failed.map((c) => `<tr><td class="id">${c.id}</td><td>${pretty(c.module)} / ${pretty(c.sub)}</td><td>${esc(c.title)}</td><td>${c.priority}</td><td class="id">${esc(c.defects || '-')}</td></tr>`).join('')}</table></div>

<h2>5. Coverage and approach</h2>
<ul>${META.coverage.map((x) => `<li>${x}</li>`).join('')}</ul>
<h3>Not automated (manual checklist)</h3>
<ul>${META.manual.map((x) => `<li>${x}</li>`).join('')}</ul>

<h2 id="all">6. All test cases (${total})</h2>
<p class="sub">Same list as <code>all-test-cases.csv</code>. Click a row to see steps and expected result.</p>
<div class="filters">
<input id="q" type="search" placeholder="Search ID or title">
<select id="fm"><option value="">All modules</option>${MODULE_ORDER.map((m) => `<option value="${m}">${pretty(m)}</option>`).join('')}</select>
<select id="fr"><option value="">All results</option><option>Pass</option><option>Fail</option><option>Observed</option><option>Not run</option></select>
<select id="ft"><option value="">All types</option>${types.map((x) => `<option>${esc(x.t)}</option>`).join('')}</select>
<span class="small" id="cnt"></span></div>
<div id="list">
${cases.map((c) => `<details class="case" data-m="${c.module}" data-r="${c.result}" data-t="${esc(c.type)}" data-s="${esc((c.id + ' ' + c.title).toLowerCase())}"><summary><span class="id">${c.id}</span><span class="t">${esc(c.title)}</span>${badge(c.type, 'na')} ${resBadge(c.result)}</summary><div class="body"><p><b>Module:</b> ${pretty(c.module)} / ${pretty(c.sub)} &nbsp; <b>Group:</b> ${esc(c.group)} &nbsp; <b>Priority:</b> ${c.priority}${c.defects ? ' &nbsp; <b>Defect:</b> ' + esc(c.defects) : ''}</p><p><b>Preconditions:</b> ${esc(c.pre)}</p><p><b>Steps:</b> ${esc(c.steps)}</p><p><b>Expected:</b> ${esc(c.expected)}</p></div></details>`).join('\n')}
</div>
</main>
<script>
const $=(i)=>document.getElementById(i);const items=[...document.querySelectorAll('details.case')];
function f(){const q=$('q').value.trim().toLowerCase(),m=$('fm').value,r=$('fr').value,t=$('ft').value;let n=0;
items.forEach(e=>{const ok=(!q||e.dataset.s.includes(q))&&(!m||e.dataset.m===m)&&(!r||e.dataset.r===r)&&(!t||e.dataset.t===t);e.style.display=ok?'':'none';if(ok)n++;});$('cnt').textContent=n+' of '+items.length+' shown';}
['q','fm','fr','ft'].forEach(i=>$(i).addEventListener('input',f));f();
</script></body></html>`;
safeWrite(path.join(OUT, FILE), html);
console.log(`Cases ${total} (pass ${pass}, fail ${fail}, rate ${rate}%), defects ${defects.length}`);
console.log('CSV : ' + path.join(OUT, `all-test-cases_${STAMP}.csv`));
console.log('HTML: ' + path.join(OUT, FILE));

// ── Excel: har module ki alag sheet (+ Summary aur Defects)
async function buildXlsx() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'QA (SDET)';
  const HEAD = {
    font: { bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2F3E54' } },
    alignment: { vertical: 'middle', wrapText: true },
  };
  const styleHead = (ws) => {
    ws.getRow(1).eachCell((c) => Object.assign(c, HEAD));
    ws.getRow(1).height = 22;
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  };
  const resFill = (cell, v) => {
    const map = { Pass: ['FFE3F5EC', 'FF1A7F4B'], Fail: ['FFFDEBEA', 'FFB42318'], 'Not run': ['FFECEFF3', 'FF52606D'] };
    if (map[v]) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: map[v][0] } };
      cell.font = { bold: true, color: { argb: map[v][1] } };
    }
  };

  // Summary
  const sm = wb.addWorksheet('Summary');
  sm.columns = [{ width: 24 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 18 }];
  sm.addRow(['Module', 'Cases', 'Pass', 'Fail', 'Pass rate', 'Sign-off']);
  styleHead(sm);
  for (const x of modules) sm.addRow([pretty(x.m), x.total, x.p, x.f, x.rate / 100, SIGNOFF[x.m]]);
  sm.addRow(['Total', total, pass, fail, rate / 100, '']).font = { bold: true };
  sm.getColumn(5).numFmt = '0%';
  sm.addRow([]);
  sm.addRow([
    `${META.title} (${META.site}) - ${META.target} run ${META.date}.${META.cross ? ' Cross-browser smoke: ' + META.cross : ''}`,
  ]);
  sm.addRow([META.verdict.replace(/<[^>]+>/g, '')]);

  const cols = [
    ['ID', 14],
    ['Type', 14],
    ['Sub-module', 16],
    ['Group', 24],
    ['Title', 60],
    ['Priority', 9],
    ['Preconditions', 28],
    ['Steps', 50],
    ['Expected Result', 50],
    ['Result', 10],
    ['Defect / Observation', 20],
  ];
  for (const m of MODULE_ORDER) {
    const ws = wb.addWorksheet(pretty(m).slice(0, 31));
    ws.columns = cols.map(([header, width]) => ({ header, width }));
    styleHead(ws);
    for (const c of cases.filter((x) => x.module === m)) {
      const row = ws.addRow([
        c.id,
        c.type,
        pretty(c.sub),
        c.group,
        c.title,
        c.priority,
        c.pre,
        c.steps,
        c.expected,
        c.result,
        c.defects,
      ]);
      row.alignment = { vertical: 'top', wrapText: true };
      resFill(row.getCell(10), c.result);
    }
    ws.autoFilter = { from: 'A1', to: { row: 1, column: cols.length } };
  }

  // Defects
  const ds = wb.addWorksheet('Defects');
  const dcols = [
    ['ID', 14],
    ['Module', 14],
    ['Type', 14],
    ['Title', 60],
    ['Severity', 10],
    ['Status', 18],
    ['Steps to reproduce', 50],
    ['Expected', 40],
    ['Actual', 40],
    ['Failed cases', 30],
    ['Screenshot', 42],
    ['Screenshot 2', 42],
  ];
  ds.columns = dcols.map(([header, width]) => ({ header, width }));
  styleHead(ds);
  for (const d of defSorted) {
    const row = ds.addRow([
      d.id,
      pretty(d.module),
      d.type,
      d.title,
      d.severity,
      d.status,
      d.steps,
      d.expected,
      d.actual,
      d.evidence,
    ]);
    row.alignment = { vertical: 'top', wrapText: true };
    row.getCell(1).font = { bold: true, color: { argb: 'FFB42318' } };
    row.getCell(4).font = { bold: true };
    const imgs = shotsOf(d.id);
    if (imgs.length) row.height = 175;
    imgs.slice(0, 2).forEach((f, i) => {
      const imgId = wb.addImage({ filename: path.join(SHOTS, f), extension: f.endsWith('.png') ? 'png' : 'jpeg' });
      ds.addImage(imgId, { tl: { col: 10 + i + 0.05, row: row.number - 1 + 0.05 }, ext: { width: 290, height: 165 } });
    });
  }
  ds.autoFilter = { from: 'A1', to: { row: 1, column: dcols.length } };
  try {
    await wb.xlsx.writeFile(path.join(OUT, `all-test-cases_${STAMP}.xlsx`));
  } catch (e) {
    console.warn(`WARN all-test-cases.xlsx likh nahi saka (${e.code}). File band karke dobara chalao.`);
  }
}

buildXlsx()
  .then(() => console.log('XLSX: ' + path.join(OUT, `all-test-cases_${STAMP}.xlsx`)))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
