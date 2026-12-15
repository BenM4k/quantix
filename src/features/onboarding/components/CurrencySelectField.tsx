"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/lib/constants/currencies";

const CURRENCY_ITEMS = SUPPORTED_CURRENCIES.map((c) => ({
  value: c.code,
  label: `${c.code} — ${c.name} (${c.symbol})`,
}));

export function CurrencySelectField({
  value,
  onChange,
  disabled,
  errorMessage,
}: {
  value: SupportedCurrency;
  onChange: (value: SupportedCurrency) => void;
  disabled?: boolean;
  errorMessage?: string;
}) {
  const t = useTranslations("onboarding");
  const triggerId = React.useId();

  return (
    <Field data-invalid={Boolean(errorMessage)}>
      <FieldLabel htmlFor={triggerId}>{t("fields.baseCurrency")}</FieldLabel>
      <Select<SupportedCurrency>
        items={CURRENCY_ITEMS}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SelectTrigger
          id={triggerId}
          aria-label={t("fields.baseCurrency")}
          aria-invalid={Boolean(errorMessage)}
        >
          <SelectValue placeholder={t("fields.baseCurrencyPlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {CURRENCY_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>{t("fields.baseCurrencyHint")}</FieldDescription>
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </Field>
  );
}
