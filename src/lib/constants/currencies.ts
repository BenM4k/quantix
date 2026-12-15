export interface CurrencyOption {
  code: SupportedCurrency;
  symbol: string;
  name: string;
}

export const SUPPORTED_CURRENCY_CODES = [
  "USD",
  "CDF",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "XOF",
  "XAF",
  "ZAR",
] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCY_CODES)[number];

export const SUPPORTED_CURRENCIES: readonly CurrencyOption[] = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "CDF", symbol: "FC", name: "Congolese Franc" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "XOF", symbol: "CFA", name: "West African CFA Franc" },
  { code: "XAF", symbol: "FCFA", name: "Central African CFA Franc" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
] as const;

export const DATE_FORMAT_VALUES = [
  "YYYY-MM-DD",
  "MM/DD/YYYY",
  "DD/MM/YYYY",
] as const;

export type DateFormatValue = (typeof DATE_FORMAT_VALUES)[number];

export const DATE_FORMAT_OPTIONS: readonly {
  value: DateFormatValue;
  label: string;
}[] = [
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (ISO)" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (US)" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (EU / Intl)" },
] as const;

export const FISCAL_MONTH_OPTIONS: readonly {
  value: number;
  label: string;
}[] = [
  { value: 1, label: "January (01)" },
  { value: 2, label: "February (02)" },
  { value: 3, label: "March (03)" },
  { value: 4, label: "April (04)" },
  { value: 5, label: "May (05)" },
  { value: 6, label: "June (06)" },
  { value: 7, label: "July (07)" },
  { value: 8, label: "August (08)" },
  { value: 9, label: "September (09)" },
  { value: 10, label: "October (10)" },
  { value: 11, label: "November (11)" },
  { value: 12, label: "December (12)" },
] as const;
