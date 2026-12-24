// API checks (read-only, sirf GET). Data: test-data/api.ts. Test cases: docs/test-cases/api.md
import { test, expect, request, type APIRequestContext, type APIResponse } from '@playwright/test';
import { ENV } from '../../config/env';
import { API_ENDPOINTS, type ApiEndpoint } from '../../test-data/api';

const LEAKS =
  /\bat .+\.(js|ts|java|py|php|cs|rb):\d+|Traceback \(most recent|SQLSTATE|ORA-\d{5}|syntax error at or near/i;
const secured = API_ENDPOINTS.filter((e) => e.auth);
const tokenMissing = secured.length > 0 && !ENV.apiToken;

// Alag context: browser ki login cookies yahan nahi aani chahiye, warna "bina token" wala check jhoota ho jata hai
const open = (token?: string) =>
  request.newContext({
    storageState: { cookies: [], origins: [] },
    extraHTTPHeaders: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
const get = (api: APIRequestContext, path: string) => api.get(ENV.apiBaseURL + path, { maxRedirects: 0 });

function typeAt(body: unknown, path: string): string {
  let value: unknown = body;
  for (const key of path.split('.')) value = (value as Record<string, unknown> | null | undefined)?.[key];
  if (value === null) return 'null';
  return Array.isArray(value) ? 'array' : typeof value;
}

// Har endpoint par check chala kar masle jama karta hai, taake ek failure baqi ko na chhupaye
async function collect(
  list: ApiEndpoint[],
  token: string,
  path: (e: ApiEndpoint) => string,
  check: (e: ApiEndpoint, r: APIResponse, ms: number) => Promise<string[]> | string[],
): Promise<string[]> {
  const api = await open(token);
  const problems: string[] = [];
  for (const e of list) {
    const start = Date.now();
    const response = await get(api, path(e));
    const found = await check(e, response, Date.now() - start);
    problems.push(...found.map((p) => `${e.name}: ${p}`));
  }
  await api.dispose();
  return problems;
}

test.describe('API', () => {
  test.skip(!API_ENDPOINTS.length, 'No endpoints in test-data/api.ts');
  // Token na ho to secured endpoints ka normal jawab check nahi ho sakta: skip, jhoota fail nahi
  const reachable = API_ENDPOINTS.filter((e) => !e.auth || ENV.apiToken);
  const note = () => {
    if (tokenMissing)
      test.info().annotations.push({ type: 'not tested', description: 'Secured endpoints: no API_TOKEN' });
    test.skip(!reachable.length, 'API_TOKEN is not set');
  };

  test('TC_API_01 - Call every endpoint and check the status code and JSON content type', async () => {
    note();
    const problems = await collect(
      reachable,
      ENV.apiToken,
      (e) => e.path,
      (e, r) => {
        const out: string[] = [];
        const type = r.headers()['content-type'] ?? 'none';
        if (r.status() !== (e.status ?? 200)) out.push(`status ${r.status()}, expected ${e.status ?? 200}`);
        if (r.status() !== 204 && !/json/i.test(type)) out.push(`content type ${type}`);
        return out;
      },
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_02 - Check required fields exist with the right type', async () => {
    note();
    const list = reachable.filter((e) => e.fields);
    test.skip(!list.length, 'No fields listed');
    const problems = await collect(
      list,
      ENV.apiToken,
      (e) => e.path,
      async (e, r) => {
        const body: unknown = await r.json().catch(() => undefined);
        if (body === undefined) return ['the body is not valid JSON'];
        return Object.entries(e.fields ?? {})
          .filter(([path, type]) => typeAt(body, path) !== type)
          .map(([path, type]) => `${path} is ${typeAt(body, path)}, expected ${type}`);
      },
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_03 - Call secured endpoints without a token and check access is refused', async () => {
    test.skip(!secured.length, 'No secured endpoints listed');
    const problems = await collect(
      secured,
      '',
      (e) => e.path,
      (_e, r) => ([401, 403].includes(r.status()) ? [] : [`status ${r.status()} without a token`]),
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_04 - Call secured endpoints with a wrong token and check access is refused', async () => {
    test.skip(!secured.length, 'No secured endpoints listed');
    const problems = await collect(
      secured,
      'wrong-token',
      (e) => e.path,
      (_e, r) => ([401, 403].includes(r.status()) ? [] : [`status ${r.status()} with a wrong token`]),
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_05 - Ask for a record that does not exist and check the answer is 404', async () => {
    note();
    const list = reachable.filter((e) => e.missing);
    test.skip(!list.length, 'No missing record paths listed');
    const problems = await collect(
      list,
      ENV.apiToken,
      (e) => e.missing ?? '',
      (_e, r) => (r.status() === 404 ? [] : [`status ${r.status()} for a missing record`]),
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_06 - Send invalid input and check it is rejected with a 4xx error', async () => {
    note();
    const list = reachable.filter((e) => e.invalid);
    test.skip(!list.length, 'No invalid input paths listed');
    const problems = await collect(
      list,
      ENV.apiToken,
      (e) => e.invalid ?? '',
      (_e, r) => (r.status() >= 400 && r.status() < 500 ? [] : [`status ${r.status()} for invalid input`]),
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_07 - Check error answers do not show stack traces or database errors', async () => {
    note();
    const paths = reachable.flatMap((e) =>
      [e.missing, e.invalid].filter(Boolean).map((p) => ({ ...e, path: p as string })),
    );
    test.skip(!paths.length, 'No error paths listed');
    const problems = await collect(
      paths,
      ENV.apiToken,
      (e) => e.path,
      async (e, r) => (LEAKS.test(await r.text()) ? [`${e.path} shows internal error details`] : []),
    );
    expect(problems).toEqual([]);
  });

  test('TC_API_08 - Check every endpoint answers within its time limit', async () => {
    note();
    const problems = await collect(
      reachable,
      ENV.apiToken,
      (e) => e.path,
      (e, _r, ms) => (ms <= (e.maxMs ?? 2000) ? [] : [`${ms} ms, limit ${e.maxMs ?? 2000} ms`]),
    );
    expect(problems).toEqual([]);
  });
});
