import { beforeEach, describe, expect, it, vi } from "vitest";
import { Err, Ok } from "@/lib/server-utils";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetActiveCustomerById = vi.fn();
const mockGetProductById = vi.fn();
const mockGetCompanyWarehouse = vi.fn();
const mockLockProductStockSummary = vi.fn();
const mockGetProductStockSummary = vi.fn();
const mockGetInvoiceSaleMovements = vi.fn();
const mockGetTaxRateById = vi.fn();
const mockGetOpenPeriodForDate = vi.fn();
const mockGetNextSequenceNumber = vi.fn();
const mockInsertInvoice = vi.fn();
const mockInsertInvoiceLines = vi.fn();
const mockUpdateInvoice = vi.fn();
const mockUpdateInvoiceJournalEntry = vi.fn();
const mockGetInvoiceDetailById = vi.fn();
const mockGetInvoiceByIdempotencyKey = vi.fn();
const mockGetLedgerAccountByCodes = vi.fn();
const mockRecordMovementCore = vi.fn();
const mockCreateJournalEntryCore = vi.fn();
const mockReverseJournalEntryCore = vi.fn();
const mockInsertAuditLog = vi.fn();
const mockInngestSend = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
  },
}));
vi.mock("@/dal/customer/queries", () => ({
  getActiveCustomerById: (...args: unknown[]) => mockGetActiveCustomerById(...args),
}));
vi.mock("@/dal/product/queries", () => ({
  getProductById: (...args: unknown[]) => mockGetProductById(...args),
}));
vi.mock("@/dal/warehouse/queries", () => ({
  getCompanyWarehouse: (...args: unknown[]) => mockGetCompanyWarehouse(...args),
}));
vi.mock("@/dal/sales-order/queries", () => ({
  getOrderWithLinesById: vi.fn(),
}));
vi.mock("@/dal/sales-order/mutations", () => ({
  updateOrderStatus: vi.fn(),
}));
vi.mock("@/dal/stock/queries", () => ({
  lockProductStockSummary: (...args: unknown[]) => mockLockProductStockSummary(...args),
  getProductStockSummary: (...args: unknown[]) => mockGetProductStockSummary(...args),
  getInvoiceSaleMovements: (...args: unknown[]) => mockGetInvoiceSaleMovements(...args),
}));
vi.mock("@/dal/fiscal-period/queries", () => ({
  getOpenPeriodForDate: (...args: unknown[]) => mockGetOpenPeriodForDate(...args),
}));
vi.mock("@/dal/numbering-sequence/mutations", () => ({
  getNextSequenceNumber: (...args: unknown[]) => mockGetNextSequenceNumber(...args),
}));
vi.mock("@/dal/invoices/queries", () => ({
  getPaginatedInvoices: vi.fn(),
  getInvoiceDetailById: (...args: unknown[]) => mockGetInvoiceDetailById(...args),
  getInvoiceByIdempotencyKey: (...args: unknown[]) => mockGetInvoiceByIdempotencyKey(...args),
  getTaxRateById: (...args: unknown[]) => mockGetTaxRateById(...args),
  getLedgerAccountByCode: vi.fn(),
  getLedgerAccountByCodes: (...args: unknown[]) => mockGetLedgerAccountByCodes(...args),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));
vi.mock("@/dal/invoices/mutations", () => ({
  insertInvoice: (...args: unknown[]) => mockInsertInvoice(...args),
  insertInvoiceLines: (...args: unknown[]) => mockInsertInvoiceLines(...args),
  updateInvoice: (...args: unknown[]) => mockUpdateInvoice(...args),
  updateInvoiceJournalEntry: (...args: unknown[]) => mockUpdateInvoiceJournalEntry(...args),
}));
vi.mock("@/services/inventory/stock-ledger.service", () => ({
  recordMovementCore: (...args: unknown[]) => mockRecordMovementCore(...args),
}));
vi.mock("@/services/accounting/journal-entry.service", () => ({
  createJournalEntryCore: (...args: unknown[]) => mockCreateJournalEntryCore(...args),
  reverseJournalEntryCore: (...args: unknown[]) => mockReverseJournalEntryCore(...args),
}));
vi.mock("@/lib/inngest", () => ({
  inngest: {
    send: (...args: unknown[]) => mockInngestSend(...args),
  },
}));

import { createInvoiceService, voidInvoiceService } from "@/services/sales/invoice.service";

describe("invoice.service", () => {
  let committed = false;
  let rolledBack = false;

  beforeEach(() => {
    committed = false;
    rolledBack = false;

    for (const fn of [
      mockTxExecute,
      mockDbTransaction,
      mockGetActiveCustomerById,
      mockGetProductById,
      mockGetCompanyWarehouse,
      mockLockProductStockSummary,
      mockGetProductStockSummary,
      mockGetInvoiceSaleMovements,
      mockGetTaxRateById,
      mockGetOpenPeriodForDate,
      mockGetNextSequenceNumber,
      mockInsertInvoice,
      mockInsertInvoiceLines,
      mockUpdateInvoice,
      mockUpdateInvoiceJournalEntry,
      mockGetInvoiceDetailById,
      mockGetInvoiceByIdempotencyKey,
      mockGetLedgerAccountByCodes,
      mockRecordMovementCore,
      mockCreateJournalEntryCore,
      mockReverseJournalEntryCore,
      mockInsertAuditLog,
      mockInngestSend,
    ]) {
      fn.mockReset();
    }
    mockInsertAuditLog.mockResolvedValue({});

    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) => {
        try {
          const out = await cb({ execute: mockTxExecute });
          committed = true;
          return out;
        } catch (err) {
          rolledBack = true;
          throw err;
        }
      },
    );
  });

  it("rolls back the transaction and skips Inngest if GL posting fails mid-flow", async () => {
    mockGetActiveCustomerById.mockResolvedValue({ id: "cust-1", active: true });
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetProductById.mockResolvedValue({ id: "prod-b", name: "Widget", active: true });
    mockLockProductStockSummary.mockResolvedValue({ quantityOnHand: "20", averageCost: "40" });
    mockGetOpenPeriodForDate.mockResolvedValue({ id: "per-1", status: "open" });
    mockGetNextSequenceNumber.mockResolvedValue("INV-0001");
    mockInsertInvoice.mockResolvedValue({ id: "inv-1", invoiceNumber: "INV-0001" });
    mockInsertInvoiceLines.mockResolvedValue([]);
    mockRecordMovementCore.mockResolvedValue(Ok({ unitCost: "40" }));
    mockGetLedgerAccountByCodes.mockImplementation(
      async (_tx: unknown, _org: string, codes: readonly string[]) => ({
        id: `acc-${codes[0]}`,
        code: codes[0],
      }),
    );
    mockCreateJournalEntryCore.mockResolvedValue(
      Err({ code: "CLOSED_OR_MISSING_PERIOD", message: "Period closed" }),
    );

    const res = await createInvoiceService(
      "org-1",
      {
        customerId: "cust-1",
        issueDate: "2026-08-01",
        dueDate: "2026-08-31",
        lines: [
          {
            productId: "prod-b",
            description: "Widget",
            quantity: 2,
            unitPrice: 120,
          },
        ],
      },
      "user-1",
      "owner",
    );

    expect(res.ok).toBe(false);
    expect(committed).toBe(false);
    expect(rolledBack).toBe(true);
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("locks stock in sorted order, posts balanced 5-line GL entry, commits, and enqueues PDF job", async () => {
    mockGetActiveCustomerById.mockResolvedValue({ id: "cust-1", active: true });
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetProductById.mockImplementation(async (_tx: unknown, _org: string, id: string) => ({
      id,
      name: `Product ${id}`,
      active: true,
    }));
    mockLockProductStockSummary.mockResolvedValue({ quantityOnHand: "50", averageCost: "30" });
    mockGetTaxRateById.mockResolvedValue({ id: "tax-1", ratePercent: "10" });
    mockGetOpenPeriodForDate.mockResolvedValue({ id: "per-1", status: "open" });
    mockGetNextSequenceNumber.mockResolvedValue("INV-0002");
    mockInsertInvoice.mockResolvedValue({ id: "inv-2", invoiceNumber: "INV-0002" });
    mockInsertInvoiceLines.mockResolvedValue([]);
    mockRecordMovementCore.mockResolvedValue(Ok({ unitCost: "30" }));
    mockGetLedgerAccountByCodes.mockImplementation(
      async (_tx: unknown, _org: string, codes: readonly string[]) => ({
        id: `acc-${codes[0]}`,
        code: codes[0],
      }),
    );
    mockCreateJournalEntryCore.mockResolvedValue(Ok({ id: "je-1" }));
    mockUpdateInvoiceJournalEntry.mockResolvedValue({});
    mockGetInvoiceDetailById.mockResolvedValue({ id: "inv-2", invoiceNumber: "INV-0002", lines: [], payments: [] });
    mockInngestSend.mockResolvedValue(undefined);

    const res = await createInvoiceService(
      "org-1",
      {
        customerId: "cust-1",
        issueDate: "2026-08-01",
        dueDate: "2026-08-31",
        lines: [
          { productId: "prod-z", description: "Z", quantity: 1, unitPrice: 100, taxRateId: "tax-1" },
          { productId: "prod-a", description: "A", quantity: 2, unitPrice: 50, taxRateId: "tax-1" },
        ],
      },
      "user-1",
      "owner",
    );

    expect(res.ok).toBe(true);
    expect(committed).toBe(true);
    expect(rolledBack).toBe(false);

    // Sorted lock order prevents deadlocks
    expect(mockLockProductStockSummary.mock.calls.map((c) => c[2])).toEqual(["prod-a", "prod-z"]);

    // Verify balanced 5-line GL posting (subtotal 200, tax 20, total 220, cogs 90)
    const jeInput = mockCreateJournalEntryCore.mock.calls[0]?.[2] as {
      lines: Array<{ accountId: string; debit: number; credit: number }>;
    };
    expect(jeInput.lines).toHaveLength(5);
    const totalDebits = jeInput.lines.reduce((s, l) => s + l.debit, 0);
    const totalCredits = jeInput.lines.reduce((s, l) => s + l.credit, 0);
    expect(totalDebits).toBe(310);
    expect(totalCredits).toBe(310);

    expect(mockInngestSend).toHaveBeenCalledWith({
      name: "invoice/pdf.generate",
      data: { invoiceId: "inv-2", companyId: "org-1" },
    });
  });

  it("restores stock at historical COGS unitCost (not sell unitPrice) when voiding an invoice", async () => {
    mockGetInvoiceDetailById.mockResolvedValue({
      id: "inv-9",
      invoiceNumber: "INV-0009",
      status: "unpaid",
      journalEntryId: "je-9",
      lines: [
        {
          id: "line-1",
          productId: "prod-1",
          quantity: "3",
          unitPrice: "150", // sell price
        },
      ],
    });
    mockReverseJournalEntryCore.mockResolvedValue(Ok({ id: "je-rev-9" }));
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetInvoiceSaleMovements.mockResolvedValue([
      { productId: "prod-1", unitCost: "42.5000" },
    ]);
    mockRecordMovementCore.mockResolvedValue(Ok({ id: "mov-rev-1", unitCost: "42.5000" }));
    mockUpdateInvoice.mockResolvedValue({ id: "inv-9", status: "void" });

    const res = await voidInvoiceService("org-1", "inv-9", "Customer cancelled", "user-1", "accountant");

    expect(res.ok).toBe(true);
    expect(committed).toBe(true);
    expect(mockRecordMovementCore).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      expect.objectContaining({
        productId: "prod-1",
        movementType: "sale_reversal",
        quantity: 3,
        unitCost: 42.5,
      }),
      "user-1",
    );
  });

  it("denies staff from voiding invoices without opening a transaction", async () => {
    const res = await voidInvoiceService("org-1", "inv-9", "Mistake", "user-1", "staff");

    expect(res).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Permission denied to void invoices." },
    });
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it("returns existing invoice and skips stock/GL/Inngest when idempotencyKey matches", async () => {
    const existingDetail = {
      id: "inv-existing",
      invoiceNumber: "INV-0010",
      lines: [],
      payments: [],
    };
    mockGetInvoiceByIdempotencyKey.mockResolvedValue({ id: "inv-existing" });
    mockGetInvoiceDetailById.mockResolvedValue(existingDetail);

    const res = await createInvoiceService(
      "org-1",
      {
        customerId: "cust-1",
        issueDate: "2026-08-01",
        dueDate: "2026-08-31",
        idempotencyKey: "11111111-1111-4111-8111-111111111111",
        lines: [{ productId: "prod-1", description: "Item", quantity: 1, unitPrice: 50 }],
      },
      "user-1",
      "owner",
    );

    expect(res).toEqual(Ok(existingDetail));
    expect(mockInsertInvoice).not.toHaveBeenCalled();
    expect(mockRecordMovementCore).not.toHaveBeenCalled();
    expect(mockCreateJournalEntryCore).not.toHaveBeenCalled();
    expect(mockInngestSend).not.toHaveBeenCalled();
  });
});
