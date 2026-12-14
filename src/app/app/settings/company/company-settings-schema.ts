import { z } from "zod";

export const companySettingsSchema = z.object({
  baseCurrency: z.string().min(1, "Currency is required"),
  dateFormat: z.string().min(1, "Date format is required"),
  fiscalYearStartMonth: z.number().min(1).max(12),
  fiscalYearStartDay: z.number().min(1).max(28),
});

export type CompanySettingsSchema = z.infer<typeof companySettingsSchema>;

export const FISCAL_MONTH_OPTIONS = [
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

