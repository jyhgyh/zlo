import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { allowAuthRequest } from "@/lib/security/auth-rate-limit";

const handleInternationalization = createMiddleware({
  locales: ["en", "fr", "ru"],
  defaultLocale: "en",
});

const REST_AUTH_OPERATIONS: Record<string, "login" | "forgot" | "reset"> = {
  "/api/users/login": "login",
  "/api/users/forgot-password": "forgot",
  "/api/users/reset-password": "reset",
};

function getIdentity(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return normalized.length > 0 && normalized.length <= 254 ? normalized : undefined;
}

export default async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const operation = request.method === "POST" ? REST_AUTH_OPERATIONS[path] : undefined;

  if (operation) {
    // Next.js 16 buffers the proxy request body for downstream consumers.
    // Read a clone only so Payload still receives the original request.
    let body: Record<string, unknown> | null = null;
    try {
      const parsed: unknown = await request.clone().json();
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      // Payload remains responsible for rejecting malformed request bodies.
    }

    const identifier = operation === "reset"
      ? getIdentity(body?.token)
      : getIdentity(body?.email);

    try {
      const allowed = await allowAuthRequest({
        operation,
        headers: request.headers,
        identifier,
      });

      if (!allowed) {
        return NextResponse.json(
          { errors: [{ message: "Too many requests. Please try again later." }] },
          { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } },
        );
      }
    } catch (error) {
      console.error(`Auth request limiter unavailable (${operation}):`, error);
      // No unlimited password guesses or reset emails during DB outages.
      return NextResponse.json(
        { errors: [{ message: "Service temporarily unavailable." }] },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.next();
  }

  if (path.startsWith("/api/")) return NextResponse.next();
  return handleInternationalization(request);
}

export const config = {
  matcher: [
    "/api/users/login",
    "/api/users/forgot-password",
    "/api/users/reset-password",
    "/((?!api|admin|graphql|graphql-playground|trpc|_next|_vercel|.*\\..*).*)",
  ],
};
