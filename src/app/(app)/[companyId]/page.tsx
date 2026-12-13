import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getAuthContext } from "@/lib/auth-context";
import { getDashboardStatsService } from "@/services/dashboard/dashboard.service";
import { OverviewKpis } from "./components/overview-kpis";
import { OverviewLaunchpads } from "./components/overview-launchpads";
import { OverviewRecentActivity } from "./components/overview-recent-activity";
import { OverviewQuickActions } from "./components/overview-quick-actions";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "ERP Overview | Quantix",
  description: "Executive ERP dashboard and core module launchpad.",
};

async function AsyncOverviewHeader({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company, user, role } = await getAuthContext(companyId);

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-5">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-800/60">
            {company.name}
          </span>
          <span className="text-xs text-muted-foreground capitalize">
            Role: {role}
          </span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground mt-1">
          Enterprise Overview
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Welcome back, {user.name}. Here is an executive summary of your operations.
        </p>
      </div>

      <OverviewQuickActions companyId={company.id} />
    </div>
  );
}

async function AsyncOverviewKpis({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company } = await getAuthContext(companyId);
  const stats = await getDashboardStatsService(company.id);
  return <OverviewKpis stats={stats} />;
}

async function AsyncOverviewGrid({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company } = await getAuthContext(companyId);
  const stats = await getDashboardStatsService(company.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <OverviewLaunchpads companyId={company.id} />
      </div>
      <div className="space-y-6">
        <OverviewRecentActivity
          companyId={company.id}
          invoices={stats.recentInvoices}
        />
      </div>
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="space-y-2 border-b border-border/60 pb-5">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
        Enterprise Overview
      </h1>
      <Skeleton className="h-4 w-64 rounded-md" />
    </div>
  );
}

function KpisSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
      <Skeleton className="lg:col-span-2 h-72 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

export default function CompanyOverviewPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  return (
    <div className="space-y-7">
      <Suspense fallback={<HeaderSkeleton />}>
        <AsyncOverviewHeader params={params} />
      </Suspense>

      <Suspense fallback={<KpisSkeleton />}>
        <AsyncOverviewKpis params={params} />
      </Suspense>

      <Suspense fallback={<GridSkeleton />}>
        <AsyncOverviewGrid params={params} />
      </Suspense>
    </div>
  );
}
