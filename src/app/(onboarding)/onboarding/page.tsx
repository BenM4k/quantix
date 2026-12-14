import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import {
  getDefaultOrganizationIdForUser,
  setSessionActiveOrganization,
} from "@/dal/auth/queries";
import { getSession } from "@/services/better-auth/session";
import OnboardingForm from "@/features/onboarding/components/OnboardingForm";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Onboarding - ERP SaaS",
  description: "Complete your onboarding configuration.",
};

async function AsyncOnboardingGate({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);

  if (!session) {
    redirect("/sign-in");
  }

  const existingOrgId =
    session.session.activeOrganizationId ??
    (await getDefaultOrganizationIdForUser(session.user.id));

  if (existingOrgId && params.new !== "1") {
    if (!session.session.activeOrganizationId) {
      await setSessionActiveOrganization(session.session.id, existingOrgId);
    }
    redirect("/app/dashboard");
  }

  return (
    <OnboardingForm
      isAdditionalCompany={Boolean(existingOrgId) && params.new === "1"}
    />
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-zinc-950 px-4 py-12 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-violet-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-fuchsia-900/10 blur-[120px] pointer-events-none" />

      <Suspense fallback={<Skeleton className="h-96 w-full max-w-lg rounded-3xl" />}>
        <AsyncOnboardingGate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
