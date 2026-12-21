// Site ke pages ki list. `npm run crawl` isay test-data/site-map.json mein likhta hai, haath se bhi edit kar sakte ho.
import fs from 'fs';
import path from 'path';

export interface SitePage {
  name: string;
  path: string; // "/about" (baseURL ke baad ka hissa)
  requiresLogin: boolean;
}

export function loadPages(): SitePage[] {
  const file = path.resolve(__dirname, 'site-map.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { pages: SitePage[] };
  return data.pages.length ? data.pages : [{ name: 'Home', path: '/', requiresLogin: false }];
}

// Console / network ke jo errors ignore karne hain (third-party noise). Zarurat par yahan regex jodo.
export const IGNORED_ERRORS: RegExp[] = [
  /favicon\.ico/i,
  // Test server runs on plain HTTP (LAN IP), so Chrome ignores the COOP header. Disappears on HTTPS
  /Cross-Origin-Opener-Policy header has been ignored/i,
  /google-analytics|googletagmanager|doubleclick|hotjar|clarity\.ms/i,
];

// In links ko link-check mein kabhi nahi kholna (side effect ka khatra)
export const UNSAFE_LINKS = /logout|log-out|signout|sign-out|delete|remove|unsubscribe|destroy|cancel/i;
