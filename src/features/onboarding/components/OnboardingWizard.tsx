"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  ONBOARDING_DEFAULT_VALUES,
  ONBOARDING_STEP_FIELDS,
  onboardingSchema,
  type OnboardingInput,
} from "@/lib/validation/onboarding";
import { useOnboarding } from "@/features/onboarding/hooks/use-onboarding";
import {
  ONBOARDING_STEPS,
  type OnboardingStepIndex,
} from "@/features/onboarding/components/company-types";
import { OnboardingStepper } from "@/features/onboarding/components/OnboardingStepper";
import { OnboardingWizardFooter } from "@/features/onboarding/components/OnboardingWizardFooter";
import { StepIdentity } from "@/features/onboarding/components/StepIdentity";
import { StepFinance } from "@/features/onboarding/components/StepFinance";
import { StepOperationsReview } from "@/features/onboarding/components/StepOperationsReview";

export function OnboardingWizard({
  variant = "page",
  isAdditionalCompany = false,
  currentYear,
  onSuccess,
  onCancel,
}: {
  variant?: "page" | "dialog";
  isAdditionalCompany?: boolean;
  currentYear: number;
  onSuccess?: (organizationId: string) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("onboarding");
  const [step, setStep] = React.useState<OnboardingStepIndex>(0);
  const { isPending, serverError, clearServerError, handleOnboarding } =
    useOnboarding({ onSuccess });

  const {
    handleSubmit,
    control,
    trigger,
    formState: { errors },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: ONBOARDING_DEFAULT_VALUES,
    shouldUnregister: false,
  });

  const activeStepMeta = ONBOARDING_STEPS[step];
  const isDialog = variant === "dialog";

  const handleNext = async (event?: React.MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    clearServerError();
    const isStepValid = await trigger([...ONBOARDING_STEP_FIELDS[step]]);
    if (!isStepValid) return;

    if (step === 0) setStep(1);
    else if (step === 1) setStep(2);
  };

  const handleBack = () => {
    clearServerError();
    if (step === 2) setStep(1);
    else if (step === 1) setStep(0);
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (step !== 2) {
      event.preventDefault();
      void handleNext();
      return;
    }
    void handleSubmit((data) => {
      if (step !== 2) return;
      handleOnboarding(data);
    })(event);
  };

  return (
    <div className="space-y-6">
      {!isDialog && isAdditionalCompany && (
        <div>
          <Link
            href="/app/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t("backToDashboard")}
          </Link>
        </div>
      )}

      <div className="space-y-4">
        <OnboardingStepper
          currentStep={step}
          disabled={isPending}
          onStepSelect={(nextStep) => {
            clearServerError();
            setStep(nextStep);
          }}
        />

        {!isDialog && (
          <div className="space-y-1 text-center pt-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {isAdditionalCompany ? t("titleAdditional") : t("titleSetup")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t(`steps.${activeStepMeta.key}.description`)}
            </p>
          </div>
        )}
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/25 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            {serverError}
          </div>
        )}

        {step === 0 && (
          <StepIdentity control={control} errors={errors} disabled={isPending} />
        )}

        {step === 1 && (
          <StepFinance control={control} errors={errors} disabled={isPending} />
        )}

        {step === 2 && (
          <StepOperationsReview
            control={control}
            errors={errors}
            currentYear={currentYear}
            disabled={isPending}
          />
        )}

        <OnboardingWizardFooter
          step={step}
          isPending={isPending}
          isDialog={isDialog}
          onBack={handleBack}
          onNext={handleNext}
          onCancel={onCancel}
        />
      </form>
    </div>
  );
}
