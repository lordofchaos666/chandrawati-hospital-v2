import assert from 'node:assert/strict';
// Run against a LOCAL OPD started with BOOKING_PROXY_SECRET=$(printf 's%.0s' {1..40}) on :4555:
//   node booking-edge/test-e2e.mjs
const { default: worker } = await import(new URL('./worker.js', import.meta.url));
const SECRET = 's'.repeat(40);
const ORIGIN = 'https://chandrawati-hospital.pages.dev';
const sent = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://api.brevo.com')) { sent.push(JSON.parse(init.body)); return new Response('{}', { status: 201 }); }
  return realFetch(url, init);
};
const env = { OPD_PROXY_SECRET: SECRET, OPD_API_BASE: 'http://127.0.0.1:4555', BREVO_API_KEY: 'k', SENDER_EMAIL: 'appointments@example.org', ALLOWED_ORIGINS: ORIGIN };
const waits = [];
const ctx = { waitUntil: (p) => waits.push(p) };
let ipN = 1;
async function book(body, { origin = ORIGIN, idem = crypto.randomUUID(), ip, path = '/book', raw } = {}) {
  const req = new Request('https://edge.example' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'idempotency-key': idem, 'cf-connecting-ip': ip || `198.51.100.${ipN++}` },
    body: raw ?? JSON.stringify(body),
  });
  const res = await worker.fetch(req, env, ctx);
  await Promise.all(waits.splice(0));
  return { status: res.status, body: await res.json().catch(() => null) };
}
const day = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ok = { department: 'Paediatrics', patientName: 'Aarav <b>Kumar</b>'.replace(/<\/?b>/g, ''), patientPhone: '098765 43210', patientEmail: 'Parent@Example.com', patientAge: '4 yrs', appointmentDate: day(2) };

const results = {};
results.wrongOrigin   = (await book(ok, { origin: 'https://evil.example' })).status;
results.noIdem        = (await book(ok, { idem: 'x' })).status;
results.relayAttempt  = (await book({ ...ok, htmlContent: '<a href=phish>', subject: 'Your bill', toEmail: 'victim@x.com' })).status;
results.badDept       = (await book({ ...ok, department: 'Cardiology' })).status;
results.htmlName      = (await book({ ...ok, patientName: '<script>alert(1)</script>' })).status;
results.badPhone      = (await book({ ...ok, patientPhone: '12345' })).status;
results.pastDate      = (await book({ ...ok, appointmentDate: day(-1) })).status;
results.farDate       = (await book({ ...ok, appointmentDate: day(90) })).status;
results.oversized     = (await book(null, { raw: JSON.stringify({ ...ok, patientName: 'a'.repeat(5000) }) })).status;
results.oldRelayRoute = (await book(ok, { path: '/' })).status;

const idem = crypto.randomUUID();
const first  = await book({ ...ok, patientName: "D'Souza Riya" }, { idem, ip: '203.0.113.50' });
const replay = await book({ ...ok, patientName: "D'Souza Riya" }, { idem, ip: '203.0.113.50' });
results.valid = first.status; results.validToken = first.body?.data?.token_number; results.replay = replay.status;
results.emailsSent = sent.length;
results.emailTo = sent[0]?.to?.[0]?.email;
results.emailNameEscaped = sent[0]?.htmlContent.includes('D&#39;Souza Riya');

let limited = 0;
for (let i = 0; i < 7; i++) { const r = await book({ ...ok, department: 'Vaccination' }, { ip: '203.0.113.99' }); if (r.status === 429) limited++; }
results.rateLimitedOf7 = limited;

let blockLimited = 0;   // a new IPv6 address of the same line every time
for (let i = 0; i < 7; i++) { const r = await book({ ...ok, department: 'Vaccination' }, { ip: `2401:4900:1:2::${i + 1}` }); if (r.status === 429) blockLimited++; }
results.ipv6RateLimitedOf7 = blockLimited;

const downEnv = { ...env, OPD_API_BASE: 'http://127.0.0.1:1' };
const r = await worker.fetch(new Request('https://edge.example/book', { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN, 'idempotency-key': crypto.randomUUID(), 'cf-connecting-ip': '192.0.2.1' }, body: JSON.stringify(ok) }), downEnv, ctx);
results.opdDown = r.status;
console.log(JSON.stringify(results, null, 1));

assert.equal(results.wrongOrigin, 403); assert.equal(results.noIdem, 400); assert.equal(results.relayAttempt, 400);
assert.equal(results.badDept, 400); assert.ok(results.ipv6RateLimitedOf7 >= 2); assert.equal(results.htmlName, 400); assert.equal(results.badPhone, 400);
assert.equal(results.pastDate, 400); assert.equal(results.farDate, 400); assert.equal(results.oversized, 413);
assert.equal(results.oldRelayRoute, 410); assert.equal(results.valid, 200); assert.equal(results.replay, 200);
assert.equal(results.emailsSent, 1); assert.equal(results.emailTo, 'parent@example.com'); assert.ok(results.emailNameEscaped);
assert.equal(results.rateLimitedOf7, 2); assert.equal(results.opdDown, 503);
console.log('ALL EDGE TESTS PASSED');
