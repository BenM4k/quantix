import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Plus } from "lucide-react";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getJournalEntryList } from "@/dal/journal-entry/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountingWorkspacesGrid } from "@/app/(app)/[companyId]/accounting/accounting-workspaces-grid";

export const metadata: Metadata = {
  title: "Accounting Overview | Quantix",
  description:
    "General ledger, chart of accounts, journal entries, and financial close.",
};

const fmt = (v: number | string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);

async function AsyncRecentJournalEntries({ companyId }: { companyId: string }) {
  const entriesData = await withTenantTransaction(companyId, async (tx) =>
    getJournalEntryList(tx, companyId, { page: 1, limit: 6 }),
  );

  return (
    <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Recent Transactions</h2>
          <p className="text-xs text-muted-foreground">Latest journal entries</p>
        </div>
        <Link
          href={`/${companyId}/accounting/journal-entries`}
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
        >
          View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {entriesData.entries.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted-foreground">
          No transactions posted yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {entriesData.entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/30 p-3 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{entry.entryNumber}</p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                  {entry.memo || "General posting"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="block font-mono font-bold text-foreground">
                  {fmt(entry.totalDebit)}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(entry.entryDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TransactionsSkeleton() {
  return (
    <div className="animate-pulse space-y-4 rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-36 rounded-lg" />
        <Skeleton className="h-4 w-16 rounded-md" />
      </div>
      <div className="space-y-2.5 pt-2">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default async function AccountingOverviewPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Accounting &amp; General Ledger
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Strict double-entry bookkeeping, chart of accounts master, posted transactions, and period closing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${companyId}/accounting/journal-entries/new`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manual Transaction</span>
          </Link>
          <Link
            href={`/${companyId}/accounting/chart-of-accounts`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted"
          >
            <BookOpen className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Manage Accounts</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <AccountingWorkspacesGrid companyId={companyId} />
        <Suspense fallback={<TransactionsSkeleton />}>
          <AsyncRecentJournalEntries companyId={companyId} />
        </Suspense>
      </div>
    </div>
  );
}
