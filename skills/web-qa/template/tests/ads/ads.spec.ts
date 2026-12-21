// Website ads checks. Sab cases skip ho jate hain agar site par ads na hon. Doc: docs/test-cases/ads.md
// SAFETY: ad par kabhi click nahi hota. Live ads par har load ek impression hai, is liye har page sirf ek dafa
// per screen size khulta hai aur MAX_PAGES se zyada nahi. Test ads wala staging mile to wahi use karo.
import { test, expect } from '../../fixtures/test-fixtures';
import type { Browser, Page } from '@playwright/test';
import { ENV } from '../../config/env';
import { loadPages } from '../../test-data/site';

const MAX_PAGES = 5;
const AD_HOSTS =
  /doubleclick\.net|googlesyndication\.com|googleadservices\.com|adservice\.google|amazon-adsystem\.com|adnxs\.com|taboola\.com|outbrain\.com|media\.net|criteo\.(com|net)|pubmatic\.com|rubiconproject\.com|adsterra|propellerads/i;
const AD_SELECTOR = [
  'ins.adsbygoogle',
  '[id^="div-gpt-ad"]',
  'iframe[id^="google_ads_iframe"]',
  'iframe[src*="doubleclick.net"]',
  'iframe[src*="googlesyndication.com"]',
  'iframe[src*="amazon-adsystem.com"]',
  '[data-ad-slot]',
  '[id^="taboola"]',
  '.OUTBRAIN',
  '.ad-slot',
  '.ad-banner',
  '.advertisement',
].join(',');

interface Result {
  path: string;
  screen: string;
  slots: number;
  adRequests: number;
  empty: string[];
  wide: string[];
  covered: string[];
  stickyPercent: number;
  shift: number;
  consentBanner: boolean;
  popups: number;
  autoplay: number;
  duplicateIds: string[];
}
const results: Result[] = [];
const hasAds = () => results.some((r) => r.slots > 0 || r.adRequests > 0);
const report = (pick: (r: Result) => string[]) =>
  results.flatMap((r) => pick(r).map((m) => `${r.path} (${r.screen}): ${m}`));

async function inspect(page: Page) {
  return page.evaluate((selector) => {
    const name = (e: Element) =>
      e.id ? `#${e.id}` : `${e.tagName.toLowerCase()}.${String(e.getAttribute('class') ?? '').split(' ')[0]}`;
    const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const slots = all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
    const visible = slots.filter((e) => e.getClientRects().length > 0);
    const empty = visible
      .filter((e) => {
        const box = e.getBoundingClientRect();
        const filled = e.matches('iframe') || e.querySelector('iframe, img, video, a') || e.innerText.trim();
        return box.height >= 40 && !filled;
      })
      .map((e) => `${name(e)} is an empty box (${Math.round(e.getBoundingClientRect().height)}px)`);
    const wide = visible
      .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1)
      .map((e) => `${name(e)} goes outside the screen`);
    const covered: string[] = [];
    for (const c of Array.from(document.querySelectorAll('a[href], button, input, select, textarea'))) {
      if (slots.some((s) => s.contains(c))) continue;
      const b = c.getBoundingClientRect();
      if (!b.width || !b.height || b.top < 0 || b.bottom > window.innerHeight) continue;
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      const ad = hit && slots.find((s) => s.contains(hit));
      if (ad) covered.push(`${name(ad)} covers ${name(c)}`);
    }
    let stickyPercent = 0;
    for (const s of visible) {
      for (let e: HTMLElement | null = s; e; e = e.parentElement) {
        if (!['fixed', 'sticky'].includes(getComputedStyle(e).position)) continue;
        const box = s.getBoundingClientRect();
        stickyPercent = Math.max(stickyPercent, Math.round((box.height / window.innerHeight) * 100));
        break;
      }
    }
    const ids = slots.map((s) => s.id).filter(Boolean);
    const duplicateIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].map(
      (id) => `slot #${id} is used twice`,
    );
    const consentBanner = Array.from(document.querySelectorAll<HTMLElement>('button, [role="button"]')).some(
      (b) =>
        b.getClientRects().length > 0 &&
        /accept|agree|allow all|consent/i.test(b.innerText) &&
        /cookie|consent|privacy/i.test(b.closest('div, section, dialog')?.textContent ?? ''),
    );
    const autoplay = Array.from(document.querySelectorAll('video, audio')).filter(
      (m) => (m as HTMLMediaElement).autoplay && !(m as HTMLMediaElement).muted,
    ).length;
    const shift = (window as unknown as { __shift: number }).__shift ?? 0;
    return { slots: slots.length, empty, wide, covered, stickyPercent, duplicateIds, consentBanner, autoplay, shift };
  }, AD_SELECTOR);
}

