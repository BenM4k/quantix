import "server-only";

import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { withTenantTransaction } from "@/lib/tenant-context";
import { insertAuditLog } from "@/dal/audit/mutations";
import { getLedgerAccountByCodes } from "@/dal/invoices/queries";
import { getTaxRateById } from "@/dal/invoices/queries";
import { ensureGrniAccount, SYSTEM_GL_CODES } from "@/dal/ledger-account/mutations";
import { getNextSequenceNumber } from "@/dal/numbering-sequence/mutations";
import { getProductById } from "@/dal/product/queries";
import {
  getGoodsReceiptByIdempotencyKey,
  getPurchaseOrderById,
  getPurchaseOrders,
  insertGoodsReceiptWithLines,
  insertPurchaseOrderWithLines,
  updateGoodsReceiptJournalEntryId,
  updatePurchaseOrderLineQuantities,
  updatePurchaseOrderStatus,
  type PurchaseOrderDetail,
  type PurchaseOrderSummary,
} from "@/dal/purchasing/purchase-orders";
import { getVendorById } from "@/dal/purchasing/vendors";
import { getCompanyWarehouse, upsertWarehouse } from "@/dal/warehouse/queries";
import { createJournalEntryCore } from "@/services/accounting/journal-entry.service";
import { recordMovementCore } from "@/services/inventory/stock-ledger.service";
import type {
  GoodsReceipt,
  PurchaseOrder,
  PurchaseOrderStatus,
} from "@/services/drizzle/schemas";
import type {
  CreatePurchaseOrderInputSchema,
  ReceiveGoodsInputSchema,
} from "@/lib/schemas/purchasing";

export type PurchaseOrderServiceError = {
  code:
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "INVALID_INPUT"
    | "INVALID_STATUS"
    | "DB_ERROR";
  message: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const round4 = (n: number) => Math.round(n * 10000) / 10000;

export async function listPurchaseOrdersService(
  companyId: string,
  userRole: string,
  options?: { search?: string; status?: string; vendorId?: string },
): Promise<Result<PurchaseOrderSummary[], PurchaseOrderServiceError>> {
  if (!canX(userRole, { id: companyId }, "purchaseOrder:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view purchase orders." });
  }
  try {
    const rows = await withTenantTransaction(companyId, (tx) =>
      getPurchaseOrders(tx, companyId, options),
    );
    return Ok(rows);
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch purchase orders.",
    });
  }
}

export async function getPurchaseOrderDetailService(
  companyId: string,
  poId: string,
  userRole: string,
): Promise<Result<PurchaseOrderDetail, PurchaseOrderServiceError>> {
  if (!canX(userRole, { id: companyId }, "purchaseOrder:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view purchase orders." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const po = await getPurchaseOrderById(tx, companyId, poId);
      if (!po) return Err({ code: "NOT_FOUND", message: "Purchase order not found." });
      return Ok(po);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch purchase order.",
    });
  }
}

export async function createPurchaseOrderService(
  companyId: string,
  input: CreatePurchaseOrderInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<PurchaseOrder, PurchaseOrderServiceError>> {
  if (!canX(userRole, { id: companyId }, "purchaseOrder:create")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to create purchase orders." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const vend = await getVendorById(tx, companyId, input.vendorId);
      if (!vend) {
        return Err({ code: "NOT_FOUND", message: "Vendor not found in this company." });
      }

      let subtotal = 0;
      let taxTotal = 0;

      const resolvedLines = [];
      for (const [idx, line] of input.lines.entries()) {
        const prod = await getProductById(tx, companyId, line.productId);
        if (!prod) {
          return Err({
            code: "NOT_FOUND",
            message: `Product not found for line ${idx + 1}.`,
          });
        }

        const lineSub = round2(line.quantityOrdered * line.unitCost);
        let ratePercent = 0;
        if (line.taxRateId) {
          const tr = await getTaxRateById(tx, companyId, line.taxRateId);
          if (!tr) {
            return Err({ code: "NOT_FOUND", message: `Tax rate not found on line ${idx + 1}.` });
          }
          ratePercent = Number(tr.ratePercent) || 0;
        }
        const lineTax = round2((lineSub * ratePercent) / 100);
        const lineTotal = round2(lineSub + lineTax);
        subtotal = round2(subtotal + lineSub);
        taxTotal = round2(taxTotal + lineTax);

        resolvedLines.push({
          organizationId: companyId,
          productId: line.productId,
          description: line.description.trim(),
          quantityOrdered: String(round4(line.quantityOrdered)),
          quantityReceived: "0",
          quantityBilled: "0",
          unitCost: String(round2(line.unitCost)),
          taxRateId: line.taxRateId ?? undefined,
          taxAmount: String(lineTax),
          lineTotal: String(lineTotal),
          lineOrder: idx + 1,
        });
      }

      const poNumber = await getNextSequenceNumber(tx, companyId, "purchase_order", "PO-");
      const total = round2(subtotal + taxTotal);

      const created = await insertPurchaseOrderWithLines(
        tx,
        {
          organizationId: companyId,
          vendorId: input.vendorId,
          poNumber,
          orderDate: input.orderDate,
          expectedDate: input.expectedDate || null,
          status: "draft",
          subtotal: String(subtotal),
          taxTotal: String(taxTotal),
          total: String(total),
          notes: input.notes || null,
          createdBy: userId,
        },
        resolvedLines,
      );

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "purchase_order",
        entityId: created.id,
        action: "create",
        after: { poNumber, total: String(total), vendorId: input.vendorId },
      });

      return Ok(created);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to create purchase order.",
    });
  }
}

