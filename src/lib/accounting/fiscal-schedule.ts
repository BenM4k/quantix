export interface FiscalPeriodScheduleItem {
  periodNumber: number;
  startDate: string;
  endDate: string;
}

export interface FiscalYearSchedule {
  label: string;
  startDate: string;
  endDate: string;
  periods: FiscalPeriodScheduleItem[];
}

const MS_PER_UTC_DAY = 24 * 60 * 60 * 1000;

function formatUtcDate(ms: number): string {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildFiscalYearSchedule(
  year: number,
  startMonth = 1,
  startDay = 1,
): FiscalYearSchedule {
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(startMonth)));
  const safeDay = Math.min(28, Math.max(1, Math.trunc(startDay)));

  const yearStartMs = Date.UTC(year, safeMonth - 1, safeDay);
  const nextYearStartMs = Date.UTC(year + 1, safeMonth - 1, safeDay);

  const periods: FiscalPeriodScheduleItem[] = Array.from(
    { length: 12 },
    (_, m) => {
      const periodStartMs = Date.UTC(year, safeMonth - 1 + m, safeDay);
      const nextPeriodStartMs = Date.UTC(year, safeMonth + m, safeDay);

      return {
        periodNumber: m + 1,
        startDate: formatUtcDate(periodStartMs),
        endDate: formatUtcDate(nextPeriodStartMs - MS_PER_UTC_DAY),
      };
    },
  );

  return {
    label: `FY ${year}`,
    startDate: formatUtcDate(yearStartMs),
    endDate: formatUtcDate(nextYearStartMs - MS_PER_UTC_DAY),
    periods,
  };
}
