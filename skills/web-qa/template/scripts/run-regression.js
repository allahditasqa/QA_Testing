// Regression / smoke runner: master CSV (docs/test-cases/*.csv) se test cases chun kar sirf wahi chalata hai.
//   npm run test:regression                 -> Regression = Yes wale sab cases
//   npm run test:smoke                      -> sirf High priority (jaldi check)
//   npm run test:bugs                       -> sirf open bugs ke cases (retest)
//   node scripts/run-regression.js --module auth        -> sirf ek module
//   node scripts/run-regression.js --priority High --dry  -> kya chalega wo dikhao, chalao nahi
// Run ruk jaye (internet gaya, computer band, Ctrl+C): WAHI command dobara do, baqi cases se aage chalta hai. Shuru se: --fresh
// Internet ya site chali jaye: 10 minute tak intezar, phir sirf wo cases dobara jo us waqt fail hue.
// Baqi flags (jaise --headed, --workers=1) seedha Playwright ko chale jate hain.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { parseCsv, parseDefects, expandIds, isClosedDefect } = require('./export-test-cases.js');

const DOCS = path.resolve(__dirname, '..', 'docs', 'test-cases');
const args = process.argv.slice(2);
let priority = null, module_ = null, dry = false, bugs = null, fresh = false;
const pass = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--priority') priority = args[++i];
  else if (args[i] === '--module') module_ = args[++i];
  else if (args[i] === '--bugs') bugs = new Set();
  else if (args[i] === '--fresh') fresh = true;
  else if (args[i] === '--dry') dry = true;
  else pass.push(args[i]);
}

let unreadable = false;
if (bugs) {
  const dir = path.resolve(__dirname, '..', 'docs', 'defects');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.md')) : []) {
    const { rows, bad } = parseDefects(fs.readFileSync(path.join(dir, f), 'utf8'), `docs/defects/${f}`);
    for (const b of bad) { console.log(`ERROR ${b}`); unreadable = true; }
    for (const d of rows.filter((x) => x.id.startsWith('DEF') && !isClosedDefect(x.status))) {
      const found = expandIds(d.evidence);
      if (!found.length) console.log(`NOTE  ${d.id} names no test case in Evidence: retest it by hand`);
      for (const id of found) bugs.add(id);
    }
  }
  if (unreadable) { console.log('Fix these rows first: a bug that cannot be read cannot be retested.'); process.exit(1); }
  if (!bugs.size) { console.log('No open bug with a test case: nothing to retest.'); process.exit(0); }
}

const ids = [];
const modules = new Set();
for (const f of fs.readdirSync(DOCS).filter((x) => x.endsWith('.csv'))) {
  const [, ...rows] = parseCsv(fs.readFileSync(path.join(DOCS, f), 'utf8'));
  for (const r of rows) {
    // r: 0 ID, 1 Module, 5 Priority, 10 Regression
    if (r[11] !== 'Yes') continue;
    if (priority && r[6] !== priority) continue;
    if (module_ && r[2] !== module_) continue;
    if (bugs && !bugs.has(r[0])) continue;
    ids.push(r[0]);
    modules.add(r[2]);
  }
}
for (const id of bugs || []) if (!ids.includes(id)) console.log(`NOTE  ${id} (open bug) is not in this run (unknown, optional or obsolete case, or another module): retest it by hand`);
if (!ids.length) {
  console.log('Koi test case nahi mila. Master CSV banao: npm run cases:csv');
  process.exit(1);
}

const label = bugs ? 'Open bugs ' : priority ? `${priority} priority ` : 'Regression ';
console.log(`${label}suite: ${ids.length} cases, modules: ${[...modules].join(', ')}`);
if (dry) { console.log(ids.join(', ')); process.exit(0); }

// ───────────── Rukne ke baad wahin se ─────────────
const ROOT = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });
const REPORTS = path.join(ROOT, 'reports');
const DAY = 24 * 60 * 60 * 1000;
const WAIT = Number(process.env.QA_WAIT || 600) * 1000;
const NET = /ERR_(INTERNET_DISCONNECTED|NETWORK_CHANGED|NAME_NOT_RESOLVED|ADDRESS_UNREACHABLE|CONNECTION_\w+|TIMED_OUT|NETWORK_IO_SUSPENDED|PROXY_CONNECTION_FAILED)|ENOTFOUND|ECONNREFUSED|ECONNRESET|ENETUNREACH|EAI_AGAIN|ETIMEDOUT/;

// Same choice + same site = same run. Har choice ki apni file, is liye do alag run aapas mein nahi miltay.
const key = crypto.createHash('sha1').update(JSON.stringify([process.env.BASE_URL || '', pass, [...ids].sort()])).digest('hex').slice(0, 10);
const progress = path.join(REPORTS, `run-progress_${key}.jsonl`);
fs.mkdirSync(REPORTS, { recursive: true });

