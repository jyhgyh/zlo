"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type Props = {
  token: string;
  locale: string;
};

export default function ResetPasswordForm({ token, locale }: Props) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      if (response.status === 429) {
        setError("Too many attempts. Please try again later.");
        return;
      }

      if (response.status >= 500) {
        setError("Password reset is temporarily unavailable. Please try again later.");
        return;
      }

      if (!response.ok) {
        setError("This reset link has expired or is invalid. Please request a new one.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setIsComplete(true);
    } catch {
      setError("Could not reset the password. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <div role="status" className="space-y-5 text-center">
        <p>Your password has been updated successfully.</p>
        <Link href={`/${locale}/login`} className="inline-block rounded-xl border px-6 py-3 hover:bg-gray-100">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label htmlFor="new-password" className="block text-sm font-medium">New password</label>
      <input
        id="new-password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        required
        value={password}
        disabled={isSubmitting}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="At least 8 characters"
        className="w-full rounded-xl border p-3"
      />

      <label htmlFor="confirm-password" className="block text-sm font-medium">Confirm new password</label>
      <input
        id="confirm-password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        required
        value={confirmPassword}
        disabled={isSubmitting}
        onChange={(event) => setConfirmPassword(event.target.value)}
        placeholder="Repeat new password"
        className="w-full rounded-xl border p-3"
      />

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl border px-6 py-3 transition hover:bg-gray-100 disabled:opacity-50"
      >
        {isSubmitting ? "Updating..." : "Set new password"}
      </button>
      <p className="text-center text-sm text-gray-500">
        <Link href={`/${locale}/forgot-password`} className="underline">Request another reset link</Link>
      </p>
    </form>
  );
}
