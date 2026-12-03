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
     - Text `ALLOWED_ORIGINS` = `https://lordofchaos666.github.io`
     - Text `SENDER_EMAIL` = the verified Brevo sender address
     - Text `SENDER_NAME` = `Chandrawati Hospital`
   - *Settings → Bindings → Add → Rate limiting*: name `BOOKING_LIMITER`,
     5 requests / 60 seconds. (Without it a weaker in-memory limit is used.)
   - Or from a terminal: `cd booking-edge && npx wrangler deploy` (uses
     `wrangler.toml`), then `npx wrangler secret put OPD_PROXY_SECRET`.

3. **Website** — merge the PR that points the site at
   `…workers.dev/book` (GitHub Pages redeploys in ~1 minute). Make one test
   booking.

4. **Lock OPD** — Northflank → OPD `backend` → Environment → add
   `BOOKING_PROXY_SECRET` = the same secret → save → restart. From now on OPD
   refuses public bookings that do not come through this Worker.
   Optionally remove `https://lordofchaos666.github.io` from OPD's
   `ALLOWED_ORIGINS` — the browser no longer calls OPD.

5. **Delete the old bookings worker** `chandrawati-bookings` and its D1
   database (export first if you want the old records).

## Optional: Cloudflare Turnstile (human check)
Create a Turnstile widget for `lordofchaos666.github.io`, set the Worker secret
`TURNSTILE_SECRET`, and put the site key in `TURNSTILE_SITE_KEY` in
`index.html` — both together, or bookings will be refused.

## Test
`node booking-edge/test-e2e.mjs` against a local OPD (see the file header):
18 checks — origin, validation, relay attempts, oversize, rate limit,
one email per booking, OPD down.
