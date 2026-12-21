// Fixtures: tests ko ready-made page objects dete hain (har test me new LoginPage(page) nahi likhna).
// Naya page object banao to yahan add karo (type + fixture).
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

type Fixtures = {
  loginPage: LoginPage;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
});

export { expect } from '@playwright/test';
