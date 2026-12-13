import "server-only";

import { and, asc, desc, eq, ilike } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import {
  goodsReceipt,
  goodsReceiptLine,
  product,
  purchaseOrder,
  purchaseOrderLine,
  vendor,
  warehouse,
  type GoodsReceipt,
  type GoodsReceiptLine,
  type NewGoodsReceipt,
  type NewGoodsReceiptLine,
  type NewPurchaseOrder,
  type NewPurchaseOrderLine,
  type PurchaseOrder,
  type PurchaseOrderLine,
  type PurchaseOrderStatus,
} from "@/services/drizzle/schemas";

export type PurchaseOrderSummary = PurchaseOrder & {
  vendorName: string;
};

export type PurchaseOrderLineWithProduct = PurchaseOrderLine & {
  productName: string;
  productSku: string;
};

export type GoodsReceiptWithLines = GoodsReceipt & {
  warehouseName: string;
  lines: GoodsReceiptLine[];
};

export type PurchaseOrderDetail = PurchaseOrder & {
  vendorName: string;
  vendorEmail: string | null;
  lines: PurchaseOrderLineWithProduct[];
  receipts: GoodsReceiptWithLines[];
};

export async function getPurchaseOrders(
  tx: Tx,
  organizationId: string,
  options?: { search?: string; status?: string; vendorId?: string },
): Promise<PurchaseOrderSummary[]> {
  const conditions = [eq(purchaseOrder.organizationId, organizationId)];
  if (options?.status && options.status !== "all") {
    conditions.push(eq(purchaseOrder.status, options.status as PurchaseOrderStatus));
  }
  if (options?.vendorId && options.vendorId !== "all") {
    conditions.push(eq(purchaseOrder.vendorId, options.vendorId));
  }
  if (options?.search?.trim()) {
    conditions.push(ilike(purchaseOrder.poNumber, `%${options.search.trim()}%`));
  }

  const rows = await tx
    .select({
      id: purchaseOrder.id,
      organizationId: purchaseOrder.organizationId,
      vendorId: purchaseOrder.vendorId,
      poNumber: purchaseOrder.poNumber,
      orderDate: purchaseOrder.orderDate,
      expectedDate: purchaseOrder.expectedDate,
      status: purchaseOrder.status,
      subtotal: purchaseOrder.subtotal,
      taxTotal: purchaseOrder.taxTotal,
      total: purchaseOrder.total,
      notes: purchaseOrder.notes,
      createdBy: purchaseOrder.createdBy,
      createdAt: purchaseOrder.createdAt,
      updatedAt: purchaseOrder.updatedAt,
      vendorName: vendor.name,
    })
    .from(purchaseOrder)
    .leftJoin(
      vendor,
      and(eq(vendor.id, purchaseOrder.vendorId), eq(vendor.organizationId, organizationId)),
    )
    .where(and(...conditions))
    .orderBy(desc(purchaseOrder.createdAt));

  return rows.map((r) => ({ ...r, vendorName: r.vendorName ?? "Unknown" }));
}

