import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

const tokens = new SharedArray('arena tokens', () => JSON.parse(__ENV.HOKM_TEST_ACCESS_TOKENS || '[]'));
export const options = {
  stages: [{ duration: '1m', target: 20 }, { duration: '3m', target: 100 }, { duration: '1m', target: 0 }],
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<1200'] },
};
export default function () {
  if (!tokens.length) throw new Error('Provide HOKM_TEST_ACCESS_TOKENS as a JSON array of dedicated test JWTs.');
  const token = tokens[(__VU - 1) % tokens.length];
  const base = __ENV.SUPABASE_URL;
  const key = __ENV.SUPABASE_ANON_KEY;
  const res = http.post(`${base}/rest/v1/rpc/hokm_list_rooms`, '{}', {
    headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  check(res, { 'Hokm room list returns 200': r => r.status === 200 });
  sleep(1);
}
