import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { getBalanceSheetService } from "@/services/reports/reports.service";
import { PeriodPresetPicker } from "@/components/reporting/period-preset-picker";
import { ReportExportButtons } from "@/components/reporting/report-export-buttons";
import { ReportStatementTable } from "@/components/reporting/report-statement-table";
import { PageHeader } from "@/components/layout/page-header";
import { SectionCard } from "@/components/layout/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Scale } from "lucide-react";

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

async function AsyncBalanceSheetContent({ params, searchParams }: PageProps) {
  const [{ companyId }, sParams] = await Promise.all([params, searchParams]);
  const { company, role } = await getAuthContext(companyId);

  const asOfDate = sParams.asOfDate || new Date().toISOString().split("T")[0];

  const [settingsRes, bsRes] = await Promise.all([
    getCompanySettingsService(company.id, role),
    getBalanceSheetService(company.id, role, { asOfDate }),
  ]);

  const profile = settingsRes.ok ? settingsRes.value.profile : null;
  const currency = profile?.baseCurrency || "USD";
  const report = bsRes.ok ? bsRes.value : null;

  const statementRows = report
    ? [
        ...report.assetAccounts.map((a) => ({
          section: <span className="font-semibold text-blue-600 dark:text-blue-400">Asset</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
        ...report.liabilityAccounts.map((a) => ({
          section: <span className="font-semibold text-amber-600 dark:text-amber-400">Liability</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
        ...report.equityAccounts.map((a) => ({
          section: <span className="font-semibold text-purple-600 dark:text-purple-400">Equity</span>,
          code: <span className="font-mono">{a.code}</span>,
          name: a.name,
          amount: fmtMoney(a.amount, currency),
        })),
        {
          section: <span className="font-semibold text-purple-600 dark:text-purple-400">Equity</span>,
          code: <span className="font-mono">—</span>,
          name: "Current Period Earnings",
          amount: fmtMoney(report.currentEarnings, currency),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Balance Sheet"
        description="Financial position showing Assets, Liabilities, and Equity as of a single point in time."
        icon={Scale}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <PeriodPresetPicker
              mode="pointInTime"
              fiscalYearStartMonth={profile?.fiscalYearStartMonth || 1}
              fiscalYearStartDay={profile?.fiscalYearStartDay || 1}
            />
            <ReportExportButtons reportType="balance-sheet" query={{ asOfDate }} />
          </div>
        }
      />

      <div className="p-4 rounded-xl border border-border/80 bg-card text-xs text-muted-foreground flex items-center justify-between">
        <span>
          As of Date: <strong className="text-foreground">{asOfDate}</strong>
        </span>
        {report && (
          <span
            className={`font-semibold ${
              report.isBalanced ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
            }`}
          >
            {report.isBalanced ? "Assets = Liabilities + Equity (Balanced)" : "Out of balance"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Total Assets</span>
          <p className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {fmtMoney(report?.totalAssets ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Total Liabilities</span>
          <p className="text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {fmtMoney(report?.totalLiabilities ?? 0, currency)}
          </p>
        </SectionCard>
        <SectionCard variant="solid" className="space-y-1">
          <span className="text-xs text-muted-foreground font-semibold uppercase">Total Equity</span>
          <p className="text-2xl font-bold tabular-nums text-purple-600 dark:text-purple-400">
            {fmtMoney(report?.totalEquity ?? 0, currency)}
          </p>
        </SectionCard>
      </div>

      <ReportStatementTable
        title="Assets, Liabilities & Equity"
        columns={[
          { key: "section", label: "Section" },
          { key: "code", label: "Code" },
          { key: "name", label: "Account" },
          { key: "amount", label: "Balance", align: "right" },
        ]}
        rows={statementRows}
        emptyMessage="No posted balances as of this date."
      />
    </div>
  );
}

export default function BalanceSheetPage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <AsyncBalanceSheetContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
