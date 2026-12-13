import "server-only";

import { and, asc, eq, gte, lte, ne, sql, sum } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import {
  customer,
  invoice,
  journalEntry,
  journalEntryLine,
  ledgerAccount,
  payment,
  product,
  productStockSummary,
  warehouse,
  vendor,
  vendorBill,
  vendorPayment,
  type LedgerAccountType,
  type NormalBalance,
} from "@/services/drizzle/schemas";

export interface AccountBalanceRow {
  accountId: string;
  code: string;
  name: string;
  type: LedgerAccountType;
  normalBalance: NormalBalance;
  totalDebit: number;
  totalCredit: number;
}

export interface OutstandingInvoiceRow {
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  total: number;
  paidAmount: number;
  balanceDue: number;
}

export interface OutstandingVendorBillRow {
  billId: string;
  billNumber: string;
  vendorId: string;
  vendorName: string;
  billDate: string;
  dueDate: string;
  total: number;
  paidAmount: number;
  balanceDue: number;
}

export interface StockValuationRawRow {
  productId: string;
  sku: string;
  productName: string;
  uom: string;
  warehouseId: string;
  warehouseName: string;
  quantityOnHand: number;
  averageCost: number;
  reorderThreshold: number | null;
}

export async function getAccountBalancesInRange(
  tx: Tx,
  organizationId: string,
  range: { startDate: string; endDate: string },
): Promise<AccountBalanceRow[]> {
  const rows = await tx
    .select({
      accountId: ledgerAccount.id,
      code: ledgerAccount.code,
      name: ledgerAccount.name,
      type: ledgerAccount.type,
      normalBalance: ledgerAccount.normalBalance,
      totalDebit: sum(journalEntryLine.debit),
      totalCredit: sum(journalEntryLine.credit),
    })
    .from(journalEntryLine)
    .innerJoin(
      journalEntry,
      and(
        eq(journalEntryLine.journalEntryId, journalEntry.id),
        eq(journalEntry.organizationId, organizationId),
      ),
    )
    .innerJoin(
      ledgerAccount,
      and(
        eq(journalEntryLine.ledgerAccountId, ledgerAccount.id),
        eq(ledgerAccount.organizationId, organizationId),
      ),
    )
    .where(
      and(
        eq(journalEntryLine.organizationId, organizationId),
        eq(journalEntry.status, "posted"),
        gte(journalEntry.entryDate, range.startDate),
        lte(journalEntry.entryDate, range.endDate),
      ),
    )
    .groupBy(
      ledgerAccount.id,
      ledgerAccount.code,
      ledgerAccount.name,
      ledgerAccount.type,
      ledgerAccount.normalBalance,
    )
    .orderBy(asc(ledgerAccount.code));

  return rows.map((r) => ({
    accountId: r.accountId,
    code: r.code,
    name: r.name,
    type: r.type,
    normalBalance: r.normalBalance,
    totalDebit: Number(r.totalDebit ?? 0),
    totalCredit: Number(r.totalCredit ?? 0),
  }));
}

export async function getAccountBalancesAsOf(
  tx: Tx,
  organizationId: string,
  asOfDate: string,
): Promise<AccountBalanceRow[]> {
  const rows = await tx
    .select({
      accountId: ledgerAccount.id,
      code: ledgerAccount.code,
      name: ledgerAccount.name,
      type: ledgerAccount.type,
      normalBalance: ledgerAccount.normalBalance,
      totalDebit: sum(journalEntryLine.debit),
      totalCredit: sum(journalEntryLine.credit),
    })
    .from(journalEntryLine)
    .innerJoin(
      journalEntry,
      and(
        eq(journalEntryLine.journalEntryId, journalEntry.id),
        eq(journalEntry.organizationId, organizationId),
      ),
    )
    .innerJoin(
      ledgerAccount,
      and(
        eq(journalEntryLine.ledgerAccountId, ledgerAccount.id),
        eq(ledgerAccount.organizationId, organizationId),
      ),
    )
    .where(
      and(
        eq(journalEntryLine.organizationId, organizationId),
        eq(journalEntry.status, "posted"),
        lte(journalEntry.entryDate, asOfDate),
      ),
    )
    .groupBy(
      ledgerAccount.id,
      ledgerAccount.code,
      ledgerAccount.name,
      ledgerAccount.type,
      ledgerAccount.normalBalance,
    )
    .orderBy(asc(ledgerAccount.code));

  return rows.map((r) => ({
    accountId: r.accountId,
    code: r.code,
    name: r.name,
    type: r.type,
    normalBalance: r.normalBalance,
    totalDebit: Number(r.totalDebit ?? 0),
    totalCredit: Number(r.totalCredit ?? 0),
  }));
}

