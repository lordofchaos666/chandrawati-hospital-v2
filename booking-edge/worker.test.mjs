// Run: node --test booking-edge/worker.test.mjs   (no network: OPD and the mail service are stand-ins)
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { confirmationEmail, printedName, readBody } from './worker.js';

const ORIGIN = 'https://chandrawati-hospital.pages.dev';
const day = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const booking = { department: 'Paediatrics', patientName: 'Dr.A.Kumar', patientPhone: '9876543210', patientEmail: 'p@example.org', appointmentDate: day(2) };

test('names are printed with a space after each dot', () => {
  assert.equal(printedName('Dr.A.  Kumar'), 'Dr. A. Kumar');
  assert.equal(printedName("Baby of Smt. D'Souza-Rao"), "Baby of Smt. D'Souza-Rao");
  assert.equal(printedName('आरव कुमार'), 'आरव कुमार');
  const { html } = confirmationEmail({ ...booking, patientName: 'Asha.Devi' }, { slot: '10:00', token_number: 3 });
  assert.match(html, /<strong>Asha\. Devi<\/strong>/);
});

test('the body is read up to the limit', async () => {
  const req = (chunks) => new Request('https://edge.example/book', { method: 'POST', duplex: 'half',
    body: new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(new TextEncoder().encode(x)); c.close(); } }) });
  assert.equal(await readBody(req(['{"a":', '"आ"}']), 100), '{"a":"आ"}');
  assert.equal(await readBody(req(['x'.repeat(60), 'x'.repeat(60)]), 100), null);
  assert.equal(await readBody(new Request('https://edge.example/book', { method: 'POST' }), 100), '');
});

test('a booking goes to OPD as typed and the email is sent once', async () => {
  const real = globalThis.fetch;
  const opd = [], mail = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.brevo.com')) { mail.push(JSON.parse(init.body)); return new Response('{}', { status: 201 }); }
    opd.push(JSON.parse(init.body));
    return Response.json({ success: true, data: { token_number: 4, slot: '10:15', appointment_date: booking.appointmentDate, department: 'Paediatrics' } }, { status: 201 });
  };
  try {
    const waits = [];
    const send = (body) => worker.fetch(new Request('https://edge.example/book', {
      method: 'POST', body, headers: { 'content-type': 'application/json', origin: ORIGIN, 'idempotency-key': crypto.randomUUID(), 'cf-connecting-ip': '198.51.100.9' },
    }), { OPD_PROXY_SECRET: 's'.repeat(40), OPD_API_BASE: 'http://opd.test', BREVO_API_KEY: 'k', SENDER_EMAIL: 'a@example.org' }, { waitUntil: (p) => waits.push(p) });
    const res = await send(JSON.stringify(booking));
    await Promise.all(waits);
    assert.equal(res.status, 200);
    assert.equal(opd[0].patientName, 'Dr.A.Kumar');
    assert.equal(mail.length, 1);
    assert.equal(mail[0].to[0].name, 'Dr. A. Kumar');
    assert.equal((await send('x'.repeat(50_000))).status, 413);
    assert.equal(opd.length, 1);
  } finally { globalThis.fetch = real; }
});

// Second deep review, 1 Jan 2027: these reached the appointment list before.
async function tryBooking(change, turnstile) {
  const real = globalThis.fetch;
  let reached = 0;
  globalThis.fetch = async (url) => {
    if (String(url).includes('siteverify')) return Response.json(turnstile);
    reached++;
    return Response.json({ success: true, data: { token_number: 1, slot: '10:00', appointment_date: booking.appointmentDate, department: 'Paediatrics' } }, { status: 200 });
  };
  try {
    const res = await worker.fetch(new Request('https://edge.example/book', {
      method: 'POST', body: JSON.stringify({ ...booking, turnstileToken: 't', ...change }),
      headers: { 'content-type': 'application/json', origin: ORIGIN, 'idempotency-key': crypto.randomUUID(), 'cf-connecting-ip': `10.1.1.${++tryBooking.n}` },
    }), { OPD_PROXY_SECRET: 's'.repeat(40), OPD_API_BASE: 'http://opd.test', ...(turnstile && { TURNSTILE_SECRET: 'x' }) }, { waitUntil() {} });
    return [res.status, reached];
  } finally { globalThis.fetch = real; }
}
tryBooking.n = 0;

test('a name that prints as nothing, or as a smear, is refused; real names pass', async () => {
  for (const n of ['\u3164\u3164', '....', '\u0301\u0301', 'A' + '\u0301'.repeat(40)]) assert.deepEqual(await tryBooking({ patientName: n }), [400, 0], JSON.stringify(n));
  for (const n of ['श्रीमती क्षितिज', "D'Souza-Rao", 'محمد', 'José']) assert.deepEqual(await tryBooking({ patientName: n }), [200, 1], n);
});

test('a date that does not exist is refused', async () => {
  const [y, m] = day(20).split('-').map(Number);
  assert.deepEqual(await tryBooking({ appointmentDate: `${m === 12 ? y + 1 : y}-02-30` }), [400, 0]);
  assert.deepEqual(await tryBooking({ appointmentDate: [day(1)] }), [400, 0]);
});

test('a human check solved on another site does not count', async () => {
  assert.deepEqual(await tryBooking({}, { success: true, hostname: 'chandrawati-hospital.pages.dev' }), [200, 1]);
  assert.deepEqual(await tryBooking({}, { success: true, hostname: 'evil.example' }), [403, 0]);
  assert.deepEqual(await tryBooking({}, { success: true }), [403, 0]);
});
