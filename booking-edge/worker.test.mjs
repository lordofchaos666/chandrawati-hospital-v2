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
