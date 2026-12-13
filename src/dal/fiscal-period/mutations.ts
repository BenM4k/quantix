import "server-only";

import { and, eq } from "drizzle-orm";
import { fiscalPeriod, fiscalYear } from "@/services/drizzle/schemas";
import type { Tx } from "@/services/drizzle";

export async function updateFiscalPeriodStatus(
  tx: Tx,
  organizationId: string,
  periodId: string,
  status: "open" | "closed",
  userId: string,
) {
  const [updated] = await tx
    .update(fiscalPeriod)
    .set({
      status,
      closedAt: status === "closed" ? new Date() : null,
      closedBy: status === "closed" ? userId : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(fiscalPeriod.organizationId, organizationId),
        eq(fiscalPeriod.id, periodId),
      ),
    )
    .returning();

  return updated;
}

export async function createFiscalYearWithPeriods(
  tx: Tx,
  input: {
    organizationId: string;
    label: string;
    startDate: string;
    endDate: string;
    periods: Array<{
      periodNumber: number;
      startDate: string;
      endDate: string;
    }>;
  },
) {
  const [fy] = await tx
    .insert(fiscalYear)
    .values({
      organizationId: input.organizationId,
      label: input.label,
      startDate: input.startDate,
      endDate: input.endDate,
      status: "open",
    })
    .returning();

  if (!fy) return null;

  if (input.periods.length > 0) {
    await tx.insert(fiscalPeriod).values(
      input.periods.map((p) => ({
        organizationId: input.organizationId,
        fiscalYearId: fy.id,
        periodNumber: p.periodNumber,
        startDate: p.startDate,
        endDate: p.endDate,
        status: "open" as const,
      })),
    );
  }

  return fy;
}
