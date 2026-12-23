// Gate before a push: skills are complete, JS parses, and nothing private is about to be published.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const files = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const problems = [];
const PRIVATE = [
  [/\b(172\.(1[6-9]|2\d|3[01])|192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/, 'private IP address'],
  [/[\w.+-]+@(gmail|outlook|yahoo|hotmail)\.com/i, 'personal email'],
  [/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-[A-Za-z0-9-]{30,}|AIza[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY/, 'secret key or token'],
];
for (const f of files) {
  if (/(^|\/)(\.env|\.auth|node_modules|reports)(\/|$)/.test(f)) problems.push(`${f}: must not be committed`);
  const text = fs.readFileSync(path.join(root, f), 'utf8');
  for (const [re, what] of PRIVATE) if (re.test(text)) problems.push(`${f}: ${what}`);
  if (f.endsWith('.js')) {
    try {
      execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'ignore' });
    } catch {
      problems.push(`${f}: JavaScript syntax error`);
    }
  }
  if ((f.endsWith('SKILL.md') || f.startsWith('agents/')) && !/^---\r?\nname: [\w-]+\r?\ndescription: .+/.test(text)) problems.push(`${f}: bad frontmatter`);
}
const master = fs.readFileSync(path.join(root, 'skills/sr-qa/SKILL.md'), 'utf8');
for (const skill of fs.readdirSync(path.join(root, 'skills')))
  if (skill !== 'sr-qa' && !master.includes(`| \`${skill}\` |`)) problems.push(`${skill}: not listed in sr-qa/SKILL.md`);
// Every skill and agent has a job description; agents carry their own "## Job" part too
const roles = fs.readFileSync(path.join(root, 'skills/sr-qa/references/team-roles.md'), 'utf8');
for (const skill of fs.readdirSync(path.join(root, 'skills')))
  if (!roles.includes(`### \`${skill}\``)) problems.push(`${skill}: no job description in sr-qa/references/team-roles.md`);
for (const file of fs.readdirSync(path.join(root, 'agents')).filter((f) => f.endsWith('.md'))) {
  if (!roles.includes(`| \`${path.basename(file, '.md')}\` |`)) problems.push(`${file}: no job description in sr-qa/references/team-roles.md`);
  if (!/^## Job\r?$/m.test(fs.readFileSync(path.join(root, 'agents', file), 'utf8'))) problems.push(`${file}: "## Job" part is missing`);
}
try {
  execFileSync(process.execPath, [path.join(root, 'skills/sr-qa/scripts/skill-audit.js')], { encoding: 'utf8' });
} catch (e) {
  problems.push(`skill-audit:\n${e.stdout || e.message}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`verify OK (${files.length} files)`);
