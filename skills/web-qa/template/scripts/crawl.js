// Site crawler (explore phase ka automatic hissa). BASE_URL se shuru karke same-site links follow karta hai.
//   npm run crawl                 -> max 40 pages
//   node scripts/crawl.js --max 80
//   node scripts/crawl.js --delay 8000   -> pages ke beech waqfa (ms, default 1500)
// 403 / 429 lagatar 2 dafa aaye to crawl ruk jata hai (site ne roka hai).
// Likhta hai:
//   test-data/site-map.json          (site-health tests is se pages lete hain)
//   docs/analysis/site-map.md        (pages, forms, buttons ki list: test plan likhne ke liye)
// Pehle bina login crawl hota hai. Agar .auth/user.json mein login session ho (`npm run setup`),
// to dobara logged-in crawl hota hai; jo pages sirf login ke baad milte hain unpar requiresLogin=true lagta hai.
// Sirf GET/navigation: koi form submit ya button click nahi hota (live site par safe).
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
const BASE = (process.env.BASE_URL || '').replace(/\/+$/, '');
const LOGIN_PATH = process.env.LOGIN_PATH || '/login';
const AUTH = path.join(ROOT, '.auth', 'user.json');
const argMax = process.argv.indexOf('--max');
const MAX = argMax > -1 ? Number(process.argv[argMax + 1]) : 40;
const argDelay = process.argv.indexOf('--delay');
const DELAY = argDelay > -1 ? Number(process.argv[argDelay + 1]) : 1500; // ms, har page ke beech
if (!(DELAY >= 0)) { console.log('--delay needs a number in ms, for example --delay 8000'); process.exit(1); }
let stopped = false; // site ne block kiya: aur koi request nahi
const SKIP_EXT = /\.(pdf|zip|rar|png|jpe?g|gif|svg|webp|ico|mp4|mp3|docx?|xlsx?|pptx?|csv|xml|json|txt|css|js)$/i;
const UNSAFE = /logout|log-out|signout|sign-out|delete|remove|unsubscribe|destroy/i;

if (!BASE) { console.log('BASE_URL .env mein set nahi hai.'); process.exit(1); }
const origin = new URL(BASE).origin;

