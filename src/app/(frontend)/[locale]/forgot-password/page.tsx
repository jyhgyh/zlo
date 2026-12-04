import Container from "@/components/layout/Container";
import Link from "next/link";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata = {
  title: "Forgot Password | Zlata Art",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ForgotPasswordPage({ params }: Props) {
  const { locale } = await params;

  return (
    <Container>
      <section className="mx-auto max-w-md py-20">
        <h1 className="mb-4 text-center text-4xl font-bold">Forgot Password</h1>
        <p className="mb-8 text-center text-gray-600">
          Enter your email address and we will send you a link to reset your password.
        </p>

        <ForgotPasswordForm />

        <div className="mt-6 text-center">
          <Link href={`/${locale}/login`} className="text-gray-500 hover:underline">
            Back to Login
          </Link>
        </div>
      </section>
    </Container>
  );
}
