import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/services/better-auth/session";
import { resolveOnboardingGateService } from "@/services/onboarding.service";
import { getCurrentYear } from "@/lib/static-year";
import { OnboardingForm } from "@/features/onboarding/components/OnboardingForm";
import { OnboardingFormSkeleton } from "@/features/onboarding/components/OnboardingFormSkeleton";

export const metadata: Metadata = {
  title: "Setup Workspace | Quantix CD",
  description:
    "Configure your organization identity, fiscal calendar, and operating defaults.",
};

async function AsyncOnboardingGate({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [params, session, currentYear] = await Promise.all([
    searchParams,
    getSession(),
    getCurrentYear(),
  ]);

  if (!session) {
    redirect("/sign-in");
  }

  const gate = await resolveOnboardingGateService(
    {
      id: session.session.id,
      userId: session.user.id,
      activeOrganizationId: session.session.activeOrganizationId,
    },
    params.new === "1",
  );

  if (gate.action === "redirect_dashboard") {
    redirect("/app/dashboard");
  }

  return (
    <OnboardingForm
      isAdditionalCompany={gate.isAdditionalCompany}
      currentYear={currentYear}
    />
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  return (
    <Suspense fallback={<OnboardingFormSkeleton />}>
      <AsyncOnboardingGate searchParams={searchParams} />
    </Suspense>
  );
}
