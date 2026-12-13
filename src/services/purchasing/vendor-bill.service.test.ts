import { beforeEach, describe, expect, it, vi } from "vitest";
import { Ok } from "@/lib/server-utils";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetVendorById = vi.fn();
const mockGetOpenPeriodForDate = vi.fn();
const mockGetPurchaseOrderById = vi.fn();
const mockGetLedgerAccountByCodes = vi.fn();
const mockEnsureGrniAccount = vi.fn();
const mockGetTaxRateById = vi.fn();
const mockGetNextSequenceNumber = vi.fn();
const mockInsertVendorBillWithLines = vi.fn();
const mockUpdateVendorBill = vi.fn();
const mockUpdatePurchaseOrderLineQuantities = vi.fn();
const mockCreateJournalEntryCore = vi.fn();
const mockReverseJournalEntryCore = vi.fn();
const mockGetVendorBillById = vi.fn();
const mockGetVendorBillPaymentTotal = vi.fn();
const mockRecordMovementCore = vi.fn();
const mockInsertAuditLog = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: { transaction: (...args: unknown[]) => mockDbTransaction(...args) },
}));
vi.mock("@/dal/purchasing/vendors", () => ({
  getVendorById: (...args: unknown[]) => mockGetVendorById(...args),
}));
vi.mock("@/dal/fiscal-period/queries", () => ({
  getOpenPeriodForDate: (...args: unknown[]) => mockGetOpenPeriodForDate(...args),
}));
vi.mock("@/dal/purchasing/purchase-orders", () => ({
  getPurchaseOrderById: (...args: unknown[]) => mockGetPurchaseOrderById(...args),
  updatePurchaseOrderLineQuantities: (...args: unknown[]) => mockUpdatePurchaseOrderLineQuantities(...args),
}));
vi.mock("@/dal/invoices/queries", () => ({
  getLedgerAccountByCodes: (...args: unknown[]) => mockGetLedgerAccountByCodes(...args),
  getTaxRateById: (...args: unknown[]) => mockGetTaxRateById(...args),
}));
vi.mock("@/dal/ledger-account/queries", () => ({
  getLedgerAccountById: vi.fn(),
}));
vi.mock("@/dal/ledger-account/mutations", () => ({
  SYSTEM_GL_CODES: {
    ACCOUNTS_PAYABLE: "2010",
    INVENTORY: "1030",
    TAX_PAYABLE: "2020",
    COGS: "5020",
    GENERAL_EXPENSE: "5010",
  },
  ensureGrniAccount: (...args: unknown[]) => mockEnsureGrniAccount(...args),
}));
vi.mock("@/dal/numbering-sequence/mutations", () => ({
  getNextSequenceNumber: (...args: unknown[]) => mockGetNextSequenceNumber(...args),
}));
vi.mock("@/dal/product/queries", () => ({
  getProductById: vi.fn(),
}));
vi.mock("@/dal/purchasing/vendor-bills", () => ({
  getVendorBills: vi.fn(),
  getVendorBillById: (...args: unknown[]) => mockGetVendorBillById(...args),
  getVendorBillByIdempotencyKey: vi.fn(),
  getVendorBillPaymentTotal: (...args: unknown[]) => mockGetVendorBillPaymentTotal(...args),
  insertVendorBillWithLines: (...args: unknown[]) => mockInsertVendorBillWithLines(...args),
  updateVendorBill: (...args: unknown[]) => mockUpdateVendorBill(...args),
}));
vi.mock("@/services/accounting/journal-entry.service", () => ({
  createJournalEntryCore: (...args: unknown[]) => mockCreateJournalEntryCore(...args),
  reverseJournalEntryCore: (...args: unknown[]) => mockReverseJournalEntryCore(...args),
}));
vi.mock("@/services/inventory/stock-ledger.service", () => ({
  recordMovementCore: (...args: unknown[]) => mockRecordMovementCore(...args),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));

import {
  createVendorBillService,
  voidVendorBillService,
} from "@/services/purchasing/vendor-bill.service";

describe("vendor-bill.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
    mockGetVendorById.mockResolvedValue({ id: "v1", name: "Global Supply" });
    mockGetOpenPeriodForDate.mockResolvedValue({ id: "fp-1", status: "open" });
    mockGetLedgerAccountByCodes.mockImplementation(async (_tx: unknown, _org: string, codes: string[]) => ({
      id: `acc-${codes[0]}`,
    }));
    mockEnsureGrniAccount.mockResolvedValue({ id: "acc-2015" });
    mockGetNextSequenceNumber.mockResolvedValue("BILL-0001");
    mockInsertVendorBillWithLines.mockResolvedValue({ id: "bill-1", billNumber: "BILL-0001" });
    mockCreateJournalEntryCore.mockResolvedValue(Ok({ id: "je-bill-1" }));
  });

  it("denies staff from creating or voiding vendor bills", async () => {
    const createRes = await createVendorBillService(
      "org-1",
      {
        vendorId: "v1",
        billDate: "2026-08-12",
        dueDate: "2026-09-11",
        lines: [{ description: "Supplies", quantity: 1, unitPrice: 100 }],
      },
      "user-1",
      "staff",
    );
    expect(createRes.ok).toBe(false);
    if (!createRes.ok) expect(createRes.error.code).toBe("FORBIDDEN");

    const voidRes = await voidVendorBillService("org-1", "bill-1", "oops", "user-1", "staff");
    expect(voidRes.ok).toBe(false);
    if (!voidRes.ok) expect(voidRes.error.code).toBe("FORBIDDEN");
  });

  it("enforces 3-way match and posts balanced GRNI + price variance GL entries", async () => {
    mockGetPurchaseOrderById.mockResolvedValue({
      id: "po-1",
      vendorId: "v1",
      lines: [
        {
          id: "pol-1",
          description: "Steel Rod",
          quantityOrdered: "10",
          quantityReceived: "6",
          quantityBilled: "2",
          unitCost: "10",
        },
      ],
    });

    // Attempting to bill 5 when only (6 - 2 = 4) unbilled received must fail 3-way match
    const overRes = await createVendorBillService(
      "org-1",
      {
        vendorId: "v1",
        billDate: "2026-08-15",
        dueDate: "2026-09-14",
        sourcePurchaseOrderId: "po-1",
        lines: [{ purchaseOrderLineId: "pol-1", description: "Steel Rod", quantity: 5, unitPrice: 12 }],
      },
      "user-1",
      "accountant",
    );
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) expect(overRes.error.code).toBe("THREE_WAY_MATCH_FAILED");

    // Billing 4 units at $12 (PO cost $10 -> GRNI $40 + PPV $8 = AP $48) succeeds and balances
    const okRes = await createVendorBillService(
      "org-1",
      {
        vendorId: "v1",
        billDate: "2026-08-15",
        dueDate: "2026-09-14",
        sourcePurchaseOrderId: "po-1",
        lines: [{ purchaseOrderLineId: "pol-1", description: "Steel Rod", quantity: 4, unitPrice: 12 }],
      },
      "user-1",
      "accountant",
    );
    expect(okRes.ok).toBe(true);
    expect(mockCreateJournalEntryCore).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      expect.objectContaining({
        sourceType: "vendor_bill",
        lines: expect.arrayContaining([
          expect.objectContaining({ accountId: "acc-2015", debit: 40, credit: 0 }),
          expect.objectContaining({ accountId: "acc-5020", debit: 8, credit: 0 }),
          expect.objectContaining({ accountId: "acc-2010", debit: 0, credit: 48 }),
        ]),
      }),
      "user-1",
    );
    expect(mockUpdatePurchaseOrderLineQuantities).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      "pol-1",
      { quantityBilled: "6" },
    );
  });
});
