import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { getStockValuationService } from "@/services/reports/reports.service";
import { ReportExportButtons } from "@/components/reporting/report-export-buttons";
import { ReportStatementTable } from "@/components/reporting/report-statement-table";
import { PageHeader } from "@/components/layout/page-header";
import { SectionCard } from "@/components/layout/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";

interface PageProps {
  params: Promise<{ companyId: string }>;
}

function fmtMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

async function AsyncStockValuationContent({ params }: PageProps) {
  const { companyId } = await params;
  const { company, role } = await getAuthContext(companyId);

  const [settingsRes, stockRes] = await Promise.all([
    getCompanySettingsService(company.id, role),
    getStockValuationService(company.id, role),
  ]);

  const profile = settingsRes.ok ? settingsRes.value.profile : null;
  const currency = profile?.baseCurrency || "USD";
  const report = stockRes.ok ? stockRes.value : null;

  const rows = (report?.items ?? []).map((item) => ({
    sku: <span className="font-mono font-semibold">{item.sku}</span>,
    productName: (
      <span className="flex items-center gap-2">
        <span>{item.productName}</span>
        {item.isLowStock && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
            Low
          </span>
        )}
      </span>
    ),
    warehouseName: item.warehouseName,
    quantityOnHand: `${item.quantityOnHand} ${item.uom}`,
    averageCost: fmtMoney(item.averageCost, currency),
    totalValue: fmtMoney(item.totalValue, currency),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Valuation Report"
        description="Live inventory valuation based on current quantity on hand and weighted average cost."
        icon={Package}
        actions={<ReportExportButtons reportType="stock-valuation" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold uppercase">
            Total Live Stock Value
          </span>
          <p className="text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {fmtMoney(report?.totalInventoryValue ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold uppercase">
            GL Inventory Balance
          </span>
          <p className="text-2xl font-bold tabular-nums text-foreground mt-1">
            {fmtMoney(report?.glInventoryBalance ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold uppercase">
            Subledger vs GL Variance
          </span>
          <p className="text-2xl font-bold tabular-nums text-foreground mt-1">
            {fmtMoney(report?.variance ?? 0, currency)}
          </p>
        </SectionCard>
      </div>

      <ReportStatementTable
        title="Inventory Valuation by SKU"
        columns={[
          { key: "sku", label: "SKU" },
          { key: "productName", label: "Product" },
          { key: "warehouseName", label: "Warehouse" },
          { key: "quantityOnHand", label: "On Hand", align: "right" },
          { key: "averageCost", label: "Avg Cost", align: "right" },
          { key: "totalValue", label: "Total Value", align: "right" },
        ]}
        rows={rows}
        emptyMessage="No inventory balances recorded yet."
      />
    </div>
  );
}

export default function StockValuationReportPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <AsyncStockValuationContent params={params} />
    </Suspense>
  );
}
