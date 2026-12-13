import "server-only";

import { withTenantTransaction } from "@/lib/tenant-context";
import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { SYSTEM_GL_CODES } from "@/dal/ledger-account/mutations";
import { getCompanyProfile, getOrganizationById } from "@/dal/company-profile/queries";
import {
  getAccountBalancesAsOf,
  getAccountBalancesInRange,
  getOutstandingInvoicesAsOf,
  getOutstandingVendorBillsAsOf,
  getStockValuationRows,
} from "@/dal/reports/queries";

export type ReportServiceError = {
  code: "FORBIDDEN" | "INVALID_INPUT" | "DB_ERROR";
  message: string;
};

export interface StatementAccountLine {
  accountId: string;
  code: string;
  name: string;
  amount: number;
}

export interface ProfitAndLossReport {
  startDate: string;
  endDate: string;
  revenueAccounts: StatementAccountLine[];
  cogsAccounts: StatementAccountLine[];
  operatingExpenseAccounts: StatementAccountLine[];
  totalRevenue: number;
  totalCogs: number;
  grossProfit: number;
  totalOperatingExpenses: number;
  netIncome: number;
}

export interface BalanceSheetReport {
  asOfDate: string;
  assetAccounts: StatementAccountLine[];
  liabilityAccounts: StatementAccountLine[];
  equityAccounts: StatementAccountLine[];
  currentEarnings: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  isBalanced: boolean;
}

export interface ArAgingInvoiceItem {
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  daysPastDue: number;
  bucket: "current" | "days31To60" | "days61To90" | "days90Plus";
  balanceDue: number;
}

export interface ArAgingReport {
  asOfDate: string;
  buckets: {
    current0To30: number;
    days31To60: number;
    days61To90: number;
    days90Plus: number;
  };
  totalOutstanding: number;
  invoices: ArAgingInvoiceItem[];
}

export interface ApAgingBillItem {
  billId: string;
  billNumber: string;
  vendorId: string;
  vendorName: string;
  billDate: string;
  dueDate: string;
  daysPastDue: number;
  bucket: "current" | "days31To60" | "days61To90" | "days90Plus";
  balanceDue: number;
}

export interface ApAgingReport {
  asOfDate: string;
  buckets: {
    current0To30: number;
    days31To60: number;
    days61To90: number;
    days90Plus: number;
  };
  totalOutstanding: number;
  bills: ApAgingBillItem[];
}

export interface StockValuationItem {
  productId: string;
  sku: string;
  productName: string;
  uom: string;
  warehouseName: string;
  quantityOnHand: number;
  averageCost: number;
  totalValue: number;
  isLowStock: boolean;
}

