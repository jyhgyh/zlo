import { headers } from "next/headers";
import { clientAddressFromHeaders, consumeRateLimit } from "@/lib/security/rate-limit-store";

/** Controls both Contact and artwork inquiry forms. */
export async function allowContactSubmission(email: string): Promise<boolean> {
  const ip = clientAddressFromHeaders(await headers());
  const windowMs = 15 * 60_000;

  const withinIpLimit = await consumeRateLimit(`contact:ip:${ip}`, 5, windowMs);
  if (!withinIpLimit) return false;

  return consumeRateLimit(`contact:email:${email.toLowerCase()}`, 3, windowMs);
}
