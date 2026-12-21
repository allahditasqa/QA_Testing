// Shared constants: tests mein bar bar likhi jane wali cheezein ek jagah.

// "Logged out" browser (koi cookie ya storage nahi). Login page ke tests ke liye: test.use({ storageState: LOGGED_OUT })
export const LOGGED_OUT = { cookies: [], origins: [] };

// Session file jo tests/setup/auth.setup.ts banata hai
export const AUTH_FILE = '.auth/user.json';
