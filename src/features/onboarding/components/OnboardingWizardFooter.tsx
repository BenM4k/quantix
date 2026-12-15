"use client";

import type * as React from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { OnboardingStepIndex } from "@/features/onboarding/components/company-types";

export function OnboardingWizardFooter({
  step,
  isPending,
  isDialog,
  onBack,
  onNext,
  onCancel,
}: {
  step: OnboardingStepIndex;
  isPending: boolean;
  isDialog: boolean;
  onBack: () => void;
  onNext: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("onboarding");
  const tCommon = useTranslations("common");

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-5">
      {step > 0 ? (
        <Button
          key="onboarding-back"
          type="button"
          variant="outline"
          size="lg"
          disabled={isPending}
          onClick={onBack}
        >
          <ArrowLeft className="size-4 mr-1.5" aria-hidden="true" />
          {t("actions.back")}
        </Button>
      ) : isDialog && onCancel ? (
        <Button
          key="onboarding-cancel"
          type="button"
          variant="outline"
          size="lg"
          disabled={isPending}
          onClick={onCancel}
        >
          {tCommon("cancel")}
        </Button>
      ) : (
        <span className="text-xs font-medium text-muted-foreground">
          {t("stepOf", { current: step + 1, total: 3 })}
        </span>
      )}

      {step < 2 ? (
        <Button
          key="onboarding-continue"
          type="button"
          size="lg"
          disabled={isPending}
          onClick={onNext}
        >
          {t("actions.continue")}
          <ArrowRight className="size-4 ml-1.5" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          key="onboarding-submit"
          type="submit"
          size="lg"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2
                className="size-4 mr-1.5 animate-spin"
                aria-hidden="true"
              />
              {t("actions.submitting")}
            </>
          ) : (
            <>
              <Check className="size-4 mr-1.5" aria-hidden="true" />
              {t("actions.submit")}
            </>
          )}
        </Button>
      )}
    </div>
  );
}
