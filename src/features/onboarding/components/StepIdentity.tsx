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
import { CompanyTypeRadioGroup } from "@/features/onboarding/components/CompanyTypeRadioGroup";
import {
  slugifyCompanyName,
  type OnboardingInput,
} from "@/lib/validation/onboarding";

export function StepIdentity({
  control,
  errors,
  disabled,
}: {
  control: Control<OnboardingInput>;
  errors: FieldErrors<OnboardingInput>;
  disabled?: boolean;
}) {
  const t = useTranslations("onboarding");
  const companyNameValue = useWatch({
    control,
    name: "companyName",
    defaultValue: "",
  });
  const previewSlug = companyNameValue.trim()
    ? slugifyCompanyName(companyNameValue)
    : t("fields.companySlugPlaceholder");

  return (
    <FieldGroup>
      <Controller
        name="companyName"
        control={control}
        render={({ field }) => (
          <Field data-invalid={Boolean(errors.companyName)}>
            <FieldLabel htmlFor="companyName">{t("fields.companyName")}</FieldLabel>
            <Input
              id="companyName"
              name={field.name}
              type="text"
              autoComplete="organization"
              disabled={disabled}
              value={field.value}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              placeholder={t("fields.companyNamePlaceholder")}
              aria-invalid={Boolean(errors.companyName)}
              aria-describedby={
                errors.companyName ? "companyName-error" : undefined
              }
            />
            {errors.companyName && (
              <FieldError id="companyName-error">
                {errors.companyName.message}
              </FieldError>
            )}
          </Field>
        )}
      />

      <Controller
        name="companySlug"
        control={control}
        render={({ field }) => (
          <Field data-invalid={Boolean(errors.companySlug)}>
            <FieldLabel htmlFor="companySlug">{t("fields.companySlug")}</FieldLabel>
            <Input
              id="companySlug"
              name={field.name}
              type="text"
              autoComplete="off"
              disabled={disabled}
              value={field.value}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              placeholder={previewSlug}
              className="font-mono text-sm"
              aria-invalid={Boolean(errors.companySlug)}
              aria-describedby={
                errors.companySlug ? "companySlug-error" : "companySlug-hint"
              }
            />
            <FieldDescription id="companySlug-hint">
              {t("fields.companySlugHint")}
            </FieldDescription>
            {errors.companySlug && (
              <FieldError id="companySlug-error">
                {errors.companySlug.message}
              </FieldError>
            )}
          </Field>
        )}
      />

      <Controller
        name="companyType"
        control={control}
        render={({ field }) => (
          <CompanyTypeRadioGroup
            value={field.value}
            onChange={field.onChange}
            disabled={disabled}
            errorMessage={errors.companyType?.message}
          />
        )}
      />
    </FieldGroup>
  );
}
