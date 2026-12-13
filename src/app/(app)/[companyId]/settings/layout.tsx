import React, { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { getMembersService, getPendingInvitationsService } from "@/services/user/user.service";
import { getWarehouseService } from "@/services/warehouse/warehouse.service";
import { CategorySubNav } from "@/components/navigation/category-sub-nav";
import { KpiCard } from "@/components/layout/kpi-card";
import { ModuleHeaderSkeleton } from "@/components/layout/module-header-skeleton";
import { Building2, Users, Globe2, Warehouse } from "lucide-react";

interface SettingsLayoutProps {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}

async function AsyncSettingsHeader({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  const { company, role } = await getAuthContext(companyId);

  const [companyRes, membersRes, invitesRes, warehouseRes] = await Promise.all([
    getCompanySettingsService(company.id, role),
    getMembersService(company.id, role, { page: 1, pageSize: 1 }),
    getPendingInvitationsService(company.id, role),
    getWarehouseService(company.id, role),
  ]);

  const profile = companyRes.ok ? companyRes.value.profile : null;
  const totalMembers = membersRes.ok ? membersRes.value.total : 0;
  const pendingInvites = invitesRes.ok ? invitesRes.value.length : 0;
  const warehouse = warehouseRes.ok ? warehouseRes.value : null;

  const subNavItems = [
    { label: "Overview", href: `/${company.id}/settings` },
    { label: "Company Profile", href: `/${company.id}/settings/company` },
    { label: "Warehouse", href: `/${company.id}/settings/warehouse` },
    { label: "Users & Access", href: `/${company.id}/settings/users` },
  ];

  return (
    <div className="space-y-6">
      <CategorySubNav items={subNavItems} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Organization"
          value={company.name || "Default Org"}
          icon={Building2}
          trend={null}
          trendLabel={profile?.companyType ? `Type: ${profile.companyType}` : "Company Profile"}
          iconClassName="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
        />
        <KpiCard
          label="Team Members"
          value={`${totalMembers}`}
          icon={Users}
          trend={15.0}
          trendLabel={`${pendingInvites} pending invites`}
          variant="sparkline"
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
        />
        <KpiCard
          label="Base Currency"
          value={profile?.baseCurrency || "USD"}
          icon={Globe2}
          trend={null}
          trendLabel={`FY Starts Month ${profile?.fiscalYearStartMonth || 1}`}
          iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
        />
        <KpiCard
          label="Primary Facility"
          value={warehouse?.name || "Main Facility"}
          icon={Warehouse}
          trend={null}
          trendLabel={warehouse?.isDefault ? "Primary Warehouse" : "Active Location"}
          iconClassName="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
        />
      </div>
    </div>
  );
}

export default function SettingsLayout({
  children,
  params,
}: SettingsLayoutProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<ModuleHeaderSkeleton />}>
        <AsyncSettingsHeader params={params} />
      </Suspense>
      <div>{children}</div>
    </div>
  );
}
