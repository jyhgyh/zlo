# ZLATA: TypeScript fix for zlata_form_rate_limits

## Why

Payload 3.94.2 may install separate drizzle-orm instances under `@payloadcms/db-postgres` and `@payloadcms/drizzle`, especially after adding `@types/pg`. They expose otherwise similar but nominally incompatible TypeScript PgTable / SQL types. The custom table already works at runtime and the database startup showed no drop-table prompt.

This patch keeps the current `beforeSchemaInit` schema and inserts a narrow type assertion on the custom pgTable object:

```ts
) as unknown as (typeof schema.tables)[string],
```

This is strictly a compile-time type assertion. It changes no SQL, schemas, indexes, counters, Payload collections, authentication or Gmail logic. It is a workaround for the duplicate Drizzle types, not a dependency-tree deduplication.

## Install

1. Stop `npm run dev` with Ctrl+C.
2. Unzip the patch into `~/zlo` (replaces only `src/payload.config.ts` plus this README).
3. Run **separately or with `&&`**:

```bash
npx payload generate:types && npx tsc --noEmit && npm run build
npm run dev
```

Never accept a database data-loss warning; press N if one appears. When the build succeeds, retest Contact and auth.

Research: https://github.com/payloadcms/payload/issues/17916
