// Setup: ek baar login karke session (.auth/user.json) save karta hai. Baqi tests isay reuse karte hain.
// Credentials na hon to khali session save hota hai (public site ke tests phir bhi chalte hain).
import { test as setup } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { LoginPage } from '../../pages/LoginPage';
import { ENV } from '../../config/env';
import { AUTH_FILE } from '../../utils/constants';

setup('login and save session', async ({ page }) => {
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  if (!ENV.hasCredentials) {
    fs.writeFileSync(AUTH_FILE, JSON.stringify({ cookies: [], origins: [] }));
    setup.skip(true, 'No TEST_EMAIL / TEST_PASSWORD in .env: running as a logged-out visitor');
    return;
  }
  const login = new LoginPage(page);
  await login.open();
  await login.login(ENV.email, ENV.password);
  await login.expectLoggedIn();
  await page.context().storageState({ path: AUTH_FILE });
});
