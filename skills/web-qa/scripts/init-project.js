// Naya QA project banata hai: template copy, URL ka .env, npm install, Playwright browser.
//   node init-project.js <URL> [targetDir] [--name="Project Name"] [--no-install]
//   node init-project.js --update <projectDir>   -> purane project ko naye scripts do. Cases, tests, bugs, .env nahi badalte.
// targetDir na do to current folder mein PROJECT KE NAAM ka folder banta hai (koi " QA" suffix nahi).
// Project name: --name > og:site_name > <title> ka pehla hissa > hostname. Windows ke invalid chars hata diye jate hain.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const noInstall = process.argv.includes('--no-install');
const nameFlag = (process.argv.find((a) => a.startsWith('--name=')) || '').slice(7).trim();
const [urlArg, dirArg] = args;
if (!urlArg) { console.log('Usage: node init-project.js <URL> [targetDir] [--name="Project Name"] [--no-install]'); process.exit(1); }

if (process.argv.includes('--update')) {
  const dir = path.resolve(urlArg);
  const from = path.resolve(__dirname, '..', 'template');
  if (!fs.existsSync(path.join(dir, 'docs', 'test-cases'))) { console.log(`No QA project in ${dir}`); process.exit(1); }
  const backup = path.join(dir, 'reports', `old-scripts_${new Date().toISOString().replace(/[:.]/g, '-')}`);
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  // The scripts depend on each other: always all together
  const own = fs.readdirSync(path.join(from, 'scripts')).filter((x) => x.endsWith('.js')).map((x) => `scripts/${x}`);
  for (const f of [...own, 'reporters/offline-report.ts']) {
    const to = path.join(dir, f);
    const next = fs.readFileSync(path.join(from, f), 'utf8');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.existsSync(to) && fs.readFileSync(to, 'utf8').replace(/\r/g, '') !== next.replace(/\r/g, '')) {
      fs.mkdirSync(backup, { recursive: true });
      fs.copyFileSync(to, path.join(backup, path.basename(f)));
      console.log(`updated ${f} (old copy in reports/${path.basename(backup)})`);
    } else if (!fs.existsSync(to)) console.log(`added   ${f}`);
    fs.writeFileSync(to, next);
  }
  for (const f of ['design/README.md', 'requirements.md', 'product-brief.md', 'templates/test-plan.md', 'templates/defect-log.md', 'templates/signoff-report.md']) {
    const to = path.join(dir, 'docs', f);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(from, 'docs', f), to);
    console.log(`added   docs/${f}`);
  }
  // Accessibility suite: only when the project has none of its own and the files it imports are there
  const has = (f, re) => fs.existsSync(path.join(dir, f)) && re.test(fs.readFileSync(path.join(dir, f), 'utf8'));
  const suite = ['tests/accessibility/a11y.spec.ts', 'docs/test-cases/accessibility.md'];
  const own11y = ['tests', 'docs/test-cases'].flatMap((d) => (fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d), { recursive: true }).map((f) => `${d}/${f}`.replace(/\\/g, '/')) : []))
    .filter((f) => /\.(ts|md|csv)$/.test(f) && !suite.includes(f) && f !== 'docs/test-cases/accessibility.csv')
    .filter((f) => /a11y|accessib/i.test(f) || has(f, /TC_A11Y_|@axe-core/));
  const needs = [['fixtures/test-fixtures.ts', /\btest\b[\s\S]*\bexpect\b/], ['config/env.ts', /hasCredentials/], ['test-data/site.ts', /^(?=[\s\S]*SitePage)(?=[\s\S]*loadPages)/]].filter(([f, re]) => !has(f, re)).map(([f]) => f);
  const missing = suite.filter((f) => !fs.existsSync(path.join(dir, f)));
  let a11y = !missing.length;
  if (missing.length && own11y.length) console.log(`NOTE  own accessibility tests found (${own11y[0]}): the suite of the template was not added`);
  else if (missing.length && needs.length) console.log(`NOTE  accessibility suite not added, it needs ${needs.join(', ')} as in the template`);
  else if (missing.length) {
    a11y = true;
    for (const f of missing) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.copyFileSync(path.join(from, f), path.join(dir, f));
      console.log(`added   ${f}`);
    }
  }
  const pkgFile = path.join(dir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8').replace(/^\uFEFF/, ''));
  const { scripts: all, devDependencies: tools } = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8'));
  const added = ['trace', 'test:bugs', 'test:regression', 'test:smoke', 'cases:csv', 'cases:check', 'signoff', 'final-report', 'perf', ...(a11y ? ['test:a11y'] : [])].filter((k) => !(pkg.scripts || {})[k]);
  const packages = ['lighthouse', ...(a11y ? ['@axe-core/playwright'] : [])].filter((k) => !(pkg.devDependencies || {})[k] && !(pkg.dependencies || {})[k]);
  if (added.length || packages.length) {
    pkg.scripts = { ...pkg.scripts, ...Object.fromEntries(added.map((k) => [k, all[k]])) };
    if (packages.length) pkg.devDependencies = { ...pkg.devDependencies, ...Object.fromEntries(packages.map((k) => [k, tools[k]])) };
    fs.writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    if (added.length) console.log(`added   npm scripts: ${added.join(', ')}`);
    if (packages.length) console.log(`added   packages: ${packages.join(', ')}`);
  }
  console.log(`Project updated: ${dir}\nNext: ${packages.length ? 'npm install, ' : ''}npm run cases:csv, npm run trace`);
  process.exit(0);
}

