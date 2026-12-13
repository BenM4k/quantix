import { NextRequest, NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { canX } from "@/lib/permissions";
import { buildCsvDocument } from "@/lib/reporting/export-csv";
import { renderReportPdfBuffer } from "@/lib/reporting/export-pdf";
import { checkRateLimit } from "@/services/abuse/rate-limiter";
import {
  getApAgingService,
  getArAgingService,
  getBalanceSheetService,
  getProfitAndLossService,
  getReportCompanyMetaService,
  getStockValuationService,
} from "@/services/reports/reports.service";

function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ reportType: string }> },
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return NextResponse.json({ error: ctx.error.message }, { status: 401 });
  }

  const { organizationId, role, userId } = ctx.value;
  if (!canX(role, { id: organizationId }, "report:view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rateLimit = await checkRateLimit("report_export", `${organizationId}:${userId}`);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many report export requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  const { reportType } = await context.params;
  const searchParams = req.nextUrl.searchParams;
  const format = searchParams.get("format") === "pdf" ? "pdf" : "csv";
  const todayIso = new Date().toISOString().split("T")[0];
  const monthStartIso = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const startDate = searchParams.get("startDate") || monthStartIso;
  const endDate = searchParams.get("endDate") || todayIso;
  const asOfDate = searchParams.get("asOfDate") || todayIso;

  const { companyName, baseCurrency } = await getReportCompanyMetaService(organizationId);
  const fmt = (v: number) => formatMoney(v, baseCurrency);

  let title = "";
  let subtitle = "";
  let columns: string[] = [];
  let rows: string[][] = [];
  let summaryLines: Array<{ label: string; value: string }> = [];

  if (reportType === "p-and-l") {
    const res = await getProfitAndLossService(organizationId, role, { startDate, endDate });
    if (!res.ok) return NextResponse.json({ error: res.error.message }, { status: 400 });
    const d = res.value;
    title = "Profit & Loss Statement";
    subtitle = `Period: ${d.startDate} to ${d.endDate}`;
    summaryLines = [
      { label: "Total Revenue", value: fmt(d.totalRevenue) },
      { label: "Total COGS", value: fmt(d.totalCogs) },
      { label: "Gross Profit", value: fmt(d.grossProfit) },
      { label: "Operating Expenses", value: fmt(d.totalOperatingExpenses) },
      { label: "Net Income", value: fmt(d.netIncome) },
    ];
    columns = ["Section", "Code", "Account", "Amount"];
    rows = [
      ...d.revenueAccounts.map((a) => ["Revenue", a.code, a.name, fmt(a.amount)]),
      ...d.cogsAccounts.map((a) => ["COGS", a.code, a.name, fmt(a.amount)]),
      ...d.operatingExpenseAccounts.map((a) => ["Expense", a.code, a.name, fmt(a.amount)]),
    ];
  } else if (reportType === "balance-sheet") {
    const res = await getBalanceSheetService(organizationId, role, { asOfDate });
    if (!res.ok) return NextResponse.json({ error: res.error.message }, { status: 400 });
    const d = res.value;
    title = "Balance Sheet";
    subtitle = `As of: ${d.asOfDate}`;
    summaryLines = [
      { label: "Total Assets", value: fmt(d.totalAssets) },
      { label: "Total Liabilities", value: fmt(d.totalLiabilities) },
      { label: "Total Equity (incl. Current Earnings)", value: fmt(d.totalEquity) },
      { label: "Balanced", value: d.isBalanced ? "Yes" : "No" },
    ];
    columns = ["Section", "Code", "Account", "Balance"];
    rows = [
      ...d.assetAccounts.map((a) => ["Asset", a.code, a.name, fmt(a.amount)]),
      ...d.liabilityAccounts.map((a) => ["Liability", a.code, a.name, fmt(a.amount)]),
      ...d.equityAccounts.map((a) => ["Equity", a.code, a.name, fmt(a.amount)]),
      ["Equity", "—", "Current Period Earnings", fmt(d.currentEarnings)],
    ];
  } else if (reportType === "ar-aging") {
    const res = await getArAgingService(organizationId, role, { asOfDate });
    if (!res.ok) return NextResponse.json({ error: res.error.message }, { status: 400 });
    const d = res.value;
    title = "Accounts Receivable Aging";
    subtitle = `As of: ${d.asOfDate}`;
    summaryLines = [
      { label: "0-30 Days", value: fmt(d.buckets.current0To30) },
      { label: "31-60 Days", value: fmt(d.buckets.days31To60) },
      { label: "61-90 Days", value: fmt(d.buckets.days61To90) },
      { label: "90+ Days", value: fmt(d.buckets.days90Plus) },
      { label: "Total Outstanding", value: fmt(d.totalOutstanding) },
    ];
    columns = ["Invoice #", "Customer", "Due Date", "Days Overdue", "Balance Due"];
    rows = d.invoices.map((inv) => [
      inv.invoiceNumber,
      inv.customerName,
      inv.dueDate,
      String(inv.daysPastDue),
      fmt(inv.balanceDue),
    ]);
  } else if (reportType === "ap-aging") {
    const res = await getApAgingService(organizationId, role, { asOfDate });
    if (!res.ok) return NextResponse.json({ error: res.error.message }, { status: 400 });
    const d = res.value;
    title = "Accounts Payable Aging";
    subtitle = `As of: ${d.asOfDate}`;
    summaryLines = [
      { label: "0-30 Days", value: fmt(d.buckets.current0To30) },
      { label: "31-60 Days", value: fmt(d.buckets.days31To60) },
      { label: "61-90 Days", value: fmt(d.buckets.days61To90) },
      { label: "90+ Days", value: fmt(d.buckets.days90Plus) },
      { label: "Total Outstanding", value: fmt(d.totalOutstanding) },
    ];
    columns = ["Bill #", "Vendor", "Due Date", "Days Overdue", "Balance Due"];
    rows = d.bills.map((bill) => [
      bill.billNumber,
      bill.vendorName,
      bill.dueDate,
      String(bill.daysPastDue),
      fmt(bill.balanceDue),
    ]);
  } else if (reportType === "stock-valuation") {
    const res = await getStockValuationService(organizationId, role, asOfDate);
    if (!res.ok) return NextResponse.json({ error: res.error.message }, { status: 400 });
    const d = res.value;
    title = "Stock Valuation Report";
    subtitle = `As of: ${d.asOfDate}`;
    summaryLines = [
      { label: "Total Units", value: String(d.totalUnits) },
      { label: "Stock Valuation", value: fmt(d.totalInventoryValue) },
      { label: "GL Inventory Balance", value: fmt(d.glInventoryBalance) },
      { label: "Variance", value: fmt(d.variance) },
    ];
    columns = ["SKU", "Product", "Warehouse", "Qty", "Avg Cost", "Total Value"];
    rows = d.items.map((item) => [
      item.sku,
      item.productName,
      item.warehouseName,
      String(item.quantityOnHand),
      fmt(item.averageCost),
      fmt(item.totalValue),
    ]);
  } else {
    return NextResponse.json({ error: "Unknown report type" }, { status: 404 });
  }

  const filenameBase = `${reportType}-${asOfDate}`;

  if (format === "pdf") {
    const pdfBytes = await renderReportPdfBuffer({
      title,
      subtitle,
      companyName,
      summaryLines,
      columns,
      rows,
    });
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filenameBase}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const csvContent = buildCsvDocument(columns, rows);
  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
