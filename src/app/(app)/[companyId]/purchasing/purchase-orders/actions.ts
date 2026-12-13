"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import {
  createPurchaseOrderSchema,
  receiveGoodsSchema,
  type CreatePurchaseOrderInputSchema,
  type ReceiveGoodsInputSchema,
} from "@/lib/schemas/purchasing";
import {
  createPurchaseOrderService,
  getPurchaseOrderDetailService,
  receiveGoodsService,
  updatePurchaseOrderStatusService,
} from "@/services/purchasing/purchase-order.service";
import type { PurchaseOrderStatus } from "@/services/drizzle/schemas";

export async function getPurchaseOrderDetailAction(companyId: string, poId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }
  const res = await getPurchaseOrderDetailService(ctx.value.organizationId, poId, ctx.value.role);
  if (!res.ok) return { ok: false as const, error: res.error.message };
  return { ok: true as const, data: res.value };
}

export async function createPurchaseOrderAction(
  companyId: string,
  input: CreatePurchaseOrderInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = createPurchaseOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid PO input." };
  }

  const res = await createPurchaseOrderService(
    ctx.value.organizationId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.purchaseOrders(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/purchase-orders`);
  return { ok: true as const, data: res.value };
}

export async function updatePurchaseOrderStatusAction(
  companyId: string,
  poId: string,
  nextStatus: Extract<PurchaseOrderStatus, "sent" | "cancelled">,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const res = await updatePurchaseOrderStatusService(
    ctx.value.organizationId,
    poId,
    nextStatus,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.purchaseOrders(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/purchase-orders`);
  return { ok: true as const, data: res.value };
}

export async function receiveGoodsAction(
  companyId: string,
  poId: string,
  input: ReceiveGoodsInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = receiveGoodsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid receipt input." };
  }

  const res = await receiveGoodsService(
    ctx.value.organizationId,
    poId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.purchaseOrders(ctx.value.organizationId));
  updateTag(CACHE_TAGS.products(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/purchase-orders`);
  return { ok: true as const, data: res.value };
}