// Aakhri natija har case ka. Data-driven case ke kai tests ho sakte hain: sab ka natija chahiye.
function readProgress() {
  const tests = new Map();
  const plan = new Map();
  let end = '';
  if (fs.existsSync(progress))
    for (const line of fs.readFileSync(progress, 'utf8').split('\n')) {
      let r;
      try { r = JSON.parse(line); } catch { continue; } // khali ya adhoori line
      if (r.plan) { end = ''; for (const x of r.plan) plan.set(x.key, x.id); }
      else if (r.end) end = r.end;
      else { end = ''; tests.set(r.key, r); }
    }
  const rows = [...tests.values()];
  const failed = rows.filter((r) => ['failed', 'timedOut'].includes(r.status));
  // Internet ke baghair fail hona app ke bare mein kuch nahi batata. Us waqt ke aas paas ke baqi fail bhi shak mein hain.
  const cut = failed.filter((r) => NET.test(r.error)).map((r) => r.at);
  const lost = new Set(cut.length ? failed.filter((r) => r.at >= Math.min(...cut) - 60000 && r.at <= Math.max(...cut) + 60000).map((r) => r.id) : []);
  for (const r of rows) if (r.status === 'interrupted') lost.add(r.id);
  const open = new Set([...plan].filter(([k]) => !tests.has(k)).map(([, id]) => id)); // kisi browser mein abhi nahi chala
  return { end, lost, failed: failed.length, done: new Set(rows.map((r) => r.id).filter((id) => !lost.has(id) && !open.has(id))) };
}

async function reachable() {
  if (!process.env.BASE_URL) return true;
  try {
    await fetch(process.env.BASE_URL, { signal: AbortSignal.timeout(15000), redirect: 'manual' });
    return true;
  } catch (e) {
    // Koi aur ghalti (jaise self-signed certificate) = site tak pohanch gaye
    return !(e.name === 'TimeoutError' || NET.test(`${e.cause?.code} ${e.cause?.message}`) || /UND_ERR_(CONNECT_TIMEOUT|SOCKET)/.test(e.cause?.code || ''));
  }
}
async function waitForSite() {
  const end = Date.now() + WAIT;
  for (let told = false; !(await reachable()); told = true) {
    if (Date.now() >= end) return false;
    if (!told) console.log(`WAIT  site or internet not reachable. Waiting up to ${Math.round(WAIT / 60000)} minutes, then the run goes on`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  return true;
}
function stop(why) {
  console.log(`STOP  ${why}. Give the same command again: it goes on from here (from the start: --fresh)`);
  process.exit(1);
}

(async () => {
  if (fs.existsSync(progress)) {
    const age = Date.now() - fs.statSync(progress).mtimeMs;
    if (!fresh && age > DAY) console.log('NOTE  an unfinished run is older than 24 hours, the site may have changed: starting from the first case');
    if (fresh || age > DAY) fs.renameSync(progress, progress.replace('.jsonl', `_old-${Date.now()}.jsonl`));
  }
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cli = require.resolve('@playwright/test/cli');
  let again = null; // sirf internet ki wajah se fail hue cases
  for (let round = 0; ; round++) {
    const { done } = readProgress();
    const left = again || ids.filter((id) => !done.has(id));
    if (done.size && !again) console.log(`CONTINUE  ${ids.length - left.length} of ${ids.length} cases are done, ${left.length} left (from the start: --fresh)`);
    if (!(await waitForSite())) stop('the site is not reachable');
    // Kuch bacha nahi par run band hone se pehle report nahi bani: aakhri case dobara, report ban jati hai
    const run = left.length ? left : ids.slice(-1);
    const res = spawnSync(process.execPath, [cli, 'test', '-g', `(${run.map(esc).join('|')}) - `, ...pass],
      { stdio: 'inherit', cwd: ROOT, env: { ...process.env, QA_PROGRESS: progress } });
    const now = readProgress();
    if (!now.end && res.status !== 0 && now.done.size === done.size) process.exit(res.status ?? 1); // chala hi nahi: Playwright ne wajah likhi hai
    if (!now.end || now.end === 'interrupted' || res.signal) stop('the run was interrupted');
    const lost = ids.filter((id) => now.lost.has(id));
    if (!lost.length || round >= 2) {
      if (lost.length) console.log(`NOTE  still a connection error after ${round + 1} tries, reported as failed: ${lost.join(', ')}`);
      fs.rmSync(progress, { force: true }); // poora hua: agla run naya hai
      const failed = res.status ?? 1;
      process.exit(failed || now.failed ? 1 : 0);
    }
    console.log(`LOST  connection lost during the run, ${lost.length} case(s) run again: ${lost.join(', ')}`);
    again = lost;
  }
})();
