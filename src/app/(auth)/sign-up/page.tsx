import { Suspense } from "react";
import type { Metadata } from "next";
import SignUpForm from "@/features/auth/components/SignUpForm";
import { AuthRedirectGuard } from "@/features/auth/components/AuthRedirectGuard";

export const metadata: Metadata = {
  title: "Sign Up - ERP SaaS",
  description: "Create your tenant account and get started.",
};

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ callback?: string }>;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <AuthRedirectGuard searchParams={searchParams} />
      </Suspense>
      <SignUpForm />
    </>
  );
}
