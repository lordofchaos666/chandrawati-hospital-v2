import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { runWatch, TARGETS } from './worker.js';

const MIN = 60_000, T0 = Date.UTC(2026, 11, 23, 4, 0);
function setup(respond) {
  const mails = [], store = new Map(), seen = [];
  let writes = 0, mailOk = true;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.brevo.com')) {
      if (!mailOk) return new Response('{}', { status: 500 });
      mails.push(JSON.parse(init.body)); return new Response('{}', { status: 201 });
    }
    seen.push(String(url));
    return respond(String(url));
  };
  const env = {
    BREVO_API_KEY: 'k', SENDER_EMAIL: 'alerts@example.org', ALERT_EMAILS: 'doctor@example.org, manager@example.org',
    WATCH_STATE: { get: async (k) => JSON.parse(store.get(k) || 'null'), put: async (k, v) => { writes++; store.set(k, v); } },
  };
  return { env, mails, seen, writes: () => writes, setMail: (v) => { mailOk = v; } };
}
const ok = () => new Response('ok');

test('all well: no email, state written once, never the addresses that wake the database', async () => {
  const s = setup(ok);
  for (let i = 0; i < 20; i++) await runWatch(s.env, T0 + i * 5 * MIN);
  assert.equal(s.mails.length, 0);
  assert.equal(s.writes(), 1);
  assert.ok(!s.seen.some((u) => u.endsWith('/health/ready') || u.endsWith('/api/v1/health')));
});

test('database down: email after the second failure, reminder at 6 h, then recovery', async () => {
  let down = true;
  const s = setup((u) => (down && u.includes('ipdhis') ? new Response('{"status":"database_down"}', { status: 503 }) : ok()));
  await runWatch(s.env, T0);
  assert.equal(s.mails.length, 0);
  await runWatch(s.env, T0 + 5 * MIN);
  assert.equal(s.mails.length, 1);
  assert.equal(s.mails[0].subject, 'DOWN: IPD system');
  assert.match(s.mails[0].htmlContent, /its database is down/);
  assert.match(s.mails[0].htmlContent, /9:30/);           // 04:00 UTC in India
  assert.equal(s.mails[0].to.length, 2);
  for (let m = 10; m < 365; m += 5) await runWatch(s.env, T0 + m * MIN);
  assert.equal(s.mails.length, 1);
  await runWatch(s.env, T0 + 365 * MIN);
  assert.equal(s.mails[1].subject, 'STILL DOWN: IPD system');
  down = false;
  await runWatch(s.env, T0 + 370 * MIN);
  assert.equal(s.mails[2].subject, 'Back: IPD system');
  await runWatch(s.env, T0 + 375 * MIN);
  assert.equal(s.mails.length, 3);
});

test('one missed check is not an alert', async () => {
  let n = 0;
  const s = setup((u) => (u.includes('pharmacy.vercel') && n === 0 ? new Response('', { status: 502 }) : ok()));
  await runWatch(s.env, T0); n = 1; await runWatch(s.env, T0 + 5 * MIN);
  assert.equal(s.mails.length, 0);
});

test('server without /health/alert yet: falls back to the plain address', async () => {
  const s = setup((u) => (u.endsWith('/health/alert') ? new Response('', { status: 404 }) : ok()));
  await runWatch(s.env, T0); await runWatch(s.env, T0 + 5 * MIN);
  assert.equal(s.mails.length, 0);
});

test('no answer at all, and a failed email is tried again', async () => {
  const s = setup((u) => { if (u.includes('site--backend')) throw new Error('timeout'); return ok(); });
  s.setMail(false);
  await runWatch(s.env, T0);
  await assert.rejects(runWatch(s.env, T0 + 5 * MIN));
  s.setMail(true);
  await runWatch(s.env, T0 + 10 * MIN);
  assert.equal(s.mails[0].subject, 'DOWN: OPD system');
  assert.match(s.mails[0].htmlContent, /does not answer/);
});

test('not set up: does nothing; bookings route is unchanged', async () => {
  const s = setup(ok);
  await worker.scheduled({}, { BREVO_API_KEY: 'k' });
  assert.equal(s.seen.length, 0);
  const r = await worker.fetch(new Request('https://edge.example/', { method: 'POST' }), {}, {});
  assert.equal(r.status, 410);
  assert.equal(TARGETS.length, 7);
});
