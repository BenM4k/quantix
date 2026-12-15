import "server-only";

import { withTenantTransaction } from "@/lib/tenant-context";
import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import {
  updateFiscalPeriodStatus,
  createFiscalYearWithPeriods,
} from "@/dal/fiscal-period/mutations";
import { insertAuditLog } from "@/dal/audit/mutations";
import {
  getFiscalPeriodById,
  getFiscalYearByLabel,
} from "@/dal/fiscal-period/queries";
import { getCompanyProfile } from "@/dal/company-profile/queries";
import { buildFiscalYearSchedule } from "@/lib/accounting/fiscal-schedule";
import type { FiscalPeriod } from "@/services/drizzle/schemas";

export type PeriodServiceResult = Result<FiscalPeriod, { code: string; message: string }>;

export async function generateFiscalYearService(
  companyId: string,
  year: number,
  userId: string,
  userRole: string,
): Promise<Result<{ success: boolean }, { code: string; message: string }>> {
  if (!canX(userRole, { id: companyId }, "period:close")) {
    return Err({
      code: "FORBIDDEN",
      message: "You do not have permission to manage fiscal periods.",
    });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      // 1. Get company profile for fiscal year settings
      const profile = await getCompanyProfile(tx, companyId);

      const startMonth = profile?.fiscalYearStartMonth || 1;
      const startDay = profile?.fiscalYearStartDay || 1;

      // 2. Check if the fiscal year already exists
      const schedule = buildFiscalYearSchedule(year, startMonth, startDay);
      const existing = await getFiscalYearByLabel(tx, companyId, schedule.label);

      if (existing) {
        return Err({
          code: "ALREADY_EXISTS",
          message: `Fiscal Year ${year} already exists.`,
        });
      }

      // 3. Insert fiscal year and 12 monthly periods atomically via DAL
      const fy = await createFiscalYearWithPeriods(tx, {
        organizationId: companyId,
        ...schedule,
      });

      if (!fy) {
        return Err({
          code: "CREATION_FAILED",
          message: "Failed to create fiscal year record.",
        });
      }

      return Ok({ success: true });
    });
  } catch (cause) {
    console.error("[generateFiscalYearService] Database error:", cause);
    return Err({
      code: "DB_ERROR",
      message: "Failed to generate fiscal year. Please try again.",
    });
  }
}


export async function closePeriodService(
  companyId: string,
  periodId: string,
  userId: string,
  userRole: string,
): Promise<PeriodServiceResult> {
  if (!canX(userRole, { id: companyId }, "period:close")) {
    return Err({
      code: "FORBIDDEN",
      message: "You do not have permission to close fiscal periods.",
    });
  }

  return withTenantTransaction(companyId, async (tx) => {
    const period = await getFiscalPeriodById(tx, companyId, periodId);
    if (!period) {
      return Err({
        code: "NOT_FOUND",
        message: "Fiscal period not found.",
      });
    }

    if (period.status === "closed") {
      return Err({
        code: "ALREADY_CLOSED",
        message: "Fiscal period is already closed.",
      });
    }

    const updated = await updateFiscalPeriodStatus(
      tx,
      companyId,
      periodId,
      "closed",
      userId,
    );

    await insertAuditLog(tx, {
      organizationId: companyId,
      userId,
      entityType: "fiscal_period",
      entityId: periodId,
      action: "update",
      before: { status: "open" },
      after: { status: "closed" },
    });

    return Ok(updated);
  });
}

export async function reopenPeriodService(
  companyId: string,
  periodId: string,
  userId: string,
  userRole: string,
): Promise<PeriodServiceResult> {
  if (!canX(userRole, { id: companyId }, "period:close")) {
    return Err({
      code: "FORBIDDEN",
      message: "You do not have permission to reopen fiscal periods.",
    });
  }

  return withTenantTransaction(companyId, async (tx) => {
    const period = await getFiscalPeriodById(tx, companyId, periodId);
    if (!period) {
      return Err({
        code: "NOT_FOUND",
        message: "Fiscal period not found.",
      });
    }

    if (period.status === "open") {
      return Err({
        code: "ALREADY_OPEN",
        message: "Fiscal period is already open.",
      });
    }

    const updated = await updateFiscalPeriodStatus(
      tx,
      companyId,
      periodId,
      "open",
      userId,
    );

    await insertAuditLog(tx, {
      organizationId: companyId,
      userId,
      entityType: "fiscal_period",
      entityId: periodId,
      action: "update",
      before: { status: "closed" },
      after: { status: "open" },
    });

    return Ok(updated);
  });
}
