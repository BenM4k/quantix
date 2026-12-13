import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import {
  money,
  organizationColumn,
  quantity,
  timestamps,
  uuidPk,
} from "./shared.schema";
import {
  paymentMethodEnum,
  purchaseOrderStatusEnum,
  vendorBillStatusEnum,
} from "./tables.enums";

/* ============================================================
 * Vendor
 * ============================================================ */

export const vendor = pgTable(
  "vendor",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    taxId: text("tax_id"),
    paymentTermsDays: integer("payment_terms_days").notNull().default(30),
    active: boolean("active").notNull().default(true),
    ...timestamps(),
  },
  (table) => [
    unique("vendor_org_id_unique").on(table.organizationId, table.id),
    index("vendor_org_idx").on(table.organizationId),
    index("vendor_active_idx").on(table.organizationId, table.active),
    index("vendor_email_idx").on(table.organizationId, table.email),
  ],
);

/* ============================================================
 * Purchase Order
 * ============================================================ */

export const purchaseOrder = pgTable(
  "purchase_order",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    vendorId: uuid("vendor_id").notNull(),
    poNumber: text("po_number").notNull(),
    orderDate: date("order_date").notNull(),
    expectedDate: date("expected_date"),
    status: purchaseOrderStatusEnum("status").notNull().default("draft"),
    subtotal: money("subtotal").notNull().default("0"),
    taxTotal: money("tax_total").notNull().default("0"),
    total: money("total").notNull().default("0"),
    notes: text("notes"),
    createdBy: text("created_by").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("purchase_order_org_number_unique").on(
      table.organizationId,
      table.poNumber,
    ),
    unique("purchase_order_org_id_unique").on(table.organizationId, table.id),
    index("purchase_order_org_idx").on(table.organizationId),
    index("purchase_order_vendor_idx").on(table.organizationId, table.vendorId),
    index("purchase_order_status_idx").on(table.organizationId, table.status),
  ],
);

/* ============================================================
 * Purchase Order Lines
 * ============================================================ */

export const purchaseOrderLine = pgTable(
  "purchase_order_line",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    purchaseOrderId: uuid("purchase_order_id").notNull(),
    productId: uuid("product_id").notNull(),
    description: text("description").notNull(),
    quantityOrdered: quantity("quantity_ordered").notNull(),
    quantityReceived: quantity("quantity_received").notNull().default("0"),
    quantityBilled: quantity("quantity_billed").notNull().default("0"),
    unitCost: money("unit_cost").notNull(),
    taxRateId: uuid("tax_rate_id"),
    taxAmount: money("tax_amount").notNull().default("0"),
    lineTotal: money("line_total").notNull(),
    lineOrder: integer("line_order").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("purchase_order_line_org_id_unique").on(
      table.organizationId,
      table.id,
    ),
    index("purchase_order_line_po_idx").on(
      table.purchaseOrderId,
      table.lineOrder,
    ),
    index("purchase_order_line_product_idx").on(
      table.organizationId,
      table.productId,
    ),
  ],
);

/* ============================================================
 * Goods Receipt Note (GRN)
 * ============================================================ */

export const goodsReceipt = pgTable(
  "goods_receipt",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    purchaseOrderId: uuid("purchase_order_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),
    receiptNumber: text("receipt_number").notNull(),
    receiptDate: date("receipt_date").notNull(),
    journalEntryId: uuid("journal_entry_id"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key"),
    createdBy: text("created_by").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("goods_receipt_org_number_unique").on(
      table.organizationId,
      table.receiptNumber,
    ),
    unique("goods_receipt_org_id_unique").on(table.organizationId, table.id),
    unique("goods_receipt_org_idempotency_unique").on(
      table.organizationId,
      table.idempotencyKey,
    ),
    index("goods_receipt_po_idx").on(
      table.organizationId,
      table.purchaseOrderId,
    ),
    index("goods_receipt_date_idx").on(table.organizationId, table.receiptDate),
  ],
);

/* ============================================================
 * Goods Receipt Lines
 * ============================================================ */

export const goodsReceiptLine = pgTable(
  "goods_receipt_line",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    goodsReceiptId: uuid("goods_receipt_id").notNull(),
    purchaseOrderLineId: uuid("purchase_order_line_id").notNull(),
    productId: uuid("product_id").notNull(),
    quantityReceived: quantity("quantity_received").notNull(),
    unitCost: money("unit_cost").notNull(),
    lineTotal: money("line_total").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("goods_receipt_line_org_id_unique").on(
      table.organizationId,
      table.id,
    ),
    index("goods_receipt_line_grn_idx").on(table.goodsReceiptId),
    index("goods_receipt_line_po_line_idx").on(
      table.organizationId,
      table.purchaseOrderLineId,
    ),
  ],
);

/* ============================================================
 * Vendor Bill (AP Invoice)
 * ============================================================ */

