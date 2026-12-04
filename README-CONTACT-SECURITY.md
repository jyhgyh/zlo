# ZLATA — Contact security, phase 1

Based on the `mailing` branch. Replaces three complete existing files and adds one shared server-side helper. The current Gmail SMTP integration and stored messages are preserved.

## What changes

- Payload's public REST/GraphQL `create` access for contact messages is disabled. Only admins may create messages through the Payload API. The website's `sendContactMessage` Server Action uses the trusted Local API with `overrideAccess: true` **after** validation and rate limiting.
- Server-side validation enforces name length 2–100, email length <=254 and basic syntax, subject 3–160, message 10–5000, and rejects control characters.
- Hidden honeypot catches unsophisticated bots.
- Two **atomic PostgreSQL rate limits** are applied: 5 requests/15 minutes per client address, and 3 requests/15 minutes per email. Checks happen before sending any Gmail notification. Temporary hashed counters are not an email history and are cleaned opportunistically after 2 days.
- Rate-limit DB failure fails closed; the form informs the visitor that it is temporarily unavailable rather than sending unlimited emails.

## Install

1. Ensure current changes are committed and make a branch:

   ```bash
   cd ~/zlo
   git switch -c security/contact-forms
   ```

2. Copy this ZIP into `~/zlo` and unzip it:

   ```bash
   unzip -o zlo-form-security-contact.zip
   ```

3. Install PostgreSQL client/types for the rate-limit helper:

   ```bash
   npm install pg@^8
   npm install -D @types/pg@^8
   ```

4. Check and start:

   ```bash
   npx tsc --noEmit
   npm run build
   npm run dev
   ```

The first contact submission creates a separate `zlata_form_rate_limits` table automatically using `DATABASE_URL`; existing Payload collections and data are not altered. The PostgreSQL user needs `CREATE TABLE` permission (it usually already has this for Payload's local development).

## Test

- Send a normal message from `/en/contact`. Confirm it is saved to `ContactMessages` and Gmail receives it.
- Send one message from `/en/shop/<physical-artwork>` and confirm its subject is preserved.
- After 3 messages from the **same email** within 15 minutes (or 5 from the same IP), the next message shows a rate-limit error and does NOT create a contact record or send an email. Use a disposable test address and avoid flooding the real inbox.
- Direct unauthenticated `POST /api/contact-messages` should return forbidden, even with valid-looking fields. Example:

  ```bash
  curl -i -X POST http://localhost:3000/api/contact-messages \
    -H 'Content-Type: application/json' \
    -d '{"name":"Bot","email":"bot@example.test","subject":"Bypass","message":"Trying the direct public API"}'
  ```

  Expected: 403 or another access-denied status; it must not return success or send mail.
- Test the honeypot with browser DevTools by setting `website` to any text: the server returns the ordinary success view, but **no record or email is created**.
- To reset rate limits during local tests only:

  ```bash
  # In psql connected to the TEST database:
  # TRUNCATE TABLE zlata_form_rate_limits;
  ```

## Boundaries and next phase

This is phase 1, **Contact only**. Login, Register, Forgot Password, and Reset Password still use existing Payload auth endpoints, including direct API access; they are not yet rate-limited with this helper. The next phase will add consistent safeguards for those endpoints without breaking cookies, admin login, or password reset.

IP headers can be spoofed when a Next.js server is directly exposed. Production must put it behind a trusted reverse proxy/host provider, apply edge rate limiting, and ideally add Cloudflare Turnstile (server-validated). Honeypots and an IP header alone are not sufficient bot prevention on a public site. Never expose the local development server publicly as a production service.

The Prisma/Drizzle/Payload schema is otherwise unchanged; the small rate-limit table is not a Payload collection. You may remove it later once a managed edge/Redis-based rate limit replaces it.
