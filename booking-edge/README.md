# booking-edge — the website's only server endpoint

Patient website → **this Cloudflare Worker** → OPD HIS (Northflank).

Replaces the old `chandrawati-email` relay, which accepted any recipient,
subject and HTML from the browser (an open relay in the hospital's name), and
keeps the public away from OPD itself. See the header of `worker.js` for what it
guarantees. It deploys **over** the existing `chandrawati-email` worker, so the
Brevo key already stored there is reused and the old relay disappears at once.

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

3. **Website** — merge the PR that points the site at
   `…workers.dev/book` (Cloudflare Pages project `chandrawati-hospital`
   redeploys `main` in ~1 minute). Make one test booking on
   https://chandrawati-hospital.pages.dev.

4. **Lock OPD** — Northflank → OPD `backend` → Environment → add
   `BOOKING_PROXY_SECRET` = the same secret → save → restart. From now on OPD
   refuses public bookings that do not come through this Worker.
   Optionally remove the old `https://lordofchaos666.github.io` entry (that
   site no longer exists) from OPD's `ALLOWED_ORIGINS` — the browser no
   longer calls OPD.

5. **Delete the old bookings worker** `chandrawati-bookings` and its D1
   database (export first if you want the old records).

## Outside alert (email when a hospital system goes down)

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
minutes while staff are using it, up to about an hour when nobody is. Database
detection needs the servers to have `/health/alert`; until then only a server
that stops answering is caught.

**What it does not catch:** the hospital's own internet or power, a slow system,
a wrong result on a screen, one system not reaching another (the GitHub
*Sync health* check covers that), or an outage at Cloudflare or Brevo.

Test: `node --test booking-edge/watch.test.mjs`

## Optional: Cloudflare Turnstile (human check)
Create a Turnstile widget for `chandrawati-hospital.pages.dev`, set the Worker secret
`TURNSTILE_SECRET`, and put the site key in `TURNSTILE_SITE_KEY` in
`js/site.js` — both together, or bookings will be refused.

## Test
`node booking-edge/test-e2e.mjs` against a local OPD (see the file header):
19 checks — origin, validation, relay attempts, oversize, rate limit (IPv6 too),
one email per booking, OPD down.