export async function getOutstandingInvoicesAsOf(
  tx: Tx,
  organizationId: string,
  asOfDate: string,
): Promise<OutstandingInvoiceRow[]> {
  const asOfEnd = new Date(`${asOfDate}T23:59:59.999Z`);

  const rows = await tx
    .select({
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      customerName: customer.name,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      total: invoice.total,
      paidAmount: sql<string>`COALESCE((
        SELECT SUM(${payment.amount})
        FROM ${payment}
        WHERE ${payment.invoiceId} = ${invoice.id}
          AND ${payment.organizationId} = ${organizationId}
          AND ${payment.paidAt} <= ${asOfEnd}
      ), 0)::text`,
    })
    .from(invoice)
    .innerJoin(
      customer,
      and(
        eq(invoice.customerId, customer.id),
        eq(customer.organizationId, organizationId),
      ),
    )
    .where(
      and(
        eq(invoice.organizationId, organizationId),
        ne(invoice.status, "void"),
        lte(invoice.issueDate, asOfDate),
      ),
    )
    .orderBy(asc(invoice.dueDate), asc(invoice.invoiceNumber));

  return rows
    .map((r) => {
      const total = Number(r.total ?? 0);
      const paidAmount = Number(r.paidAmount ?? 0);
      const balanceDue = Math.round((total - paidAmount) * 10000) / 10000;
      return {
        invoiceId: r.invoiceId,
        invoiceNumber: r.invoiceNumber,
        customerId: r.customerId,
        customerName: r.customerName,
        issueDate: r.issueDate,
        dueDate: r.dueDate,
        total,
        paidAmount,
        balanceDue,
      };
    })
    .filter((r) => r.balanceDue > 0.005);
}

export async function getStockValuationRows(
  tx: Tx,
  organizationId: string,
): Promise<StockValuationRawRow[]> {
  const rows = await tx
    .select({
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      uom: product.uom,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      quantityOnHand: productStockSummary.quantityOnHand,
      averageCost: productStockSummary.averageCost,
      reorderThreshold: product.reorderThreshold,
    })
    .from(productStockSummary)
    .innerJoin(
      product,
      and(
        eq(productStockSummary.productId, product.id),
        eq(product.organizationId, organizationId),
      ),
    )
    .innerJoin(
      warehouse,
      and(
        eq(productStockSummary.warehouseId, warehouse.id),
        eq(warehouse.organizationId, organizationId),
      ),
    )
    .where(
      and(
        eq(productStockSummary.organizationId, organizationId),
        eq(product.active, true),
      ),
    )
    .orderBy(asc(product.sku), asc(warehouse.name));

  return rows.map((r) => ({
    productId: r.productId,
    sku: r.sku,
    productName: r.productName,
    uom: r.uom,
    warehouseId: r.warehouseId,
    warehouseName: r.warehouseName,
    quantityOnHand: Number(r.quantityOnHand ?? 0),
    averageCost: Number(r.averageCost ?? 0),
    reorderThreshold: r.reorderThreshold !== null ? Number(r.reorderThreshold) : null,
  }));
}

export async function getOutstandingVendorBillsAsOf(
  tx: Tx,
  organizationId: string,
  asOfDate: string,
): Promise<OutstandingVendorBillRow[]> {
  const asOfEnd = new Date(`${asOfDate}T23:59:59.999Z`);

  const rows = await tx
    .select({
      billId: vendorBill.id,
      billNumber: vendorBill.billNumber,
      vendorId: vendorBill.vendorId,
      vendorName: vendor.name,
      billDate: vendorBill.billDate,
      dueDate: vendorBill.dueDate,
      total: vendorBill.total,
      paidAmount: sql<string>`COALESCE((
        SELECT SUM(${vendorPayment.amount})
        FROM ${vendorPayment}
        WHERE ${vendorPayment.vendorBillId} = ${vendorBill.id}
          AND ${vendorPayment.organizationId} = ${organizationId}
          AND ${vendorPayment.paidAt} <= ${asOfEnd}
      ), 0)::text`,
    })
    .from(vendorBill)
    .innerJoin(
      vendor,
      and(eq(vendorBill.vendorId, vendor.id), eq(vendor.organizationId, organizationId)),
    )
    .where(
      and(
        eq(vendorBill.organizationId, organizationId),
        ne(vendorBill.status, "void"),
        lte(vendorBill.billDate, asOfDate),
      ),
    )
    .orderBy(asc(vendorBill.dueDate), asc(vendorBill.billNumber));

  return rows
    .map((r) => {
      const total = Number(r.total ?? 0);
      const paidAmount = Number(r.paidAmount ?? 0);
      const balanceDue = Math.round((total - paidAmount) * 10000) / 10000;
      return {
        billId: r.billId,
        billNumber: r.billNumber,
        vendorId: r.vendorId,
        vendorName: r.vendorName,
        billDate: r.billDate,
        dueDate: r.dueDate,
        total,
        paidAmount,
        balanceDue,
      };
    })
    .filter((r) => r.balanceDue > 0.005);
}
