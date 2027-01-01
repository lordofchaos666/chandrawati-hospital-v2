// Chandrawati Hospital — booking edge Worker (security hardening, Dec 2026)
//
// The ONLY server endpoint the public website talks to:
//
//   POST /book   { department, patientName, patientPhone, patientEmail?,
//                  patientAge?, appointmentDate, turnstileToken? }
//                Header: Idempotency-Key: <uuid v4>
//
// What it guarantees:
//   * The OPD HIS is never reached directly by the public. This Worker calls
//     OPD with a shared secret (OPD_PROXY_SECRET); OPD refuses anything else
//     once BOOKING_PROXY_SECRET is set there. Floods land on Cloudflare.
//   * Strict validation (fixed department list, date window, sizes, formats)
//     before anything is forwarded; bodies over 4 KB are refused.
//   * Rate limits per visitor IP at the edge (Cloudflare rate-limit binding
//     BOOKING_LIMITER when configured, plus a per-isolate fallback), and OPD
//     applies its own per-IP / per-phone / hospital-wide limits using the real
//     visitor IP this Worker forwards.
//   * NO email relay. The confirmation email is built here from a fixed
//     template, sent only to the address on a booking OPD has just CREATED
//     (HTTP 201 — a retry gets 200 and no second email), with every field
//     HTML-escaped. Callers cannot choose the subject, body or a recipient.
//   * Optional human check: when TURNSTILE_SECRET is set, a valid Cloudflare
//     Turnstile token is required.
//   * Everything else -> 404; the old open relay route (POST /) -> 410.
//
// Configuration (Cloudflare dashboard → Workers → this worker → Settings):
//   Secrets:   OPD_PROXY_SECRET   (same value as BOOKING_PROXY_SECRET on OPD)
//              BREVO_API_KEY      (the existing Brevo key; BREVO_KEY / API_KEY also read)
//              TURNSTILE_SECRET   (optional)
//   Variables: OPD_API_BASE       https://site--backend--pj7dwlvyl857.code.run
//              ALLOWED_ORIGINS    https://chandrawati-hospital.pages.dev  (comma-separated)
//              SENDER_EMAIL       verified Brevo sender, e.g. appointments@…
//              SENDER_NAME        Chandrawati Hospital
//   Binding (optional, recommended): rate limiting "BOOKING_LIMITER" (5 / 60 s)
//
// Also the hospital's OUTSIDE ALERT (scheduled(), every 5 minutes): emails
// ALERT_EMAILS when a system stops answering or its database is down, and again
// when it is back. Needs a Cron Trigger, the variable ALERT_EMAILS and the KV
// binding WATCH_STATE; without them it does nothing. See README.md.

