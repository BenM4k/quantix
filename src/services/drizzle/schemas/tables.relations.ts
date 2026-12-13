import { defineRelations } from "drizzle-orm";
import * as auth from "./auth.schema";
import * as company from "./company.schema";
import * as accounting from "./accounting.schema";
import * as inventory from "./inventory.schema";
import * as sales from "./sales.schema";
import * as purchasing from "./purchasing.schema";
import * as audit from "./audit.schema";
import * as future from "./future.schema";

const schema = {
  ...auth,
  ...company,
  ...accounting,
  ...inventory,
  ...sales,
  ...purchasing,
  ...audit,
  ...future,
};

export const relations = defineRelations(schema, (r) => ({
  /* --------------------------------------------------------
   * Better Auth — Passkey & Organization
   * -------------------------------------------------------- */
  passkey: {
    user: r.one.user({
      from: r.passkey.userId,
      to: r.user.id,
    }),
  },

  organization: {
    profile: r.one.companyProfile({
      from: r.organization.id,
      to: r.companyProfile.organizationId,
    }),
    features: r.many.companyFeature(),
    fiscalYears: r.many.fiscalYear(),
    sequences: r.many.numberingSequence(),
    taxRates: r.many.taxRate(),
    ledgerAccounts: r.many.ledgerAccount(),
    journalEntries: r.many.journalEntry(),
    warehouses: r.many.warehouse(),
    products: r.many.product(),
    customers: r.many.customer(),
    quotes: r.many.quote(),
    orders: r.many.salesOrder(),
    invoices: r.many.invoice(),
    vendors: r.many.vendor(),
    purchaseOrders: r.many.purchaseOrder(),
    goodsReceipts: r.many.goodsReceipt(),
    vendorBills: r.many.vendorBill(),
    vendorPayments: r.many.vendorPayment(),
    auditLogs: r.many.auditLog(),
  },

  /* --------------------------------------------------------
   * Company
   * -------------------------------------------------------- */
  companyProfile: {
    organization: r.one.organization({
      from: r.companyProfile.organizationId,
      to: r.organization.id,
    }),
  },

  companyFeature: {
    organization: r.one.organization({
      from: r.companyFeature.organizationId,
      to: r.organization.id,
    }),
  },

  fiscalYear: {
    organization: r.one.organization({
      from: r.fiscalYear.organizationId,
      to: r.organization.id,
    }),
    periods: r.many.fiscalPeriod(),
  },

  fiscalPeriod: {
    organization: r.one.organization({
      from: r.fiscalPeriod.organizationId,
      to: r.organization.id,
    }),
    fiscalYear: r.one.fiscalYear({
      from: r.fiscalPeriod.fiscalYearId,
      to: r.fiscalYear.id,
    }),
    closedByUser: r.one.user({
      from: r.fiscalPeriod.closedBy,
      to: r.user.id,
    }),
  },

  numberingSequence: {
    organization: r.one.organization({
      from: r.numberingSequence.organizationId,
      to: r.organization.id,
    }),
  },

  taxRate: {
    organization: r.one.organization({
      from: r.taxRate.organizationId,
      to: r.organization.id,
    }),
  },

  /* --------------------------------------------------------
   * Accounting
   * -------------------------------------------------------- */
  ledgerAccount: {
    organization: r.one.organization({
      from: r.ledgerAccount.organizationId,
      to: r.organization.id,
    }),
    parent: r.one.ledgerAccount({
      from: r.ledgerAccount.parentAccountId,
      to: r.ledgerAccount.id,
    }),
    children: r.many.ledgerAccount(),
    lines: r.many.journalEntryLine(),
  },

  journalEntry: {
    organization: r.one.organization({
      from: r.journalEntry.organizationId,
      to: r.organization.id,
    }),
    lines: r.many.journalEntryLine(),
  },

  journalEntryLine: {
    journal: r.one.journalEntry({
      from: r.journalEntryLine.journalEntryId,
      to: r.journalEntry.id,
    }),
    account: r.one.ledgerAccount({
      from: r.journalEntryLine.ledgerAccountId,
      to: r.ledgerAccount.id,
    }),
  },

  bankAccount: {
    ledgerAccount: r.one.ledgerAccount({
      from: r.bankAccount.ledgerAccountId,
      to: r.ledgerAccount.id,
    }),
  },

  /* --------------------------------------------------------
   * Inventory
   * -------------------------------------------------------- */
  product: {
    organization: r.one.organization({
      from: r.product.organizationId,
      to: r.organization.id,
    }),
    stockEntries: r.many.stockLedgerEntry(),
    invoiceLines: r.many.invoiceLine(),
    quoteLines: r.many.quoteLine(),
    orderLines: r.many.salesOrderLine(),
  },

  warehouse: {
    organization: r.one.organization({
      from: r.warehouse.organizationId,
      to: r.organization.id,
    }),
    stockEntries: r.many.stockLedgerEntry(),
    adjustments: r.many.stockAdjustment(),
  },

  stockLedgerEntry: {
    product: r.one.product({
      from: r.stockLedgerEntry.productId,
      to: r.product.id,
    }),
    warehouse: r.one.warehouse({
      from: r.stockLedgerEntry.warehouseId,
      to: r.warehouse.id,
    }),
  },

  productStockSummary: {
    product: r.one.product({
      from: r.productStockSummary.productId,
      to: r.product.id,
    }),
    warehouse: r.one.warehouse({
      from: r.productStockSummary.warehouseId,
      to: r.warehouse.id,
    }),
  },

  stockAdjustment: {
    warehouse: r.one.warehouse({
      from: r.stockAdjustment.warehouseId,
      to: r.warehouse.id,
    }),
  },

  /* --------------------------------------------------------
   * Sales — Customer
   * -------------------------------------------------------- */
  customer: {
    organization: r.one.organization({
      from: r.customer.organizationId,
      to: r.organization.id,
    }),
    quotes: r.many.quote(),
    orders: r.many.salesOrder(),
    invoices: r.many.invoice(),
  },

  /* --------------------------------------------------------
   * Sales — Quote
   * -------------------------------------------------------- */
  quote: {
    organization: r.one.organization({
      from: r.quote.organizationId,
      to: r.organization.id,
    }),
    customer: r.one.customer({
      from: r.quote.customerId,
      to: r.customer.id,
    }),
    lines: r.many.quoteLine(),
  },

  quoteLine: {
    quote: r.one.quote({
      from: r.quoteLine.quoteId,
      to: r.quote.id,
    }),
    product: r.one.product({
      from: r.quoteLine.productId,
      to: r.product.id,
    }),
  },

  /* --------------------------------------------------------
   * Sales — Sales Order
   * -------------------------------------------------------- */
  salesOrder: {
    organization: r.one.organization({
      from: r.salesOrder.organizationId,
      to: r.organization.id,
    }),
    customer: r.one.customer({
      from: r.salesOrder.customerId,
      to: r.customer.id,
    }),
    lines: r.many.salesOrderLine(),
  },

  salesOrderLine: {
    order: r.one.salesOrder({
      from: r.salesOrderLine.orderId,
      to: r.salesOrder.id,
    }),
    product: r.one.product({
      from: r.salesOrderLine.productId,
      to: r.product.id,
    }),
  },

  /* --------------------------------------------------------
   * Sales — Invoice
   * -------------------------------------------------------- */
  invoice: {
    organization: r.one.organization({
      from: r.invoice.organizationId,
      to: r.organization.id,
    }),
    customer: r.one.customer({
      from: r.invoice.customerId,
      to: r.customer.id,
    }),
    lines: r.many.invoiceLine(),
    payments: r.many.payment(),
    creditNotes: r.many.creditNote(),
  },

  invoiceLine: {
    invoice: r.one.invoice({
      from: r.invoiceLine.invoiceId,
      to: r.invoice.id,
    }),
    product: r.one.product({
      from: r.invoiceLine.productId,
      to: r.product.id,
    }),
  },

  payment: {
    invoice: r.one.invoice({
      from: r.payment.invoiceId,
      to: r.invoice.id,
    }),
  },

  creditNote: {
    invoice: r.one.invoice({
      from: r.creditNote.invoiceId,
      to: r.invoice.id,
    }),
  },

  /* --------------------------------------------------------
   * Purchasing & Accounts Payable
   * -------------------------------------------------------- */
  vendor: {
    organization: r.one.organization({
      from: r.vendor.organizationId,
      to: r.organization.id,
    }),
    purchaseOrders: r.many.purchaseOrder(),
    vendorBills: r.many.vendorBill(),
  },

  purchaseOrder: {
    organization: r.one.organization({
      from: r.purchaseOrder.organizationId,
      to: r.organization.id,
    }),
    vendor: r.one.vendor({
      from: r.purchaseOrder.vendorId,
      to: r.vendor.id,
    }),
    lines: r.many.purchaseOrderLine(),
    receipts: r.many.goodsReceipt(),
  },

  purchaseOrderLine: {
    purchaseOrder: r.one.purchaseOrder({
      from: r.purchaseOrderLine.purchaseOrderId,
      to: r.purchaseOrder.id,
    }),
    product: r.one.product({
      from: r.purchaseOrderLine.productId,
      to: r.product.id,
    }),
  },

  goodsReceipt: {
    organization: r.one.organization({
      from: r.goodsReceipt.organizationId,
      to: r.organization.id,
    }),
    purchaseOrder: r.one.purchaseOrder({
      from: r.goodsReceipt.purchaseOrderId,
      to: r.purchaseOrder.id,
    }),
    warehouse: r.one.warehouse({
      from: r.goodsReceipt.warehouseId,
      to: r.warehouse.id,
    }),
    lines: r.many.goodsReceiptLine(),
  },

  goodsReceiptLine: {
    goodsReceipt: r.one.goodsReceipt({
      from: r.goodsReceiptLine.goodsReceiptId,
      to: r.goodsReceipt.id,
    }),
    purchaseOrderLine: r.one.purchaseOrderLine({
      from: r.goodsReceiptLine.purchaseOrderLineId,
      to: r.purchaseOrderLine.id,
    }),
    product: r.one.product({
      from: r.goodsReceiptLine.productId,
      to: r.product.id,
    }),
  },

  vendorBill: {
    organization: r.one.organization({
      from: r.vendorBill.organizationId,
      to: r.organization.id,
    }),
    vendor: r.one.vendor({
      from: r.vendorBill.vendorId,
      to: r.vendor.id,
    }),
    lines: r.many.vendorBillLine(),
    payments: r.many.vendorPayment(),
  },

  vendorBillLine: {
    vendorBill: r.one.vendorBill({
      from: r.vendorBillLine.vendorBillId,
      to: r.vendorBill.id,
    }),
    purchaseOrderLine: r.one.purchaseOrderLine({
      from: r.vendorBillLine.purchaseOrderLineId,
      to: r.purchaseOrderLine.id,
    }),
    product: r.one.product({
      from: r.vendorBillLine.productId,
      to: r.product.id,
    }),
  },

  vendorPayment: {
    organization: r.one.organization({
      from: r.vendorPayment.organizationId,
      to: r.organization.id,
    }),
    vendorBill: r.one.vendorBill({
      from: r.vendorPayment.vendorBillId,
      to: r.vendorBill.id,
    }),
  },

  /* --------------------------------------------------------
   * Audit
   * -------------------------------------------------------- */
  auditLog: {
    organization: r.one.organization({
      from: r.auditLog.organizationId,
      to: r.organization.id,
    }),
    user: r.one.user({
      from: r.auditLog.userId,
      to: r.user.id,
    }),
  },
}));
