"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type LoginFormProps = { locale: string };

export default function LoginForm({ locale }: LoginFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    setError("");
    setIsLoading(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    try {
      const response = await fetch("/api/users/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (response.status === 429) {
        setError("Too many login attempts. Please try again later.");
        return;
      }
      if (response.status >= 500) {
        setError("Login is temporarily unavailable. Please try again later.");
        return;
      }
      if (!response.ok) {
        setError("Invalid email or password, or the account is temporarily locked.");
        return;
      }

      router.push(`/${locale}/account`);
      router.refresh();
    } catch {
      setError("Could not connect. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div role="alert" className="rounded-xl border p-4 text-red-700">{error}</div>}
      <input type="email" name="email" placeholder="Email" autoComplete="email" maxLength={254} className="w-full rounded-xl border p-3" required disabled={isLoading} />
      <input type="password" name="password" placeholder="Password" autoComplete="current-password" className="w-full rounded-xl border p-3" required disabled={isLoading} />
      <button type="submit" disabled={isLoading} className="w-full rounded-xl border px-6 py-3 transition hover:bg-gray-100 disabled:opacity-50">{isLoading ? "Logging in..." : "Login"}</button>
    </form>
  );
}
