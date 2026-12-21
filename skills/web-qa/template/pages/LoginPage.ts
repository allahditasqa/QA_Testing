// Login page ka Page Object. Ye GENERIC locators hain (label/role se). Har site par explore ke baad zarurat ho to badlo.
// Locators sirf yahan, test files mein nahi.
import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ENV } from '../config/env';

export class LoginPage extends BasePage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel(/e-?mail|username|user name|login/i).first();
    this.password = page.getByLabel(/password/i).first();
    this.submit = page.getByRole('button', { name: /sign in|log in|login|submit|continue/i }).first();
  }

  async open(): Promise<void> {
    await this.goto(ENV.loginPath);
  }

  // Email "pressSequentially" se type hota hai: kai sites par fill() se validation/JS events nahi chalte.
  async login(email: string, password: string): Promise<void> {
    await this.email.click();
    await this.email.pressSequentially(email);
    await this.password.fill(password);
    await this.submit.click();
  }

  // Login ke baad hum login page se bahar hone chahiye
  async expectLoggedIn(): Promise<void> {
    await expect(this.page).not.toHaveURL(new RegExp(ENV.loginPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
}
