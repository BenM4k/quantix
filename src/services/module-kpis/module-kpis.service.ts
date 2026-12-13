import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { withTenantTransaction } from "@/lib/tenant-context";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  getInvoiceKpis,
  type InvoiceKpis,
  getCustomerKpis,
  type CustomerKpis,
  getOrderKpis,
  type OrderKpis,
  getQuoteKpis,
  type QuoteKpis,
  getProductKpis,
  type ProductKpis,
  getPurchasingKpis,
  type PurchasingKpis,
} from "@/dal/module-kpis/queries";

export type { InvoiceKpis, CustomerKpis, OrderKpis, QuoteKpis, ProductKpis, PurchasingKpis };

export async function fetchInvoiceKpis(orgId: string): Promise<InvoiceKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.moduleKpis(orgId), CACHE_TAGS.invoices(orgId));
  return withTenantTransaction(orgId, (tx) => getInvoiceKpis(tx, orgId));
}

export async function fetchCustomerKpis(orgId: string): Promise<CustomerKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.moduleKpis(orgId), CACHE_TAGS.customers(orgId));
  return withTenantTransaction(orgId, (tx) => getCustomerKpis(tx, orgId));
}

export async function fetchOrderKpis(orgId: string): Promise<OrderKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.moduleKpis(orgId));
  return withTenantTransaction(orgId, (tx) => getOrderKpis(tx, orgId));
}

export async function fetchQuoteKpis(orgId: string): Promise<QuoteKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.moduleKpis(orgId));
  return withTenantTransaction(orgId, (tx) => getQuoteKpis(tx, orgId));
}

export async function fetchProductKpis(orgId: string): Promise<ProductKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.moduleKpis(orgId), CACHE_TAGS.products(orgId));
  return withTenantTransaction(orgId, (tx) => getProductKpis(tx, orgId));
}

/**
 * Batched multi-module KPI fetchers to run inside a single tenant transaction,
 * avoiding concurrent transaction collisions on the pg client connection.
 */
export async function fetchSalesKpis(orgId: string) {
  "use cache";
  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.moduleKpis(orgId),
    CACHE_TAGS.invoices(orgId),
    CACHE_TAGS.customers(orgId),
  );
  return withTenantTransaction(orgId, async (tx) => {
    const invoiceKpis = await getInvoiceKpis(tx, orgId);
    const orderKpis = await getOrderKpis(tx, orgId);
    const quoteKpis = await getQuoteKpis(tx, orgId);
    const customerKpis = await getCustomerKpis(tx, orgId);
    return { invoiceKpis, orderKpis, quoteKpis, customerKpis };
  });
}

export async function fetchReportsKpis(orgId: string) {
  "use cache";
  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.moduleKpis(orgId),
    CACHE_TAGS.invoices(orgId),
    CACHE_TAGS.products(orgId),
    CACHE_TAGS.customers(orgId),
  );
  return withTenantTransaction(orgId, async (tx) => {
    const invoiceKpis = await getInvoiceKpis(tx, orgId);
    const productKpis = await getProductKpis(tx, orgId);
    const customerKpis = await getCustomerKpis(tx, orgId);
    return { invoiceKpis, productKpis, customerKpis };
  });
}

export async function fetchPurchasingKpis(orgId: string): Promise<PurchasingKpis> {
  "use cache";
  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.moduleKpis(orgId),
    CACHE_TAGS.vendors(orgId),
    CACHE_TAGS.purchaseOrders(orgId),
    CACHE_TAGS.vendorBills(orgId),
  );
  return withTenantTransaction(orgId, (tx) => getPurchasingKpis(tx, orgId));
}
