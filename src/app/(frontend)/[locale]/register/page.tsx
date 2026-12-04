import Container from "@/components/layout/Container";
import Link from "next/link";
import { registerUser } from "./actions";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
};

function getErrorMessage(error?: string) {
  switch (error) {
    case "missing-fields":
    case "invalid-fields":
      return "Please use a valid email address and a password of 8–128 characters.";
    case "password-mismatch":
      return "Passwords do not match.";
    case "rate-limited":
      return "Too many registration attempts. Please try again later.";
    case "temporarily-unavailable":
      return "Registration is temporarily unavailable. Please try again later.";
    case "create-failed":
      return "Could not create account. This email may already be used.";
    default:
      return "";
  }
}

export default async function RegisterPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const errorMessage = getErrorMessage(query.error);

  return (
    <Container>
      <section className="mx-auto max-w-md py-20">
        <h1 className="mb-8 text-center text-4xl font-bold">Register</h1>
        {errorMessage && <div role="alert" className="mb-6 rounded-xl border p-4 text-red-700">{errorMessage}</div>}
        <form action={registerUser} className="space-y-4">
          <input type="hidden" name="locale" value={locale} />
          <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor="register-website">Website</label>
            <input id="register-website" type="text" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <input type="text" name="name" placeholder="Name" maxLength={100} autoComplete="name" className="w-full rounded-xl border p-3" />
          <input type="email" name="email" placeholder="Email" maxLength={254} autoComplete="email" className="w-full rounded-xl border p-3" required />
          <input type="password" name="password" placeholder="Password (at least 8 characters)" minLength={8} maxLength={128} autoComplete="new-password" className="w-full rounded-xl border p-3" required />
          <input type="password" name="confirmPassword" placeholder="Confirm Password" minLength={8} maxLength={128} autoComplete="new-password" className="w-full rounded-xl border p-3" required />
          <button type="submit" className="w-full rounded-xl border px-6 py-3 transition hover:bg-gray-100">Create Account</button>
        </form>
        <div className="mt-6 text-center">
          <Link href={`/${locale}/login`} className="text-gray-500 hover:underline">Already have an account?</Link>
        </div>
      </section>
    </Container>
  );
}
