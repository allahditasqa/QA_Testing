// Makes a screenshot for each defect/observation -> docs/final-report/screenshots/<ID>[_n].jpg
// Run: npm run evidence   (then npm run final-report)
// Screenshots are of the real page. For things a screenshot cannot show (meta tags, console, wording) an
// "evidence card" is drawn from the real values read from the page.
import path from 'path';
import fs from 'fs';
import type { Page } from '@playwright/test';
import { test } from '../../fixtures/test-fixtures';

const OUT = path.resolve(__dirname, '..', '..', 'docs', 'final-report', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const shot = (page: Page, id: string, n = 0) =>
  page.screenshot({ path: path.join(OUT, `${id}${n ? `_${n}` : ''}.jpg`), type: 'jpeg', quality: 70 });

/** Red bar at the top of the screenshot: what to look at */
async function note(page: Page, text: string) {
  await page.evaluate((t) => {
    document.getElementById('evidence-note')?.remove();
    const d = document.createElement('div');
    d.id = 'evidence-note';
    d.textContent = `Evidence note: ${t}`;
    d.style.cssText =
      'position:fixed;left:0;right:0;top:0;z-index:99999;background:#b42318;color:#fff;font:600 14px system-ui;padding:8px 12px';
    document.body.appendChild(d);
  }, text);
}

/** Evidence card made from real values (meta tags, console text, wording) */
async function card(page: Page, title: string, rows: Array<[string, string, 'ok' | 'bad' | 'info']>, foot: string) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<body style="margin:0;font:14px system-ui;background:#fff;color:#1f2933"><div style="padding:18px 24px"><h2 style="margin:0 0 4px">${esc(title)}</h2>
<div style="color:#5f6c7b;margin-bottom:12px">${esc(foot)}</div>
<table style="border-collapse:collapse;width:100%">${rows
    .map(
      ([k, v, s]) =>
        `<tr><td style="border:1px solid #e3e8ee;padding:6px 10px;font-family:Consolas,monospace;width:30%">${esc(k)}</td><td style="border:1px solid #e3e8ee;padding:6px 10px;font-family:Consolas,monospace;word-break:break-word;background:${s === 'bad' ? '#fdebea' : s === 'ok' ? '#e3f5ec' : '#fff'};color:${s === 'bad' ? '#b42318' : '#1f2933'};font-weight:${s === 'bad' ? 700 : 400}">${esc(v)}</td></tr>`,
    )
    .join('')}</table></div></body>`;
  await page.setContent(html);
}

export { shot, note, card };

test.describe('Bug screenshots', () => {
  // One test per defect/observation in docs/defects. The title starts with its ID. Example:
  //
  // test('DEF_HOME_01 - short description', async ({ page }) => {
  //   await page.goto('/');
  //   await note(page, 'What to look at');
  //   await shot(page, 'DEF_HOME_01');
  // });
  test('no bug screenshots written yet', async () => {
    test.skip(true, 'Add one test per defect in docs/defects');
  });
});
