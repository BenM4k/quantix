import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getFiscalPeriodsList } from "@/dal/fiscal-period/queries";
import { PeriodsClient } from "./periods-client";

export default async function PeriodsPage() {
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const periods = await withTenantTransaction(companyId, async (tx) => {
    return getFiscalPeriodsList(tx, companyId);
  });

  return (
    <PeriodsClient
      companyId={companyId}
      periods={periods}
      userRole={role}
    />
  );
}
