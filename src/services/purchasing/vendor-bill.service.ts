import "server-only";

import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { withTenantTransaction } from "@/lib/tenant-context";
import { insertAuditLog } from "@/dal/audit/mutations";
import { getOpenPeriodForDate } from "@/dal/fiscal-period/queries";
import { getLedgerAccountByCodes, getTaxRateById } from "@/dal/invoices/queries";
import { getLedgerAccountById } from "@/dal/ledger-account/queries";
import { ensureGrniAccount, SYSTEM_GL_CODES } from "@/dal/ledger-account/mutations";
import { getNextSequenceNumber } from "@/dal/numbering-sequence/mutations";
import { getProductById } from "@/dal/product/queries";
import {
  getPurchaseOrderById,
  updatePurchaseOrderLineQuantities,
} from "@/dal/purchasing/purchase-orders";
import {
  getVendorBillById,
  getVendorBillByIdempotencyKey,
  getVendorBillPaymentTotal,
  getVendorBills,
  insertVendorBillWithLines,
  updateVendorBill,
  type VendorBillDetail,
  type VendorBillSummary,
} from "@/dal/purchasing/vendor-bills";
import { getVendorById } from "@/dal/purchasing/vendors";
import {
  createJournalEntryCore,
  reverseJournalEntryCore,
  type JournalLineParam,
} from "@/services/accounting/journal-entry.service";
import { recordMovementCore } from "@/services/inventory/stock-ledger.service";
import type { VendorBill } from "@/services/drizzle/schemas";
import type { CreateVendorBillInputSchema } from "@/lib/schemas/purchasing";

export type VendorBillServiceError = {
  code:
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "INVALID_INPUT"
    | "INVALID_STATUS"
    | "THREE_WAY_MATCH_FAILED"
    | "DB_ERROR";
  message: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const round4 = (n: number) => Math.round(n * 10000) / 10000;

export async function listVendorBillsService(
  companyId: string,
  userRole: string,
  options?: { search?: string; status?: string; vendorId?: string },
): Promise<Result<VendorBillSummary[], VendorBillServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendorBill:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view vendor bills." });
  }
  try {
    const rows = await withTenantTransaction(companyId, (tx) =>
      getVendorBills(tx, companyId, options),
    );
    return Ok(rows);
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch vendor bills.",
    });
  }
}

export async function getVendorBillDetailService(
  companyId: string,
  billId: string,
  userRole: string,
): Promise<Result<VendorBillDetail, VendorBillServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendorBill:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view vendor bills." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const bill = await getVendorBillById(tx, companyId, billId);
      if (!bill) return Err({ code: "NOT_FOUND", message: "Vendor bill not found." });
      return Ok(bill);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch vendor bill.",
    });
  }
}

