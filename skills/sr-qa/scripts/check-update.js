// Tells the user when the public skill repo has a newer version. Silent when up to date or offline.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

try {
  const info = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'repo.json'), 'utf8'));
  const git = (...a) =>
    execFileSync('git', ['-C', info.path, ...a], {
      encoding: 'utf8',
      timeout: 15000,
      stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trim();
  const beta = info.channel === 'beta';
  const branch = beta ? 'release' : 'main';
  git('fetch', '-q', 'origin', branch);
  const log = git('log', '--oneline', `${info.commit}..origin/${branch}`);
  if (log) {
    console.log(`UPDATE AVAILABLE for the QA skills${beta ? ' (BETA)' : ''}:\n${log}`);
    console.log(`To update: git -C "${info.path}" checkout ${branch} && git -C "${info.path}" pull && node "${path.join(info.path, 'install.js')}"`);
  }
} catch {
  // offline or not installed from the repo: stay quiet
}
