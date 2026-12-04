import { clientAddressFromHeaders, consumeRateLimit } from "@/lib/security/rate-limit-store";

/**
 * Server-side, shared PostgreSQL limits for the Payload REST auth operations
 * and the first-party registration Server Action.
 *
 * Every key is SHA256-hashed by consumeRateLimit; no emails, tokens, or IPs
 * are stored in the rate-limit table as plaintext.
 */
type Operation = "login" | "register" | "forgot" | "reset";

const rules: Record<Operation, {
  windowMs: number;
  ipMax: number;
  identifierMax: number;
}> = {
  // Both valid and invalid login requests count. Payload also performs
  // account-level lockout after 5 wrong passwords.
  login: { windowMs: 15 * 60_000, ipMax: 30, identifierMax: 10 },
  register: { windowMs: 60 * 60_000, ipMax: 6, identifierMax: 2 },
  forgot: { windowMs: 60 * 60_000, ipMax: 12, identifierMax: 3 },
  reset: { windowMs: 15 * 60_000, ipMax: 15, identifierMax: 6 },
};

export async function allowAuthRequest(args: {
  operation: Operation;
  headers: Headers;
  identifier?: string;
}): Promise<boolean> {
  const { operation, headers, identifier } = args;
  const { windowMs, ipMax, identifierMax } = rules[operation];
  const clientAddress = clientAddressFromHeaders(headers);

  // Aggregate per request origin. When there is no verified reverse proxy,
  // all clients share a conservative bucket rather than trusting spoofable
  // x-forwarded-for headers. Set up a trusted proxy before a public launch.
  if (!await consumeRateLimit(`auth:${operation}:ip:${clientAddress}`, ipMax, windowMs)) {
    return false;
  }

  const cleanIdentifier = identifier?.trim().toLowerCase();
  if (!cleanIdentifier || cleanIdentifier.length > 254) return true;

  return consumeRateLimit(
    `auth:${operation}:identifier:${cleanIdentifier}`,
    identifierMax,
    windowMs,
  );
}
