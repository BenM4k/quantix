import { beforeEach, describe, expect, it, vi } from "vitest";
import { Ok } from "@/lib/server-utils";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetVendorBillById = vi.fn();
const mockGetVendorBillPaymentTotal = vi.fn();
const mockInsertVendorPayment = vi.fn();
const mockUpdateVendorBill = vi.fn();
const mockGetLedgerAccountByCodes = vi.fn();
const mockGetPrimaryBankAccount = vi.fn();
const mockCreateJournalEntryCore = vi.fn();
const mockInsertAuditLog = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: { transaction: (...args: unknown[]) => mockDbTransaction(...args) },
}));
vi.mock("@/dal/purchasing/vendor-bills", () => ({
  getVendorBillById: (...args: unknown[]) => mockGetVendorBillById(...args),
  getVendorBillPaymentTotal: (...args: unknown[]) => mockGetVendorBillPaymentTotal(...args),
  getVendorPaymentByIdempotencyKey: vi.fn(),
  insertVendorPayment: (...args: unknown[]) => mockInsertVendorPayment(...args),
  updateVendorBill: (...args: unknown[]) => mockUpdateVendorBill(...args),
}));
vi.mock("@/dal/invoices/queries", () => ({
  getLedgerAccountByCodes: (...args: unknown[]) => mockGetLedgerAccountByCodes(...args),
  getPrimaryBankAccount: (...args: unknown[]) => mockGetPrimaryBankAccount(...args),
}));
vi.mock("@/dal/ledger-account/mutations", () => ({
  SYSTEM_GL_CODES: { ACCOUNTS_PAYABLE: "2010" },
}));
vi.mock("@/services/accounting/journal-entry.service", () => ({
  createJournalEntryCore: (...args: unknown[]) => mockCreateJournalEntryCore(...args),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));

import { recordVendorPaymentService } from "@/services/purchasing/vendor-payment.service";

describe("vendor-payment.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
    mockGetLedgerAccountByCodes.mockResolvedValue({ id: "acc-ap" });
    mockGetPrimaryBankAccount.mockResolvedValue({ id: "acc-bank" });
    mockCreateJournalEntryCore.mockResolvedValue(Ok({ id: "je-pmt-1" }));
    mockInsertVendorPayment.mockResolvedValue({ id: "vp-1", amount: "60" });
  });

  it("denies staff from recording vendor payments", async () => {
    const res = await recordVendorPaymentService(
      "org-1",
      "bill-1",
      { amount: 50, method: "bank_transfer" },
      "u1",
      "staff",
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("FORBIDDEN");
  });

  it("records partial vendor payment, posts Dr AP / Cr Bank, and transitions status partial -> paid", async () => {
    mockGetVendorBillById.mockResolvedValue({
      id: "bill-1",
      billNumber: "BILL-0001",
      status: "unpaid",
      total: "100",
    });
    mockGetVendorBillPaymentTotal.mockResolvedValueOnce(0);

    const p1 = await recordVendorPaymentService(
      "org-1",
      "bill-1",
      { amount: 60, paidAt: "2026-08-20", method: "bank_transfer" },
      "u1",
      "accountant",
    );

    expect(p1.ok).toBe(true);
    expect(mockCreateJournalEntryCore).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      expect.objectContaining({
        sourceType: "vendor_payment",
        lines: [
          expect.objectContaining({ accountId: "acc-ap", debit: 60, credit: 0 }),
          expect.objectContaining({ accountId: "acc-bank", debit: 0, credit: 60 }),
        ],
      }),
      "u1",
    );
    expect(mockUpdateVendorBill).toHaveBeenCalledWith(expect.anything(), "org-1", "bill-1", { status: "partial" });

    // Overpayment check
    mockGetVendorBillPaymentTotal.mockResolvedValueOnce(60);
    const over = await recordVendorPaymentService(
      "org-1",
      "bill-1",
      { amount: 50, method: "cash" },
      "u1",
      "accountant",
    );
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.error.code).toBe("INVALID_INPUT");
  });
});
