"use client";

import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { OnboardingInput } from "@/lib/validation/onboarding";

export function OptionalTaxFields({
  control,
  errors,
  disabled,
}: {
  control: Control<OnboardingInput>;
  errors: FieldErrors<OnboardingInput>;
  disabled?: boolean;
}) {
  const t = useTranslations("onboarding");

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-background/40 p-4">
      <div>
        <p className="text-sm font-medium text-foreground">
          {t("fields.optionalTaxHeading")}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("fields.optionalTaxHint")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Controller
          name="defaultTaxName"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.defaultTaxName)}>
              <FieldLabel htmlFor="defaultTaxName">
                {t("fields.defaultTaxName")}
              </FieldLabel>
              <Input
                id="defaultTaxName"
                name={field.name}
                type="text"
                disabled={disabled}
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                placeholder={t("fields.defaultTaxNamePlaceholder")}
                aria-invalid={Boolean(errors.defaultTaxName)}
              />
              {errors.defaultTaxName && (
                <FieldError>{errors.defaultTaxName.message}</FieldError>
              )}
            </Field>
          )}
        />

        <Controller
          name="defaultTaxRatePercent"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.defaultTaxRatePercent)}>
              <FieldLabel htmlFor="defaultTaxRatePercent">
                {t("fields.defaultTaxRatePercent")}
              </FieldLabel>
              <Input
                id="defaultTaxRatePercent"
                name={field.name}
                type="text"
                inputMode="decimal"
                disabled={disabled}
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                placeholder={t("fields.defaultTaxRatePlaceholder")}
                aria-invalid={Boolean(errors.defaultTaxRatePercent)}
              />
              <FieldDescription className="sr-only">
                {t("fields.optionalTaxHint")}
              </FieldDescription>
              {errors.defaultTaxRatePercent && (
                <FieldError>{errors.defaultTaxRatePercent.message}</FieldError>
              )}
            </Field>
          )}
        />
      </div>
    </div>
  );
}
