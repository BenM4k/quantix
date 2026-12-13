"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { Err, type Result } from "@/lib/server-utils";
import {
  closePeriodService,
  reopenPeriodService,
  generateFiscalYearService,
  type PeriodServiceResult,
} from "@/services/accounting/period.service";

const yearSchema = z.number().int().min(2000).max(2100);
const uuidSchema = z.string().uuid("Invalid period ID");

export async function generateFiscalYearAction(
  companyId: string,
  year: number,
): Promise<Result<{ success: boolean }, { code: string; message: string }>> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({ code: "FORBIDDEN", message: ctx.error.message });
  }
  if (companyId && companyId !== ctx.value.organizationId) {
    return Err({ code: "FORBIDDEN", message: "Organization mismatch." });
  }

  const validatedYear = yearSchema.safeParse(year);
  if (!validatedYear.success) {
    return Err({ code: "INVALID_INPUT", message: "Invalid fiscal year." });
  }

  const result = await generateFiscalYearService(
    ctx.value.organizationId,
    validatedYear.data,
    ctx.value.userId,
    ctx.value.role,
  );

  if (result.ok) {
    updateTag(CACHE_TAGS.fiscalPeriods(ctx.value.organizationId));
    revalidatePath(`/${ctx.value.organizationId}/accounting/periods`);
  }

  return result;
}

export async function closePeriodAction(
  companyId: string,
  periodId: string,
): Promise<PeriodServiceResult> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({ code: "FORBIDDEN", message: ctx.error.message });
  }
  if (companyId && companyId !== ctx.value.organizationId) {
    return Err({ code: "FORBIDDEN", message: "Organization mismatch." });
  }

  const validatedId = uuidSchema.safeParse(periodId);
  if (!validatedId.success) {
    return Err({ code: "INVALID_INPUT", message: "Invalid period ID." });
  }

  const result = await closePeriodService(
    ctx.value.organizationId,
    validatedId.data,
    ctx.value.userId,
    ctx.value.role,
  );

  if (result.ok) {
    updateTag(CACHE_TAGS.fiscalPeriods(ctx.value.organizationId));
    revalidatePath(`/${ctx.value.organizationId}/accounting/periods`);
  }

  return result;
}

export async function reopenPeriodAction(
  companyId: string,
  periodId: string,
): Promise<PeriodServiceResult> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({ code: "FORBIDDEN", message: ctx.error.message });
  }
  if (companyId && companyId !== ctx.value.organizationId) {
    return Err({ code: "FORBIDDEN", message: "Organization mismatch." });
  }

  const validatedId = uuidSchema.safeParse(periodId);
  if (!validatedId.success) {
    return Err({ code: "INVALID_INPUT", message: "Invalid period ID." });
  }

  const result = await reopenPeriodService(
    ctx.value.organizationId,
    validatedId.data,
    ctx.value.userId,
    ctx.value.role,
  );

  if (result.ok) {
    updateTag(CACHE_TAGS.fiscalPeriods(ctx.value.organizationId));
    revalidatePath(`/${ctx.value.organizationId}/accounting/periods`);
  }

  return result;
}
