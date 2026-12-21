// Playwright ki main settings file.
import { defineConfig, devices } from '@playwright/test';
import { ENV } from './config/env';

export default defineConfig({
  testDir: './tests', // tests isi folder me dhoondhe jayen
  timeout: 60_000, // ek test max 60 sec (slow site ho to badhao)
  workers: 2, // zyada parallel requests se site slow ya block ho sakti hai
  expect: { timeout: 7_000 }, // assertion max 7 sec wait kare
  fullyParallel: true,
  retries: 0, // retry flaky tests chhupa deta hai. Live site par rakho 0
  reporter: [
    ['list'], // terminal
    ['html', { open: 'never' }], // playwright-report/
    ['./reporters/offline-report.ts', { outputDir: 'reports' }], // reports/<module>/<sub> test <date>_<time>.html + reports/index.html
  ],
  use: {
    baseURL: ENV.baseURL,
    trace: 'off', // debug ke liye: npx playwright test -g "TC_X" --trace on
    screenshot: 'on', // har test ka screenshot report mein
    video: 'off',
    // SLOWMO=300 set karo to har step 300ms ruk kar chalta hai (headed mein dekhne ke liye)
    launchOptions: { slowMo: Number(process.env.SLOWMO ?? 0) },
  },
  projects: [
    // 1) Login ek baar karke session save karta hai (credentials na hon to khali session)
    { name: 'setup', testMatch: /setup\/auth\.setup\.ts/ },
    // 2) tests/auth/*: bina session ke (login, sign out). Folder tab banao jab login module test karo
    {
      name: 'auth',
      testMatch: /auth\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        storageState: { cookies: [], origins: [] },
      },
    },
    // 3) Baqi sab feature folders: saved session ke saath. Naya module add karne par config nahi badalni
    {
      name: 'chromium',
      testMatch: /.*\.spec\.ts/,
      testIgnore: /(auth|setup)\//,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, storageState: '.auth/user.json' },
    },
  ],
});
