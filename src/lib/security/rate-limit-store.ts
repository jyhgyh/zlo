import { createHash } from "node:crypto";
import { Pool } from "pg";

// A single connection pool per Node.js process, including Next.js development reloads.
const state = globalThis as typeof globalThis & {
  __zlataRateLimitPool?: Pool;
  __zlataRateLimitReady?: Promise<void>;
  __zlataRateLimitCalls?: number;
};

function getPool(): Pool {
  if (!state.__zlataRateLimitPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is missing");
    state.__zlataRateLimitPool = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return state.__zlataRateLimitPool;
}

async function ensureSchema() {
  if (!state.__zlataRateLimitReady) {
    state.__zlataRateLimitReady = getPool()
      .query(`
        CREATE TABLE IF NOT EXISTS zlata_form_rate_limits (
          key_hash CHAR(64) PRIMARY KEY,
          window_start TIMESTAMPTZ NOT NULL,
          attempts INTEGER NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(async () => {
        await getPool().query(`
          CREATE INDEX IF NOT EXISTS zlata_form_rate_limits_updated_idx
          ON zlata_form_rate_limits (updated_at)
        `);
      })
      .catch((error: unknown) => {
        // Retry on a subsequent request after a temporary database outage.
        state.__zlataRateLimitReady = undefined;
        throw error;
      });
  }
  await state.__zlataRateLimitReady;
}

function keyHash(key: string) {
  return createHash("sha256")
    .update(process.env.PAYLOAD_SECRET || "zlata-dev")
    .update(":")
    .update(key)
    .digest("hex");
}

/**
 * Only trust forwarded headers when an authenticated reverse proxy replaces
 * spoofable client-supplied values and blocks direct access to the app.
 */
export function clientAddressFromHeaders(h: Headers): string {
  // Forwarded headers may be spoofed when a visitor can contact the Next.js
  // server directly. Only trust them if a reverse proxy strips incoming
  // forwarded headers, sets its own values, and blocks direct access.
  if (process.env.TRUST_PROXY_IP_HEADERS !== "true") return "shared";

  const realIP = h.get("x-real-ip");
  const forwardedIP = h.get("x-forwarded-for")?.split(",")[0];
  const candidate = (realIP || forwardedIP || "shared").trim();
  // Only accept plausible IPv4 or IPv6 addresses. Don't use arbitrary text
  // or user-supplied values as rate limit bucket identifiers.
  if (!/^[a-fA-F0-9:.]{2,45}$/.test(candidate)) return "shared";
  return candidate;
}

export async function consumeRateLimit(
  key: string,
  maximum: number,
  windowMs: number,
): Promise<boolean> {
  await ensureSchema();

  // Atomic INSERT/UPSERT: concurrent requests cannot both pass by reading
  // and updating the same counter separately.
  const result = await getPool().query<{ attempts: number }>(
    `
      INSERT INTO zlata_form_rate_limits (key_hash, window_start, attempts, updated_at)
      VALUES ($1, NOW(), 1, NOW())
      ON CONFLICT (key_hash) DO UPDATE SET
        attempts = CASE
          WHEN zlata_form_rate_limits.window_start <= NOW() - ($2::int * INTERVAL '1 millisecond')
            THEN 1
          ELSE zlata_form_rate_limits.attempts + 1
        END,
        window_start = CASE
          WHEN zlata_form_rate_limits.window_start <= NOW() - ($2::int * INTERVAL '1 millisecond')
            THEN NOW()
          ELSE zlata_form_rate_limits.window_start
        END,
        updated_at = NOW()
      RETURNING attempts
    `,
    [keyHash(key), windowMs],
  );

  // Opportunistic cleanup. No visitor history is retained; only hashed,
  // expiring technical counters are stored.
  state.__zlataRateLimitCalls = (state.__zlataRateLimitCalls ?? 0) + 1;
  if (state.__zlataRateLimitCalls % 50 === 0) {
    await getPool().query(
      "DELETE FROM zlata_form_rate_limits WHERE updated_at < NOW() - INTERVAL '2 days'",
    );
  }

  return (result.rows[0]?.attempts ?? maximum + 1) <= maximum;
}