const folderSafe = (n) => n.replace(/&/g, 'and').replace(/[<>:"/\\|?*,]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
async function detectName(u) {
  try {
    const html = await (await fetch(u, { signal: AbortSignal.timeout(8000) })).text();
    const dec = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i);
    if (og) return dec(og[1]);
    const t = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (t) return dec(t[1]).split(/\s+[–—|·:-]\s+/)[0];
  } catch { /* offline ya block: hostname par fallback */ }
  return '';
}

(async () => {
let url;
try { url = new URL(/^https?:\/\//i.test(urlArg) ? urlArg : `https://${urlArg}`); } catch { console.log(`Invalid URL: ${urlArg}`); process.exit(1); }
const baseUrl = url.origin + (url.pathname !== '/' ? url.pathname.replace(/\/+$/, '') : '');
const host = url.hostname.replace(/^www\./, '');
const siteName = folderSafe(nameFlag || (await detectName(baseUrl)) || host) || host;
const target = path.resolve(dirArg || siteName);
const template = path.resolve(__dirname, '..', 'template');

if (fs.existsSync(target) && fs.readdirSync(target).length) { console.log(`Folder already has files, not touching it: ${target}`); process.exit(1); }
fs.cpSync(template, target, { recursive: true });

const d = new Date();
const two = (n) => String(n).padStart(2, '0');
const date = `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`;
const fill = (s) => s.replace(/\{\{SITE_NAME\}\}/g, siteName).replace(/\{\{BASE_URL\}\}/g, baseUrl).replace(/\{\{DATE\}\}/g, date);
for (const f of ['CLAUDE.md', 'PLAN.md', 'GUIDELINES.md', 'README.md']) {
  const p = path.join(target, f);
  fs.writeFileSync(p, fill(fs.readFileSync(p, 'utf8')));
}
fs.writeFileSync(path.join(target, '.env'), fs.readFileSync(path.join(target, '.env.example'), 'utf8').replace(/^BASE_URL=.*$/m, `BASE_URL=${baseUrl}`));
const sm = path.join(target, 'test-data', 'site-map.json');
fs.writeFileSync(sm, fs.readFileSync(sm, 'utf8').replace('"baseUrl": ""', `"baseUrl": "${baseUrl}"`));
console.log(`Project created: ${target}\nBASE_URL=${baseUrl}`);

if (!noInstall) {
  const run = (cmd, a) => {
    console.log(`> ${cmd} ${a.join(' ')}`);
    const r = spawnSync(cmd, a, { cwd: target, stdio: 'inherit', shell: true });
    if (r.status !== 0) { console.log(`FAILED: ${cmd} ${a.join(' ')}`); process.exit(r.status || 1); }
  };
  run('npm', ['install', '--no-audit', '--no-fund']);
  run('npx', ['playwright', 'install', 'chromium']);
}
console.log('\nNext: cd into the folder, then npm run crawl, npm test');
})();
