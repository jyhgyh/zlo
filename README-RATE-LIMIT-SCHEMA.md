# ZLATA — Keep the rate-limit table during Payload dev schema push

## Why this patch is necessary

The shared rate limiter (`src/lib/security/rate-limit-store.ts`) creates a PostgreSQL
`zlata_form_rate_limits` table outside Payload collections. Payload 3's dev
Drizzle schema push otherwise sees it as unmanaged and proposes to delete it.
Do not approve any destructive database prompt.

This patch changes **only** `src/payload.config.ts` by adding the table to the
PostgreSQL adapter's `beforeSchemaInit` hook. The definition exactly mirrors
existing CREATE TABLE and CREATE INDEX statements in the limiter:

- key_hash CHAR(64) PRIMARY KEY
- window_start TIMESTAMPTZ NOT NULL
- attempts INTEGER NOT NULL
- updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
- index zlata_form_rate_limits_updated_idx on updated_at

No new dependencies, no new Payload collections, no modifications to Gmail,
Stripe, products, or API security.

## Install

1. If your terminal is asking `Accept warnings and push schema to database?`,
   answer **N**, then stop the dev server with Ctrl+C.
2. In your project's root `~/zlo`, unpack this archive (overwrites only `src/payload.config.ts`).
3. Run:

```bash
npx payload generate:types
npx tsc --noEmit
npm run build
npm run dev
```

4. The table deletion warning should be gone. If Payload shows **any**
   data-loss warning, answer N and copy the exact warning before proceeding.
5. Retest `/en/contact` and login. The prior 429 for `/ru/contact?error=rate-limited`
   may persist until the rate-limit window elapses; that does not mean this fix
   failed. Nothing here resets the counters.

## Operational note

During development Payload uses Drizzle `push` by default. In production,
manage schema changes through versioned migrations, not automatic push.

Official docs: https://payloadcms.com/docs/database/postgres#drizzle-schema-hooks
