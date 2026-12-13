"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { canX } from "@/lib/permissions";
import { inngest } from "@/lib/inngest";
import {
  createCreditNoteSchema,
  createInvoiceSchema,
  recordPaymentSchema,
  type CreateCreditNoteInputSchema,
} from "@/lib/schemas/sales";
import {
  voidInvoiceService,
  createInvoiceService,
  type CreateInvoiceInput,
} from "@/services/sales/invoice.service";
import { recordPaymentService, type RecordPaymentInput } from "@/services/sales/payment.service";
import { createCreditNoteService } from "@/services/sales/credit-note.service";

const voidInvoiceInputSchema = z.object({
  invoiceId: z.string().uuid("Invalid invoice ID"),
  reason: z.string().trim().min(1, "A reason is required to void an invoice."),
});

export async function createInvoiceAction(companyId: string, input: CreateInvoiceInput) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = createInvoiceSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid invoice input." };
  }

  const res = await createInvoiceService(
    ctx.value.organizationId,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.invoices(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function voidInvoiceAction(companyId: string, invoiceId: string, reason: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = voidInvoiceInputSchema.safeParse({ invoiceId, reason });
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid void input." };
  }

  const res = await voidInvoiceService(
    ctx.value.organizationId,
    validated.data.invoiceId,
    validated.data.reason,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.invoices(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function recordPaymentAction(
  companyId: string,
  invoiceId: string,
  input: RecordPaymentInput,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = z.string().uuid("Invalid invoice ID").safeParse(invoiceId);
  if (!idCheck.success) {
    return { ok: false as const, error: "Invalid invoice ID." };
  }

  const validated = recordPaymentSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid payment input." };
  }

  const res = await recordPaymentService(
    ctx.value.organizationId,
    idCheck.data,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.invoices(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}

export async function sendInvoiceEmailAction(companyId: string, invoiceId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }
  if (!canX(ctx.value.role, { id: ctx.value.organizationId }, "invoice:update")) {
    return { ok: false as const, error: "Permission denied to email invoices." };
  }

  const idCheck = z.string().uuid("Invalid invoice ID").safeParse(invoiceId);
  if (!idCheck.success) {
    return { ok: false as const, error: "Invalid invoice ID." };
  }

  await inngest.send({
    name: "invoice/email.send",
    data: { invoiceId: idCheck.data, companyId: ctx.value.organizationId },
  });

  return { ok: true as const };
}

export async function createCreditNoteAction(
  companyId: string,
  input: CreateCreditNoteInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = createCreditNoteSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false as const,
      error: validated.error.issues[0]?.message || "Invalid credit note input.",
    };
  }

  const res = await createCreditNoteService(
    ctx.value.organizationId,
    validated.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.invoices(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}