export async function createVendorBillService(
  companyId: string,
  input: CreateVendorBillInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<VendorBill, VendorBillServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendorBill:create")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to create vendor bills." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      if (input.idempotencyKey) {
        const existing = await getVendorBillByIdempotencyKey(
          tx,
          companyId,
          input.idempotencyKey,
        );
        if (existing) return Ok(existing);
      }

      const vend = await getVendorById(tx, companyId, input.vendorId);
      if (!vend) return Err({ code: "NOT_FOUND", message: "Vendor not found." });

      const period = await getOpenPeriodForDate(tx, companyId, input.billDate);
      if (!period) {
        return Err({
          code: "INVALID_INPUT",
          message: `No open fiscal period exists for bill date ${input.billDate}.`,
        });
      }

      const sourcePo = input.sourcePurchaseOrderId
        ? await getPurchaseOrderById(tx, companyId, input.sourcePurchaseOrderId)
        : undefined;
      if (input.sourcePurchaseOrderId && !sourcePo) {
        return Err({ code: "NOT_FOUND", message: "Source purchase order not found." });
      }
      if (sourcePo && sourcePo.vendorId !== input.vendorId) {
        return Err({
          code: "INVALID_INPUT",
          message: "Source purchase order belongs to a different vendor.",
        });
      }

      const apAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.ACCOUNTS_PAYABLE]);
      const invAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.INVENTORY, "1300"]);
      const taxAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.TAX_PAYABLE, "2200"]);
      const cogsAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.COGS, "5000"]);
      const defaultExpenseAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.GENERAL_EXPENSE]);
      const grniAcc = await ensureGrniAccount(tx, companyId);

      if (!apAcc || !invAcc || !defaultExpenseAcc || !cogsAcc) {
        return Err({
          code: "INVALID_INPUT",
          message: "Required AP/Inventory/Expense/COGS GL accounts not found.",
        });
      }

      let subtotal = 0;
      let taxTotal = 0;
      const glDebitLines: JournalLineParam[] = [];
      const stockBillItems: Array<{ productId: string; quantity: number; unitPrice: number }> = [];
      const billedPoLineDeltas = new Map<string, { currentBilled: number; added: number }>();
      const billLineRows = [];

      for (const [idx, line] of input.lines.entries()) {
        const lineSub = round2(line.quantity * line.unitPrice);
        let ratePercent = 0;
        if (line.taxRateId) {
          const tr = await getTaxRateById(tx, companyId, line.taxRateId);
          if (!tr) return Err({ code: "NOT_FOUND", message: `Tax rate not found on line ${idx + 1}.` });
          ratePercent = Number(tr.ratePercent) || 0;
        }
        const lineTax = round2((lineSub * ratePercent) / 100);
        const lineTotal = round2(lineSub + lineTax);
        subtotal = round2(subtotal + lineSub);
        taxTotal = round2(taxTotal + lineTax);

        if (line.purchaseOrderLineId) {
          if (!sourcePo) {
            return Err({
              code: "INVALID_INPUT",
              message: "sourcePurchaseOrderId is required when billing purchase order lines.",
            });
          }
          const poLine = sourcePo.lines.find((pl) => pl.id === line.purchaseOrderLineId);
          if (!poLine) {
            return Err({ code: "NOT_FOUND", message: `PO line not found on line ${idx + 1}.` });
          }

          const tracked = billedPoLineDeltas.get(poLine.id) ?? {
            currentBilled: Number(poLine.quantityBilled),
            added: 0,
          };
          const availableToBill = round4(
            Number(poLine.quantityReceived) - tracked.currentBilled - tracked.added,
          );
          if (line.quantity > availableToBill + 0.0001) {
            return Err({
              code: "THREE_WAY_MATCH_FAILED",
              message: `3-way match failed on "${poLine.description}": billing ${line.quantity} exceeds unbilled received quantity (${Math.max(0, availableToBill)}).`,
            });
          }
          billedPoLineDeltas.set(poLine.id, {
            currentBilled: tracked.currentBilled,
            added: round4(tracked.added + line.quantity),
          });

          const grniAmount = round2(line.quantity * Number(poLine.unitCost));
          const variance = round2(lineSub - grniAmount);
          if (grniAmount > 0.0001) {
            glDebitLines.push({
              accountId: grniAcc.id,
              debit: grniAmount,
              credit: 0,
              description: `Clear GRNI: ${line.description}`,
            });
          }
          if (variance > 0.0001) {
            glDebitLines.push({
              accountId: cogsAcc.id,
              debit: variance,
              credit: 0,
              description: `Purchase price variance: ${line.description}`,
            });
          } else if (variance < -0.0001) {
            glDebitLines.push({
              accountId: cogsAcc.id,
              debit: 0,
              credit: Math.abs(variance),
              description: `Purchase price variance: ${line.description}`,
            });
          }
        } else if (line.productId) {
          const prod = await getProductById(tx, companyId, line.productId);
          if (!prod) return Err({ code: "NOT_FOUND", message: `Product not found on line ${idx + 1}.` });
          if (lineSub > 0.0001) {
            glDebitLines.push({
              accountId: invAcc.id,
              debit: lineSub,
              credit: 0,
              description: `Direct inventory purchase: ${line.description}`,
            });
          }
          stockBillItems.push({
            productId: line.productId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
          });
        } else {
          let targetExpId = defaultExpenseAcc.id;
          if (line.expenseAccountId) {
            const expAcc = await getLedgerAccountById(tx, companyId, line.expenseAccountId);
            if (!expAcc || !expAcc.isActive) {
              return Err({ code: "INVALID_INPUT", message: `Invalid expense account on line ${idx + 1}.` });
            }
            targetExpId = expAcc.id;
          }
          if (lineSub > 0.0001) {
            glDebitLines.push({
              accountId: targetExpId,
              debit: lineSub,
              credit: 0,
              description: line.description,
            });
          }
        }

        billLineRows.push({
          organizationId: companyId,
          purchaseOrderLineId: line.purchaseOrderLineId ?? undefined,
          productId: line.productId ?? undefined,
          expenseAccountId: line.expenseAccountId ?? undefined,
          description: line.description.trim(),
          quantity: String(round4(line.quantity)),
          unitPrice: String(round2(line.unitPrice)),
          taxRateId: line.taxRateId ?? undefined,
          taxAmount: String(lineTax),
          lineTotal: String(lineTotal),
          lineOrder: idx + 1,
        });
      }

      const total = round2(subtotal + taxTotal);
      if (taxTotal > 0.0001) {
        if (!taxAcc) return Err({ code: "INVALID_INPUT", message: "Tax Payable GL account not found." });
        glDebitLines.push({
          accountId: taxAcc.id,
          debit: taxTotal,
          credit: 0,
          description: "Input tax on vendor bill",
        });
      }
      if (total > 0.0001) {
        glDebitLines.push({
          accountId: apAcc.id,
          debit: 0,
          credit: total,
          description: `Accounts Payable — ${vend.name}`,
        });
      }

      const billNumber = await getNextSequenceNumber(tx, companyId, "vendor_bill", "BILL-");

      const created = await insertVendorBillWithLines(
        tx,
        {
          organizationId: companyId,
          vendorId: input.vendorId,
          fiscalPeriodId: period.id,
          billNumber,
          vendorInvoiceRef: input.vendorInvoiceRef || null,
          status: "unpaid",
          billDate: input.billDate,
          dueDate: input.dueDate,
          subtotal: String(subtotal),
          taxTotal: String(taxTotal),
          total: String(total),
          sourcePurchaseOrderId: input.sourcePurchaseOrderId ?? undefined,
          notes: input.notes || null,
          idempotencyKey: input.idempotencyKey ?? undefined,
          createdBy: userId,
        },
        billLineRows,
      );

      for (const stockItem of stockBillItems) {
        const mvRes = await recordMovementCore(
          tx,
          companyId,
          {
            productId: stockItem.productId,
            movementType: "purchase",
            quantity: stockItem.quantity,
            unitCost: stockItem.unitPrice,
            sourceType: "vendor_bill",
            sourceId: created.id,
            reason: `Vendor Bill ${billNumber}`,
          },
          userId,
        );
        if (!mvRes.ok) return Err({ code: "INVALID_INPUT", message: mvRes.error.message });
      }

      for (const [poLineId, delta] of billedPoLineDeltas.entries()) {
        await updatePurchaseOrderLineQuantities(tx, companyId, poLineId, {
          quantityBilled: String(round4(delta.currentBilled + delta.added)),
        });
      }

      let journalEntryId: string | undefined;
      if (glDebitLines.length > 0) {
        const jeRes = await createJournalEntryCore(
          tx,
          companyId,
          {
            entryDate: input.billDate,
            description: `Vendor Bill ${billNumber} (${vend.name})`,
            sourceType: "vendor_bill",
            sourceId: created.id,
            lines: glDebitLines,
          },
          userId,
        );
        if (!jeRes.ok) return Err({ code: "INVALID_INPUT", message: jeRes.error.message });
        journalEntryId = jeRes.value.id;
        await updateVendorBill(tx, companyId, created.id, { journalEntryId });
      }

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor_bill",
        entityId: created.id,
        action: "create",
        after: { billNumber, total: String(total), vendorId: input.vendorId },
      });

      return Ok({ ...created, journalEntryId: journalEntryId ?? null });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to create vendor bill.",
    });
  }
}