export async function updatePurchaseOrderStatusService(
  companyId: string,
  poId: string,
  nextStatus: Extract<PurchaseOrderStatus, "sent" | "cancelled">,
  userId: string,
  userRole: string,
): Promise<Result<PurchaseOrder, PurchaseOrderServiceError>> {
  const perm = nextStatus === "cancelled" ? "purchaseOrder:cancel" : "purchaseOrder:update";
  if (!canX(userRole, { id: companyId }, perm)) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to update purchase order status." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const po = await getPurchaseOrderById(tx, companyId, poId);
      if (!po) {
        return Err({ code: "NOT_FOUND", message: "Purchase order not found." });
      }
      if (nextStatus === "sent" && po.status !== "draft") {
        return Err({ code: "INVALID_STATUS", message: "Only draft purchase orders can be marked sent." });
      }
      if (nextStatus === "cancelled") {
        const hasReceipts = po.lines.some((l) => Number(l.quantityReceived) > 0);
        if (hasReceipts || po.status === "received" || po.status === "partially_received") {
          return Err({
            code: "INVALID_STATUS",
            message: "Cannot cancel a purchase order that has already received goods.",
          });
        }
      }

      const updated = await updatePurchaseOrderStatus(tx, companyId, poId, nextStatus);
      if (!updated) {
        return Err({ code: "NOT_FOUND", message: "Purchase order not found." });
      }

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "purchase_order",
        entityId: poId,
        action: "update",
        before: { status: po.status },
        after: { status: nextStatus },
      });

      return Ok(updated);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to update purchase order status.",
    });
  }
}

