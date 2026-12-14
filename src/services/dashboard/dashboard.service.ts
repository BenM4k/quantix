import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { withTenantTransaction } from "@/lib/tenant-context";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { getDashboardStats, type DashboardStats } from "@/dal/dashboard/queries";
import { getCompanyProfile, getOrganizationById } from "@/dal/company-profile/queries";
import type { CompanyProfile, Organization } from "@/services/drizzle/schemas";

export async function getDashboardStatsService(
  organizationId: string,
): Promise<DashboardStats> {
  "use cache";
  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.dashboardKpis(organizationId),
    CACHE_TAGS.invoices(organizationId),
  );

  return withTenantTransaction(organizationId, (tx) =>
    getDashboardStats(tx, organizationId),
  );
}

export async function getDashboardPageDataService(
  organizationId: string,
): Promise<{
  org: Organization | null;
  profile: CompanyProfile | null;
  stats: DashboardStats;
}> {
  "use cache";
  cacheLife("catalog");
  cacheTag(
    CACHE_TAGS.dashboardKpis(organizationId),
    CACHE_TAGS.companyProfile(organizationId),
  );

  return withTenantTransaction(organizationId, async (tx) => {
    const org = await getOrganizationById(tx, organizationId);
    const profile = await getCompanyProfile(tx, organizationId);
    const stats = await getDashboardStats(tx, organizationId);

    return { org, profile, stats };
  });
}
