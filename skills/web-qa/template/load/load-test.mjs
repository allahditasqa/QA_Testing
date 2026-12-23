// Load test (k6, sirf GET). SIRF apne test server par, malik ki likhi hui ijazat ke baad. Production par kabhi nahi.
//   k6 run -e TARGET=https://staging.example.com -e APPROVED_HOST=staging.example.com -e PATHS=/,/pricing load/load-test.mjs
// Options: -e USERS=10 (max 100)  -e HOLD=1m  -e P95=1000 (ms)  -e ERRORS=0.01
// APPROVED_HOST wo host hai jis ki user ne ijazat di. TARGET se match na kare to test shuru hi nahi hota.
import http from 'k6/http';
import { check, sleep } from 'k6';

const TARGET = (__ENV.TARGET || '').replace(/\/+$/, '');
const match = TARGET.match(/^https?:\/\/([^/:?#@]+)(:\d+)?(\/[^?#]*)?$/i);
if (!match) throw new Error('Set -e TARGET=https://your-test-server');
const host = match[1].toLowerCase();
if ((__ENV.APPROVED_HOST || '').toLowerCase() !== host)
  throw new Error(`No approval for ${host}. The owner must agree first, then set -e APPROVED_HOST=${host}`);

const USERS = Number(__ENV.USERS || 10);
if (!(USERS >= 1 && USERS <= 100)) throw new Error('USERS must be 1 to 100');
const PATHS = (__ENV.PATHS || '/').split(',').map((p) => p.trim());
if (PATHS.some((p) => !/^\/(?!\/)/.test(p))) throw new Error('Every path in PATHS must start with one /');

export const options = {
  maxRedirects: 0, // redirect kisi aur server par load na le jaye
  stages: [
    { duration: '10s', target: 1 },
    { duration: '30s', target: USERS },
    { duration: __ENV.HOLD || '1m', target: USERS },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: [`p(95)<${Number(__ENV.P95 || 1000)}`],
    // Bohot errors: server mushkil mein hai, khud ruk jao
    http_req_failed: [
      `rate<${Number(__ENV.ERRORS || 0.01)}`,
      { threshold: 'rate<0.2', abortOnFail: true, delayAbortEval: '10s' },
    ],
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  const path = PATHS[Math.floor(Math.random() * PATHS.length)];
  const res = http.get(TARGET + path, { tags: { name: path } });
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1 + Math.random() * 2); // asli user ki tarah rukna
}