export const vendorBill = pgTable(
  "vendor_bill",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    vendorId: uuid("vendor_id").notNull(),
    fiscalPeriodId: uuid("fiscal_period_id").notNull(),
    billNumber: text("bill_number").notNull(),
    vendorInvoiceRef: text("vendor_invoice_ref"),
    status: vendorBillStatusEnum("status").notNull().default("unpaid"),
    billDate: date("bill_date").notNull(),
    dueDate: date("due_date").notNull(),
    subtotal: money("subtotal").notNull().default("0"),
    taxTotal: money("tax_total").notNull().default("0"),
    total: money("total").notNull().default("0"),
    journalEntryId: uuid("journal_entry_id"),
    sourcePurchaseOrderId: uuid("source_purchase_order_id"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key"),
    createdBy: text("created_by").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("vendor_bill_org_number_unique").on(
      table.organizationId,
      table.billNumber,
    ),
    unique("vendor_bill_org_id_unique").on(table.organizationId, table.id),
    unique("vendor_bill_org_idempotency_unique").on(
      table.organizationId,
      table.idempotencyKey,
    ),
    index("vendor_bill_vendor_idx").on(table.organizationId, table.vendorId),
    index("vendor_bill_status_idx").on(table.organizationId, table.status),
    index("vendor_bill_outstanding_idx").on(
      table.organizationId,
      table.status,
      table.dueDate,
    ),
    index("vendor_bill_period_idx").on(table.fiscalPeriodId),
    index("vendor_bill_source_po_idx").on(
      table.organizationId,
      table.sourcePurchaseOrderId,
    ),
  ],
);

/* ============================================================
 * Vendor Bill Lines
 * ============================================================ */

export const vendorBillLine = pgTable(
  "vendor_bill_line",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    vendorBillId: uuid("vendor_bill_id").notNull(),
    purchaseOrderLineId: uuid("purchase_order_line_id"),
    productId: uuid("product_id"),
    expenseAccountId: uuid("expense_account_id"),
    description: text("description").notNull(),
    quantity: quantity("quantity").notNull(),
    unitPrice: money("unit_price").notNull(),
    taxRateId: uuid("tax_rate_id"),
    taxAmount: money("tax_amount").notNull().default("0"),
    lineTotal: money("line_total").notNull(),
    lineOrder: integer("line_order").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("vendor_bill_line_org_id_unique").on(
      table.organizationId,
      table.id,
    ),
    index("vendor_bill_line_bill_idx").on(table.vendorBillId, table.lineOrder),
    index("vendor_bill_line_po_line_idx").on(
      table.organizationId,
      table.purchaseOrderLineId,
    ),
    index("vendor_bill_line_product_idx").on(
      table.organizationId,
      table.productId,
    ),
  ],
);

/* ============================================================
 * Vendor Payment
 * ============================================================ */

export const vendorPayment = pgTable(
  "vendor_payment",
  {
    id: uuidPk(),
    organizationId: organizationColumn(),
    vendorBillId: uuid("vendor_bill_id").notNull(),
    amount: money("amount").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
    method: paymentMethodEnum("method").notNull(),
    reference: text("reference"),
    journalEntryId: uuid("journal_entry_id"),
    idempotencyKey: text("idempotency_key"),
    createdBy: text("created_by").notNull(),
    ...timestamps(),
  },
  (table) => [
    unique("vendor_payment_org_id_unique").on(table.organizationId, table.id),
    unique("vendor_payment_org_idempotency_unique").on(
      table.organizationId,
      table.idempotencyKey,
    ),
    index("vendor_payment_bill_idx").on(
      table.organizationId,
      table.vendorBillId,
    ),
    index("vendor_payment_date_idx").on(table.organizationId, table.paidAt),
  ],
);

/* ============================================================
 * Types
 * ============================================================ */

export type Vendor = typeof vendor.$inferSelect;
export type NewVendor = typeof vendor.$inferInsert;

export type PurchaseOrder = typeof purchaseOrder.$inferSelect;
export type NewPurchaseOrder = typeof purchaseOrder.$inferInsert;

export type PurchaseOrderLine = typeof purchaseOrderLine.$inferSelect;
export type NewPurchaseOrderLine = typeof purchaseOrderLine.$inferInsert;

export type GoodsReceipt = typeof goodsReceipt.$inferSelect;
export type NewGoodsReceipt = typeof goodsReceipt.$inferInsert;

export type GoodsReceiptLine = typeof goodsReceiptLine.$inferSelect;
export type NewGoodsReceiptLine = typeof goodsReceiptLine.$inferInsert;

export type VendorBill = typeof vendorBill.$inferSelect;
export type NewVendorBill = typeof vendorBill.$inferInsert;

export type VendorBillLine = typeof vendorBillLine.$inferSelect;
export type NewVendorBillLine = typeof vendorBillLine.$inferInsert;

export type VendorPayment = typeof vendorPayment.$inferSelect;
export type NewVendorPayment = typeof vendorPayment.$inferInsert;