async function crawl(browser, storageState) {
  const context = await browser.newContext({ storageState, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const seen = new Map(); // pathname -> info
  const queue = ['/'];
  const queued = new Set(['/']);
  let blocked = 0;
  let first = true;
  while (queue.length && seen.size < MAX) {
    const p = queue.shift();
    try {
      if (!first) await page.waitForTimeout(DELAY); // tez crawl par site IP block kar deti hai
      first = false;
      const res = await page.goto(origin + p, { waitUntil: 'load', timeout: 30000 });
      // Blocked page map mein nahi likhte. Lagatar 2 dafa = ruk jao
      if (res && [403, 429].includes(res.status())) {
        console.log(`  HTTP ${res.status()} ${p}`);
        if (++blocked >= 2) { stopped = true; break; }
        continue;
      }
      blocked = 0;
      await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
      const finalPath = new URL(page.url()).pathname;
      const info = await page.evaluate(() => {
        const text = (e) => (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
        const label = (f) =>
          (f.getAttribute('aria-label') || (f.id && document.querySelector(`label[for="${CSS.escape(f.id)}"]`)?.innerText) ||
            f.closest('label')?.innerText || f.placeholder || f.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        return {
          title: document.title,
          h1: document.querySelector('h1')?.innerText.trim().slice(0, 80) || '',
          links: [...new Set(Array.from(document.querySelectorAll('a[href]')).map((a) => a.href))],
          buttons: Array.from(document.querySelectorAll('button, [role=button], input[type=submit]')).map(text).filter(Boolean).slice(0, 15),
          forms: Array.from(document.forms).map((f) => ({
            action: f.getAttribute('action') || '',
            fields: Array.from(f.querySelectorAll('input:not([type=hidden]), select, textarea')).map((x) => ({
              type: x.type || x.tagName.toLowerCase(), label: label(x), required: x.required,
            })),
          })),
          hasPassword: !!document.querySelector('input[type=password]'),
        };
      });
      // Redirect ho kar kisi aur page par gaye (jaise login) to us page ko apne naam se record karo
      const key = finalPath;
      if (!seen.has(key)) seen.set(key, { path: key, status: res ? res.status() : 0, requested: p, ...info });
      for (const href of info.links) {
        let u;
        try { u = new URL(href); } catch { continue; }
        if (u.origin !== origin || SKIP_EXT.test(u.pathname) || UNSAFE.test(u.pathname)) continue;
        const np = u.pathname.replace(/\/+$/, '') || '/';
        if (!queued.has(np)) { queued.add(np); queue.push(np); }
      }
    } catch (e) {
      console.log(`  skip ${p}: ${String(e.message).split('\n')[0]}`);
    }
  }
  await context.close();
  return seen;
}

(async () => {
  const browser = await chromium.launch();
  console.log(`Crawling ${origin} (max ${MAX} pages) as visitor ...`);
  const anon = await crawl(browser, { cookies: [], origins: [] });
  let authed = new Map();
  let hasSession = false;
  try {
    const s = JSON.parse(fs.readFileSync(AUTH, 'utf8'));
    hasSession = (s.cookies || []).length > 0 || (s.origins || []).length > 0;
  } catch { /* session nahi hai */ }
  if (hasSession && !stopped) {
    console.log('Crawling again with the saved login session ...');
    authed = await crawl(browser, AUTH);
  }
  await browser.close();
  if (stopped) {
    console.error('STOPPED: the site is blocking the crawler (403/429). Wait 10 minutes or more, then use --delay 8000, or ask the owner to allow your IP.');
    process.exitCode = 1;
  }
  if (!anon.size && !authed.size) {
    console.error('No page could be read. The old site map was not changed.');
    process.exitCode = 1;
    return;
  }

  // Half a crawl must not replace a full map
  const mapFile = path.join(ROOT, 'test-data', 'site-map.json');
  let known = 0;
  try { known = (JSON.parse(fs.readFileSync(mapFile, 'utf8')).pages || []).length; } catch { /* no map yet */ }
  if (stopped && known > new Set([...authed.keys(), ...anon.keys()]).size) {
    console.error(`Only a part was read. The old site map (${known} pages) was not changed.`);
    return;
  }

  const all = new Map([...authed, ...anon]);
  const pages = [...all.values()].map((i) => ({
    name: i.h1 || i.title || i.path,
    path: i.path,
    // login page khud public hai. Jo page sirf logged-in crawl mein mila wo login-required hai
    requiresLogin: authed.has(i.path) && !anon.has(i.path) && i.path !== LOGIN_PATH,
  }));
  fs.writeFileSync(path.join(ROOT, 'test-data', 'site-map.json'),
    JSON.stringify({ baseUrl: origin, generatedAt: new Date().toISOString(), pages }, null, 2) + '\n');

  const md = [`# Site map: ${origin}`, '', `Generated by \`npm run crawl\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')}. ${pages.length} pages.`, '',
    '| Path | Title / H1 | Login needed | Forms | Buttons |', '| --- | --- | --- | --- | --- |'];
  for (const i of all.values()) {
    const pg = pages.find((x) => x.path === i.path);
    md.push(`| \`${i.path}\` | ${(i.h1 || i.title || '').replace(/\|/g, '/')} | ${pg.requiresLogin ? 'Yes' : 'No'} | ${i.forms.length} | ${i.buttons.slice(0, 5).join(', ').replace(/\|/g, '/')} |`);
  }
  md.push('', '## Forms', '');
  for (const i of all.values()) {
    i.forms.forEach((f, n) => md.push(`- \`${i.path}\` form ${n + 1}: ${f.fields.map((x) => `${x.label || x.type} (${x.type}${x.required ? ', required' : ''})`).join('; ') || 'no fields'}`));
  }
  fs.mkdirSync(path.join(ROOT, 'docs', 'analysis'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'analysis', 'site-map.md'), md.join('\n') + '\n');
  console.log(`Done: ${pages.length} pages -> test-data/site-map.json, docs/analysis/site-map.md`);
  if (pages.length <= 1) {
    console.error('WARNING: only ' + pages.length + ' page found (SPA, login or bot block?). site-health would check almost nothing.');
    console.error('Login site: npm run setup, then crawl again. SPA: add the real routes to test-data/site-map.json by hand. Real one-page site: continue.');
    process.exitCode = 1;
  }
  if (pages.length >= MAX) console.log(`NOTE: limit ${MAX} reached. More pages may exist: node scripts/crawl.js --max 100`);
})();
