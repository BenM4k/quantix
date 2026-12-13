import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { getAuthContext } from "@/lib/auth-context";
import { getStockLedgerEntriesService } from "@/services/inventory/stock-ledger.service";
import { Skeleton } from "@/components/ui/skeleton";
import { OperationsWorkspacesGrid } from "@/app/(app)/[companyId]/operations/operations-workspaces-grid";

export const metadata: Metadata = {
  title: "Operations Overview | Quantix",
  description: "Operations, inventory management, and stock activity.",
};

async function AsyncRecentStockMovements({
  companyId,
  role,
}: {
  companyId: string;
  role: string;
}) {
  const ledgerRes = await getStockLedgerEntriesService(companyId, role, {
    page: 1,
    pageSize: 6,
  });
  const recentMovements = ledgerRes.ok ? ledgerRes.value.rows : [];

  return (
    <div className="space-y-4 rounded-2xl border border-border/80 bg-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Recent Movements</h2>
          <p className="text-xs text-muted-foreground">Latest inventory transactions</p>
        </div>
        <Link
          href={`/${companyId}/operations/stock-ledger`}
          className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
        >
          View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {recentMovements.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted-foreground">
          No stock movements recorded yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {recentMovements.map((entry) => {
            const qty = Number(entry.quantity);
            const isPositive = qty > 0;
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/30 p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{entry.productName}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    #{entry.sequenceNumber} · {entry.movementType}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`flex items-center justify-end font-mono font-bold ${
                      isPositive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isPositive ? (
                      <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isPositive ? `+${qty}` : qty}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StockMovementsSkeleton() {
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

export default async function OperationsOverviewPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { role } = await getAuthContext();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Operations &amp; Inventory
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage product catalog, real-time stock balances, movements, and warehouse configuration.
          </p>
        </div>
        <Link
          href={`/${companyId}/operations/products`}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Product Master</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <OperationsWorkspacesGrid companyId={companyId} />
        <Suspense fallback={<StockMovementsSkeleton />}>
          <AsyncRecentStockMovements companyId={companyId} role={role} />
        </Suspense>
      </div>
    </div>
  );
}
