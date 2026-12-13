import {
  type Granularity,
  getPeriodRange,
  navigatePeriodReference,
  formatDateISO,
} from "@/lib/reporting/period-range";

export const PERIOD_PRESETS: { id: Granularity | "custom"; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "quarter", label: "Quarter" },
  { id: "semester", label: "Semester" },
  { id: "year", label: "Year" },
  { id: "custom", label: "Custom" },
];

interface BuildPeriodParamsOptions {
  mode: "range" | "pointInTime";
  referenceDate: Date;
  fiscalYearStartMonth: number;
  fiscalYearStartDay: number;
}

export function buildGranularityUrlParams(
  g: Granularity | "custom",
  { mode, referenceDate, fiscalYearStartMonth, fiscalYearStartDay }: BuildPeriodParamsOptions,
): Record<string, string | null> {
  if (g === "custom") {
    return { granularity: "custom" };
  }

  const { startDate, endDate } = getPeriodRange(
    g,
    referenceDate,
    fiscalYearStartMonth,
    fiscalYearStartDay,
  );
  const startStr = formatDateISO(startDate);
  const endStr = formatDateISO(endDate);

  if (mode === "pointInTime") {
    return { granularity: g, asOfDate: endStr, startDate: null, endDate: null };
  }
  return { granularity: g, startDate: startStr, endDate: endStr, asOfDate: null };
}

export function buildNavigateUrlParams(
  activeGranularity: Granularity,
  direction: "prev" | "next",
  { mode, referenceDate, fiscalYearStartMonth, fiscalYearStartDay }: BuildPeriodParamsOptions,
): Record<string, string | null> {
  const nextRef = navigatePeriodReference(activeGranularity, referenceDate, direction);
  const nextRefStr = formatDateISO(nextRef);

  const { startDate, endDate } = getPeriodRange(
    activeGranularity,
    nextRef,
    fiscalYearStartMonth,
    fiscalYearStartDay,
  );
  const startStr = formatDateISO(startDate);
  const endStr = formatDateISO(endDate);

  if (mode === "pointInTime") {
    return { referenceDate: nextRefStr, asOfDate: endStr };
  }
  return { referenceDate: nextRefStr, startDate: startStr, endDate: endStr };
}

export function buildCustomApplyParams(
  mode: "range" | "pointInTime",
  customStartDate: string,
  customEndDate: string,
): Record<string, string | null> {
  if (mode === "pointInTime") {
    return { granularity: "custom", asOfDate: customEndDate, startDate: null, endDate: null };
  }
  return {
    granularity: "custom",
    startDate: customStartDate,
    endDate: customEndDate,
    asOfDate: null,
  };
}
