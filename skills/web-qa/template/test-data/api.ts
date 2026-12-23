// API checks ka data. Khali list = tests/api skip hota hai. Sirf GET endpoints (read-only).
// Paths docs / OpenAPI ya browser ke network tab se lo. API ka URL aur token .env mein (API_BASE_URL, API_TOKEN).
export type FieldType = 'string' | 'number' | 'boolean' | 'array' | 'object';

export interface ApiEndpoint {
  name: string;
  path: string; // "/api/products?limit=5"
  status?: number; // default 200
  auth?: boolean; // true = token ke baghair 401 / 403 aana chahiye
  fields?: Record<string, FieldType>; // "data.0.id": 'number'
  missing?: string; // aisa record jo maujood nahi: "/api/products/999999999" -> 404
  invalid?: string; // ghalat input: "/api/products?limit=abc" -> 4xx
  maxMs?: number; // default 2000
}

export const API_ENDPOINTS: ApiEndpoint[] = [];
