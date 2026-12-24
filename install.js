// Installs the skills and agents of this repo into ~/.claude. An existing copy is backed up first.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const home = path.join(os.homedir(), '.claude');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const commit = execFileSync('git', ['-C', __dirname, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const branch = execFileSync('git', ['-C', __dirname, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
// The `release` branch is the beta version: its users get their updates from there, all others from `main`.
const channel = branch === 'release' ? 'beta' : 'stable';

for (const name of fs.readdirSync(path.join(__dirname, 'skills'))) {
  const target = path.join(home, 'skills', name);
  if (fs.existsSync(target)) fs.cpSync(target, path.join(home, 'skills-backup', `${name}-${stamp}`), { recursive: true });
  fs.cpSync(path.join(__dirname, 'skills', name), target, { recursive: true });
  console.log(`installed ${name}`);
}
const agents = path.join(home, 'agents');
fs.mkdirSync(agents, { recursive: true });
for (const file of fs.readdirSync(path.join(__dirname, 'agents'))) {
  const target = path.join(agents, file);
  if (fs.existsSync(target)) {
    fs.mkdirSync(path.join(home, 'skills-backup'), { recursive: true });
    fs.copyFileSync(target, path.join(home, 'skills-backup', `${stamp}-agent-${file}`));
  }
  fs.copyFileSync(path.join(__dirname, 'agents', file), target);
  console.log(`installed agent ${file}`);
}
fs.writeFileSync(path.join(home, 'skills', 'sr-qa', 'repo.json'), JSON.stringify({ path: __dirname, commit, channel }, null, 2));
console.log(channel === 'beta' ? 'Version: BETA (branch release)' : `Version: branch ${branch}, updates from main`);
