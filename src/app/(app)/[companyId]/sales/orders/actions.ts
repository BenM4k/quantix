"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { createSalesOrderSchema } from "@/lib/schemas/sales";
import {
  createSalesOrderService,
  updateSalesOrderService,
  updateOrderStatusService,
  type CreateOrderInput,
} from "@/services/sales/sales-order.service";
import { createInvoiceService } from "@/services/sales/invoice.service";
import { type OrderStatus, orderStatusEnum } from "@/services/drizzle/schemas";

const orderStatusSchema = z.enum(orderStatusEnum.enumValues);
const uuidSchema = z.string().uuid("Invalid ID");

export async function createSalesOrderAction(companyId: string, input: CreateOrderInput) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const validated = createSalesOrderSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid order input." };
  }

  const res = await createSalesOrderService(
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

export async function updateSalesOrderAction(
  companyId: string,
  orderId: string,
  input: CreateOrderInput,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(orderId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid order ID." };

  const validated = createSalesOrderSchema.safeParse(input);
  if (!validated.success) {
    return { ok: false as const, error: validated.error.issues[0]?.message || "Invalid order input." };
  }

  const res = await updateSalesOrderService(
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

export async function updateOrderStatusAction(
  companyId: string,
  orderId: string,
  status: OrderStatus,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(orderId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid order ID." };

  const statusCheck = orderStatusSchema.safeParse(status);
  if (!statusCheck.success) return { ok: false as const, error: "Invalid order status." };

  const res = await updateOrderStatusService(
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

export async function convertOrderToInvoiceAction(companyId: string, orderId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const idCheck = uuidSchema.safeParse(orderId);
  if (!idCheck.success) return { ok: false as const, error: "Invalid order ID." };

  const todayStr = new Date().toISOString().split("T")[0];
  const dueDateStr = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const res = await createInvoiceService(
    ctx.value.organizationId,
    {
      customerId: "", // Resolved inside createInvoiceService when sourceOrderId is present
      issueDate: todayStr,
      dueDate: dueDateStr,
      sourceOrderId: idCheck.data,
      lines: [],
    },
    ctx.value.userId,
    ctx.value.role,
  );

  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.invoices(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  updateTag(CACHE_TAGS.dashboardKpis(ctx.value.organizationId));
  return { ok: true as const, data: res.value };
}
