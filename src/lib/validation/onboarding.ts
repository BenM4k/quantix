import { z } from "zod";
import {
  DATE_FORMAT_VALUES,
  SUPPORTED_CURRENCY_CODES,
} from "@/lib/constants/currencies";

export function slugifyCompanyName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  return slug || "company";
}

const TAX_RATE_PATTERN = /^(?:100(?:\.0{1,4})?|\d{1,2}(?:\.\d{1,4})?)$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const onboardingSchema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(2, "Company name must be at least 2 characters")
      .max(100, "Company name must be 100 characters or fewer"),
    companySlug: z
      .string()
      .trim()
      .toLowerCase()
      .max(60, "Slug must be 60 characters or fewer")
      .refine((val) => val === "" || SLUG_PATTERN.test(val), {
        message: "Slug may only contain lowercase letters, numbers, and hyphens",
      }),
    companyType: z.enum(["service", "retail", "manufacturing"], {
      message: "Please select a valid company type",
    }),
    baseCurrency: z.enum(SUPPORTED_CURRENCY_CODES, {
      message: "Please select a supported base currency",
    }),
    dateFormat: z.enum(DATE_FORMAT_VALUES, {
      message: "Please select a valid date format",
    }),
    fiscalYearStartMonth: z
      .number()
      .int()
      .min(1, "Start month must be between 1 and 12")
      .max(12, "Start month must be between 1 and 12"),
    fiscalYearStartDay: z
      .number()
      .int()
      .min(1, "Start day must be between 1 and 28")
      .max(28, "Start day must be between 1 and 28"),
    defaultTaxName: z
      .string()
      .trim()
      .max(60, "Tax name must be 60 characters or fewer"),
    defaultTaxRatePercent: z
      .string()
      .trim()
      .refine((val) => val === "" || TAX_RATE_PATTERN.test(val), {
        message: "Enter a valid rate between 0 and 100 (e.g. 16 or 8.25)",
      }),
    warehouseName: z
      .string()
      .trim()
      .min(2, "Warehouse name must be at least 2 characters")
      .max(100, "Warehouse name must be 100 characters or fewer"),
    warehouseAddress: z
      .string()
      .trim()
      .max(250, "Warehouse address must be 250 characters or fewer"),
    bankAccountName: z
      .string()
      .trim()
      .min(2, "Bank account name must be at least 2 characters")
      .max(100, "Bank account name must be 100 characters or fewer"),
  })
  .superRefine((data, ctx) => {
    const hasName = data.defaultTaxName.trim().length > 0;
    const hasRate = data.defaultTaxRatePercent.trim().length > 0;

    if (hasRate && !hasName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a tax name when specifying a tax rate",
        path: ["defaultTaxName"],
      });
    }
    if (hasName && !hasRate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a tax percentage when specifying a tax name",
        path: ["defaultTaxRatePercent"],
      });
    }
  });

export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const ONBOARDING_DEFAULT_VALUES: OnboardingInput = {
  companyName: "",
  companySlug: "",
  companyType: "service",
  baseCurrency: "USD",
  dateFormat: "YYYY-MM-DD",
  fiscalYearStartMonth: 1,
  fiscalYearStartDay: 1,
  defaultTaxName: "",
  defaultTaxRatePercent: "",
  warehouseName: "Main Warehouse",
  warehouseAddress: "",
  bankAccountName: "Primary Cash / Bank",
};

export const ONBOARDING_STEP_FIELDS: Record<
  0 | 1 | 2,
  readonly (keyof OnboardingInput)[]
> = {
  0: ["companyName", "companySlug", "companyType"],
  1: [
    "baseCurrency",
    "dateFormat",
    "fiscalYearStartMonth",
    "fiscalYearStartDay",
    "defaultTaxName",
    "defaultTaxRatePercent",
  ],
  2: ["warehouseName", "warehouseAddress", "bankAccountName"],
};

export function parseOnboardingInput(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return onboardingSchema.safeParse(raw);
  }

  const record = raw as Record<string, unknown>;
  const normalized = {
    ...ONBOARDING_DEFAULT_VALUES,
    ...record,
    companySlug:
      typeof record.companySlug === "string" ? record.companySlug : "",
    baseCurrency:
      typeof record.baseCurrency === "string"
        ? record.baseCurrency.trim().toUpperCase()
        : record.baseCurrency,
    defaultTaxName:
      typeof record.defaultTaxName === "string" ? record.defaultTaxName : "",
    defaultTaxRatePercent:
      typeof record.defaultTaxRatePercent === "string"
        ? record.defaultTaxRatePercent
        : "",
    warehouseAddress:
      typeof record.warehouseAddress === "string"
        ? record.warehouseAddress
        : "",
  };

  return onboardingSchema.safeParse(normalized);
}
