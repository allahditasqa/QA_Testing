// Only makes the bug screenshots (not part of reports/CSV/history): npm run evidence
import { defineConfig, devices } from '@playwright/test';
import { ENV } from './config/env';

export default defineConfig({
  testDir: './scripts/evidence',
  timeout: 120_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    baseURL: ENV.baseURL,
    acceptDownloads: true,
  },
});
