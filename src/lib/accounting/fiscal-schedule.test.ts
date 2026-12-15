import { describe, expect, it } from "vitest";
import { buildFiscalYearSchedule } from "@/lib/accounting/fiscal-schedule";

describe("buildFiscalYearSchedule", () => {
  it("builds 12 monthly UTC periods for a standard calendar year", () => {
    const schedule = buildFiscalYearSchedule(2025, 1, 1);

    expect(schedule.label).toBe("FY 2025");
    expect(schedule.startDate).toBe("2025-01-01");
    expect(schedule.endDate).toBe("2025-12-31");
    expect(schedule.periods).toHaveLength(12);
    expect(schedule.periods[0]).toEqual({
      periodNumber: 1,
      startDate: "2025-01-01",
      endDate: "2025-01-31",
    });
    expect(schedule.periods[1]).toEqual({
      periodNumber: 2,
      startDate: "2025-02-01",
      endDate: "2025-02-28",
    });
    expect(schedule.periods[11]).toEqual({
      periodNumber: 12,
      startDate: "2025-12-01",
      endDate: "2025-12-31",
    });
  });

  it("handles leap year February end dates accurately", () => {
    const schedule = buildFiscalYearSchedule(2024, 1, 1);

    expect(schedule.periods[1]).toEqual({
      periodNumber: 2,
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    });
  });

  it("builds cross-year schedules for non-January fiscal starts", () => {
    const schedule = buildFiscalYearSchedule(2026, 4, 1);

    expect(schedule.label).toBe("FY 2026");
    expect(schedule.startDate).toBe("2026-04-01");
    expect(schedule.endDate).toBe("2027-03-31");
    expect(schedule.periods[0]).toEqual({
      periodNumber: 1,
      startDate: "2026-04-01",
      endDate: "2026-04-30",
    });
    expect(schedule.periods[11]).toEqual({
      periodNumber: 12,
      startDate: "2027-03-01",
      endDate: "2027-03-31",
    });
  });
});
