"use client";

import * as React from "react";
import { Briefcase, Factory, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupCard } from "@/components/ui/radio-group";
import {
  ONBOARDING_COMPANY_TYPES,
  type CompanyTypeValue,
} from "@/features/onboarding/components/company-types";

const COMPANY_TYPE_ICONS: Record<CompanyTypeValue, typeof Briefcase> = {
  service: Briefcase,
  retail: Store,
  manufacturing: Factory,
};

export function CompanyTypeRadioGroup({
  value,
  onChange,
  disabled,
  errorMessage,
}: {
  value: CompanyTypeValue;
  onChange: (value: CompanyTypeValue) => void;
  disabled?: boolean;
  errorMessage?: string;
}) {
  const t = useTranslations("onboarding");
  const legendId = React.useId();

  return (
    <FieldSet>
      <FieldLegend id={legendId} variant="label">
        {t("fields.companyType")}
      </FieldLegend>

      <RadioGroup<CompanyTypeValue>
        aria-labelledby={legendId}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
        className="grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {ONBOARDING_COMPANY_TYPES.map((type) => {
          const Icon = COMPANY_TYPE_ICONS[type.value];
          return (
            <RadioGroupCard
              key={type.value}
              value={type.value}
              disabled={disabled}
            >
              <div className="flex flex-col gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {t(type.labelKey)}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {t(type.descriptionKey)}
                </span>
              </div>
            </RadioGroupCard>
          );
        })}
      </RadioGroup>

      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </FieldSet>
  );
}
