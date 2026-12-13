import { Suspense } from "react";
import type { Metadata } from "next";
import SignInForm from "@/features/auth/components/SignInForm";
import { AuthRedirectGuard } from "@/features/auth/components/AuthRedirectGuard";

export const metadata: Metadata = {
  title: "Sign In - ERP SaaS",
  description: "Sign in to your account.",
};

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callback?: string }>;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <AuthRedirectGuard searchParams={searchParams} />
      </Suspense>
      <SignInForm />
    </>
  );
}
