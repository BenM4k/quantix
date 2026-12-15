"use client";

import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { OnboardingBlueprintCard } from "@/features/onboarding/components/OnboardingBlueprintCard";
import {
  ONBOARDING_DEFAULT_VALUES,
  type OnboardingInput,
} from "@/lib/validation/onboarding";

export function StepOperationsReview({
  control,
  errors,
  currentYear,
  disabled,
}: {
  control: Control<OnboardingInput>;
  errors: FieldErrors<OnboardingInput>;
  currentYear: number;
  disabled?: boolean;
}) {
  const t = useTranslations("onboarding");
  const companyType = useWatch({
    control,
    name: "companyType",
    defaultValue: ONBOARDING_DEFAULT_VALUES.companyType,
  });

  const warehouseHint =
    companyType === "service"
      ? t("fields.warehouseHintService")
      : t("fields.warehouseHintInventory");

  return (
    <FieldGroup>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Controller
          name="warehouseName"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.warehouseName)}>
              <FieldLabel htmlFor="warehouseName">
                {t("fields.warehouseName")}
              </FieldLabel>
              <Input
                id="warehouseName"
                name={field.name}
                type="text"
                disabled={disabled}
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                placeholder={t("fields.warehouseNamePlaceholder")}
                aria-invalid={Boolean(errors.warehouseName)}
              />
              <FieldDescription>{warehouseHint}</FieldDescription>
              {errors.warehouseName && (
                <FieldError>{errors.warehouseName.message}</FieldError>
              )}
            </Field>
          )}
        />

        <Controller
          name="bankAccountName"
          control={control}
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.bankAccountName)}>
              <FieldLabel htmlFor="bankAccountName">
                {t("fields.bankAccountName")}
              </FieldLabel>
              <Input
                id="bankAccountName"
                name={field.name}
                type="text"
                disabled={disabled}
                value={field.value}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                placeholder={t("fields.bankAccountNamePlaceholder")}
                aria-invalid={Boolean(errors.bankAccountName)}
              />
              <FieldDescription>{t("fields.bankAccountHint")}</FieldDescription>
              {errors.bankAccountName && (
                <FieldError>{errors.bankAccountName.message}</FieldError>
              )}
            </Field>
          )}
        />
      </div>

      <Controller
        name="warehouseAddress"
        control={control}
        render={({ field }) => (
          <Field data-invalid={Boolean(errors.warehouseAddress)}>
            <FieldLabel htmlFor="warehouseAddress">
              {t("fields.warehouseAddress")}
            </FieldLabel>
            <Input
              id="warehouseAddress"
              name={field.name}
              type="text"
              disabled={disabled}
              value={field.value}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              placeholder={t("fields.warehouseAddressPlaceholder")}
              aria-invalid={Boolean(errors.warehouseAddress)}
            />
            {errors.warehouseAddress && (
              <FieldError>{errors.warehouseAddress.message}</FieldError>
            )}
          </Field>
        )}
      />

      <OnboardingBlueprintCard control={control} currentYear={currentYear} />
    </FieldGroup>
  );
}
