import React, { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getLedgerAccountsList } from "@/dal/ledger-account/queries";
import { getJournalEntryList } from "@/dal/journal-entry/queries";
import { getFiscalPeriodsList } from "@/dal/fiscal-period/queries";
import { CategorySubNav } from "@/components/navigation/category-sub-nav";
import { KpiCard } from "@/components/layout/kpi-card";
import { ModuleHeaderSkeleton } from "@/components/layout/module-header-skeleton";
import { BookOpen, FileText, Calendar, Landmark } from "lucide-react";

interface AccountingLayoutProps {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}

async function AsyncAccountingHeader({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company } = await getAuthContext(companyId);

  const { accountsData, entriesData, periods } = await withTenantTransaction(
    company.id,
    async (tx) => {
      const accountsData = await getLedgerAccountsList(tx, company.id, { page: 1, limit: 100 });
      const entriesData = await getJournalEntryList(tx, company.id, { page: 1, limit: 6 });
      const periods = await getFiscalPeriodsList(tx, company.id);
      return { accountsData, entriesData, periods };
    },
  );

  const bankAccountsCount = accountsData.accounts.filter((a) => a.isBankAccount).length;
  const openPeriodsCount = periods.filter((p) => p.status === "open").length;

  const subNavItems = [
    { label: "Overview", href: `/${company.id}/accounting` },
    { label: "Chart of Accounts", href: `/${company.id}/accounting/chart-of-accounts` },
    { label: "Transactions", href: `/${company.id}/accounting/journal-entries` },
    { label: "Fiscal Periods", href: `/${company.id}/accounting/periods` },
  ];

  return (
    <div className="space-y-6">
      <CategorySubNav items={subNavItems} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Chart of Accounts"
          value={`${accountsData.total}`}
          icon={BookOpen}
          trend={null}
          trendLabel="active ledger accounts"
          iconClassName="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
        />
        <KpiCard
          label="Posted Transactions"
          value={`${entriesData.total}`}
          icon={FileText}
          trend={18.5}
          trendLabel="balanced entries"
          variant="sparkline"
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
        />
        <KpiCard
          label="Open Fiscal Periods"
          value={`${openPeriodsCount}`}
          icon={Calendar}
          trend={null}
          trendLabel="accepting postings"
          variant="bars"
          iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
        />
        <KpiCard
          label="Bank Accounts"
          value={`${bankAccountsCount}`}
          icon={Landmark}
          trend={null}
          trendLabel="cash & depository"
          iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
        />
      </div>
    </div>
  );
}

export default function AccountingLayout({
  children,
  params,
}: AccountingLayoutProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<ModuleHeaderSkeleton />}>
        <AsyncAccountingHeader params={params} />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}
