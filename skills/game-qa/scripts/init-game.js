// Creates the QA project folder of a mobile game: the android-qa project plus the game files.
//   node init-game.js <apk-or-package> [targetDir] [--name="Game"]
// Newer scripts for an existing project (cases, pictures, bugs, run.json stay as they are):   node init-game.js --update <projectDir>
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const update = args.includes('--update');
const named = (args.find((a) => a.startsWith('--name=')) || '').slice(7);
const [target, dirArg] = args.filter((a) => !a.startsWith('--'));
if (!target) throw new Error('Usage: node init-game.js <apk-or-package> [targetDir] [--name="Game"]');
const init = path.join(__dirname, '..', '..', 'android-qa', 'scripts', 'init-android.js');
if (!fs.existsSync(init)) throw new Error('The android-qa skill must be installed next to game-qa (node install.js)');
const name = (named || path.basename(target).replace(/\.apk$/i, '')).replace(/[\\/:*?"<>|]/g, '').trim();
const dir = path.resolve(update ? target : dirArg || name);
execFileSync(process.execPath, [init, ...(update ? ['--update', dir] : [target, dir, `--name=${name}`])], { stdio: 'inherit' });

for (const f of ['game-perf.js', 'economy-check.js', 'game-info.js']) fs.copyFileSync(path.join(__dirname, f), path.join(dir, 'scripts', f));
const assets = path.join(__dirname, '..', 'assets');
const add = (from, to) => { const p = path.join(dir, to); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p)) fs.copyFileSync(path.join(assets, from), p); };
add('game-brief.md', 'docs/game-brief.md');
add('playtest.md', 'docs/templates/playtest.md');
add('odds.example.csv', 'docs/economy/odds.example.csv');
add('draws.example.csv', 'docs/economy/draws.example.csv');
add('ledger.example.csv', 'docs/economy/ledger.example.csv');
// "game": screenshots without texts. "ads_in_build" stays empty until the user says what it is: without it no blind taps
const file = path.join(dir, 'run.json');
const run = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
fs.writeFileSync(file, JSON.stringify({ ...run, game: run.game ?? true, ads_in_build: run.ads_in_build ?? '' }, null, 2));
console.log(`Game files added: ${dir}`);
