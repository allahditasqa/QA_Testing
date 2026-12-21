// BasePage: har page ke common kaam yahan hote hain. Baqi pages isay "extend" karte hain.
import { Page } from '@playwright/test';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /**
   * Open a path. The test server (dev mode) sometimes refuses connections or answers with an empty page for a few
   * seconds. Retry up to 3 times before the test starts, so a server hiccup is not reported as a feature failure.
   * (Logged in the test output so the server problem stays visible.)
   */
  async goto(path = '/'): Promise<void> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await this.page.goto(path);
        // The app is a Next.js page: buttons and file inputs only work after hydration. Wait for the network to settle.
        // eslint-disable-next-line playwright/no-networkidle -- hydration has no visible signal
        await this.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
        const emptyBody = await this.page.evaluate(() => document.body.innerText.trim().length === 0);
        if (!emptyBody && (!res || res.status() < 500)) return;
        console.warn(`[server] ${path}: empty page or HTTP ${res?.status()} (attempt ${attempt})`);
      } catch (e) {
        console.warn(`[server] ${path}: ${(e as Error).message.split('\n')[0]} (attempt ${attempt})`);
      }
      if (attempt < 3) await this.page.waitForTimeout(4000); // eslint-disable-line playwright/no-wait-for-timeout
    }
    await this.page.goto(path); // last try: let a real failure show up in the test
  }

  get url(): string {
    return this.page.url();
  }
}
