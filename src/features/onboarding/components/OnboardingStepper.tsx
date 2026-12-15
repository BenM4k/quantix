"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  ONBOARDING_STEPS,
  type OnboardingStepIndex,
} from "@/features/onboarding/components/company-types";

export function OnboardingStepper({
  currentStep,
  disabled,
  onStepSelect,
}: {
  currentStep: OnboardingStepIndex;
  disabled?: boolean;
  onStepSelect: (step: OnboardingStepIndex) => void;
}) {
  const t = useTranslations("onboarding");

  return (
    <nav aria-label={t("stepOf", { current: currentStep + 1, total: 3 })}>
      <ol className="grid grid-cols-3 gap-2">
        {ONBOARDING_STEPS.map(({ index, key }) => {
          const isCurrent = index === currentStep;
          const isCompleted = index < currentStep;
          const canNavigateBack = isCompleted && !disabled;

          return (
            <li key={key}>
              <button
                type="button"
                disabled={!canNavigateBack}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => {
                  if (canNavigateBack) onStepSelect(index);
                }}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors",
                  isCurrent &&
                    "border-primary/60 bg-primary/10 text-foreground",
                  isCompleted &&
                    "border-emerald-500/30 bg-emerald-500/5 text-foreground hover:border-primary/40 cursor-pointer",
                  !isCurrent &&
                    !isCompleted &&
                    "border-border/60 bg-background/40 text-muted-foreground cursor-default",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                    isCurrent && "bg-primary text-primary-foreground",
                    isCompleted && "bg-emerald-500 text-white",
                    !isCurrent &&
                      !isCompleted &&
                      "bg-muted text-muted-foreground",
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-3" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="truncate">{t(`steps.${key}.label`)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
