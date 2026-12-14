import "server-only";

import { eq, and, inArray, count, sum, lte, gte, ne, sql } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import {
  invoice,
  salesOrder,
  product,
  customer,
  quote,
  vendor,
  purchaseOrder,
  vendorBill,
  vendorPayment,
} from "@/services/drizzle/schemas";

// ─── Invoice KPIs ─────────────────────────────────────────────────────────────
export type InvoiceKpis = {
  totalRevenue: number;
  outstanding: number;
  paidThisMonth: number;
  overdueCount: number;
};

export async function getInvoiceKpis(tx: Tx, organizationId: string): Promise<InvoiceKpis> {
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const totalRev = await tx
    .select({ v: sum(invoice.total) })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), eq(invoice.status, "paid")));
  const outstanding = await tx
    .select({ v: sum(invoice.total) })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), inArray(invoice.status, ["unpaid", "sent", "partial"])));
  const paidMonth = await tx
    .select({ v: sum(invoice.total) })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), eq(invoice.status, "paid"), gte(invoice.issueDate, firstOfMonth)));
  const overdueRows = await tx
    .select({ v: count() })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), inArray(invoice.status, ["unpaid", "sent", "partial"]), lte(invoice.dueDate, today)));

  return {
    totalRevenue: Number(totalRev[0]?.v ?? 0),
    outstanding: Number(outstanding[0]?.v ?? 0),
    paidThisMonth: Number(paidMonth[0]?.v ?? 0),
    overdueCount: Number(overdueRows[0]?.v ?? 0),
  };
}

// ─── Customer KPIs ────────────────────────────────────────────────────────────
export type CustomerKpis = {
  total: number;
  active: number;
  avgPaymentTerms: number;
};

export async function getCustomerKpis(tx: Tx, organizationId: string): Promise<CustomerKpis> {
  const total = await tx
    .select({ v: count() })
    .from(customer)
    .where(eq(customer.organizationId, organizationId));
  const active = await tx
    .select({ v: count() })
    .from(customer)
    .where(and(eq(customer.organizationId, organizationId), eq(customer.active, true)));
  const avgTerms = await tx
    .select({ v: sql<number>`COALESCE(AVG(${customer.paymentTermsDays}), 0)::integer` })
    .from(customer)
    .where(and(eq(customer.organizationId, organizationId), eq(customer.active, true)));
  return {
    total: Number(total[0]?.v ?? 0),
    active: Number(active[0]?.v ?? 0),
    avgPaymentTerms: Number(avgTerms[0]?.v ?? 0),
  };
}

// ─── Order KPIs ───────────────────────────────────────────────────────────────
export type OrderKpis = {
  total: number;
  confirmed: number;
  converted: number;
  cancelled: number;
};

export async function getOrderKpis(tx: Tx, organizationId: string): Promise<OrderKpis> {
  const total = await tx
    .select({ v: count() })
    .from(salesOrder)
    .where(eq(salesOrder.organizationId, organizationId));
  const confirmed = await tx
    .select({ v: count() })
    .from(salesOrder)
    .where(and(eq(salesOrder.organizationId, organizationId), eq(salesOrder.status, "confirmed")));
  const converted = await tx
    .select({ v: count() })
    .from(salesOrder)
    .where(and(eq(salesOrder.organizationId, organizationId), eq(salesOrder.status, "converted")));
  const cancelled = await tx
    .select({ v: count() })
    .from(salesOrder)
    .where(and(eq(salesOrder.organizationId, organizationId), eq(salesOrder.status, "cancelled")));
  return {
    total: Number(total[0]?.v ?? 0),
    confirmed: Number(confirmed[0]?.v ?? 0),
    converted: Number(converted[0]?.v ?? 0),
    cancelled: Number(cancelled[0]?.v ?? 0),
  };
}

// ─── Quote KPIs ───────────────────────────────────────────────────────────────
export type QuoteKpis = {
  total: number;
  accepted: number;
  pending: number;
  expired: number;
};

export async function getQuoteKpis(tx: Tx, organizationId: string): Promise<QuoteKpis> {
  const total = await tx
    .select({ v: count() })
    .from(quote)
    .where(eq(quote.organizationId, organizationId));
  const accepted = await tx
    .select({ v: count() })
    .from(quote)
    .where(and(eq(quote.organizationId, organizationId), eq(quote.status, "accepted")));
  const pending = await tx
    .select({ v: count() })
    .from(quote)
    .where(and(eq(quote.organizationId, organizationId), inArray(quote.status, ["draft", "sent"])));
  const expired = await tx
    .select({ v: count() })
    .from(quote)
    .where(and(eq(quote.organizationId, organizationId), eq(quote.status, "expired")));
  return {
    total: Number(total[0]?.v ?? 0),
    accepted: Number(accepted[0]?.v ?? 0),
    pending: Number(pending[0]?.v ?? 0),
    expired: Number(expired[0]?.v ?? 0),
  };
}

// ─── Product KPIs ─────────────────────────────────────────────────────────────
export type ProductKpis = {
  total: number;
  active: number;
};

export async function getProductKpis(tx: Tx, organizationId: string): Promise<ProductKpis> {
  const total = await tx
    .select({ v: count() })
    .from(product)
    .where(eq(product.organizationId, organizationId));
  const active = await tx
    .select({ v: count() })
    .from(product)
    .where(and(eq(product.organizationId, organizationId), eq(product.active, true)));
  return {
    total: Number(total[0]?.v ?? 0),
    active: Number(active[0]?.v ?? 0),
  };
}

// ─── Purchasing KPIs ──────────────────────────────────────────────────────────
export type PurchasingKpis = {
  openApBalance: number;
  overdueBillsCount: number;
  activePosCount: number;
  activeVendorsCount: number;
  totalBilled: number;
};

export async function getPurchasingKpis(
  tx: Tx,
  organizationId: string,
): Promise<PurchasingKpis> {
  const today = new Date().toISOString().slice(0, 10);

  const billedRes = await tx
    .select({ v: sum(vendorBill.total) })
    .from(vendorBill)
    .where(and(eq(vendorBill.organizationId, organizationId), ne(vendorBill.status, "void")));
  const paidRes = await tx
    .select({ v: sum(vendorPayment.amount) })
    .from(vendorPayment)
    .where(eq(vendorPayment.organizationId, organizationId));
  const overdueRes = await tx
    .select({ v: count() })
    .from(vendorBill)
    .where(
      and(
        eq(vendorBill.organizationId, organizationId),
        inArray(vendorBill.status, ["unpaid", "partial"]),
        lte(vendorBill.dueDate, today),
      ),
    );
  const activePoRes = await tx
    .select({ v: count() })
    .from(purchaseOrder)
    .where(
      and(
        eq(purchaseOrder.organizationId, organizationId),
        inArray(purchaseOrder.status, ["draft", "sent", "partially_received"]),
      ),
    );
  const activeVendorRes = await tx
    .select({ v: count() })
    .from(vendor)
    .where(and(eq(vendor.organizationId, organizationId), eq(vendor.active, true)));

  const totalBilled = Number(billedRes[0]?.v ?? 0);
  const totalPaid = Number(paidRes[0]?.v ?? 0);

  return {
    openApBalance: Math.max(0, Math.round((totalBilled - totalPaid) * 100) / 100),
    overdueBillsCount: Number(overdueRes[0]?.v ?? 0),
    activePosCount: Number(activePoRes[0]?.v ?? 0),
    activeVendorsCount: Number(activeVendorRes[0]?.v ?? 0),
    totalBilled: Math.round(totalBilled * 100) / 100,
  };
}
