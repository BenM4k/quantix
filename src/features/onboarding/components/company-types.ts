import type { OnboardingInput } from "@/lib/validation/onboarding";

export type CompanyTypeValue = OnboardingInput["companyType"];

export interface CompanyTypeOption {
  value: CompanyTypeValue;
  labelKey: `companyTypes.${CompanyTypeValue}.label`;
  descriptionKey: `companyTypes.${CompanyTypeValue}.description`;
}

export const ONBOARDING_COMPANY_TYPES: readonly CompanyTypeOption[] = [
  {
    value: "service",
    labelKey: "companyTypes.service.label",
    descriptionKey: "companyTypes.service.description",
  },
  {
    value: "retail",
    labelKey: "companyTypes.retail.label",
    descriptionKey: "companyTypes.retail.description",
  },
  {
    value: "manufacturing",
    labelKey: "companyTypes.manufacturing.label",
    descriptionKey: "companyTypes.manufacturing.description",
  },
] as const;

export type OnboardingStepIndex = 0 | 1 | 2;

export const ONBOARDING_STEPS: readonly {
  index: OnboardingStepIndex;
  key: "identity" | "finance" | "operations";
}[] = [
  { index: 0, key: "identity" },
  { index: 1, key: "finance" },
  { index: 2, key: "operations" },
] as const;
