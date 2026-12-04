import Container from "@/components/layout/Container";
import Link from "next/link";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata = {
  title: "Reset Password | Zlata Art",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function ResetPasswordPage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const token = typeof query.token === "string" && query.token.length <= 2048
    ? query.token
    : "";

  return (
    <Container>
      <section className="mx-auto max-w-md py-20">
        <h1 className="mb-8 text-center text-4xl font-bold">Reset Password</h1>

        {token ? (
          <ResetPasswordForm token={token} locale={locale} />
        ) : (
          <div className="space-y-5 text-center">
            <p className="text-red-700">The reset link is missing or invalid.</p>
            <Link href={`/${locale}/forgot-password`} className="text-gray-600 underline">
              Request a new link
            </Link>
          </div>
        )}
      </section>
    </Container>
  );
}
