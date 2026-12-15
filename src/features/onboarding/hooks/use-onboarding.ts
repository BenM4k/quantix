"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCompanyOnboardingAction } from "@/app/(onboarding)/onboarding/actions";
import type { OnboardingInput } from "@/lib/validation/onboarding";

export function useOnboarding({
  onSuccess,
}: {
  onSuccess?: (organizationId: string) => void;
} = {}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const clearServerError = () => {
    setServerError(null);
    setErrorCode(null);
  };

  const handleOnboarding = (data: OnboardingInput) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    clearServerError();

    startTransition(async () => {
      try {
        const res = await createCompanyOnboardingAction(data);
        if (!res.ok) {
          setErrorCode(res.error.code);
          setServerError(res.error.message);
          return;
        }

        onSuccess?.(res.value.organizationId);
        router.push("/app/dashboard");
        router.refresh();
      } finally {
        submittingRef.current = false;
      }
    });
  };

  return {
    isPending,
    serverError,
    errorCode,
    clearServerError,
    handleOnboarding,
  };
}
