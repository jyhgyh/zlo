"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPayloadClient } from "@/lib/payload";
import { allowAuthRequest } from "@/lib/security/auth-rate-limit";

const LOCALES = new Set(["en", "fr", "ru"]);
const EMAIL_PATTERN = /^[^\s@\x00-\x1f\x7f]+@[^\s@\x00-\x1f\x7f]+\.[^\s@\x00-\x1f\x7f]+$/;

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(locale: string, code: string): never {
  redirect(`/${locale}/register?error=${code}`);
}

export async function registerUser(formData: FormData) {
  const requestedLocale = field(formData, "locale");
  const locale = LOCALES.has(requestedLocale) ? requestedLocale : "en";
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  // Do not trim passwords: whitespace may be intentional.
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");

  // Simple bot trap. The legitimate form keeps this field empty.
  if (field(formData, "website")) redirect(`/${locale}/login?registered=1`);

  if (
    name.length > 100 ||
    email.length > 254 || !EMAIL_PATTERN.test(email) ||
    typeof password !== "string" ||
    typeof confirmPassword !== "string" ||
    password.length < 8 || password.length > 128 ||
    /[\x00-\x1f\x7f]/.test(email + name)
  ) fail(locale, "invalid-fields");

  if (password !== confirmPassword) fail(locale, "password-mismatch");

  let allowed = false;
  try {
    allowed = await allowAuthRequest({
      operation: "register",
      headers: await headers(),
      identifier: email,
    });
  } catch (error) {
    console.error("Registration limiter unavailable:", error);
    fail(locale, "temporarily-unavailable");
  }
  if (!allowed) fail(locale, "rate-limited");

  try {
    const payload = await getPayloadClient();
    await payload.create({
      collection: "users",
      overrideAccess: true,
      // Only accept known fields from the form. Never accept role from user input.
      data: { name, email, password },
    });
  } catch (error) {
    // Do not leak whether the email address exists through technical errors.
    console.error("Registration failed:", error instanceof Error ? error.name : "unknown");
    fail(locale, "create-failed");
  }

  redirect(`/${locale}/login?registered=1`);
}
