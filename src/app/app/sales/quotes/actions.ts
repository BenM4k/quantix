"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { createQuoteSchema } from "@/lib/schemas/sales";
import {
  createQuoteService,
  updateQuoteService,
  updateQuoteStatusService,
  convertQuoteToOrderService,
  type CreateQuoteInput,
} from "@/services/sales/quote.service";
import { type QuoteStatus, quoteStatusEnum } from "@/services/drizzle/schemas";

const quoteStatusSchema = z.enum(quoteStatusEnum.enumValues);
const uuidSchema = z.string().uuid("Invalid ID");

export async function createQuoteAction(companyId: string, input: CreateQuoteInput) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = createQuoteSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid quote input." };
  }

  const res = await createQuoteService(
    ctx.value.organizationId,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function updateQuoteAction(
  companyId: string,
  quoteId: string,
  input: CreateQuoteInput,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(quoteId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid quote ID." };

  const validated = createQuoteSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid quote input." };
  }

  const res = await updateQuoteService(
    ctx.value.organizationId,
    idCheck.data,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function updateQuoteStatusAction(
  companyId: string,
  quoteId: string,
  status: QuoteStatus,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(quoteId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid quote ID." };

  const statusCheck = quoteStatusSchema.safeParse(status);
  if (!statusCheck.success) return { ok: false as const, error: "Invalid quote status." };

  const res = await updateQuoteStatusService(
    ctx.value.organizationId,
    idCheck.data,
    statusCheck.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function convertQuoteToOrderAction(companyId: string, quoteId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(quoteId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid quote ID." };

  const res = await convertQuoteToOrderService(
    ctx.value.organizationId,
    idCheck.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}