const DEPARTMENTS = ['General Medicine', 'Gynaecology', 'Paediatrics', 'Vaccination'];
const MAX_BODY_BYTES = 4096;
const MAX_DAYS_AHEAD = 60;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NAME_RE = /^[\p{L}\p{M} .'-]{2,80}$/u;
// Letters that print as nothing (Hangul fillers) and towers of stacked accents:
// a name made of them reaches the appointment list and the email as a blank or a smear.
const ODD_NAME_RE = /[\u115F\u1160\u3164\uFFA0\u034F\u17B4\u17B5\uFE00-\uFE0F]|\p{M}{5,}/u;
const isName = (s) => NAME_RE.test(s) && /\p{L}/u.test(s) && !ODD_NAME_RE.test(s);
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[A-Za-z]{2,24}$/;
const AGE_RE = /^[0-9]{1,3}( ?(y|yr|yrs|years?|m|mo|months?|d|days?))?$/i;

// Rate-limit key: one IPv6 line owns a whole /64 block (billions of addresses)
// and could use a new one for every request, so IPv6 is counted per block.
export function networkKey(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [head, tail = ''] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [], right = tail ? tail.split(':') : [];
  const groups = ip.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return `${groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':')}::/64`;
}

// Fallback limiter (per isolate, best effort) when no binding is configured.
const recent = new Map();
function fallbackLimited(ip, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  const arr = (recent.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length <= limit) arr.push(now);   // a flood may not grow the list
  recent.set(ip, arr);
  if (recent.size > 5000) for (const [k, v] of recent) if (now - v[v.length - 1] >= windowMs) recent.delete(k);
  return arr.length > limit;
}

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || 'https://chandrawati-hospital.pages.dev')
    .split(',').map((s) => s.trim()).filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const h = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
    'Access-Control-Max-Age': '600',
    'Vary': 'Origin',
  };
  if (allowedOrigins(env).includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

function reply(request, env, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(request, env),
    },
  });
}
const fail = (request, env, status, code, message) =>
  reply(request, env, status, { success: false, error: { code, message } });

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function istToday() {
  // YYYY-MM-DD in India (UTC+5:30), independent of the edge location.
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}
function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function validate(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'Invalid request';
  const allowed = new Set(['department', 'patientName', 'patientPhone', 'patientEmail',
    'patientAge', 'appointmentDate', 'turnstileToken']);
  for (const k of Object.keys(b)) if (!allowed.has(k)) return 'Invalid request';
  if (!DEPARTMENTS.includes(b.department)) return 'Please choose a department from the list';
  if (typeof b.patientName !== 'string' || !isName(b.patientName.trim()))
    return 'Please enter the patient name using letters only';
  const digits = String(b.patientPhone ?? '').replace(/\D/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) return 'Please enter a valid 10-digit mobile number';
  if (b.patientEmail != null && b.patientEmail !== '' &&
      (typeof b.patientEmail !== 'string' || !EMAIL_RE.test(b.patientEmail.trim())))
    return 'Please enter a valid email address';
  if (b.patientAge != null && b.patientAge !== '' && !AGE_RE.test(String(b.patientAge).trim()))
    return 'Please enter a valid age';
  const d = String(b.appointmentDate ?? '');
  const today = istToday();
  const real = typeof b.appointmentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
  if (!real || d < today || d > addDays(today, MAX_DAYS_AHEAD))
    return `Please choose a date between today and ${MAX_DAYS_AHEAD} days ahead`;
  return null;
}

export function normalise(b) {
  const digits = String(b.patientPhone).replace(/\D/g, '');
  const ten = digits.slice(-10);
  return {
    department: b.department,
    patientName: b.patientName.trim().replace(/\s+/g, ' '),
    patientPhone: `+91${ten}`,
    patientEmail: b.patientEmail ? String(b.patientEmail).trim().toLowerCase() : null,
    patientAge: b.patientAge ? String(b.patientAge).trim() : null,
    appointmentDate: b.appointmentDate,
  };
}

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== 'string' || !token || token.length > 4096) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form, signal: AbortSignal.timeout(10_000) });
    const j = await r.json();
    // A token solved on another page does not count (Cloudflare reports where it was solved).
    return j.success === true && allowedOrigins(env).some((o) => URL.canParse(o) && new URL(o).hostname === j.hostname);
  } catch { return false; }
}

/** A dot is always followed by a space in a printed name ("Dr. A. Kumar"). */
export const printedName = (s) => String(s ?? '').replace(/\.(?=\S)/g, '. ').replace(/\s+/g, ' ').trim();

