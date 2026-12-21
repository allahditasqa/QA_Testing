// Ye file .env se settings (URL, email, password) parh kar ek jagah de deti hai.
// Code me password/URL hard-code nahi karna parta.
import dotenv from 'dotenv';
import path from 'path';

// TEST_ENV=staging set ho to pehle .env.staging load hota hai (dotenv purani value overwrite nahi karta), phir .env
if (process.env.TEST_ENV)
  dotenv.config({ path: path.resolve(__dirname, '..', `.env.${process.env.TEST_ENV}`), quiet: true });
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

export const ENV = {
  baseURL: (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, ''),
  email: process.env.TEST_EMAIL ?? '',
  password: process.env.TEST_PASSWORD ?? '',
  loginPath: process.env.LOGIN_PATH ?? '/login',
  // true tab hoga jab .env me email aur password dono bhare hon
  get hasCredentials(): boolean {
    return !!(this.email && this.password);
  },
};
