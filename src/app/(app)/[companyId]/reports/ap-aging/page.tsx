import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { getApAgingService } from "@/services/reports/reports.service";
import { PeriodPresetPicker } from "@/components/reporting/period-preset-picker";
import { ReportExportButtons } from "@/components/reporting/report-export-buttons";
import { ReportStatementTable } from "@/components/reporting/report-statement-table";
import { PageHeader } from "@/components/layout/page-header";
import { SectionCard } from "@/components/layout/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock } from "lucide-react";

interface PageProps {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{
    granularity?: string;
    referenceDate?: string;
    asOfDate?: string;
  }>;
}

function fmtMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

async function AsyncAPAgingContent({ params, searchParams }: PageProps) {
  const [{ companyId }, sParams] = await Promise.all([params, searchParams]);
  const { company, role } = await getAuthContext(companyId);
  const asOfDate = sParams.asOfDate || new Date().toISOString().split("T")[0];

  const [settingsRes, agingRes] = await Promise.all([
    getCompanySettingsService(company.id, role),
    getApAgingService(company.id, role, { asOfDate }),
  ]);

  const profile = settingsRes.ok ? settingsRes.value.profile : null;
  const currency = profile?.baseCurrency || "USD";
  const report = agingRes.ok ? agingRes.value : null;

  const rows = (report?.bills ?? []).map((bill) => ({
    billNumber: <span className="font-mono font-semibold">{bill.billNumber}</span>,
    vendorName: bill.vendorName,
    dueDate: bill.dueDate,
    daysPastDue: `${bill.daysPastDue}d`,
    balanceDue: fmtMoney(bill.balanceDue, currency),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Payable Aging"
        description="Breakdown of unpaid vendor bills grouped by age brackets as of date."
        icon={Clock}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <PeriodPresetPicker
              mode="pointInTime"
              fiscalYearStartMonth={profile?.fiscalYearStartMonth || 1}
              fiscalYearStartDay={profile?.fiscalYearStartDay || 1}
            />
            <ReportExportButtons reportType="ap-aging" query={{ asOfDate }} />
          </div>
        }
      />

      <div className="p-4 rounded-xl border border-border/80 bg-card text-xs text-muted-foreground flex items-center justify-between">
        <span>
          As of Date: <strong className="text-foreground">{asOfDate}</strong>
        </span>
        <span>
          Total Payables:{" "}
          <strong className="text-foreground font-mono tabular-nums">
            {fmtMoney(report?.totalOutstanding ?? 0, currency)}
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold">Current (0-30 days)</span>
          <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {fmtMoney(report?.buckets.current0To30 ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold">31-60 Days</span>
          <p className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-1">
            {fmtMoney(report?.buckets.days31To60 ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold">61-90 Days</span>
          <p className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {fmtMoney(report?.buckets.days61To90 ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid">
          <span className="text-xs text-muted-foreground font-semibold">90+ Days Overdue</span>
          <p className="text-xl font-bold tabular-nums text-destructive mt-1">
            {fmtMoney(report?.buckets.days90Plus ?? 0, currency)}
          </p>
        </SectionCard>
      </div>

      <ReportStatementTable
        title="Open Vendor Bills"
        columns={[
          { key: "billNumber", label: "Bill #" },
          { key: "vendorName", label: "Vendor" },
          { key: "dueDate", label: "Due Date" },
          { key: "daysPastDue", label: "Days Past Due", align: "right" },
          { key: "balanceDue", label: "Balance Due", align: "right" },
        ]}
        rows={rows}
        emptyMessage="No outstanding vendor bills as of this date."
      />
    </div>
  );
}

export default function APAgingReportPage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <AsyncAPAgingContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