export async function voidVendorBillService(
  companyId: string,
  billId: string,
  reason: string,
  userId: string,
  userRole: string,
): Promise<Result<VendorBill, VendorBillServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendorBill:void")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to void vendor bills." });
  }
  if (!reason.trim()) {
    return Err({ code: "INVALID_INPUT", message: "A void reason is required." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const bill = await getVendorBillById(tx, companyId, billId);
      if (!bill) return Err({ code: "NOT_FOUND", message: "Vendor bill not found." });
      if (bill.status === "void") {
        return Err({ code: "INVALID_STATUS", message: "Vendor bill is already void." });
      }

      const paidTotal = await getVendorBillPaymentTotal(tx, companyId, billId);
      if (paidTotal > 0.0001) {
        return Err({
          code: "INVALID_STATUS",
          message: "Cannot void a vendor bill that already has recorded payments.",
        });
      }

      if (bill.journalEntryId) {
        const today = new Date().toISOString().split("T")[0];
        const revRes = await reverseJournalEntryCore(tx, companyId, bill.journalEntryId, today, userId);
        if (!revRes.ok) {
          return Err({ code: "INVALID_INPUT", message: revRes.error.message });
        }
      }

      const sourcePo = bill.sourcePurchaseOrderId
        ? await getPurchaseOrderById(tx, companyId, bill.sourcePurchaseOrderId)
        : undefined;

      for (const line of bill.lines) {
        if (line.purchaseOrderLineId && sourcePo) {
          const poLine = sourcePo.lines.find((pl) => pl.id === line.purchaseOrderLineId);
          if (poLine) {
            await updatePurchaseOrderLineQuantities(tx, companyId, poLine.id, {
              quantityBilled: String(
                Math.max(0, round4(Number(poLine.quantityBilled) - Number(line.quantity))),
              ),
            });
          }
        } else if (line.productId) {
          const mvRes = await recordMovementCore(
            tx,
            companyId,
            {
              productId: line.productId,
              movementType: "purchase_reversal",
              quantity: Number(line.quantity),
              sourceType: "vendor_bill",
              sourceId: bill.id,
              reason: `Void Vendor Bill ${bill.billNumber}: ${reason}`,
            },
            userId,
          );
          if (!mvRes.ok) return Err({ code: "INVALID_INPUT", message: mvRes.error.message });
        }
      }

      const updated = await updateVendorBill(tx, companyId, billId, {
        status: "void",
        notes: bill.notes ? `${bill.notes}\n[VOID] ${reason}` : `[VOID] ${reason}`,
      });
      if (!updated) return Err({ code: "NOT_FOUND", message: "Vendor bill not found." });

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor_bill",
        entityId: billId,
        action: "update",
        before: { status: bill.status },
        after: { status: "void", reason },
      });

      return Ok(updated);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to void vendor bill.",
    });
  }
}
