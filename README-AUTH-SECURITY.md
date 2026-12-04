# ZLATA: Login / Register / Forgot Password / Reset Password security patch

Based on the latest verified `mailing` source + successfully tested Contact security patch, and includes the `Users.ts` TypeScript correction.

## What changes

- Payload `Users`:
  - `maxLoginAttempts: 5`, `lockTime: 15 minutes` on failed password attempts.
  - `unlock` is admin-only, even for logged-in customers.
  - anonymous REST POST `/api/users` no longer creates accounts; only admin can create directly; registration Server Action creates an explicitly whitelisted user, with rate limiting.
  - `graphQL: false` for `Users`, preventing unthrottled GraphQL auth mutations.
  - Existing password reset token/email behavior stays intact (60-minute validity + one-minute minimum interval).
- Next.js `src/proxy.ts` protects POST REST paths for login, forgot-password and reset-password, including access from outside the site UI (including Payload Admin login).
- PostgreSQL-based rate limiter reuses the existing `zlata_form_rate_limits` table. The shared store is a server-only module also used by Contact.
- Register Server Action validates email, name, password and adds a honeypot, rate limits requests; the form shows meaningful errors.
- Login and password reset forms gracefully handle HTTP 429 and temporary server errors.

## Limits (total per rolling-style fixed window; shared counters among processes)

| Operation | per IP bucket | per email/token bucket | Window |
| --- | ---: | ---: | --- |
| Login | 30 | 10 | 15 min |
| Register | 6 | 2 | 60 min |
| Forgot Password | 12 | 3 | 60 min |
| Reset Password | 15 | 6 | 15 min |

Payload additionally locks an account for 15 minutes after 5 incorrect passwords.
These are fixed-window limits, not sliding windows. Values are intentionally moderate for a small portfolio/shop and can be tuned.

### Important: proxy trust before deployment

Without `TRUST_PROXY_IP_HEADERS=true`, **all visitors share an IP quota**. This secure fallback avoids trusting spoofable `x-forwarded-for` headers, but can cause legitimate users to be limited together if traffic grows.

Only set `TRUST_PROXY_IP_HEADERS=true` after verifying that (1) the application server can ONLY be reached through a reverse proxy you control, and (2) that proxy replaces (not forwards as-is) client-supplied `x-real-ip` and `x-forwarded-for` headers with verified addresses. Before production, add provider/edge rate limits; do NOT enable trust on a public bare Node server. This version does not assert production readiness.

The Contact limiter is also updated to use this trust rule so attackers cannot sidestep limits by spoofing headers.

### Installation

Use existing `security/contact-forms` branch, assuming the previous Contact patch is installed.

```bash
cd ~/zlo
git status --short
unzip -o zlo-auth-security-patch.zip
npx payload generate:types
npx tsc --noEmit
npm run build
npm run dev
```

No new dependencies or database migrations are required. If the dev server is already running, restart after changing proxy.ts.

### Manual tests

1. Correct Login should work for both the site and `/admin`.
2. Wrong password 5x should activate Payload account lock (test on a disposable account, not your only admin account). Correct password during lock should fail until lock expires/unlock admin action.
3. Repeated POST `/api/users/login` (even via curl) should hit HTTP 429 after 30 requests in a 15-minute window. IMPORTANT: this also limits `/admin` login, as intended.
4. Anonymous direct registration POST `/api/users` should return 403; normal `/en/register` should still create a normal user with `role=user` (never admin). Use test emails; 6 registrations per shared-IP window can fill rapidly.
5. Repeated direct POST to `/api/users/forgot-password` should eventually return 429; for unknown emails, the form still shows a generic confirmation. A real user receives Gmail reset link.
6. Reset Password with an expired or invalid token should fail; a valid token should change the password once only. Repeated reset submissions eventually hit 429.
7. Check `GET /api/graphql` or a GraphQL `loginUser` mutation: Users schema/mutations should be unavailable.
8. Re-test Contact, Gmail and protected downloads: they should behave as before.

Example direct create test (never send actual personal credentials in screenshots):

```bash
curl -i -X POST http://localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"email":"attacker@example.com","password":"SafeTestingPassword123!","role":"admin"}'
```

Expected 403, not a created account.

For limits test, **do not use your main admin** as you can lock yourself out for 15 min.

### Caveats

- This patch has been statically checked for code structure but has not been run against the user's live project/dependencies/DB. Local `npx tsc`, Next build, and the tests above remain required.
- It does not fix outstanding `npm audit` issues (as requested).
- Rate-limit entries contain only SHA-256 keyed hashes + counters and expire via the existing opportunistic cleanup; there is no password reset history in Payload Admin.
- Neither CAPTCHA nor email verification is included. Registration with disposable emails remains possible under quotas; turnstile/verification is a future enhancement.
- No Stripe, Shop, Portfolio, email transport, or purchase code is touched.
