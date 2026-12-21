// Naya QA project banata hai: template copy, URL ka .env, npm install, Playwright browser.
//   node init-project.js <URL> [targetDir] [--name="Project Name"] [--no-install]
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
