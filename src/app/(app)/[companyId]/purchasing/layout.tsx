import React, { Suspense } from "react";
import { ClipboardList, Clock, DollarSign, Truck } from "lucide-react";
import { getAuthContext } from "@/lib/auth-context";
import { fetchPurchasingKpis } from "@/services/module-kpis/module-kpis.service";
import { CategorySubNav } from "@/components/navigation/category-sub-nav";
import { KpiCard } from "@/components/layout/kpi-card";
import { ModuleHeaderSkeleton } from "@/components/layout/module-header-skeleton";

interface PurchasingLayoutProps {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}

const fmt = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v);

async function AsyncPurchasingHeader({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company } = await getAuthContext(companyId);
  const kpis = await fetchPurchasingKpis(company.id);

  const subNavItems = [
    { label: "Overview", href: `/${company.id}/purchasing` },
    { label: "Vendors", href: `/${company.id}/purchasing/vendors` },
    { label: "Purchase Orders", href: `/${company.id}/purchasing/purchase-orders` },
    { label: "Vendor Bills", href: `/${company.id}/purchasing/bills` },
  ];

  return (
    <div className="space-y-6">
      <CategorySubNav items={subNavItems} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Open Accounts Payable"
          value={fmt(kpis.openApBalance)}
          icon={DollarSign}
          trend={null}
          trendLabel="unpaid vendor balance"
          iconClassName="bg-rose-500/10 text-rose-500 border-rose-500/20"
        />
        <KpiCard
          label="Overdue Bills"
          value={`${kpis.overdueBillsCount}`}
          icon={Clock}
          trend={null}
          trendLabel="past due date"
          iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
        />
        <KpiCard
          label="Open Purchase Orders"
          value={`${kpis.activePosCount}`}
          icon={ClipboardList}
          trend={null}
          trendLabel="awaiting receipt"
          iconClassName="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
        />
        <KpiCard
          label="Active Vendors"
          value={`${kpis.activeVendorsCount}`}
          icon={Truck}
          trend={null}
          trendLabel={`Total billed ${fmt(kpis.totalBilled)}`}
          iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
        />
      </div>
    </div>
  );
}

export default function PurchasingLayout({ children, params }: PurchasingLayoutProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<ModuleHeaderSkeleton />}>
        <AsyncPurchasingHeader params={params} />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}
