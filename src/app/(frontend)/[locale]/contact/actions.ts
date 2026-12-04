"use server";

import { redirect } from "next/navigation";
import { getPayloadClient } from "@/lib/payload";
import { allowContactSubmission } from "@/lib/security/contact-rate-limit";

const VALID_LOCALES = new Set(["en", "fr", "ru"]);
const EMAIL_PATTERN = /^[^\s@\x00-\x1f\x7f]+@[^\s@\x00-\x1f\x7f]+\.[^\s@\x00-\x1f\x7f]+$/;

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function contactURL(locale: string, error?: string) {
  const path = `/${locale}/contact`;
  return error ? `${path}?error=${encodeURIComponent(error)}` : `${path}?sent=1`;
}

export async function sendContactMessage(formData: FormData) {
  const rawLocale = field(formData, "locale");
  const locale = VALID_LOCALES.has(rawLocale) ? rawLocale : "en";

  // Honeypot: legitimate visitors never interact with this field.
  // Return a normal success screen so simple bots do not retry immediately.
  if (field(formData, "website")) redirect(contactURL(locale));

  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const subject = field(formData, "subject");
  const message = field(formData, "message");

  if (
    name.length < 2 || name.length > 100 ||
    email.length > 254 || !EMAIL_PATTERN.test(email) ||
    subject.length < 3 || subject.length > 160 ||
    message.length < 10 || message.length > 5000 ||
    /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(name + subject + message)
  ) {
    redirect(contactURL(locale, "invalid-fields"));
  }

  let allowed = false;
  try {
    allowed = await allowContactSubmission(email);
  } catch (error) {
    console.error("Contact rate limit unavailable:", error);
    // Fail closed rather than sending unlimited emails when DB is unavailable.
    redirect(contactURL(locale, "temporarily-unavailable"));
  }

  if (!allowed) redirect(contactURL(locale, "rate-limited"));

  try {
    const payload = await getPayloadClient();
    await payload.create({
      collection: "contact-messages",
      overrideAccess: true,
      data: { name, email, subject, message, status: "new" },
    });
  } catch (error) {
    console.error("Failed to save contact message:", error);
    redirect(contactURL(locale, "temporarily-unavailable"));
  }

  redirect(contactURL(locale));
}
