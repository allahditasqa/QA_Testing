// Installs the skills of this repo into ~/.claude/skills. An existing skill is backed up first.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const home = path.join(os.homedir(), '.claude');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const commit = execFileSync('git', ['-C', __dirname, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

for (const name of fs.readdirSync(path.join(__dirname, 'skills'))) {
  const target = path.join(home, 'skills', name);
  if (fs.existsSync(target)) fs.cpSync(target, path.join(home, 'skills-backup', `${name}-${stamp}`), { recursive: true });
  fs.cpSync(path.join(__dirname, 'skills', name), target, { recursive: true });
  console.log(`installed ${name}`);
}
fs.writeFileSync(path.join(home, 'skills', 'sr-qa', 'repo.json'), JSON.stringify({ path: __dirname, commit }, null, 2));
