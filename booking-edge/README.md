# booking-edge — the website's only server endpoint

Patient website → **this Cloudflare Worker** → OPD HIS (Northflank).

Replaces the old `chandrawati-email` relay, which accepted any recipient,
subject and HTML from the browser (an open relay in the hospital's name), and
keeps the public away from OPD itself. See the header of `worker.js` for what it
guarantees. It deploys **over** the existing `chandrawati-email` worker, so the
Brevo key already stored there is reused and the old relay disappears at once.

## Where it stands (25 Dec 2026)

Live at `https://chandrawati-email.drritikchandra.workers.dev/book`. The roll-out
below is done; it is kept for setting the Worker up again.

- The website posts bookings here, and the human check (Turnstile) is on.
- The outage email alert is on, checking every 5 minutes.
- Merging to `main` publishes the website only. **It does not deploy this Worker**:
  after a change to `worker.js`, paste it in the Cloudflare dashboard (step 2).

## Roll-out (in this order — nothing breaks in between)

1. **Generate one shared secret** (Mac Terminal): `openssl rand -hex 32`
   Keep it in your password manager. It is used in steps 2 and 4.

2. **Deploy the Worker** — Cloudflare dashboard → Workers & Pages →
   `chandrawati-email`:
   - *Edit code* → replace everything with `worker.js` → **Deploy**.
   - *Settings → Variables and Secrets*:
     - Secret `OPD_PROXY_SECRET` = the secret from step 1
     - Secret `BREVO_API_KEY` — only if the existing key has a different name
       (the Worker also reads `BREVO_KEY` and `API_KEY`)
     - Text `OPD_API_BASE` = `https://site--backend--pj7dwlvyl857.code.run`
     - Text `ALLOWED_ORIGINS` = `https://chandrawati-hospital.pages.dev`
       (comma-separate if the site gets another address, e.g. its own domain)
     - Text `SENDER_EMAIL` = the verified Brevo sender address
     - Text `SENDER_NAME` = `Chandrawati Hospital`
   - *Settings → Bindings → Add → Rate limiting*: name `BOOKING_LIMITER`,
     5 requests / 60 seconds. (Without it a weaker in-memory limit is used.)
   - Or from a terminal: `cd booking-edge && npx wrangler deploy` (uses
     `wrangler.toml`), then `npx wrangler secret put OPD_PROXY_SECRET`.
     **First add the KV namespace to `wrangler.toml`** (the lines are there,
     commented out): a terminal deploy without it removes the `WATCH_STATE` binding, and the outage alert stops.

3. **Website** — merge the PR that points the site at
   `…workers.dev/book` (Cloudflare Pages project `chandrawati-hospital`
   redeploys `main` in ~1 minute). Make one test booking on
   https://chandrawati-hospital.pages.dev.

4. **Lock OPD** — Northflank → OPD `backend` → Environment → add
   `BOOKING_PROXY_SECRET` = the same secret → save → restart. From now on OPD
   refuses public bookings that do not come through this Worker.
   Optionally remove the old `https://lordofchaos666.github.io` entry (that
   site no longer exists) from OPD's `ALLOWED_ORIGINS`: the website's visitors
   never call OPD directly.

5. **Delete the old bookings worker** `chandrawati-bookings` and its D1
   database (export first if you want the old records).

## Outside alert (email when a hospital system goes down): ON since 25 Dec 2026

The same Worker checks OPD, IPD, pharmacy, their screens and the public website
every 5 minutes and emails you after two failed checks in a row (5 to 10
minutes), every 6 hours while it lasts, and when it is back. Free, no new
account. Set up once, Cloudflare dashboard → Workers & Pages →
`chandrawati-email`:

1. *Edit code* → replace everything with `worker.js` → **Deploy**.
2. *Storage & Databases → KV* → create a namespace `chandrawati-watch`. Back in
   the Worker: *Settings → Bindings → Add → KV namespace*, name `WATCH_STATE`,
   choose `chandrawati-watch`.
3. *Settings → Variables and Secrets* → Text `ALERT_EMAILS` = the addresses to
   alert, separated by commas. Add a second person.
4. *Settings → Triggers → Add → Cron Trigger* → `*/5 * * * *`.

If a system is down when you finish, the first email comes within 10 minutes.
Check that it is not in spam, and mark the sender as important on your phone.

**What it catches:** a server or website that is down, and a database that is
down (including a used-up Neon allowance) once the server has noticed: within
minutes while staff are using it, up to about an hour when nobody is. All three
servers answer `/health/alert`, which this relies on.

A test "Back" email arrived on 25 Dec 2026. A real "DOWN" email has only been seen
in the simulated tests so far.

**What it does not catch:** the hospital's own internet or power, a slow system,
a wrong result on a screen, one system not reaching another (the GitHub
*Sync health* check covers that), or an outage at Cloudflare or Brevo.

Test: `node --test booking-edge/watch.test.mjs`

## Cloudflare Turnstile (human check): ON since 25 Dec 2026
Widget `chandrawati-booking`, mode Managed, for `chandrawati-hospital.pages.dev`.
Its secret is the Worker secret `TURNSTILE_SECRET`; its site key is
`TURNSTILE_SITE_KEY` in `js/site.js`. **Both must be set, or neither**: with the
secret alone, every booking is refused.

The Worker also checks where the check was solved: only a hostname in
`ALLOWED_ORIGINS` counts.

If the site gets another address, add it to the widget's hostnames and to
`ALLOWED_ORIGINS`.

## Test
`node --test booking-edge/worker.test.mjs` (no network needed), and
`node booking-edge/test-e2e.mjs` against a local OPD (see the file header):
19 checks — origin, validation, relay attempts, oversize, rate limit (IPv6 too),
one email per booking, OPD down.

## Changes of 2 Jan 2027 (second deep security review)
Worker (live only after the owner pastes `worker.js`):
- Names that print as nothing (Hangul fillers, only dots) or as a smear of stacked accents are refused; so are dates that do not exist (30 February).
- A human check solved on another website does not count.
- Calls to Cloudflare and to the mail service give up after 10 and 20 seconds.

Website (live when merged):
- The design tool's hidden "Tweaks" panel is gone. Any page holding a window of our site could open it by a message.
- `_redirects`: this folder and the repository's own files are no longer served. Cloudflare Pages does not read `.assetsignore`.
- The WhatsApp link opens without a handle on our page.
