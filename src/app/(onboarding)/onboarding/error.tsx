"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function OnboardingError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("onboarding.errorBoundary");

  return (
    <div
      role="alert"
      className="w-full max-w-md rounded-2xl glass-surface-elevated p-8 text-center space-y-6"
    >
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <h1 className="text-xl font-bold text-foreground">{t("title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Button type="button" size="lg" onClick={reset}>
          <RotateCcw className="size-4 mr-1.5" aria-hidden="true" />
          {t("retry")}
        </Button>
        <Button variant="outline" size="lg" render={<Link href="/sign-in" />}>
          {t("signIn")}
        </Button>
      </div>
    </div>
  );
}
