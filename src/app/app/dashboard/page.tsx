import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { getSession } from "@/services/better-auth/session";
import { getDashboardPageDataService } from "@/services/dashboard/dashboard.service";
import { DashboardShell } from "@/features/dashboard/components/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Dashboard | Quantix",
  description: "Your business overview — revenue, orders, invoices at a glance.",
};

async function AsyncDashboardContent() {
  const contextResult = await requireTenantContext();

  if (!contextResult.ok) {
    const err = contextResult.error;
    if (err.code === "UNAUTHORIZED") redirect("/sign-in");
    if (err.code === "NO_ACTIVE_ORGANIZATION") redirect("/onboarding");
    redirect("/sign-in");
  }

  const { organizationId, role } = contextResult.value;

  const [sessionResult, { org, profile, stats }] = await Promise.all([
    getSession(),
    getDashboardPageDataService(organizationId),
  ]);
  const user = sessionResult?.user;

  if (!org) redirect("/onboarding");

  return (
    <DashboardShell
      stats={stats}
      org={{ id: org.id, name: org.name }}
      profile={profile ?? null}
      role={role}
      userName={user?.name ?? "there"}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AsyncDashboardContent />
    </Suspense>
  );
}
