// Site health: har page par basic quality checks (load, console, network, images, responsive, links, a11y).
// Pages ki list test-data/site-map.json se aati hai (`npm run crawl`). Doc: docs/test-cases/site-health.md
// Sab checks read-only (sirf GET), is liye live site par bhi safe hain.
import { test, expect } from '../../fixtures/test-fixtures';
import type { Page } from '@playwright/test';
import { ENV } from '../../config/env';
import { IGNORED_ERRORS, UNSAFE_LINKS, loadPages, SitePage } from '../../test-data/site';

const pages: SitePage[] = loadPages().filter((p) => !p.requiresLogin || ENV.hasCredentials);
const MAX_LINKS = 40; // link check mein site par load kam rakhne ke liye

const ignored = (text: string) => IGNORED_ERRORS.some((re) => re.test(text));

// Har page ko kholta hai, aur jo problems mile unki list "<path>: <problem>" ke roop mein deta hai
async function eachPage(page: Page, check: (p: SitePage) => Promise<string[]>): Promise<string[]> {
  const issues: string[] = [];
  for (const p of pages) {
    try {
      issues.push(...(await check(p)).map((m) => `${p.path}: ${m}`));
    } catch (e) {
      issues.push(`${p.path}: could not be checked (${(e as Error).message.split('\n')[0]})`);
    }
  }
  void page;
  return issues;
}

async function open(page: Page, path: string) {
  const res = await page.goto(path, { waitUntil: 'load' });
  // eslint-disable-next-line playwright/no-networkidle -- crawl/health check: late requests (console/network errors) pakadne ke liye
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => undefined); // slow trackers ko ignore karo
  return res;
}

test.describe('Site health', () => {
  test.beforeEach(() => {
    test.setTimeout(30_000 + pages.length * 20_000);
  });

  test('TC_SITEHEALTH_01 - Open every page in the site map and check it loads with a status below 400 and a page title', async ({
    page,
  }) => {
    const issues = await eachPage(page, async (p) => {
      const res = await open(page, p.path);
      const out: string[] = [];
      if (!res) out.push('no response');
      else if (res.status() >= 400) out.push(`HTTP ${res.status()}`);
      if (!(await page.title()).trim()) out.push('page title is empty');
      return out;
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_SITEHEALTH_02 - Open every page and check there are no JavaScript errors in the browser console', async ({
    page,
  }) => {
    const found: string[] = [];
    page.on('console', (m) => m.type() === 'error' && !ignored(m.text()) && found.push(m.text().slice(0, 160)));
    page.on('pageerror', (e) => found.push(`uncaught: ${e.message.slice(0, 160)}`));
    const issues = await eachPage(page, async (p) => {
      found.length = 0;
      await open(page, p.path);
      return [...found];
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_SITEHEALTH_03 - Open every page and check no network request fails or returns status 400 or above', async ({
    page,
  }) => {
    const found: string[] = [];
    page.on('response', (r) => {
      if (r.status() >= 400 && !ignored(r.url())) found.push(`HTTP ${r.status()} ${r.url().slice(0, 120)}`);
    });
    page.on('requestfailed', (r) => {
      const why = r.failure()?.errorText ?? 'failed';
      if (!/ERR_ABORTED/.test(why) && !ignored(r.url())) found.push(`${why} ${r.url().slice(0, 120)}`);
    });
    const issues = await eachPage(page, async (p) => {
      found.length = 0;
      await open(page, p.path);
      return [...found];
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_SITEHEALTH_04 - Open every page and check every image on the page loads', async ({ page }) => {
    const issues = await eachPage(page, async (p) => {
      await open(page, p.path);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); // lazy images ko load karao
      await page.waitForTimeout(500); // eslint-disable-line playwright/no-wait-for-timeout
      return page.evaluate(() =>
        Array.from(document.images)
          .filter((i) => i.currentSrc && !/\.svg(\?|$)/i.test(i.currentSrc) && i.complete && i.naturalWidth === 0)
          .map((i) => `broken image ${i.currentSrc.slice(0, 120)}`),
      );
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  // Responsive check: do tests (05 aur 06) ek hi helper use karte hain. ID literal rakhi hai taake cases:check mil sake.
  const noSidewaysScroll = async (page: Page, size: { width: number; height: number }) => {
    await page.setViewportSize(size);
    const issues = await eachPage(page, async (p) => {
      await open(page, p.path);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      return over > 1 ? [`content is ${over}px wider than the screen`] : [];
    });
    expect(issues, issues.join('\n')).toEqual([]);
  };

  test('TC_SITEHEALTH_05 - Open every page on a mobile (375 px wide) screen and check the page does not scroll sideways', async ({
    page,
  }) => {
    await noSidewaysScroll(page, { width: 375, height: 812 });
  });

  test('TC_SITEHEALTH_06 - Open every page on a tablet (768 px wide) screen and check the page does not scroll sideways', async ({
    page,
  }) => {
    await noSidewaysScroll(page, { width: 768, height: 1024 });
  });

  test('TC_SITEHEALTH_07 - Collect the internal links from every page and check each one answers with a status below 400', async ({
    page,
  }) => {
    const links = new Map<string, string>(); // url -> page jahan mila
    await eachPage(page, async (p) => {
      await open(page, p.path);
      const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      for (const h of hrefs) {
        const u = new URL(h);
        u.hash = '';
        if (!/^https?:$/.test(u.protocol) || u.origin !== new URL(ENV.baseURL).origin) continue;
        if (UNSAFE_LINKS.test(u.pathname + u.search)) continue;
        if (!links.has(u.href)) links.set(u.href, p.path);
      }
      return [];
    });
    const issues: string[] = [];
    for (const [url, from] of [...links].slice(0, MAX_LINKS)) {
      const res = await page.request.get(url, { timeout: 15_000, failOnStatusCode: false }).catch(() => null);
      if (!res || res.status() >= 400)
        issues.push(`${url} (linked from ${from}): ${res ? `HTTP ${res.status()}` : 'no response'}`);
    }
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_SITEHEALTH_08 - Open every page and check basic accessibility: page language, image alt text, form field labels and a main heading', async ({
    page,
  }) => {
    const issues = await eachPage(page, async (p) => {
      await open(page, p.path);
      return page.evaluate(() => {
        const out: string[] = [];
        if (!document.documentElement.lang) out.push('<html> has no lang attribute');
        const noAlt = Array.from(document.images).filter((i) => i.getAttribute('alt') === null).length;
        if (noAlt) out.push(`${noAlt} image(s) without an alt attribute`);
        const fields = Array.from(
          document.querySelectorAll<HTMLInputElement>(
            'input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea',
          ),
        ).filter((f) => f.offsetParent !== null && f.getAttribute('aria-hidden') !== 'true'); // aria-hidden fields (hidden file inputs) are not read by screen readers
        const unlabeled = fields.filter(
          (f) =>
            !f.getAttribute('aria-label') &&
            !f.getAttribute('aria-labelledby') &&
            !f.getAttribute('title') &&
            !(f.id && document.querySelector(`label[for="${CSS.escape(f.id)}"]`)) &&
            !f.closest('label'),
        ).length;
        if (unlabeled) out.push(`${unlabeled} form field(s) without a label`);
        if (!document.querySelector('h1')) out.push('no <h1> heading');
        return out;
      });
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });
});