export async function receiveGoodsService(
  companyId: string,
  poId: string,
  input: ReceiveGoodsInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<GoodsReceipt, PurchaseOrderServiceError>> {
  if (!canX(userRole, { id: companyId }, "purchaseOrder:receive")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to receive purchase order goods." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      if (input.idempotencyKey) {
        const existing = await getGoodsReceiptByIdempotencyKey(
          tx,
          companyId,
          input.idempotencyKey,
        );
        if (existing) return Ok(existing);
      }

      const po = await getPurchaseOrderById(tx, companyId, poId);
      if (!po) {
        return Err({ code: "NOT_FOUND", message: "Purchase order not found." });
      }
      if (po.status === "cancelled" || po.status === "received") {
        return Err({
          code: "INVALID_STATUS",
          message: `Cannot receive goods against a ${po.status} purchase order.`,
        });
      }

      let targetWarehouseId = input.warehouseId ?? undefined;
      if (!targetWarehouseId) {
        const defaultWh = await getCompanyWarehouse(tx, companyId);
        targetWarehouseId = defaultWh
          ? defaultWh.id
          : (await upsertWarehouse(tx, companyId, { name: "Main Warehouse" })).id;
      }

      const receiptNumber = await getNextSequenceNumber(tx, companyId, "goods_receipt", "GRN-");
      let totalReceiptValue = 0;
      const receiptLineDrafts = [];
      const lineUpdates = new Map<string, number>();

      for (const reqLine of input.lines) {
        const poLine = po.lines.find((l) => l.id === reqLine.purchaseOrderLineId);
        if (!poLine) {
          return Err({ code: "NOT_FOUND", message: "Purchase order line not found." });
        }

        const alreadyReceived = Number(poLine.quantityReceived);
        const pendingQty = lineUpdates.get(poLine.id) ?? 0;
        const remaining = round4(Number(poLine.quantityOrdered) - alreadyReceived - pendingQty);
        if (reqLine.quantityReceived > remaining + 0.0001) {
          return Err({
            code: "INVALID_INPUT",
            message: `Cannot receive ${reqLine.quantityReceived} of "${poLine.description}"; only ${Math.max(0, remaining)} remaining on PO.`,
          });
        }

        const unitCost = round2(reqLine.unitCost ?? Number(poLine.unitCost));
        const lineTotal = round2(reqLine.quantityReceived * unitCost);
        totalReceiptValue = round2(totalReceiptValue + lineTotal);
        lineUpdates.set(poLine.id, round4(pendingQty + reqLine.quantityReceived));

        receiptLineDrafts.push({
          organizationId: companyId,
          purchaseOrderLineId: poLine.id,
          productId: poLine.productId,
          quantityReceived: String(round4(reqLine.quantityReceived)),
          unitCost: String(unitCost),
          lineTotal: String(lineTotal),
          reqQty: reqLine.quantityReceived,
          resolvedCost: unitCost,
        });
      }

      const grn = await insertGoodsReceiptWithLines(
        tx,
        {
          organizationId: companyId,
          purchaseOrderId: poId,
          warehouseId: targetWarehouseId,
          receiptNumber,
          receiptDate: input.receiptDate,
          notes: input.notes || null,
          idempotencyKey: input.idempotencyKey ?? undefined,
          createdBy: userId,
        },
        receiptLineDrafts.map(({ reqQty: _rq, resolvedCost: _rc, ...dbLine }) => dbLine),
      );

      for (const item of receiptLineDrafts) {
        const mvRes = await recordMovementCore(
          tx,
          companyId,
          {
            productId: item.productId,
            warehouseId: targetWarehouseId,
            movementType: "purchase",
            quantity: item.reqQty,
            unitCost: item.resolvedCost,
            sourceType: "goods_receipt",
            sourceId: grn.id,
            reason: `Goods Receipt ${receiptNumber} for ${po.poNumber}`,
          },
          userId,
        );
        if (!mvRes.ok) {
          return Err({ code: "INVALID_INPUT", message: mvRes.error.message });
        }
      }

      for (const poLine of po.lines) {
        const added = lineUpdates.get(poLine.id) ?? 0;
        if (added > 0) {
          await updatePurchaseOrderLineQuantities(tx, companyId, poLine.id, {
            quantityReceived: String(round4(Number(poLine.quantityReceived) + added)),
          });
        }
      }

      let journalEntryId: string | undefined;
      if (totalReceiptValue > 0.0001) {
        const invAcc = await getLedgerAccountByCodes(tx, companyId, [
          SYSTEM_GL_CODES.INVENTORY,
          "1300",
        ]);
        const grniAcc = await ensureGrniAccount(tx, companyId);
        if (!invAcc) {
          return Err({
            code: "INVALID_INPUT",
            message: "Inventory GL account (1030/1300) not found.",
          });
        }

        const jeRes = await createJournalEntryCore(
          tx,
          companyId,
          {
            entryDate: input.receiptDate,
            description: `Goods Receipt ${receiptNumber} (${po.poNumber})`,
            sourceType: "goods_receipt",
            sourceId: grn.id,
            lines: [
              {
                accountId: invAcc.id,
                debit: totalReceiptValue,
                credit: 0,
                description: `Inventory received — ${receiptNumber}`,
              },
              {
                accountId: grniAcc.id,
                debit: 0,
                credit: totalReceiptValue,
                description: `GRNI accrual — ${receiptNumber}`,
              },
            ],
          },
          userId,
        );
        if (!jeRes.ok) {
          return Err({ code: "INVALID_INPUT", message: jeRes.error.message });
        }
        journalEntryId = jeRes.value.id;
        await updateGoodsReceiptJournalEntryId(tx, companyId, grn.id, journalEntryId);
      }

      const allReceived = po.lines.every((l) => {
        const added = lineUpdates.get(l.id) ?? 0;
        return Number(l.quantityReceived) + added >= Number(l.quantityOrdered) - 0.0001;
      });
      await updatePurchaseOrderStatus(
        tx,
        companyId,
        poId,
        allReceived ? "received" : "partially_received",
      );

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "goods_receipt",
        entityId: grn.id,
        action: "create",
        after: {
          receiptNumber,
          purchaseOrderId: poId,
          totalReceiptValue: String(totalReceiptValue),
        },
      });

      return Ok({ ...grn, journalEntryId: journalEntryId ?? null });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to receive goods.",
    });
  }
}