async function collect(browser: Browser) {
  const screens = [
    { screen: 'desktop', viewport: { width: 1440, height: 900 } },
    { screen: 'mobile', viewport: { width: 375, height: 812 } },
  ];
  for (const { screen, viewport } of screens) {
    for (const p of loadPages()
      .filter((x) => !x.requiresLogin)
      .slice(0, MAX_PAGES)) {
      const context = await browser.newContext({ baseURL: ENV.baseURL, viewport });
      await context.addInitScript(() => {
        const w = window as unknown as { __shift: number };
        w.__shift = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
            if (!e.hadRecentInput) w.__shift += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      const page = await context.newPage();
      let adRequests = 0;
      let popups = 0;
      page.on('request', (r) => AD_HOSTS.test(new URL(r.url()).host) && adRequests++);
      context.on('page', () => popups++);
      await page.goto(p.path, { waitUntil: 'load' });
      await page.waitForTimeout(4000); // eslint-disable-line playwright/no-wait-for-timeout -- ads load late
      results.push({ path: p.path, screen, ...(await inspect(page)), adRequests, popups });
      await context.close();
    }
  }
}

test.describe('Ads', () => {
  test.describe.configure({ mode: 'default' });

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(180_000);
    results.length = 0;
    await collect(browser);
  });

  test.beforeEach(() => {
    test.skip(!hasAds(), 'No ads found on the checked pages');
  });

  test('TC_ADS_01 - Open pages with ads and check no ad slot is left as an empty box', () => {
    const issues = report((r) => r.empty);
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_02 - Check ads fit inside the screen on desktop and mobile', () => {
    const issues = report((r) => r.wide);
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_03 - Check ads do not cover links, buttons or fields', () => {
    const issues = report((r) => r.covered);
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_04 - Check a sticky ad covers no more than 30 percent of the screen height', () => {
    const issues = report((r) => (r.stickyPercent > 30 ? [`sticky ad covers ${r.stickyPercent}%`] : []));
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_05 - Check the page does not jump while ads load (layout shift 0.1 or less)', () => {
    const issues = report((r) => (r.shift > 0.1 ? [`layout shift ${r.shift.toFixed(2)}`] : []));
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_06 - Check no popup or new tab opens and no media plays with sound on page load', () => {
    const issues = report((r) => [
      ...(r.popups ? [`${r.popups} popup(s) opened`] : []),
      ...(r.autoplay ? [`${r.autoplay} media element(s) autoplay with sound`] : []),
    ]);
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_07 - Check no ad slot ID is used twice on a page', () => {
    const issues = report((r) => r.duplicateIds);
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_08 - Check no ad request is sent before the visitor answers the consent banner', () => {
    test.skip(!results.some((r) => r.consentBanner), 'No consent banner found (confirm if one is required)');
    const issues = report((r) =>
      r.consentBanner && r.adRequests ? [`${r.adRequests} ad request(s) before consent`] : [],
    );
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_ADS_09 - Open /ads.txt and check it lists the authorised ad sellers', async ({ request }) => {
    test.skip(!results.some((r) => r.adRequests > 0), 'No third party ad network requests');
    const res = await request.get('/ads.txt', { failOnStatusCode: false });
    expect(res.status(), 'ads.txt is missing').toBe(200);
    expect(await res.text()).toMatch(/^[^#\n]+,[^,\n]+,\s*(DIRECT|RESELLER)/im);
  });

  test('TC_ADS_10 - Block the ad networks and check the page still works', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`uncaught: ${e.message.slice(0, 160)}`));
    await page.route(
      (url) => AD_HOSTS.test(url.host),
      (route) => route.abort(),
    );
    await page.goto('/', { waitUntil: 'load' });
    expect((await page.locator('body').innerText()).trim().length, 'page is blank').toBeGreaterThan(0);
    expect(errors, errors.join('\n')).toEqual([]);
  });
});
