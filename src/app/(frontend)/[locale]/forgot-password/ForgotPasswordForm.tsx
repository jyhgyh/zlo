"use client";

import { useState, type FormEvent } from "react";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/users/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      // Do not reveal whether an email address belongs to an account.
      // Payload can respond with a 4xx for an unknown address or a recent request.
      if (response.status === 429) {
        setError("Too many requests. Please try again later.");
        return;
      }

      if (response.status >= 500) {
        throw new Error("Email service temporarily unavailable");
      }

      setIsSent(true);
    } catch {
      setError("We could not process your request. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSent) {
    return (
      <div role="status" className="rounded-xl border p-5 text-center">
        If an account exists for this address, a password reset email will arrive shortly.
        Please check your inbox and spam folder.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label htmlFor="reset-email" className="block text-sm font-medium">
        Email address
      </label>
      <input
        id="reset-email"
        type="email"
        autoComplete="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        maxLength={254}
        required
        disabled={isSubmitting}
        className="w-full rounded-xl border p-3"
      />

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl border px-6 py-3 transition hover:bg-gray-100 disabled:opacity-50"
      >
        {isSubmitting ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}
