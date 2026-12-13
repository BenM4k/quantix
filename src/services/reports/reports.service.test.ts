import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockGetAccountBalancesInRange = vi.fn();
const mockGetAccountBalancesAsOf = vi.fn();
const mockGetOutstandingInvoicesAsOf = vi.fn();
const mockGetOutstandingVendorBillsAsOf = vi.fn();
const mockGetStockValuationRows = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
  },
}));
vi.mock("@/dal/reports/queries", () => ({
  getAccountBalancesInRange: (...args: unknown[]) => mockGetAccountBalancesInRange(...args),
  getAccountBalancesAsOf: (...args: unknown[]) => mockGetAccountBalancesAsOf(...args),
  getOutstandingInvoicesAsOf: (...args: unknown[]) => mockGetOutstandingInvoicesAsOf(...args),
  getOutstandingVendorBillsAsOf: (...args: unknown[]) => mockGetOutstandingVendorBillsAsOf(...args),
  getStockValuationRows: (...args: unknown[]) => mockGetStockValuationRows(...args),
}));

import {
  getApAgingService,
  getArAgingService,
  getBalanceSheetService,
  getProfitAndLossService,
  getStockValuationService,
} from "@/services/reports/reports.service";

describe("reports.service", () => {
  beforeEach(() => {
    for (const fn of [
      mockTxExecute,
      mockDbTransaction,
      mockGetAccountBalancesInRange,
      mockGetAccountBalancesAsOf,
      mockGetOutstandingInvoicesAsOf,
      mockGetOutstandingVendorBillsAsOf,
      mockGetStockValuationRows,
    ]) {
      fn.mockReset();
    }
    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
  });

  it("computes Profit & Loss revenue, COGS, gross profit, operating expenses, and net income", async () => {
    mockGetAccountBalancesInRange.mockResolvedValue([
      { accountId: "a1", code: "4010", name: "Sales Revenue", type: "revenue", normalBalance: "credit", totalDebit: 50, totalCredit: 1050 },
      { accountId: "a2", code: "5020", name: "Cost of Goods Sold", type: "expense", normalBalance: "debit", totalDebit: 400, totalCredit: 0 },
      { accountId: "a3", code: "5010", name: "General Expense", type: "expense", normalBalance: "debit", totalDebit: 150, totalCredit: 0 },
    ]);

    const res = await getProfitAndLossService("org-1", "owner", {
      startDate: "2026-08-01",
      endDate: "2026-08-31",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.totalRevenue).toBe(1000);
      expect(res.value.totalCogs).toBe(400);
      expect(res.value.grossProfit).toBe(600);
      expect(res.value.totalOperatingExpenses).toBe(150);
      expect(res.value.netIncome).toBe(450);
    }
  });

  it("computes balanced Balance Sheet including current period earnings", async () => {
    mockGetAccountBalancesAsOf.mockResolvedValue([
      { accountId: "a1", code: "1010", name: "Cash", type: "asset", normalBalance: "debit", totalDebit: 1200, totalCredit: 200 },
      { accountId: "a2", code: "2020", name: "Tax Payable", type: "liability", normalBalance: "credit", totalDebit: 0, totalCredit: 100 },
      { accountId: "a3", code: "3010", name: "Owner's Equity", type: "equity", normalBalance: "credit", totalDebit: 0, totalCredit: 500 },
      { accountId: "a4", code: "4010", name: "Sales Revenue", type: "revenue", normalBalance: "credit", totalDebit: 0, totalCredit: 600 },
      { accountId: "a5", code: "5020", name: "Cost of Goods Sold", type: "expense", normalBalance: "debit", totalDebit: 200, totalCredit: 0 },
    ]);

    const res = await getBalanceSheetService("org-1", "accountant", { asOfDate: "2026-08-31" });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.totalAssets).toBe(1000);
      expect(res.value.totalLiabilities).toBe(100);
      expect(res.value.currentEarnings).toBe(400);
      expect(res.value.totalEquity).toBe(900);
      expect(res.value.isBalanced).toBe(true);
    }
  });

  it("buckets AR Aging invoices into 0-30, 31-60, 61-90, and 90+ days", async () => {
    mockGetOutstandingInvoicesAsOf.mockResolvedValue([
      { invoiceId: "i1", invoiceNumber: "INV-1", customerId: "c1", customerName: "Acme", issueDate: "2026-08-01", dueDate: "2026-08-20", total: 100, paidAmount: 0, balanceDue: 100 },
      { invoiceId: "i2", invoiceNumber: "INV-2", customerId: "c1", customerName: "Acme", issueDate: "2026-07-01", dueDate: "2026-07-15", total: 200, paidAmount: 50, balanceDue: 150 },
      { invoiceId: "i3", invoiceNumber: "INV-3", customerId: "c2", customerName: "Beta", issueDate: "2026-06-01", dueDate: "2026-06-20", total: 300, paidAmount: 0, balanceDue: 300 },
      { invoiceId: "i4", invoiceNumber: "INV-4", customerId: "c2", customerName: "Beta", issueDate: "2026-04-01", dueDate: "2026-05-01", total: 400, paidAmount: 0, balanceDue: 400 },
    ]);

    const res = await getArAgingService("org-1", "owner", { asOfDate: "2026-08-31" });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.buckets).toEqual({
        current0To30: 100,
        days31To60: 150,
        days61To90: 300,
        days90Plus: 400,
      });
      expect(res.value.totalOutstanding).toBe(950);
    }
  });

  it("computes Stock Valuation and reconciles subledger value against GL Inventory", async () => {
    mockGetStockValuationRows.mockResolvedValue([
      { productId: "p1", sku: "SKU-1", productName: "Desk", uom: "unit", warehouseId: "w1", warehouseName: "Main", quantityOnHand: 4, averageCost: 50, reorderThreshold: 5 },
      { productId: "p2", sku: "SKU-2", productName: "Chair", uom: "unit", warehouseId: "w1", warehouseName: "Main", quantityOnHand: 10, averageCost: 20, reorderThreshold: 2 },
    ]);
    mockGetAccountBalancesAsOf.mockResolvedValue([
      { accountId: "inv", code: "1030", name: "Inventory", type: "asset", normalBalance: "debit", totalDebit: 400, totalCredit: 0 },
    ]);

    const res = await getStockValuationService("org-1", "owner", "2026-08-31");

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.totalUnits).toBe(14);
      expect(res.value.totalInventoryValue).toBe(400);
      expect(res.value.glInventoryBalance).toBe(400);
      expect(res.value.variance).toBe(0);
      expect(res.value.items[0]?.isLowStock).toBe(true);
      expect(res.value.items[1]?.isLowStock).toBe(false);
    }
  });

  it("denies unknown roles without querying the database", async () => {
    const res = await getProfitAndLossService("org-1", "guest", {
      startDate: "2026-08-01",
      endDate: "2026-08-31",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("FORBIDDEN");
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it("buckets AP Aging vendor bills into 0-30, 31-60, 61-90, and 90+ days", async () => {
    mockGetOutstandingVendorBillsAsOf.mockResolvedValue([
      { billId: "b1", billNumber: "BILL-1", vendorId: "v1", vendorName: "Acme Supply", billDate: "2026-08-01", dueDate: "2026-08-25", total: 120, paidAmount: 0, balanceDue: 120 },
      { billId: "b2", billNumber: "BILL-2", vendorId: "v1", vendorName: "Acme Supply", billDate: "2026-07-01", dueDate: "2026-07-10", total: 250, paidAmount: 50, balanceDue: 200 },
      { billId: "b3", billNumber: "BILL-3", vendorId: "v2", vendorName: "Beta Goods", billDate: "2026-06-01", dueDate: "2026-06-15", total: 350, paidAmount: 0, balanceDue: 350 },
      { billId: "b4", billNumber: "BILL-4", vendorId: "v2", vendorName: "Beta Goods", billDate: "2026-04-01", dueDate: "2026-05-01", total: 500, paidAmount: 0, balanceDue: 500 },
    ]);

    const res = await getApAgingService("org-1", "accountant", { asOfDate: "2026-08-31" });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.buckets).toEqual({
        current0To30: 120,
        days31To60: 200,
        days61To90: 350,
        days90Plus: 500,
      });
      expect(res.value.totalOutstanding).toBe(1170);
    }
  });
});
