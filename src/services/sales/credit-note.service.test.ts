import { beforeEach, describe, expect, it, vi } from "vitest";
import { Ok } from "@/lib/server-utils";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetInvoiceDetailById = vi.fn();
const mockGetLedgerAccountByCodes = vi.fn();
const mockGetInvoiceCreditNoteTotal = vi.fn();
const mockInsertCreditNote = vi.fn();
const mockGetCompanyWarehouse = vi.fn();
const mockGetInvoiceSaleMovements = vi.fn();
const mockCreateJournalEntryCore = vi.fn();
const mockRecordMovementCore = vi.fn();
const mockInsertAuditLog = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
  },
}));
vi.mock("@/dal/invoices/queries", () => ({
  getInvoiceDetailById: (...args: unknown[]) => mockGetInvoiceDetailById(...args),
  getLedgerAccountByCodes: (...args: unknown[]) => mockGetLedgerAccountByCodes(...args),
}));
vi.mock("@/dal/credit-notes/queries", () => ({
  getCreditNotesByInvoiceId: vi.fn(),
  getInvoiceCreditNoteTotal: (...args: unknown[]) => mockGetInvoiceCreditNoteTotal(...args),
}));
vi.mock("@/dal/credit-notes/mutations", () => ({
  insertCreditNote: (...args: unknown[]) => mockInsertCreditNote(...args),
}));
vi.mock("@/dal/warehouse/queries", () => ({
  getCompanyWarehouse: (...args: unknown[]) => mockGetCompanyWarehouse(...args),
}));
vi.mock("@/dal/stock/queries", () => ({
  getInvoiceSaleMovements: (...args: unknown[]) => mockGetInvoiceSaleMovements(...args),
  getProductStockSummary: vi.fn(),
}));
vi.mock("@/dal/product/queries", () => ({
  getProductById: vi.fn(),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));
vi.mock("@/services/accounting/journal-entry.service", () => ({
  createJournalEntryCore: (...args: unknown[]) => mockCreateJournalEntryCore(...args),
}));
vi.mock("@/services/inventory/stock-ledger.service", () => ({
  recordMovementCore: (...args: unknown[]) => mockRecordMovementCore(...args),
}));

import { createCreditNoteService } from "@/services/sales/credit-note.service";

describe("credit-note.service", () => {
  beforeEach(() => {
    for (const fn of [
      mockTxExecute,
      mockDbTransaction,
      mockGetInvoiceDetailById,
      mockGetLedgerAccountByCodes,
      mockGetInvoiceCreditNoteTotal,
      mockInsertCreditNote,
      mockGetCompanyWarehouse,
      mockGetInvoiceSaleMovements,
      mockCreateJournalEntryCore,
      mockRecordMovementCore,
      mockInsertAuditLog,
    ]) {
      fn.mockReset();
    }

    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
    mockInsertAuditLog.mockResolvedValue({});
  });

  it("denies staff from issuing credit notes", async () => {
    const res = await createCreditNoteService(
      "org-1",
      { invoiceId: "inv-1", amount: 50, reason: "Damaged" },
      "user-1",
      "staff",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("FORBIDDEN");
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it("rejects credit notes exceeding remaining creditable invoice total or on void invoices", async () => {
    mockGetInvoiceDetailById.mockResolvedValueOnce({
      id: "inv-void",
      status: "void",
      total: "100",
      taxTotal: "0",
    });

    const voidRes = await createCreditNoteService(
      "org-1",
      { invoiceId: "inv-void", amount: 50, reason: "Return" },
      "user-1",
      "accountant",
    );
    expect(voidRes.ok).toBe(false);
    if (!voidRes.ok) expect(voidRes.error.code).toBe("INVALID_STATUS");

    mockGetInvoiceDetailById.mockResolvedValueOnce({
      id: "inv-1",
      invoiceNumber: "INV-0001",
      status: "unpaid",
      total: "100",
      taxTotal: "0",
    });
    mockGetInvoiceCreditNoteTotal.mockResolvedValueOnce(60);

    const overRes = await createCreditNoteService(
      "org-1",
      { invoiceId: "inv-1", amount: 50, reason: "Over credit" },
      "user-1",
      "accountant",
    );
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) expect(overRes.error.code).toBe("INVALID_INPUT");
  });

  it("posts proportional revenue/tax/AR reversal and restocks at historical COGS cost", async () => {
    mockGetInvoiceDetailById.mockResolvedValue({
      id: "inv-1",
      invoiceNumber: "INV-0001",
      status: "unpaid",
      total: "110.00",
      taxTotal: "10.00",
    });
    mockGetInvoiceCreditNoteTotal.mockResolvedValue(0);
    mockGetLedgerAccountByCodes.mockImplementation(
      async (_tx: unknown, _org: string, codes: readonly string[]) => ({
        id: `acc-${codes[0]}`,
      }),
    );
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetInvoiceSaleMovements.mockResolvedValue([
      { productId: "prod-1", unitCost: "35.00" },
    ]);
    mockRecordMovementCore.mockResolvedValue(Ok({ unitCost: "35.00" }));
    mockCreateJournalEntryCore.mockResolvedValue(Ok({ id: "je-cn-1" }));
    mockInsertCreditNote.mockResolvedValue({
      id: "cn-1",
      invoiceId: "inv-1",
      amount: "55",
      reason: "Returned 1 unit",
    });

    const res = await createCreditNoteService(
      "org-1",
      {
        invoiceId: "inv-1",
        amount: 55,
        reason: "Returned 1 unit",
        issueDate: "2026-08-15",
        restockLines: [{ productId: "prod-1", quantity: 1 }],
      },
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(true);
    expect(mockRecordMovementCore).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      expect.objectContaining({
        productId: "prod-1",
        movementType: "sale_reversal",
        quantity: 1,
        unitCost: 35,
        sourceType: "credit_note",
      }),
      "user-1",
    );

    const jeInput = mockCreateJournalEntryCore.mock.calls[0]?.[2] as {
      lines: Array<{ debit: number; credit: number }>;
    };
    const totalDebit = jeInput.lines.reduce((s, l) => s + l.debit, 0);
    const totalCredit = jeInput.lines.reduce((s, l) => s + l.credit, 0);
    expect(totalDebit).toBe(90); // 50 rev + 5 tax + 35 inventory
    expect(totalCredit).toBe(90); // 55 AR + 35 COGS
    expect(mockInsertAuditLog).toHaveBeenCalledTimes(1);
  });
});
