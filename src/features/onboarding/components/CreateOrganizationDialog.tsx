"use client";

import * as React from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LOCALE_COOKIE_NAME, type AppLocale } from "@/i18n/config";
import { OnboardingWizard } from "@/features/onboarding/components/OnboardingWizard";
import enMessages from "../../../../messages/en.json";
import frMessages from "../../../../messages/fr.json";

function readClientLocale(): AppLocale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`));
  return match?.split("=")[1] === "fr" ? "fr" : "en";
}

function CreateOrganizationDialogBody({
  open,
  onOpenChange,
  currentYear,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentYear: number;
}) {
  const t = useTranslations("onboarding");

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle>{t("titleAdditional")}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>

        <OnboardingWizard
          variant="dialog"
          isAdditionalCompany
          currentYear={currentYear}
          onSuccess={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [currentYear] = React.useState(() => new Date().getUTCFullYear());
  const locale = readClientLocale();
  const source = locale === "fr" ? frMessages : enMessages;

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{ common: source.common, onboarding: source.onboarding }}
    >
      <CreateOrganizationDialogBody
        open={open}
        onOpenChange={onOpenChange}
        currentYear={currentYear}
      />
    </NextIntlClientProvider>
  );
}
