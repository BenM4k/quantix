"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import {
  createVendorBillSchema,
  recordVendorPaymentSchema,
  voidVendorBillSchema,
  type CreateVendorBillInputSchema,
  type RecordVendorPaymentInputSchema,
} from "@/lib/schemas/purchasing";
import {
  createVendorBillService,
  getVendorBillDetailService,
  voidVendorBillService,
} from "@/services/purchasing/vendor-bill.service";
import { recordVendorPaymentService } from "@/services/purchasing/vendor-payment.service";

export async function getVendorBillDetailAction(companyId: string, billId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }
  const res = await getVendorBillDetailService(ctx.value.organizationId, billId, ctx.value.role);
  if (!res.ok) return { ok: false as const, error: res.error.message };
  return { ok: true as const, data: res.value };
}

export async function createVendorBillAction(
  companyId: string,
  input: CreateVendorBillInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = createVendorBillSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid vendor bill input." };
  }

  const res = await createVendorBillService(
    ctx.value.organizationId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendorBills(ctx.value.organizationId));
  updateTag(CACHE_TAGS.purchaseOrders(ctx.value.organizationId));
  updateTag(CACHE_TAGS.products(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/bills`);
  return { ok: true as const, data: res.value };
}

export async function voidVendorBillAction(
  companyId: string,
  billId: string,
  reason: string,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = voidVendorBillSchema.safeParse({ billId, reason });
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid void input." };
  }

  const res = await voidVendorBillService(
    ctx.value.organizationId,
    parsed.data.billId,
    parsed.data.reason,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendorBills(ctx.value.organizationId));
  updateTag(CACHE_TAGS.purchaseOrders(ctx.value.organizationId));
  updateTag(CACHE_TAGS.products(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/bills`);
  return { ok: true as const, data: res.value };
}

export async function recordVendorPaymentAction(
  companyId: string,
  billId: string,
  input: RecordVendorPaymentInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = recordVendorPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid payment input." };
  }

  const res = await recordVendorPaymentService(
    ctx.value.organizationId,
    billId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendorBills(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/bills`);
  return { ok: true as const, data: res.value };
}
