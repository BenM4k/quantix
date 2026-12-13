import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetProductById = vi.fn();
const mockGetCompanyWarehouse = vi.fn();
const mockUpsertWarehouse = vi.fn();
const mockLockProductStockSummary = vi.fn();
const mockInsertStockMovement = vi.fn();
const mockUpsertProductStockSummary = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
  },
}));
vi.mock("@/dal/product/queries", () => ({
  getProductById: (...args: unknown[]) => mockGetProductById(...args),
}));
vi.mock("@/dal/warehouse/queries", () => ({
  getCompanyWarehouse: (...args: unknown[]) => mockGetCompanyWarehouse(...args),
  upsertWarehouse: (...args: unknown[]) => mockUpsertWarehouse(...args),
}));
vi.mock("@/dal/stock/queries", () => ({
  lockProductStockSummary: (...args: unknown[]) => mockLockProductStockSummary(...args),
  getProductStockSummary: vi.fn(),
  getPaginatedStockLedgerEntries: vi.fn(),
  getAllStockLedgerEntriesForProduct: vi.fn(),
  getStockLedgerEntryById: vi.fn(),
}));
vi.mock("@/dal/stock/mutations", () => ({
  insertStockMovement: (...args: unknown[]) => mockInsertStockMovement(...args),
  upsertProductStockSummary: (...args: unknown[]) => mockUpsertProductStockSummary(...args),
}));

import { recordMovement, recordMovementCore } from "@/services/inventory/stock-ledger.service";
import type { Tx } from "@/services/drizzle";

describe("stock-ledger.service", () => {
  beforeEach(() => {
    for (const fn of [
      mockTxExecute,
      mockDbTransaction,
      mockGetProductById,
      mockGetCompanyWarehouse,
      mockUpsertWarehouse,
      mockLockProductStockSummary,
      mockInsertStockMovement,
      mockUpsertProductStockSummary,
    ]) {
      fn.mockReset();
    }
    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
    mockGetCompanyWarehouse.mockResolvedValue({ id: "wh-1" });
    mockGetProductById.mockResolvedValue({ id: "prod-1", name: "Laptop" });
    mockInsertStockMovement.mockImplementation(async (_tx: unknown, input: unknown) => input);
    mockUpsertProductStockSummary.mockResolvedValue({});
  });

  it("computes weighted-average cost across initial -> adjustment_in -> sale -> sale_reversal", async () => {
    const fakeTx = {} as Tx;
    let state = { quantityOnHand: "0", averageCost: "0", lastSequenceNumber: 0 };

    mockLockProductStockSummary.mockImplementation(async () => ({ ...state }));
    mockUpsertProductStockSummary.mockImplementation(
      async (
        _tx: unknown,
        _org: string,
        _prod: string,
        _wh: string,
        next: { quantityOnHand: string; averageCost: string; lastSequenceNumber: number },
      ) => {
        state = next;
        return next;
      },
    );

    // 1. Initial 10 @ $10 => qty 10, avg 10
    await recordMovementCore(
      fakeTx,
      "org-1",
      { productId: "prod-1", movementType: "initial", quantity: 10, unitCost: 10 },
      "user-1",
    );
    expect(state).toEqual({ quantityOnHand: "10", averageCost: "10", lastSequenceNumber: 1 });

    // 2. Adjustment in 10 @ $20 => qty 20, avg 15
    await recordMovementCore(
      fakeTx,
      "org-1",
      {
        productId: "prod-1",
        movementType: "adjustment_in",
        quantity: 10,
        unitCost: 20,
        reason: "Restock",
      },
      "user-1",
    );
    expect(state).toEqual({ quantityOnHand: "20", averageCost: "15", lastSequenceNumber: 2 });

    // 3. Sale 5 units => unitCost resolved as 15, qty 15, avg stays 15
    const saleRes = await recordMovementCore(
      fakeTx,
      "org-1",
      { productId: "prod-1", movementType: "sale", quantity: 5 },
      "user-1",
    );
    expect(saleRes.ok).toBe(true);
    if (saleRes.ok) expect(saleRes.value.unitCost).toBe("15");
    expect(state).toEqual({ quantityOnHand: "15", averageCost: "15", lastSequenceNumber: 3 });

    // 4. Sale reversal 2 units @ $15 => qty 17, avg 15
    await recordMovementCore(
      fakeTx,
      "org-1",
      { productId: "prod-1", movementType: "sale_reversal", quantity: 2, unitCost: 15 },
      "user-1",
    );
    expect(state).toEqual({ quantityOnHand: "17", averageCost: "15", lastSequenceNumber: 4 });
  });

  it("rejects stock-out when requested quantity exceeds on-hand balance", async () => {
    mockLockProductStockSummary.mockResolvedValue({
      quantityOnHand: "3",
      averageCost: "12",
      lastSequenceNumber: 1,
    });

    const res = await recordMovement(
      "org-1",
      { productId: "prod-1", movementType: "adjustment_out", quantity: 5, reason: "Damaged" },
      "user-1",
      "staff",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INSUFFICIENT_STOCK");
  });

  it("requires a reason for manual stock adjustments", async () => {
    mockLockProductStockSummary.mockResolvedValue({
      quantityOnHand: "10",
      averageCost: "12",
      lastSequenceNumber: 1,
    });

    const res = await recordMovement(
      "org-1",
      { productId: "prod-1", movementType: "adjustment_in", quantity: 2, unitCost: 12, reason: "  " },
      "user-1",
      "staff",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INVALID_INPUT");
  });

  it("denies accountant from recording manual stock adjustments", async () => {
    const res = await recordMovement(
      "org-1",
      { productId: "prod-1", movementType: "adjustment_in", quantity: 2, unitCost: 12, reason: "Count" },
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("FORBIDDEN");
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });
});
