// Mechanical health check of the QA skills. Read-only, no network. Exit code 1 when a problem is found.
// Usage: node skill-audit.js [skillsDir] [--today=YYYY-MM-DD]
const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const root = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..', '..'));
const today = (args.find((a) => a.startsWith('--today=')) || '').slice(8) || new Date().toLocaleDateString('en-CA');
const installed = path.join(os.homedir(), '.claude', 'skills');
const problems = [];
const notes = [];

const read = (f) => fs.readFileSync(f, 'utf8');
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', '__pycache__', '.git', 'reports'].includes(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
const isQa = (n) => /(^|-)qa(-|$)/.test(n);
const qaSkills = (dir) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => isQa(n) && fs.existsSync(path.join(dir, n, 'SKILL.md'))) : [];
// Table rows as arrays of cells, for the tables whose header starts with `first`.
const rows = (text, first) => {
  const out = [];
  let on = false;
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith('|')) on = false;
    else if (line.startsWith(`| ${first} |`)) on = true;
    else if (on && !/^\|[\s:|-]+$/.test(line)) out.push(line.split('|').slice(1, -1).map((c) => c.trim()));
  }
  return out;
};

const names = qaSkills(root);
if (!names.length) {
  console.error(`No QA skills in ${root}`);
  process.exit(1);
}

// 1. Skill files: size, links to missing files, home paths of one person.
for (const name of names) {
  const dir = path.join(root, name);
  const lines = read(path.join(dir, 'SKILL.md')).split('\n').length;
  const about = (read(path.join(dir, 'SKILL.md')).match(/^description: (.*)$/m) || ['', ''])[1];
  if (about.length > 1024) problems.push(`${name}/SKILL.md: description has ${about.length} characters, the limit is 1024`);
  if (lines > 500) problems.push(`${name}/SKILL.md: ${lines} lines, move details to references/`);
  for (const file of walk(dir)) {
    if (!/\.(md|js|py|json|ts)$/.test(file)) continue;
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const text = read(file);
    if (/[\\/]Users[\\/]+(?!Public|Default|<)[A-Za-z][\w.-]*[\\/]/.test(text) && !rel.endsWith('repo.json'))
      problems.push(`${rel}: contains the home path of one person`);
    if (!file.endsWith('.md') || rel.includes('/template/')) continue;
    for (const [, ref] of text.matchAll(/`((?:references|assets)\/[\w./-]+\.\w+)`/g))
      if (!names.some((n) => fs.existsSync(path.join(root, n, ref)))) problems.push(`${rel}: missing file ${ref}`);
  }
}

// 2. Policy register: expired rows are problems, unconfirmed and soon expiring rows are notes.
const policyFile = path.join(root, 'sr-qa', 'references', 'policies.md');
const ids = new Set();
if (fs.existsSync(policyFile)) {
  const soon = new Date(Date.parse(today) + 30 * 864e5).toISOString().slice(0, 10);
  const table = rows(read(policyFile), 'ID');
  for (const r of table) {
    const [id, , , , status, , recheck] = r;
    if (ids.has(id)) problems.push(`policies.md: duplicate ID ${id}`);
    ids.add(id);
    if (r.length !== 8 || !/^\d{4}-\d\d-\d\d$/.test(recheck || '')) problems.push(`policies.md: ${id} is not a valid row`);
    else if (recheck < today) problems.push(`policies.md: ${id} expired on ${recheck}, open the source again`);
    else if (recheck <= soon) notes.push(`policies.md: ${id} must be rechecked by ${recheck}`);
    if (!['Confirmed', 'Secondary'].includes(status)) problems.push(`policies.md: ${id} has status "${status}"`);
  }
  const secondary = table.filter((r) => r[4] === 'Secondary').map((r) => r[0]);
  if (secondary.length) notes.push(`policies.md: not confirmed on the official page: ${secondary.join(', ')}`);
}

// 3. Domain packs only point to policy IDs that exist.
const domainFile = path.join(root, 'sr-qa', 'references', 'domains.md');
if (fs.existsSync(domainFile))
  for (const r of rows(read(domainFile), 'Domain'))
    for (const id of (r[4] || '').match(/[A-Z0-9]+-\d+/g) || [])
      if (!ids.has(id)) problems.push(`domains.md: ${r[0]} points to unknown policy ${id}`);

// 4. Scorecard.
const scoreFile = path.join(root, 'sr-qa', 'MATURITY.md');
let below = [];
let areas = [];
if (fs.existsSync(scoreFile)) {
  areas = rows(read(scoreFile), 'Area');
  for (const r of areas)
    if (r.length !== 6 || !/^[0-5]$/.test(r[2]) || !/^[0-5]$/.test(r[3])) problems.push(`MATURITY.md: bad row "${r[0]}"`);
  below = areas.filter((r) => +r[2] < +r[3]).sort((a, b) => b[3] - b[2] - (a[3] - a[2]));
}

// 5. Installed copy against this folder.
if (path.resolve(installed) !== root)
  for (const name of names) {
    const target = path.join(installed, name);
    if (!fs.existsSync(target)) {
      notes.push(`${name}: not installed`);
      continue;
    }
    const norm = (f) => read(f).replace(/\r\n/g, '\n');
    const differs = walk(path.join(root, name)).filter((f) => {
      const t = path.join(target, path.relative(path.join(root, name), f));
      return !fs.existsSync(t) || norm(t) !== norm(f);
    });
    if (differs.length) notes.push(`${name}: ${differs.length} file(s) differ from the installed copy`);
  }

// 6. Installed QA skills that this folder does not manage: they can win the trigger and miss every improvement.
for (const name of qaSkills(installed))
  if (!names.includes(name)) {
    const phrases = (d) => new Set((read(path.join(d, 'SKILL.md')).split('---')[1] || '').toLowerCase().match(/"[^"]+"/g) || []);
    const own = phrases(path.join(installed, name));
    const clash = names.flatMap((n) => [...phrases(path.join(root, n))].filter((p) => own.has(p)).map((p) => `${n} ${p}`));
    notes.push(`${name}: installed but not managed here${clash.length ? `; same trigger as ${clash.join(', ')}` : ''}`);
  }

console.log(`QA skill audit ${today}: ${names.join(', ')}`);
console.log(`\nProblems (${problems.length})`);
for (const p of problems) console.log(`- ${p}`);
console.log(`\nNotes (${notes.length})`);
for (const n of notes) console.log(`- ${n}`);
console.log(`\nMaturity: ${areas.length - below.length} of ${areas.length} areas at target. Largest gaps first:`);
for (const r of below) console.log(`- ${r[0]}: ${r[2]} -> ${r[3]} (${r[5]})`);
process.exitCode = problems.length ? 1 : 0;