export function confirmationEmail(p, data) {
  const row = (k, v, shade) =>
    `<tr${shade ? ' style="background:#f8f7f4;"' : ''}><td style="padding:10px 14px;color:#8a8a95;font-weight:600;text-transform:uppercase;font-size:0.75rem;">${k}</td><td style="padding:10px 14px;color:#1c1c1e;font-weight:600;">${esc(v)}</td></tr>`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e4e2dc;border-radius:10px;overflow:hidden;">
<div style="background:#0f2549;padding:24px 28px;"><h2 style="color:#ffffff;margin:0;font-size:1.4rem;">Chandrawati Hospital</h2>
<p style="color:rgba(255,255,255,0.6);margin:4px 0 0;font-size:0.8rem;text-transform:uppercase;">Appointment Confirmation</p></div>
<div style="padding:28px;"><p style="color:#4a4a52;">Dear <strong>${esc(printedName(p.patientName))}</strong>,</p>
<p style="color:#4a4a52;">Your OPD appointment has been booked. Details below:</p>
<table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:0.9rem;">
${row('Department', p.department, true)}${row('Date', data.appointment_date || p.appointmentDate, false)}
${row('Time Slot', data.slot, true)}${row('Token No.', `#${data.token_number}`, false)}
</table>
<p style="color:#4a4a52;font-size:0.85rem;">Please arrive 10 minutes before your time slot.</p>
<div style="background:#f8f7f4;border-radius:8px;padding:14px 16px;font-size:0.82rem;color:#4a4a52;">GT Road, Barwadda, Dhanbad — 826004<br>+91 77799 70332 | 24/7 Emergency</div>
<p style="color:#8a8a95;font-size:0.75rem;margin-top:18px;">You received this because this email address was entered when booking an appointment on the Chandrawati Hospital website. If that was not you, please ignore this email.</p>
</div></div>`;
  const subject = `Appointment booked — ${p.department} on ${data.appointment_date || p.appointmentDate} | Token #${data.token_number}`;
  return { subject, html };
}

async function sendEmail(env, p, data) {
  const key = env.BREVO_API_KEY || env.BREVO_KEY || env.API_KEY;
  if (!key || !env.SENDER_EMAIL || !p.patientEmail) return;
  const { subject, html } = confirmationEmail(p, data);
  await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env.SENDER_EMAIL, name: env.SENDER_NAME || 'Chandrawati Hospital' },
      to: [{ email: p.patientEmail, name: printedName(p.patientName) }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => {});
}

/** The body as text, or null when it is longer than max. */
export async function readBody(request, max) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  return new TextDecoder().decode(all);
}

