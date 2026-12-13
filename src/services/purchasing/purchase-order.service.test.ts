import { beforeEach, describe, expect, it, vi } from "vitest";
import { Err, Ok } from "@/lib/server-utils";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetVendorById = vi.fn();
const mockGetProductById = vi.fn();
const mockGetTaxRateById = vi.fn();
const mockGetCompanyWarehouse = vi.fn();
const mockUpsertWarehouse = vi.fn();
const mockGetNextSequenceNumber = vi.fn();
const mockGetPurchaseOrderById = vi.fn();
const mockInsertPurchaseOrderWithLines = vi.fn();
const mockUpdatePurchaseOrderStatus = vi.fn();
const mockUpdatePurchaseOrderLineQuantities = vi.fn();
const mockGetGoodsReceiptByIdempotencyKey = vi.fn();
const mockInsertGoodsReceiptWithLines = vi.fn();
const mockUpdateGoodsReceiptJournalEntryId = vi.fn();
const mockGetLedgerAccountByCodes = vi.fn();
const mockEnsureGrniAccount = vi.fn();
const mockRecordMovementCore = vi.fn();
const mockCreateJournalEntryCore = vi.fn();
const mockInsertAuditLog = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: { transaction: (...args: unknown[]) => mockDbTransaction(...args) },
}));
vi.mock("@/dal/purchasing/vendors", () => ({
  getVendorById: (...args: unknown[]) => mockGetVendorById(...args),
}));
vi.mock("@/dal/product/queries", () => ({
  getProductById: (...args: unknown[]) => mockGetProductById(...args),
}));
vi.mock("@/dal/invoices/queries", () => ({
  getTaxRateById: (...args: unknown[]) => mockGetTaxRateById(...args),
  getLedgerAccountByCodes: (...args: unknown[]) => mockGetLedgerAccountByCodes(...args),
}));
vi.mock("@/dal/warehouse/queries", () => ({
  getCompanyWarehouse: (...args: unknown[]) => mockGetCompanyWarehouse(...args),
  upsertWarehouse: (...args: unknown[]) => mockUpsertWarehouse(...args),
}));
vi.mock("@/dal/numbering-sequence/mutations", () => ({
  getNextSequenceNumber: (...args: unknown[]) => mockGetNextSequenceNumber(...args),
}));
vi.mock("@/dal/purchasing/purchase-orders", () => ({
  getPurchaseOrders: vi.fn(),
  getPurchaseOrderById: (...args: unknown[]) => mockGetPurchaseOrderById(...args),
  insertPurchaseOrderWithLines: (...args: unknown[]) => mockInsertPurchaseOrderWithLines(...args),
  updatePurchaseOrderStatus: (...args: unknown[]) => mockUpdatePurchaseOrderStatus(...args),
  updatePurchaseOrderLineQuantities: (...args: unknown[]) => mockUpdatePurchaseOrderLineQuantities(...args),
  getGoodsReceiptByIdempotencyKey: (...args: unknown[]) => mockGetGoodsReceiptByIdempotencyKey(...args),
  insertGoodsReceiptWithLines: (...args: unknown[]) => mockInsertGoodsReceiptWithLines(...args),
  updateGoodsReceiptJournalEntryId: (...args: unknown[]) => mockUpdateGoodsReceiptJournalEntryId(...args),
}));
vi.mock("@/dal/ledger-account/mutations", () => ({
  SYSTEM_GL_CODES: { INVENTORY: "1030", GRNI: "2015" },
  ensureGrniAccount: (...args: unknown[]) => mockEnsureGrniAccount(...args),
}));
vi.mock("@/services/inventory/stock-ledger.service", () => ({
  recordMovementCore: (...args: unknown[]) => mockRecordMovementCore(...args),
}));
vi.mock("@/services/accounting/journal-entry.service", () => ({
  createJournalEntryCore: (...args: unknown[]) => mockCreateJournalEntryCore(...args),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));

import {
  createPurchaseOrderService,
  receiveGoodsService,
  updatePurchaseOrderStatusService,
} from "@/services/purchasing/purchase-order.service";

describe("purchase-order.service", () => {
  let committed = false;
  let rolledBack = false;

  beforeEach(() => {
    committed = false;
    rolledBack = false;
    vi.clearAllMocks();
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

  it("creates a purchase order with server-calculated totals and sequential PO number", async () => {
    mockGetVendorById.mockResolvedValue({ id: "v1", name: "Acme Supplier" });
    mockGetProductById.mockResolvedValue({ id: "p1", name: "Widget" });
    mockGetTaxRateById.mockResolvedValue({ id: "t1", ratePercent: "10" });
    mockGetNextSequenceNumber.mockResolvedValue("PO-0001");
    mockInsertPurchaseOrderWithLines.mockResolvedValue({
      id: "po-1",
      poNumber: "PO-0001",
      total: "220",
    });

    const res = await createPurchaseOrderService(
      "org-1",
      {
        vendorId: "v1",
        orderDate: "2026-08-10",
        lines: [{ productId: "p1", description: "Widget", quantityOrdered: 10, unitCost: 20, taxRateId: "t1" }],
      },
      "user-1",
      "owner",
    );

    expect(res.ok).toBe(true);
    expect(committed).toBe(true);
    expect(mockInsertPurchaseOrderWithLines).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ poNumber: "PO-0001", subtotal: "200", taxTotal: "20", total: "220" }),
      expect.arrayContaining([expect.objectContaining({ lineTotal: "220" })]),
    );
  });

  it("receives goods partially, posts Dr Inventory / Cr GRNI, and rolls back if GL fails", async () => {
    mockGetPurchaseOrderById.mockResolvedValue({
      id: "po-1",
      vendorId: "v1",
      poNumber: "PO-0001",
      status: "sent",
      lines: [
        { id: "pol-1", productId: "p1", description: "Widget", quantityOrdered: "10", quantityReceived: "0", unitCost: "15" },
      ],
    });
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetNextSequenceNumber.mockResolvedValue("GRN-0001");
    mockInsertGoodsReceiptWithLines.mockResolvedValue({ id: "grn-1", receiptNumber: "GRN-0001" });
    mockRecordMovementCore.mockResolvedValue(Ok({ id: "mv-1" }));
    mockGetLedgerAccountByCodes.mockResolvedValue({ id: "acc-inv" });
    mockEnsureGrniAccount.mockResolvedValue({ id: "acc-grni" });
    mockCreateJournalEntryCore.mockResolvedValue(Ok({ id: "je-1" }));

    const res = await receiveGoodsService(
      "org-1",
      "po-1",
      { receiptDate: "2026-08-12", lines: [{ purchaseOrderLineId: "pol-1", quantityReceived: 4 }] },
      "user-1",
      "staff",
    );

    expect(res.ok).toBe(true);
    expect(mockRecordMovementCore).toHaveBeenCalledWith(
      expect.anything(),
      "org-1",
      expect.objectContaining({ movementType: "purchase", quantity: 4, unitCost: 15, sourceType: "goods_receipt" }),
      "user-1",
    );
    expect(mockUpdatePurchaseOrderStatus).toHaveBeenCalledWith(expect.anything(), "org-1", "po-1", "partially_received");

    // Simulate GL failure -> transaction MUST roll back
    mockCreateJournalEntryCore.mockResolvedValueOnce(Err({ code: "CLOSED", message: "Closed period" }));
    const failRes = await receiveGoodsService(
      "org-1",
      "po-1",
      { receiptDate: "2026-08-12", lines: [{ purchaseOrderLineId: "pol-1", quantityReceived: 4 }] },
      "user-1",
      "staff",
    );
    expect(failRes.ok).toBe(false);
    expect(rolledBack).toBe(true);
  });

  it("blocks cancelling a PO that already received goods", async () => {
    mockGetPurchaseOrderById.mockResolvedValue({
      id: "po-1",
      status: "partially_received",
      lines: [{ id: "pol-1", quantityReceived: "3" }],
    });

    const res = await updatePurchaseOrderStatusService("org-1", "po-1", "cancelled", "u1", "admin");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INVALID_STATUS");
  });
});
