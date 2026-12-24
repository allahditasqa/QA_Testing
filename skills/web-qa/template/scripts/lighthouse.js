// Lighthouse performance check (read-only: sirf page load). Usage:
//   npm run perf                        -> pehle 5 pages, har page 3 dafa, median report
//   node scripts/lighthouse.js --pages 3 --runs 5
// Likhta hai: docs/analysis/lighthouse.md. Production par bhi chalta hai, lekin bahut kam pages (load).
// Limits (web.dev, p75): LCP 2.5 s, CLS 0.1. Lab TBT 200 ms sirf ishara hai (INP field data se aata hai).
// Ek run ka score shor karta hai: isi liye median. Score 100 ka matlab "fast for every user" nahi.
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
const BASE = (process.env.BASE_URL || '').replace(/\/+$/, '');
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > -1 ? Number(process.argv[i + 1]) : def; };
const PAGES = arg('--pages', 5);
const RUNS = arg('--runs', 3);
const LIMITS = { lcp: 2500, cls: 0.1, tbt: 200 };

if (!BASE) { console.log('BASE_URL .env mein set nahi hai.'); process.exit(1); }
if (!(PAGES > 0 && RUNS > 0)) { console.log('--pages and --runs need a number above 0'); process.exit(1); }
let bin;
try { bin = require.resolve('lighthouse/cli/index.js'); } catch { console.log('lighthouse is not installed. Run: npm install'); process.exit(1); }

const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const file = path.join(ROOT, 'test-data', 'site-map.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).pages || [] : [];
const pages = (all.length ? all : [{ path: '/', requiresLogin: false }]).filter((p) => !p.requiresLogin).slice(0, PAGES);

const rows = [];
for (const p of pages) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const r = spawnSync(process.execPath, [bin, BASE + p.path, '--output=json', '--quiet', '--only-categories=performance',
      '--chrome-flags=--headless=new --no-sandbox'], { env: { ...process.env, CHROME_PATH: chromium.executablePath() }, encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0) { console.log(`${p.path}: run ${i + 1} failed: ${(r.stderr || '').split('\n')[0]}`); continue; }
    const j = JSON.parse(r.stdout);
    runs.push({ score: j.categories.performance.score * 100, lcp: j.audits['largest-contentful-paint'].numericValue,
      cls: j.audits['cumulative-layout-shift'].numericValue, tbt: j.audits['total-blocking-time'].numericValue });
  }
  if (!runs.length) { rows.push(`| ${p.path} | - | - | - | - | not measured |`); continue; }
  const m = (k) => median(runs.map((x) => x[k]));
  const bad = [m('lcp') > LIMITS.lcp && 'LCP', m('cls') > LIMITS.cls && 'CLS', m('tbt') > LIMITS.tbt && 'TBT'].filter(Boolean);
  rows.push(`| ${p.path} | ${Math.round(m('score'))} | ${(m('lcp') / 1000).toFixed(1)} s | ${m('cls').toFixed(2)} | ${Math.round(m('tbt'))} ms | ${bad.length ? 'over limit: ' + bad.join(', ') : 'ok'} (${runs.length} runs) |`);
}
const out = ['# Lighthouse (lab, mobile profile, median)', '', `Date: ${new Date().toISOString().slice(0, 10)}. Limits: LCP ${LIMITS.lcp / 1000} s, CLS ${LIMITS.cls}, TBT ${LIMITS.tbt} ms.`,
  'Lab numbers only: field data (real users) can differ. A score of 100 is not proof of speed.', '',
  '| Page | Score | LCP | CLS | TBT | Result |', '| --- | --- | --- | --- | --- | --- |', ...rows, ''].join('\n');
fs.mkdirSync(path.join(ROOT, 'docs', 'analysis'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'analysis', 'lighthouse.md'), out);
console.log(out);