async function handleBook(request, env, ctx) {
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const origin = request.headers.get('Origin') || '';
  if (!allowedOrigins(env).includes(origin)) return fail(request, env, 403, 'FORBIDDEN', 'Not allowed');
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json'))
    return fail(request, env, 415, 'BAD_REQUEST', 'Invalid request');

  // Edge rate limit per visitor IP.
  if (env.BOOKING_LIMITER && typeof env.BOOKING_LIMITER.limit === 'function') {
    const { success } = await env.BOOKING_LIMITER.limit({ key: `book:${networkKey(ip)}` });
    if (!success) return fail(request, env, 429, 'BOOKING_RATE_LIMIT', 'Too many booking attempts. Please wait a few minutes and try again.');
  } else if (fallbackLimited(networkKey(ip))) {
    return fail(request, env, 429, 'BOOKING_RATE_LIMIT', 'Too many booking attempts. Please wait a few minutes and try again.');
  }

  const idem = request.headers.get('Idempotency-Key') || '';
  if (!UUID_RE.test(idem)) return fail(request, env, 400, 'BAD_REQUEST', 'Invalid request');

  const len = Number(request.headers.get('Content-Length') || '0');
  if (len > MAX_BODY_BYTES) return fail(request, env, 413, 'BAD_REQUEST', 'Request too large');
  const raw = await readBody(request, MAX_BODY_BYTES);
  if (raw === null) return fail(request, env, 413, 'BAD_REQUEST', 'Request too large');
  let body;
  try { body = JSON.parse(raw); } catch { return fail(request, env, 400, 'BAD_REQUEST', 'Invalid request'); }

  const problem = validate(body);
  if (problem) return fail(request, env, 400, 'VALIDATION_ERROR', problem);
  if (!(await verifyTurnstile(env, body.turnstileToken, ip)))
    return fail(request, env, 403, 'HUMAN_CHECK_FAILED', 'Please complete the security check and try again.');

  if (!env.OPD_PROXY_SECRET || !env.OPD_API_BASE)
    return fail(request, env, 503, 'UNAVAILABLE', 'Online booking is temporarily unavailable. Please call the hospital.');

  const p = normalise(body);
  let res;
  try {
    res = await fetch(`${env.OPD_API_BASE.replace(/\/+$/, '')}/api/v1/online-bookings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'idempotency-key': idem,
        'x-booking-proxy-secret': env.OPD_PROXY_SECRET,
        'x-booking-client-ip': ip,
      },
      body: JSON.stringify(p),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return fail(request, env, 503, 'UNAVAILABLE', 'The hospital system is busy. Please try again in a minute.');
  }

  let out = null;
  try { out = await res.json(); } catch { /* ignore */ }

  if (res.status >= 500) {
    return fail(request, env, 503, 'UNAVAILABLE', 'The hospital system is busy. Please try again in a minute.');
  }
  if (!res.ok || !out || !out.success || !out.data) {
    // Pass through OPD's patient-facing reasons only (full, duplicate, rate limit).
    const code = out && out.error && out.error.code;
    const known = ['DEPARTMENT_FULL', 'DUPLICATE_BOOKING', 'BOOKING_RATE_LIMIT', 'BOOKING_BUSY', 'VALIDATION_ERROR'];
    const message = known.includes(code) && typeof out.error.message === 'string'
      ? out.error.message.slice(0, 200)
      : 'We could not confirm your booking. Please try again or call +91 77799 70332.';
    return fail(request, env, res.status === 429 ? 429 : 400, known.includes(code) ? code : 'BOOKING_FAILED', message);
  }

  const d = out.data;
  const data = {
    token_number: d.token_number,
    slot: d.slot,
    appointment_date: d.appointment_date,
    department: d.department,
  };
  // Email only for a booking OPD just created (201), never for a replay (200).
  if (res.status === 201 && p.patientEmail) ctx.waitUntil(sendEmail(env, p, data));
  return reply(request, env, 200, { success: true, data: { ...data, email_queued: res.status === 201 && !!p.patientEmail } });
}

// ── Outside alert ────────────────────────────────────────────────────────────
// /health/alert answers 503 when the database is down, and runs no query while
// all is well, so checking it does not use up Neon's free hours. Never point
// this at OPD /health/ready or IPD /api/v1/health: those query every time.
// `plain` is used while a server does not have /health/alert yet (404).
const OPD = 'https://site--backend--pj7dwlvyl857.code.run';
const IPD = 'https://p01--ipdhis--vzk42wqcwmbt.code.run/api/v1';
const PHARMACY = 'https://site--chandrawati-pharmacy--pj7dwlvyl857.code.run';
export const TARGETS = [
  { id: 'opd', name: 'OPD system', url: `${OPD}/health/alert`, plain: `${OPD}/health` },
  { id: 'ipd', name: 'IPD system', url: `${IPD}/health/alert`, plain: `${IPD}/version` },
  { id: 'pharmacy', name: 'Pharmacy system', url: `${PHARMACY}/health/alert`, plain: `${PHARMACY}/health` },
  { id: 'opd-web', name: 'OPD screens', url: 'https://frontend-zeta-five-68.vercel.app' },
  { id: 'ipd-web', name: 'IPD screens', url: 'https://chandrawati-ipd-his-next-api.vercel.app' },
  { id: 'pharmacy-web', name: 'Pharmacy screens', url: 'https://chandrawati-pharmacy.vercel.app' },
  { id: 'website', name: 'Public website', url: 'https://chandrawati-hospital.pages.dev' },
];
const FAILS_BEFORE_ALERT = 2;            // two checks in a row, so a restart is not an alarm
const REMIND_MS = 6 * 3600_000;

async function probe(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'cache-control': 'no-cache' } });
    const text = r.ok ? '' : (await r.text()).slice(0, 2000);
    if (r.ok && r.body) await r.body.cancel();
    return { ok: r.ok, status: r.status, why: text.includes('database_down') ? 'its database is down' : `it answers with error ${r.status}` };
  } catch {
    return { ok: false, status: 0, why: 'it does not answer' };
  }
}

async function checkTarget(t) {
  const r = await probe(t.url);
  return r.status === 404 && t.plain ? probe(t.plain) : r;
}

/** One system's next state and the email it needs: 'down' | 'still' | 'up' | null. */
export function step(prev, result, now) {
  const s = prev || { fails: 0 };
  if (result.ok) return { state: { fails: 0 }, mail: s.alertedAt ? 'up' : null };
  const next = { ...s, fails: Math.min(s.fails + 1, FAILS_BEFORE_ALERT), since: s.since || now, why: result.why };
  if (next.fails < FAILS_BEFORE_ALERT) return { state: next, mail: null };
  if (!s.alertedAt) return { state: { ...next, alertedAt: now }, mail: 'down' };
  if (now - s.alertedAt >= REMIND_MS) return { state: { ...next, alertedAt: now }, mail: 'still' };
  return { state: next, mail: null };
}

const istTime = (ms) => new Date(ms).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function alertEmail(events) {
  const down = events.filter((e) => e.mail !== 'up'), up = events.filter((e) => e.mail === 'up');
  const names = (l) => l.map((e) => e.name).join(', ');
  const subject = [
    down.length ? `${down.every((e) => e.mail === 'still') ? 'STILL DOWN' : 'DOWN'}: ${names(down)}` : '',
    up.length ? `Back: ${names(up)}` : '',
  ].filter(Boolean).join(' | ');
  const li = (e) => e.mail === 'up'
    ? `<li><b>${esc(e.name)}</b> is working again (was down since ${esc(istTime(e.since))}).</li>`
    : `<li><b>${esc(e.name)}</b>: ${esc(e.why)}, since about ${esc(istTime(e.since))}.</li>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">
<ul>${events.map(li).join('')}</ul>
${down.length ? '<p><b>Start the paper forms</b> in the downtime folder, and write the start time on the downtime log.</p><p>If the database is down, check the plan and usage at console.neon.tech. If a system does not answer, check the service in Northflank. If the screens are down, check Vercel.</p>' : '<p>Enter the paper records now, following the steps in the downtime folder.</p>'}
<p style="color:#666;font-size:12px">Automatic alert, Chandrawati Clinic. Checked every 5 minutes from outside the hospital.</p></div>`;
  return { subject, html };
}

async function sendAlert(env, events) {
  const key = env.BREVO_API_KEY || env.BREVO_KEY || env.API_KEY;
  const to = String(env.ALERT_EMAILS || '').split(',').map((e) => e.trim()).filter((e) => EMAIL_RE.test(e));
  if (!key || !env.SENDER_EMAIL || !to.length) throw new Error('alert email is not set up');
  const { subject, html } = alertEmail(events);
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env.SENDER_EMAIL, name: 'Chandrawati system alert' },
      to: to.map((email) => ({ email })), subject, htmlContent: html,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`alert email refused (${r.status})`);
}

export async function runWatch(env, now = Date.now()) {
  if (!env.WATCH_STATE || !env.ALERT_EMAILS) return;
  const before = (await env.WATCH_STATE.get('state', 'json')) || {};
  const results = await Promise.all(TARGETS.map(checkTarget));
  const after = {}, events = [];
  TARGETS.forEach((t, i) => {
    const { state, mail } = step(before[t.id], results[i], now);
    after[t.id] = state;
    if (mail) events.push({ name: t.name, mail, why: results[i].why, since: mail === 'up' ? before[t.id].since : state.since });
  });
  // Email first: if it fails, the state is not saved and the next run tries again.
  if (events.length) await sendAlert(env, events);
  if (JSON.stringify(after) !== JSON.stringify(before)) await env.WATCH_STATE.put('state', JSON.stringify(after));
}

export default {
  async scheduled(_event, env) { await runWatch(env); },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    if (url.pathname === '/book' && request.method === 'POST') {
      try { return await handleBook(request, env, ctx); }
      catch { return fail(request, env, 500, 'ERROR', 'Something went wrong. Please call the hospital.'); }
    }
    if (url.pathname === '/' && request.method === 'POST') {
      // The old email relay endpoint is permanently gone.
      return fail(request, env, 410, 'GONE', 'Not available');
    }
    return fail(request, env, 404, 'NOT_FOUND', 'Not found');
  },
};