export async function getPurchaseOrderById(
  tx: Tx,
  organizationId: string,
  poId: string,
): Promise<PurchaseOrderDetail | undefined> {
  const [header] = await tx
    .select({
      po: purchaseOrder,
      vendorName: vendor.name,
      vendorEmail: vendor.email,
    })
    .from(purchaseOrder)
    .leftJoin(
      vendor,
      and(eq(vendor.id, purchaseOrder.vendorId), eq(vendor.organizationId, organizationId)),
    )
    .where(and(eq(purchaseOrder.organizationId, organizationId), eq(purchaseOrder.id, poId)))
    .limit(1);

  if (!header) return undefined;

  const [lines, receipts, grnLines] = await Promise.all([
    tx
      .select({
        line: purchaseOrderLine,
        productName: product.name,
        productSku: product.sku,
      })
      .from(purchaseOrderLine)
      .leftJoin(
        product,
        and(eq(product.id, purchaseOrderLine.productId), eq(product.organizationId, organizationId)),
      )
      .where(
        and(
          eq(purchaseOrderLine.organizationId, organizationId),
          eq(purchaseOrderLine.purchaseOrderId, poId),
        ),
      )
      .orderBy(asc(purchaseOrderLine.lineOrder)),
    tx
      .select({
        receipt: goodsReceipt,
        warehouseName: warehouse.name,
      })
      .from(goodsReceipt)
      .leftJoin(
        warehouse,
        and(eq(warehouse.id, goodsReceipt.warehouseId), eq(warehouse.organizationId, organizationId)),
      )
      .where(
        and(
          eq(goodsReceipt.organizationId, organizationId),
          eq(goodsReceipt.purchaseOrderId, poId),
        ),
      )
      .orderBy(desc(goodsReceipt.createdAt)),
    tx
      .select()
      .from(goodsReceiptLine)
      .where(eq(goodsReceiptLine.organizationId, organizationId)),
  ]);

  return {
    ...header.po,
    vendorName: header.vendorName ?? "Unknown",
    vendorEmail: header.vendorEmail ?? null,
    lines: lines.map((l) => ({
      ...l.line,
      productName: l.productName ?? "Product",
      productSku: l.productSku ?? "",
    })),
    receipts: receipts.map((r) => ({
      ...r.receipt,
      warehouseName: r.warehouseName ?? "Main Warehouse",
      lines: grnLines.filter((gl) => gl.goodsReceiptId === r.receipt.id),
    })),
  };
}

export async function insertPurchaseOrderWithLines(
  tx: Tx,
  header: NewPurchaseOrder,
  lines: Omit<NewPurchaseOrderLine, "purchaseOrderId">[],
): Promise<PurchaseOrder> {
  const [created] = await tx.insert(purchaseOrder).values(header).returning();
  if (lines.length > 0) {
    await tx.insert(purchaseOrderLine).values(
      lines.map((l) => ({
        ...l,
        purchaseOrderId: created.id,
      })),
    );
  }
  return created;
}

export async function updatePurchaseOrderStatus(
  tx: Tx,
  organizationId: string,
  poId: string,
  status: PurchaseOrderStatus,
): Promise<PurchaseOrder | undefined> {
  const [updated] = await tx
    .update(purchaseOrder)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(purchaseOrder.organizationId, organizationId), eq(purchaseOrder.id, poId)))
    .returning();
  return updated;
}

export async function updatePurchaseOrderLineQuantities(
  tx: Tx,
  organizationId: string,
  lineId: string,
  patch: Partial<{ quantityReceived: string; quantityBilled: string }>,
): Promise<void> {
  await tx
    .update(purchaseOrderLine)
    .set({ ...patch, updatedAt: new Date() })
    .where(
      and(
        eq(purchaseOrderLine.organizationId, organizationId),
        eq(purchaseOrderLine.id, lineId),
      ),
    );
}

export async function getGoodsReceiptByIdempotencyKey(
  tx: Tx,
  organizationId: string,
  idempotencyKey: string,
): Promise<GoodsReceipt | undefined> {
  const [row] = await tx
    .select()
    .from(goodsReceipt)
    .where(
      and(
        eq(goodsReceipt.organizationId, organizationId),
        eq(goodsReceipt.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);
  return row;
}

export async function insertGoodsReceiptWithLines(
  tx: Tx,
  header: NewGoodsReceipt,
  lines: Omit<NewGoodsReceiptLine, "goodsReceiptId">[],
): Promise<GoodsReceipt> {
  const [created] = await tx.insert(goodsReceipt).values(header).returning();
  if (lines.length > 0) {
    await tx.insert(goodsReceiptLine).values(
      lines.map((l) => ({
        ...l,
        goodsReceiptId: created.id,
      })),
    );
  }
  return created;
}

export async function updateGoodsReceiptJournalEntryId(
  tx: Tx,
  organizationId: string,
  grnId: string,
  journalEntryId: string,
): Promise<void> {
  await tx
    .update(goodsReceipt)
    .set({ journalEntryId, updatedAt: new Date() })
    .where(and(eq(goodsReceipt.organizationId, organizationId), eq(goodsReceipt.id, grnId)));
}
