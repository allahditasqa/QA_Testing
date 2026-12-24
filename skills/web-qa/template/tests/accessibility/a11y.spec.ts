// Accessibility checks (read-only, sirf GET). Pages: test-data/site-map.json. Test cases: docs/test-cases/accessibility.md
// axe-core sirf kuch problems pakadta hai: keyboard aur zoom ke cases is liye alag hain. Screen reader manual hai.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/test-fixtures';
import { ENV } from '../../config/env';
import { loadPages, SitePage } from '../../test-data/site';

const pages: SitePage[] = loadPages()
  .filter((p) => !p.requiresLogin || ENV.hasCredentials)
  .slice(0, 15); // load kam rakhne ke liye

async function eachPage(page: Page, check: (p: SitePage) => Promise<string[]>): Promise<string[]> {
  const issues: string[] = [];
  for (const p of pages) {
    try {
      await page.goto(p.path, { waitUntil: 'load' });
      issues.push(...(await check(p)).map((m) => `${p.path}: ${m}`));
    } catch (e) {
      issues.push(`${p.path}: could not be checked (${(e as Error).message.split('\n')[0]})`);
    }
  }
  return issues;
}

test.describe('Accessibility', () => {
  test.beforeEach(() => {
    test.setTimeout(30_000 + pages.length * 15_000);
  });

  test('TC_A11Y_01 - Scan every page with axe-core (WCAG 2.2 AA) and check there are no serious or critical violations', async ({
    page,
  }) => {
    const issues = await eachPage(page, async () => {
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      return result.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id} (${v.impact}, ${v.nodes.length} elements): ${v.help}`);
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_A11Y_02 - Move through every page with the Tab key and check the focus is always visible and never trapped', async ({
    page,
  }) => {
    const issues = await eachPage(page, async () => {
      const found: string[] = [];
      const seen = new Set<number>();
      let last = -1;
      let same = 0; // lagatar Tab par ek hi element = focus trap
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const s = getComputedStyle(el);
          const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
          const shadow = s.boxShadow !== 'none';
          // Element khud pehchana jata hai, text se nahi: kai icon buttons ka text khali hota hai
          const w = window as unknown as { qaFocus?: Element[] };
          const known = (w.qaFocus ??= []);
          if (!known.includes(el)) known.push(el);
          const name =
            (el.textContent || '').trim() || el.getAttribute('aria-label') || el.getAttribute('name') || el.id;
          return {
            key: known.indexOf(el),
            visible: outline || shadow,
            // In ke andar kai Tab stops hote hain aur activeElement wahi rehta hai: ye trap nahi
            inner: el.matches('iframe, video, audio, input[type^="date"], input[type="time"]') || !!el.shadowRoot,
            label: `${el.tagName.toLowerCase()} "${name.slice(0, 30)}"`,
          };
        });
        if (!info) continue;
        same = info.key === last ? same + 1 : 0;
        last = info.key;
        if (same === 3 && !info.inner) found.push(`focus is stuck on ${info.label}`);
        if (!info.visible && !seen.has(info.key)) found.push(`no visible focus style on ${info.label}`);
        seen.add(info.key);
      }
      if (seen.size === 0) found.push('Tab never reached any element');
      return [...new Set(found)];
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });

  test('TC_A11Y_03 - Zoom every page to 200 percent (a 640 px wide window) and check the content still fits without sideways scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 800 }); // 1280 px at 200% zoom
    const issues = await eachPage(page, async () => {
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      return over > 2 ? [`content is ${over}px wider than the window`] : [];
    });
    expect(issues, issues.join('\n')).toEqual([]);
  });
});
