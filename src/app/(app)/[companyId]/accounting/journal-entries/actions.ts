"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { Err } from "@/lib/server-utils";
import {
  createJournalEntryService,
  reverseJournalEntryService,
  type JournalEntryResult,
} from "@/services/accounting/journal-entry.service";
import {
  createJournalEntrySchema,
  type CreateJournalEntryInput,
} from "@/lib/schemas/accounting";

const reverseJournalEntrySchema = z.object({
  entryId: z.string().uuid("Invalid journal entry ID"),
  reason: z.string().trim().min(1, "A reversal reason is required."),
});

export async function createJournalEntryAction(
  companyId: string,
  input: CreateJournalEntryInput,
): Promise<JournalEntryResult> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({ code: "FORBIDDEN", message: ctx.error.message });
  }
  if (companyId && companyId !== ctx.value.organizationId) {
    return Err({ code: "FORBIDDEN", message: "Organization mismatch." });
  }

  const validated = createJournalEntrySchema.safeParse(input);
  if (!validated.success) {
    return Err({
      code: "INVALID_INPUT",
      message: validated.error.issues[0]?.message || "Invalid journal entry input",
    });
  }

  const result = await createJournalEntryService(
    ctx.value.organizationId,
    {
      entryDate: validated.data.entryDate,
      description: validated.data.description,
      sourceType: validated.data.sourceType,
      sourceId: validated.data.sourceId,
      idempotencyKey: validated.data.idempotencyKey,
      lines: validated.data.lines,
    },
    ctx.value.userId,
    ctx.value.role,
  );

  if (result.ok) {
    updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
    updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
    revalidatePath(`/${ctx.value.organizationId}/accounting/journal-entries`);
  }

  return result;
}

export async function reverseJournalEntryAction(
  companyId: string,
  entryId: string,
  reason: string,
): Promise<JournalEntryResult> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({ code: "FORBIDDEN", message: ctx.error.message });
  }
  if (companyId && companyId !== ctx.value.organizationId) {
    return Err({ code: "FORBIDDEN", message: "Organization mismatch." });
  }

  const validated = reverseJournalEntrySchema.safeParse({ entryId, reason });
  if (!validated.success) {
    return Err({
      code: "INVALID_INPUT",
      message: validated.error.issues[0]?.message || "Invalid reversal input",
    });
  }

  const result = await reverseJournalEntryService(
    ctx.value.organizationId,
    validated.data.entryId,
    validated.data.reason,
    ctx.value.userId,
    ctx.value.role,
  );

  if (result.ok) {
    updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
    updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
    revalidatePath(`/${ctx.value.organizationId}/accounting/journal-entries`);
  }

  return result;
}
