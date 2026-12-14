import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import {
  getLedgerAccountsList,
  hasAccountActivity,
} from "@/dal/ledger-account/queries";
import { ChartOfAccountsClient } from "./chart-of-accounts-client";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    type?: string;
    page?: string;
    selected?: string;
  }>;
}

export default async function ChartOfAccountsPage({ searchParams }: PageProps) {
  const sParams = await searchParams;
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const page = sParams.page ? parseInt(sParams.page, 10) : 1;

  const { accounts, total } = await withTenantTransaction(
    companyId,
    async (tx) => {
      return getLedgerAccountsList(tx, companyId, {
        search: sParams.search,
        type: sParams.type,
        page,
        limit: 50,
      });
    },
  );

  const hasActivityMap: Record<string, boolean> = {};
  await withTenantTransaction(companyId, async (tx) => {
    for (const acc of accounts) {
      hasActivityMap[acc.id] = await hasAccountActivity(tx, companyId, acc.id);
    }
  });

  return (
    <ChartOfAccountsClient
      companyId={companyId}
      accounts={accounts}
      totalAccounts={total}
      userRole={role}
      hasActivityMap={hasActivityMap}
    />
  );
}
