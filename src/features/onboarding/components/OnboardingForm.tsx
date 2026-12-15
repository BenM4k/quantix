"use client";

import { OnboardingWizard } from "@/features/onboarding/components/OnboardingWizard";

export function OnboardingForm({
  isAdditionalCompany = false,
  currentYear,
}: {
  isAdditionalCompany?: boolean;
  currentYear: number;
}) {
  return (
    <section className="w-full max-w-2xl rounded-2xl glass-surface-elevated p-6 sm:p-8">
      <OnboardingWizard
        variant="page"
        isAdditionalCompany={isAdditionalCompany}
        currentYear={currentYear}
      />
    </section>
  );
}
