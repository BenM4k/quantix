"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import {
  Controller,
  type Control,
  type FieldErrors,
} from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CurrencySelectField } from "@/features/onboarding/components/CurrencySelectField";
import { OptionalTaxFields } from "@/features/onboarding/components/OptionalTaxFields";
import {
  DATE_FORMAT_OPTIONS,
  FISCAL_MONTH_OPTIONS,
  type DateFormatValue,
} from "@/lib/constants/currencies";
import type { OnboardingInput } from "@/lib/validation/onboarding";

const DATE_FORMAT_ITEMS = DATE_FORMAT_OPTIONS.map((opt) => ({
  value: opt.value,
  label: opt.label,
}));

const FISCAL_MONTH_ITEMS = FISCAL_MONTH_OPTIONS.map((opt) => ({
  value: String(opt.value),
  label: opt.label,
}));

export function StepFinance({
  control,
  errors,
  disabled,
}: {
  control: Control<OnboardingInput>;
  errors: FieldErrors<OnboardingInput>;
  disabled?: boolean;
}) {
  const t = useTranslations("onboarding");
  const dateFormatId = React.useId();
  const fiscalMonthId = React.useId();

  return (
    <FieldGroup>
      <Controller
        name="baseCurrency"
        control={control}
        render={({ field }) => (
          <CurrencySelectField
            value={field.value}
            onChange={field.onChange}
            disabled={disabled}
            errorMessage={errors.baseCurrency?.message}
          />
        )}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Controller
          name="dateFormat"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.dateFormat)}>
              <FieldLabel htmlFor={dateFormatId}>
                {t("fields.dateFormat")}
              </FieldLabel>
              <Select<DateFormatValue>
                items={DATE_FORMAT_ITEMS}
                value={field.value}
                disabled={disabled}
                onValueChange={(next) => {
                  if (next) field.onChange(next);
                }}
              >
                <SelectTrigger id={dateFormatId} aria-label={t("fields.dateFormat")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATE_FORMAT_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.dateFormat && (
                <FieldError>{errors.dateFormat.message}</FieldError>
              )}
            </Field>
          )}
        />

        <Controller
          name="fiscalYearStartMonth"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.fiscalYearStartMonth)}>
              <FieldLabel htmlFor={fiscalMonthId}>
                {t("fields.fiscalYearStartMonth")}
              </FieldLabel>
              <Select<string>
                items={FISCAL_MONTH_ITEMS}
                value={String(field.value)}
                disabled={disabled}
                onValueChange={(next) => {
                  if (next) field.onChange(Number(next));
                }}
              >
                <SelectTrigger
                  id={fiscalMonthId}
                  aria-label={t("fields.fiscalYearStartMonth")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FISCAL_MONTH_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.fiscalYearStartMonth && (
                <FieldError>{errors.fiscalYearStartMonth.message}</FieldError>
              )}
            </Field>
          )}
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>{t("fields.fiscalLockNote")}</span>
      </div>

      <OptionalTaxFields control={control} errors={errors} disabled={disabled} />
    </FieldGroup>
  );
}
