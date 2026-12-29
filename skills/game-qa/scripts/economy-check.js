// Arithmetic of a game economy, from files. No phone, no game needed.
//   node scripts/economy-check.js odds <odds.csv> [draws.csv]    do the observed drops fit the published odds?
//   node scripts/economy-check.js sample <percent> [--off=50]    how many draws are needed to notice odds that are 50% too low?
//   node scripts/economy-check.js ledger <ledger.csv>            does every balance follow from the one before?
// odds.csv:   pool,item,odds_percent,observed[,pity]   observed may stay empty when draws.csv is given; pity = guaranteed within N draws
// draws.csv:  pool,item          one line per draw, in the order they happened
// ledger.csv: event_id,currency,change,balance,reason  one line per change, in the order they happened
const fs = require('fs');

const [mode, ...rest] = process.argv.slice(2);
const files = rest.filter((a) => !a.startsWith('--'));
const errors = [];
const notes = [];

function csv(file, need) {
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const cells = (l) => [...l.matchAll(new RegExp(`(?:^|${sep})(?:"((?:[^"]|"")*)"|([^${sep}]*))`, 'g'))].map((m) => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]).trim());
  const head = cells(lines[0]).map((h) => h.toLowerCase());
  const missing = need.filter((n) => !head.includes(n));
  if (missing.length) throw new Error(`${file}: column ${missing.join(', ')} is missing (found: ${head.join(', ')})`);
  return lines.slice(1).map((l, i) => ({ line: i + 2, ...Object.fromEntries(cells(l).map((c, k) => [head[k], c])) }));
}
const number = (r, col, file) => {
  const n = Number(r[col]);
  if (r[col] === '' || r[col] === undefined || !Number.isFinite(n)) throw new Error(`${file} line ${r.line}: ${col} "${r[col] ?? ''}" is not a number`);
  return n;
};

// ---------- statistics ----------
const LG = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
function lnGamma(x) {
  let t = x + 5.5;
  t -= (x + 0.5) * Math.log(t);
  let s = 1.000000000190015;
  LG.forEach((c, i) => { s += c / (x + 1 + i); });
  return -t + Math.log((2.5066282746310005 * s) / x);
}
// P(X = k), n draws with chance p
const binom = (k, n, p) => (p <= 0 ? +(k === 0) : p >= 1 ? +(k === n) : Math.exp(lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)));
// Two-sided exact test: how likely is a result at least this unusual when the published odds are true?
function binomTest(k, n, p) {
  const at = binom(k, n, p) * (1 + 1e-7);
  let sum = 0;
  for (let i = 0; i <= n; i++) { const b = binom(i, n, p); if (b <= at) sum += b; }
  return Math.min(1, sum);
}

function odds([oddsFile, drawsFile]) {
  const table = csv(oddsFile, ['pool', 'item', 'odds_percent']);
  const draws = drawsFile ? csv(drawsFile, ['pool', 'item']) : null;
  for (const pool of [...new Set(table.map((r) => r.pool))]) {
    const items = table.filter((r) => r.pool === pool).map((r) => ({ name: r.item, p: number(r, 'odds_percent', oddsFile) / 100, pity: r.pity ? number(r, 'pity', oddsFile) : 0, row: r }));
    const twice = items.filter((x, i) => items.findIndex((y) => y.name === x.name) !== i).map((x) => x.name);
    if (twice.length) errors.push(`${pool}: ${twice.join(', ')} is listed twice`);
    const sum = items.reduce((s, x) => s + x.p, 0) * 100;
    if (Math.abs(sum - 100) > 0.05) errors.push(`${pool}: the published odds add up to ${+sum.toFixed(4)}%, not 100%`);
    const mine = draws && draws.filter((d) => d.pool === pool).map((d) => d.item);
    if (mine) for (const name of new Set(mine)) if (!items.some((x) => x.name === name)) errors.push(`${pool}: "${name}" was drawn but has no published odds`);
    for (const x of items) x.seen = mine ? mine.filter((n) => n === x.name).length : number(x.row, 'observed', oddsFile);
    const n = mine ? mine.length : items.reduce((s, x) => s + x.seen, 0);
    console.log(`\n${pool}: ${n} draws`);
    if (!n) { notes.push(`${pool}: no draws, nothing was tested`); continue; }
    const limit = 0.01 / items.length; // many items tested at once: a stricter limit for each keeps false alarms at 1%
    const pity = items.some((x) => x.pity);
    for (const x of items) {
      const chance = binomTest(x.seen, n, x.p);
      let verdict = chance < limit ? 'DOES NOT FIT' : 'fits';
      // Too few draws: even zero hits would not be unusual, so "fits" proves nothing
      if (verdict === 'fits' && x.p > 0 && binomTest(0, n, x.p) >= limit) verdict = 'too few draws';
      if (pity && verdict === 'DOES NOT FIT') verdict = 'differs, pity changes the rate';
      if (verdict === 'DOES NOT FIT') errors.push(`${pool} / ${x.name}: published ${+(x.p * 100).toFixed(4)}%, seen ${x.seen} of ${n} (${((100 * x.seen) / n).toFixed(2)}%), chance of this ${chance.toExponential(1)}`);
      if (verdict.startsWith('differs')) notes.push(`${pool} / ${x.name}: a pity rule raises the real rate above the base rate. Ask which rate is published, then compare with that one`);
      if (verdict === 'too few draws') notes.push(`${pool} / ${x.name}: about ${sample(x.p, 0.5)} draws are needed to notice odds that are half as high`);
      let gap = '';
      if (x.pity && mine) {
        let run = 0, worst = 0;
        for (const d of mine) { run = d === x.name ? 0 : run + 1; worst = Math.max(worst, run); }
        gap = `, longest run without it ${worst} (guaranteed within ${x.pity})`;
        if (worst >= x.pity) errors.push(`${pool} / ${x.name}: ${worst} draws in a row without it, guaranteed within ${x.pity}`);
        else if (n < x.pity) notes.push(`${pool} / ${x.name}: fewer draws than the guarantee (${x.pity}), the pity rule was not tested`);
      } else if (x.pity) notes.push(`${pool} / ${x.name}: the pity rule needs draws.csv (the order of the draws)`);
      console.log(`  ${x.name.padEnd(24)} ${(x.p * 100).toFixed(3).padStart(8)}%  seen ${String(x.seen).padStart(6)}  expected ${(n * x.p).toFixed(1).padStart(8)}  ${verdict}${gap}`);
    }
  }
}

