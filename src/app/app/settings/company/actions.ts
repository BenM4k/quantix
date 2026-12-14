"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import {
  updateCompanySettingsService,
  type UpdateCompanyFiscalSettingsInput,
} from "@/services/company/settings.service";

const updateCompanySettingsSchema = z.object({
  baseCurrency: z.string().trim().min(3).max(3).optional(),
  dateFormat: z.string().trim().min(1).max(32).optional(),
  fiscalYearStartMonth: z.number().int().min(1).max(12).optional(),
  fiscalYearStartDay: z.number().int().min(1).max(28).optional(),
});

export async function updateCompanySettingsAction(
  companyId: string,
  input: UpdateCompanyFiscalSettingsInput,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = updateCompanySettingsSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false as const,
      error: validated.error.issues[0]?.message || "Invalid company settings input.",
    };
  }

  const res = await updateCompanySettingsService(
    ctx.value.organizationId,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );

  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.companyProfile(ctx.value.organizationId));
  updateTag(CACHE_TAGS.taxRates(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}
