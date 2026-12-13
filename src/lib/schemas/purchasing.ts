import { z } from "zod";

export const createVendorSchema = z.object({
  name: z.string().trim().min(1, "Vendor name is required"),
  email: z.union([z.string().trim().email("Invalid email format"), z.literal(""), z.null()]).optional(),
  phone: z.union([z.string().trim(), z.null()]).optional(),
  taxId: z.union([z.string().trim(), z.null()]).optional(),
  paymentTermsDays: z.number().int().min(0).max(365).optional(),
});

export const updateVendorSchema = createVendorSchema.partial().extend({
  active: z.boolean().optional(),
});

export type CreateVendorInputSchema = z.infer<typeof createVendorSchema>;
export type UpdateVendorInputSchema = z.infer<typeof updateVendorSchema>;

export const purchaseOrderLineSchema = z.object({
  productId: z.string().uuid("Product is required"),
  description: z.string().trim().min(1, "Description is required"),
  quantityOrdered: z.number().positive("Quantity ordered must be positive"),
  unitCost: z.number().min(0, "Unit cost must be non-negative"),
  taxRateId: z.string().uuid().nullable().optional(),
});

export const createPurchaseOrderSchema = z.object({
  vendorId: z.string().uuid("Vendor is required"),
  orderDate: z.string().min(1, "Order date is required"),
  expectedDate: z.union([z.string(), z.null()]).optional(),
  notes: z.union([z.string(), z.null()]).optional(),
  lines: z.array(purchaseOrderLineSchema).min(1, "At least one line item is required"),
});

export type CreatePurchaseOrderInputSchema = z.infer<typeof createPurchaseOrderSchema>;

export const receiveGoodsLineSchema = z.object({
  purchaseOrderLineId: z.string().uuid("PO line is required"),
  quantityReceived: z.number().positive("Quantity received must be positive"),
  unitCost: z.number().min(0).optional(),
});

export const receiveGoodsSchema = z.object({
  receiptDate: z.string().min(1, "Receipt date is required"),
  warehouseId: z.string().uuid().nullable().optional(),
  notes: z.union([z.string(), z.null()]).optional(),
  idempotencyKey: z.string().uuid().nullable().optional(),
  lines: z.array(receiveGoodsLineSchema).min(1, "Select at least one item to receive"),
});

export type ReceiveGoodsInputSchema = z.infer<typeof receiveGoodsSchema>;

export const vendorBillLineSchema = z.object({
  purchaseOrderLineId: z.string().uuid().nullable().optional(),
  productId: z.string().uuid().nullable().optional(),
  expenseAccountId: z.string().uuid().nullable().optional(),
  description: z.string().trim().min(1, "Description is required"),
  quantity: z.number().positive("Quantity must be positive"),
  unitPrice: z.number().min(0, "Unit price must be non-negative"),
  taxRateId: z.string().uuid().nullable().optional(),
});

export const createVendorBillSchema = z.object({
  vendorId: z.string().uuid("Vendor is required"),
  vendorInvoiceRef: z.union([z.string().trim(), z.null()]).optional(),
  billDate: z.string().min(1, "Bill date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  sourcePurchaseOrderId: z.string().uuid().nullable().optional(),
  notes: z.union([z.string(), z.null()]).optional(),
  idempotencyKey: z.string().uuid().nullable().optional(),
  lines: z.array(vendorBillLineSchema).min(1, "At least one line item is required"),
});

export type CreateVendorBillInputSchema = z.infer<typeof createVendorBillSchema>;

export const voidVendorBillSchema = z.object({
  billId: z.string().uuid("Invalid vendor bill ID"),
  reason: z.string().trim().min(1, "A reason is required to void a vendor bill."),
});

export const recordVendorPaymentSchema = z.object({
  amount: z.number().positive("Payment amount must be greater than zero"),
  paidAt: z.string().optional(),
  method: z.enum(["bank_transfer", "cash", "card", "other"]),
  reference: z.union([z.string().trim(), z.null()]).optional(),
  idempotencyKey: z.string().uuid().nullable().optional(),
});

export type RecordVendorPaymentInputSchema = z.infer<typeof recordVendorPaymentSchema>;
