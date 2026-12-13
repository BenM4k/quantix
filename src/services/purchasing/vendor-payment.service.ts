import "server-only";

import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { withTenantTransaction } from "@/lib/tenant-context";
import { insertAuditLog } from "@/dal/audit/mutations";
import { getLedgerAccountByCodes, getPrimaryBankAccount } from "@/dal/invoices/queries";
import { SYSTEM_GL_CODES } from "@/dal/ledger-account/mutations";
import {
  getVendorBillById,
  getVendorBillPaymentTotal,
  getVendorPaymentByIdempotencyKey,
  insertVendorPayment,
  updateVendorBill,
} from "@/dal/purchasing/vendor-bills";
import { createJournalEntryCore } from "@/services/accounting/journal-entry.service";
import type { VendorPayment } from "@/services/drizzle/schemas";
import type { RecordVendorPaymentInputSchema } from "@/lib/schemas/purchasing";

export type VendorPaymentServiceError = {
  code:
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "INVALID_INPUT"
    | "INVALID_STATUS"
    | "DB_ERROR";
  message: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function recordVendorPaymentService(
  companyId: string,
  vendorBillId: string,
  input: RecordVendorPaymentInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<VendorPayment, VendorPaymentServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendorPayment:record")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to record vendor payments." });
  }
  if (input.amount <= 0) {
    return Err({ code: "INVALID_INPUT", message: "Payment amount must be greater than zero." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      if (input.idempotencyKey) {
        const existing = await getVendorPaymentByIdempotencyKey(
          tx,
          companyId,
          input.idempotencyKey,
        );
        if (existing) return Ok(existing);
      }

      const bill = await getVendorBillById(tx, companyId, vendorBillId);
      if (!bill) return Err({ code: "NOT_FOUND", message: "Vendor bill not found." });
      if (bill.status === "void") {
        return Err({ code: "INVALID_STATUS", message: "Cannot record payment on a void vendor bill." });
      }

      const paidSoFar = await getVendorBillPaymentTotal(tx, companyId, vendorBillId);
      const remaining = round2(Number(bill.total) - paidSoFar);
      if (input.amount > remaining + 0.0001) {
        return Err({
          code: "INVALID_INPUT",
          message: `Payment of ${input.amount.toFixed(2)} exceeds remaining balance (${remaining.toFixed(2)}).`,
        });
      }

      const [apAcc, bankAcc] = await Promise.all([
        getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.ACCOUNTS_PAYABLE]),
        getPrimaryBankAccount(tx, companyId),
      ]);
      if (!apAcc || !bankAcc) {
        return Err({
          code: "INVALID_INPUT",
          message: "Accounts Payable (2010) or Primary Bank GL account not found.",
        });
      }

      const paidDateStr = input.paidAt
        ? input.paidAt.slice(0, 10)
        : new Date().toISOString().split("T")[0];

      const jeRes = await createJournalEntryCore(
        tx,
        companyId,
        {
          entryDate: paidDateStr,
          description: `Vendor Payment for Bill ${bill.billNumber} (${input.method})`,
          sourceType: "vendor_payment",
          sourceId: vendorBillId,
          lines: [
            {
              accountId: apAcc.id,
              debit: input.amount,
              credit: 0,
              description: `AP settlement for Bill ${bill.billNumber}`,
            },
            {
              accountId: bankAcc.id,
              debit: 0,
              credit: input.amount,
              description: `Cash paid for Bill ${bill.billNumber}`,
            },
          ],
        },
        userId,
      );
      if (!jeRes.ok) {
        return Err({ code: "INVALID_INPUT", message: `Journal posting failed: ${jeRes.error.message}` });
      }

      const paymentRecord = await insertVendorPayment(tx, {
        organizationId: companyId,
        vendorBillId,
        amount: String(round2(input.amount)),
        ...(input.paidAt ? { paidAt: new Date(input.paidAt) } : {}),
        method: input.method,
        reference: input.reference || null,
        journalEntryId: jeRes.value.id,
        idempotencyKey: input.idempotencyKey ?? undefined,
        createdBy: userId,
      });

      const newTotalPaid = round2(paidSoFar + input.amount);
      const nextStatus: "unpaid" | "partial" | "paid" =
        newTotalPaid >= Number(bill.total) - 0.0001
          ? "paid"
          : newTotalPaid > 0
            ? "partial"
            : "unpaid";

      await updateVendorBill(tx, companyId, vendorBillId, { status: nextStatus });

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor_payment",
        entityId: paymentRecord.id,
        action: "create",
        after: {
          vendorBillId,
          amount: String(round2(input.amount)),
          method: input.method,
          billStatus: nextStatus,
        },
      });

      return Ok(paymentRecord);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to record vendor payment.",
    });
  }
}
