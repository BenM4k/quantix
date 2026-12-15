"use client";

import { CheckCircle2 } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { buildFiscalYearSchedule } from "@/lib/accounting/fiscal-schedule";
import {
  ONBOARDING_DEFAULT_VALUES,
  slugifyCompanyName,
  type OnboardingInput,
} from "@/lib/validation/onboarding";

export function OnboardingBlueprintCard({
  control,
  currentYear,
}: {
  control: Control<OnboardingInput>;
  currentYear: number;
}) {
  const t = useTranslations("onboarding");
  const watched = useWatch({
    control,
    defaultValue: ONBOARDING_DEFAULT_VALUES,
  });

  const companyName =
    watched.companyName?.trim() || t("fields.companyNamePlaceholder");
  const resolvedSlug =
    watched.companySlug?.trim() || slugifyCompanyName(companyName);
  const companyType = watched.companyType ?? "service";
  const baseCurrency = watched.baseCurrency ?? "USD";
  const dateFormat = watched.dateFormat ?? "YYYY-MM-DD";
  const startMonth = watched.fiscalYearStartMonth ?? 1;
  const startDay = watched.fiscalYearStartDay ?? 1;
  const schedule = buildFiscalYearSchedule(currentYear, startMonth, startDay);

  const taxName = watched.defaultTaxName?.trim();
  const taxRate = watched.defaultTaxRatePercent?.trim();
  const taxDisplay =
    taxName && taxRate
      ? `${taxName} (${taxRate}%)`
      : t("blueprint.taxRateNone");

  const rows = [
    {
      label: t("blueprint.organization"),
      value: `${companyName} (${resolvedSlug})`,
    },
    {
      label: t("blueprint.businessModel"),
      value: t(`companyTypes.${companyType}.label`),
    },
    {
      label: t("blueprint.currencyAndDate"),
      value: `${baseCurrency} · ${dateFormat}`,
    },
    {
      label: t("blueprint.fiscalYear"),
      value: `${schedule.label} (${schedule.startDate} → ${schedule.endDate})`,
    },
    {
      label: t("blueprint.ledger"),
      value: t("blueprint.ledgerValue"),
    },
    {
      label: t("blueprint.bank"),
      value: watched.bankAccountName?.trim() || "Primary Cash / Bank",
    },
    {
      label: t("blueprint.warehouse"),
      value: watched.warehouseName?.trim() || "Main Warehouse",
    },
    {
      label: t("blueprint.taxRate"),
      value: taxDisplay,
    },
  ];

  return (
    <div className="rounded-xl border border-border/60 bg-background/50 p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          {t("blueprint.heading")}
        </h3>
        <p className="text-xs text-muted-foreground">
          {t("blueprint.subheading")}
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start gap-2 rounded-lg border border-border/40 bg-background/60 px-3 py-2"
          >
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0 text-emerald-500"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted-foreground">
                {row.label}
              </dt>
              <dd className="truncate text-xs font-semibold text-foreground">
                {row.value}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}