export interface StockValuationReport {
  asOfDate: string;
  items: StockValuationItem[];
  totalUnits: number;
  totalInventoryValue: number;
  glInventoryBalance: number;
  variance: number;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function isCogsAccount(code: string, name: string): boolean {
  return (
    code === SYSTEM_GL_CODES.COGS ||
    code === "5000" ||
    /cost of goods/i.test(name)
  );
}

function daysBetweenIsoDates(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.floor((toMs - fromMs) / (1000 * 60 * 60 * 24));
}

type AgingBucketKey = "current" | "days31To60" | "days61To90" | "days90Plus";

function computeAgingBuckets<
  T extends { dueDate: string; balanceDue: number },
  U,
>(
  rows: T[],
  asOfDate: string,
  mapItem: (row: T, daysPastDue: number, bucket: AgingBucketKey, balanceDue: number) => U,
) {
  const buckets = {
    current0To30: 0,
    days31To60: 0,
    days61To90: 0,
    days90Plus: 0,
  };

  const items = rows.map((row) => {
    const daysPastDue = Math.max(0, daysBetweenIsoDates(row.dueDate, asOfDate));
    const balanceDue = roundMoney(row.balanceDue);
    let bucket: AgingBucketKey = "current";
    if (daysPastDue <= 30) {
      bucket = "current";
      buckets.current0To30 += balanceDue;
    } else if (daysPastDue <= 60) {
      bucket = "days31To60";
      buckets.days31To60 += balanceDue;
    } else if (daysPastDue <= 90) {
      bucket = "days61To90";
      buckets.days61To90 += balanceDue;
    } else {
      bucket = "days90Plus";
      buckets.days90Plus += balanceDue;
    }
    return mapItem(row, daysPastDue, bucket, balanceDue);
  });

  buckets.current0To30 = roundMoney(buckets.current0To30);
  buckets.days31To60 = roundMoney(buckets.days31To60);
  buckets.days61To90 = roundMoney(buckets.days61To90);
  buckets.days90Plus = roundMoney(buckets.days90Plus);

  const totalOutstanding = roundMoney(
    buckets.current0To30 +
      buckets.days31To60 +
      buckets.days61To90 +
      buckets.days90Plus,
  );

  return { buckets, totalOutstanding, items };
}

export async function getProfitAndLossService(
  companyId: string,
  userRole: string,
  range: { startDate: string; endDate: string },
): Promise<Result<ProfitAndLossReport, ReportServiceError>> {
  if (!canX(userRole, { id: companyId }, "report:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view reports." });
  }
  if (!range.startDate || !range.endDate || range.startDate > range.endDate) {
    return Err({ code: "INVALID_INPUT", message: "Invalid reporting date range." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const rows = await getAccountBalancesInRange(tx, companyId, range);

      const revenueAccounts: StatementAccountLine[] = [];
      const cogsAccounts: StatementAccountLine[] = [];
      const operatingExpenseAccounts: StatementAccountLine[] = [];

      for (const row of rows) {
        if (row.type === "revenue") {
          const amount = roundMoney(row.totalCredit - row.totalDebit);
          revenueAccounts.push({
            accountId: row.accountId,
            code: row.code,
            name: row.name,
            amount,
          });
        } else if (row.type === "expense") {
          const amount = roundMoney(row.totalDebit - row.totalCredit);
          const item: StatementAccountLine = {
            accountId: row.accountId,
            code: row.code,
            name: row.name,
            amount,
          };
          if (isCogsAccount(row.code, row.name)) {
            cogsAccounts.push(item);
          } else {
            operatingExpenseAccounts.push(item);
          }
        }
      }

      const totalRevenue = roundMoney(
        revenueAccounts.reduce((s, a) => s + a.amount, 0),
      );
      const totalCogs = roundMoney(cogsAccounts.reduce((s, a) => s + a.amount, 0));
      const grossProfit = roundMoney(totalRevenue - totalCogs);
      const totalOperatingExpenses = roundMoney(
        operatingExpenseAccounts.reduce((s, a) => s + a.amount, 0),
      );
      const netIncome = roundMoney(grossProfit - totalOperatingExpenses);

      return Ok({
        startDate: range.startDate,
        endDate: range.endDate,
        revenueAccounts,
        cogsAccounts,
        operatingExpenseAccounts,
        totalRevenue,
        totalCogs,
        grossProfit,
        totalOperatingExpenses,
        netIncome,
      });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to generate Profit & Loss report.",
    });
  }
}

export async function getBalanceSheetService(
  companyId: string,
  userRole: string,
  params: { asOfDate: string },
): Promise<Result<BalanceSheetReport, ReportServiceError>> {
  if (!canX(userRole, { id: companyId }, "report:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view reports." });
  }
  if (!params.asOfDate) {
    return Err({ code: "INVALID_INPUT", message: "As-of date is required." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const rows = await getAccountBalancesAsOf(tx, companyId, params.asOfDate);

      const assetAccounts: StatementAccountLine[] = [];
      const liabilityAccounts: StatementAccountLine[] = [];
      const equityAccounts: StatementAccountLine[] = [];
      let revenueTotal = 0;
      let expenseTotal = 0;

      for (const row of rows) {
        if (row.type === "asset") {
          assetAccounts.push({
            accountId: row.accountId,
            code: row.code,
            name: row.name,
            amount: roundMoney(row.totalDebit - row.totalCredit),
          });
        } else if (row.type === "liability") {
          liabilityAccounts.push({
            accountId: row.accountId,
            code: row.code,
            name: row.name,
            amount: roundMoney(row.totalCredit - row.totalDebit),
          });
        } else if (row.type === "equity") {
          equityAccounts.push({
            accountId: row.accountId,
            code: row.code,
            name: row.name,
            amount: roundMoney(row.totalCredit - row.totalDebit),
          });
        } else if (row.type === "revenue") {
          revenueTotal += row.totalCredit - row.totalDebit;
        } else if (row.type === "expense") {
          expenseTotal += row.totalDebit - row.totalCredit;
        }
      }

      const currentEarnings = roundMoney(revenueTotal - expenseTotal);
      const totalAssets = roundMoney(assetAccounts.reduce((s, a) => s + a.amount, 0));
      const totalLiabilities = roundMoney(
        liabilityAccounts.reduce((s, a) => s + a.amount, 0),
      );
      const baseEquity = equityAccounts.reduce((s, a) => s + a.amount, 0);
      const totalEquity = roundMoney(baseEquity + currentEarnings);
      const isBalanced = Math.abs(totalAssets - (totalLiabilities + totalEquity)) <= 0.01;

      return Ok({
        asOfDate: params.asOfDate,
        assetAccounts,
        liabilityAccounts,
        equityAccounts,
        currentEarnings,
        totalAssets,
        totalLiabilities,
        totalEquity,
        isBalanced,
      });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to generate Balance Sheet.",
    });
  }
}

