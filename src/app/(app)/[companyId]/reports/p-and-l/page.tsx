import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { getProfitAndLossService } from "@/services/reports/reports.service";
import { PeriodPresetPicker } from "@/components/reporting/period-preset-picker";
import { ReportExportButtons } from "@/components/reporting/report-export-buttons";
import { ReportStatementTable } from "@/components/reporting/report-statement-table";
import { PageHeader } from "@/components/layout/page-header";
import { SectionCard } from "@/components/layout/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp } from "lucide-react";

interface PageProps {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{
    granularity?: string;
    referenceDate?: string;
    startDate?: string;
    endDate?: string;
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

async function AsyncProfitAndLossContent({ params, searchParams }: PageProps) {
  const [{ companyId }, sParams] = await Promise.all([params, searchParams]);
  const { company, role } = await getAuthContext(companyId);

  const today = new Date();
  const startDate =
    sParams.startDate ||
    new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split("T")[0];
  const endDate = sParams.endDate || today.toISOString().split("T")[0];

  const [settingsRes, pnlRes] = await Promise.all([
    getCompanySettingsService(company.id, role),
    getProfitAndLossService(company.id, role, { startDate, endDate }),
  ]);

  const profile = settingsRes.ok ? settingsRes.value.profile : null;
  const currency = profile?.baseCurrency || "USD";
  const report = pnlRes.ok ? pnlRes.value : null;

  const accountRows = report
    ? [
        ...report.revenueAccounts.map((a) => ({
          section: <span className="font-semibold text-emerald-600 dark:text-emerald-400">Revenue</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
        ...report.cogsAccounts.map((a) => ({
          section: <span className="font-semibold text-amber-600 dark:text-amber-400">COGS</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
        ...report.operatingExpenseAccounts.map((a) => ({
          section: <span className="font-semibold text-rose-600 dark:text-rose-400">Expense</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit & Loss Statement"
        description="Summary of revenues, costs, and net income over the selected period."
        icon={TrendingUp}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <PeriodPresetPicker
              mode="range"
              fiscalYearStartMonth={profile?.fiscalYearStartMonth || 1}
              fiscalYearStartDay={profile?.fiscalYearStartDay || 1}
            />
            <ReportExportButtons reportType="p-and-l" query={{ startDate, endDate }} />
          </div>
        }
      />

      <div className="p-4 rounded-xl border border-border/80 bg-card text-xs text-muted-foreground">
        Reporting Period: <strong className="text-foreground">{startDate}</strong> to{" "}
        <strong className="text-foreground">{endDate}</strong>
      </div>

      {!pnlRes.ok && (
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-xs text-destructive">
          {pnlRes.error.message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Total Revenue</span>
          <p className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {fmtMoney(report?.totalRevenue ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Cost of Goods Sold</span>
          <p className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {fmtMoney(report?.totalCogs ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Gross Profit</span>
          <p className="text-2xl font-bold tabular-nums text-foreground">
            {fmtMoney(report?.grossProfit ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Net Income</span>
          <p className="text-2xl font-bold tabular-nums text-foreground">
            {fmtMoney(report?.netIncome ?? 0, currency)}
          </p>
        </SectionCard>
      </div>

      <ReportStatementTable
        title="Income & Expense Breakdown"
        columns={[
          { key: "section", label: "Section" },
          { key: "code", label: "Code" },
          { key: "name", label: "Account" },
          { key: "amount", label: "Amount", align: "right" },
        ]}
        rows={accountRows}
        emptyMessage="No posted revenue or expense entries in this period."
        footer={
          <>
            <span>Net Income</span>
            <span className="font-mono tabular-nums">{fmtMoney(report?.netIncome ?? 0, currency)}</span>
          </>
        }
      />
    </div>
  );
}

export default function ProfitAndLossPage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <AsyncProfitAndLossContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