// One proportion, 95% sure, 80% chance to notice it
function sample(p, off) {
  const q = p * (1 - off);
  return Math.ceil(((1.96 * Math.sqrt(p * (1 - p)) + 0.8416 * Math.sqrt(q * (1 - q))) / (p - q)) ** 2);
}

function ledger([file]) {
  const rows = csv(file, ['event_id', 'currency', 'change', 'balance']);
  const last = new Map();
  const seen = new Map();
  const whole = (t) => /^[+-]?\d+$/.test(t);
  for (const r of rows) {
    number(r, 'change', file);
    number(r, 'balance', file);
    const at = `line ${r.line} ${r.currency} ${r.reason || ''}`.trim();
    if (r.event_id) {
      const key = `${r.event_id}|${r.currency}`;
      if (seen.has(key)) errors.push(`${at}: event ${r.event_id} was already booked in line ${seen.get(key)} (reward or purchase given twice?)`);
      else seen.set(key, r.line);
    } else notes.push(`${at}: no event_id, a double reward cannot be seen`);
    if (Number(r.balance) < 0) errors.push(`${at}: negative balance ${r.balance}`);
    const before = last.get(r.currency);
    if (before !== undefined) {
      let ok, should;
      if ([before, r.change, r.balance].every(whole)) { should = BigInt(before) + BigInt(r.change); ok = should === BigInt(r.balance); }
      else { should = Number(before) + Number(r.change); ok = Math.abs(should - Number(r.balance)) <= Math.max(1e-6, Math.abs(should) * 1e-9); }
      if (!ok) errors.push(`${at}: ${before} ${Number(r.change) < 0 ? '-' : '+'} ${r.change.replace(/^[+-]/, '')} should be ${should}, the game shows ${r.balance}`);
    }
    last.set(r.currency, r.balance);
  }
  console.log(`${rows.length} changes, ${last.size} currencies`);
  for (const [c, b] of last) console.log(`  ${c}: ends with ${b}`);
  if (!rows.length) errors.push(`${file} has no rows`);
}

try {
  if (mode === 'odds' && files.length) odds(files);
  else if (mode === 'ledger' && files.length === 1) ledger(files);
  else if (mode === 'sample' && Number(files[0]) > 0 && Number(files[0]) < 100) {
    const off = Number((rest.find((a) => a.startsWith('--off=')) || '--off=50').slice(6)) / 100;
    if (!(off > 0 && off < 1)) throw new Error('--off is a percent between 1 and 99');
    console.log(`${sample(files[0] / 100, off)} draws to notice that ${files[0]}% is really ${+(files[0] * (1 - off)).toFixed(4)}% (95% sure, 80% chance to notice it)`);
  } else throw new Error('Usage: economy-check.js odds <odds.csv> [draws.csv] | sample <percent> [--off=50] | ledger <ledger.csv>');
} catch (e) {
  console.error(`ERROR ${e.message}`);
  process.exit(2);
}
if (mode !== 'sample') {
  console.log('');
  for (const n of new Set(notes)) console.log(`NOTE  ${n}`);
  for (const e of errors) console.log(`ERROR ${e}`);
  console.log(errors.length ? `${errors.length} problem(s)` : 'OK    no contradiction found');
  process.exitCode = errors.length ? 1 : 0;
}