export async function getArAgingService(
  companyId: string,
  userRole: string,
  params: { asOfDate: string },
): Promise<Result<ArAgingReport, ReportServiceError>> {
  if (!canX(userRole, { id: companyId }, "report:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view reports." });
  }
  if (!params.asOfDate) {
    return Err({ code: "INVALID_INPUT", message: "As-of date is required." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const outstanding = await getOutstandingInvoicesAsOf(tx, companyId, params.asOfDate);
      const { buckets, totalOutstanding, items: invoices } = computeAgingBuckets(
        outstanding,
        params.asOfDate,
        (inv, daysPastDue, bucket, balanceDue) => ({
          invoiceId: inv.invoiceId,
          invoiceNumber: inv.invoiceNumber,
          customerId: inv.customerId,
          customerName: inv.customerName,
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          daysPastDue,
          bucket,
          balanceDue,
        }),
      );

      return Ok({
        asOfDate: params.asOfDate,
        buckets,
        totalOutstanding,
        invoices,
      });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to generate AR Aging report.",
    });
  }
}

export async function getApAgingService(
  companyId: string,
  userRole: string,
  params: { asOfDate: string },
): Promise<Result<ApAgingReport, ReportServiceError>> {
  if (!canX(userRole, { id: companyId }, "report:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view reports." });
  }
  if (!params.asOfDate) {
    return Err({ code: "INVALID_INPUT", message: "As-of date is required." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const outstanding = await getOutstandingVendorBillsAsOf(tx, companyId, params.asOfDate);
      const { buckets, totalOutstanding, items: bills } = computeAgingBuckets(
        outstanding,
        params.asOfDate,
        (bill, daysPastDue, bucket, balanceDue) => ({
          billId: bill.billId,
          billNumber: bill.billNumber,
          vendorId: bill.vendorId,
          vendorName: bill.vendorName,
          billDate: bill.billDate,
          dueDate: bill.dueDate,
          daysPastDue,
          bucket,
          balanceDue,
        }),
      );

      return Ok({
        asOfDate: params.asOfDate,
        buckets,
        totalOutstanding,
        bills,
      });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to generate AP Aging report.",
    });
  }
}

export async function getStockValuationService(
  companyId: string,
  userRole: string,
  asOfDate: string = new Date().toISOString().split("T")[0],
): Promise<Result<StockValuationReport, ReportServiceError>> {
  if (!canX(userRole, { id: companyId }, "report:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view reports." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const [rows, glRows] = await Promise.all([
        getStockValuationRows(tx, companyId),
        getAccountBalancesAsOf(tx, companyId, asOfDate),
      ]);

      const items: StockValuationItem[] = rows.map((r) => {
        const totalValue = roundMoney(r.quantityOnHand * r.averageCost);
        const isLowStock =
          r.reorderThreshold !== null && r.quantityOnHand <= r.reorderThreshold;

        return {
          productId: r.productId,
          sku: r.sku,
          productName: r.productName,
          uom: r.uom,
          warehouseName: r.warehouseName,
          quantityOnHand: r.quantityOnHand,
          averageCost: roundMoney(r.averageCost),
          totalValue,
          isLowStock,
        };
      });

      const totalUnits = roundMoney(items.reduce((s, i) => s + i.quantityOnHand, 0));
      const totalInventoryValue = roundMoney(items.reduce((s, i) => s + i.totalValue, 0));

      const inventoryGlRows = glRows.filter(
        (g) => g.code === SYSTEM_GL_CODES.INVENTORY || g.code === "1300",
      );
      const glInventoryBalance = roundMoney(
        inventoryGlRows.reduce((s, g) => s + (g.totalDebit - g.totalCredit), 0),
      );
      const variance = roundMoney(totalInventoryValue - glInventoryBalance);

      return Ok({
        asOfDate,
        items,
        totalUnits,
        totalInventoryValue,
        glInventoryBalance,
        variance,
      });
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to generate Stock Valuation report.",
    });
  }
}

export async function getReportCompanyMetaService(
  companyId: string,
): Promise<{ companyName: string; baseCurrency: string }> {
  return withTenantTransaction(companyId, async (tx) => {
    const [org, profile] = await Promise.all([
      getOrganizationById(tx, companyId),
      getCompanyProfile(tx, companyId),
    ]);
    return {
      companyName: org?.name ?? "Quantix",
      baseCurrency: profile?.baseCurrency ?? "USD",
    };
  });
}
