import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getAllActiveLedgerAccounts } from "@/dal/ledger-account/queries";
import { NewJournalEntryClient } from "./new-journal-entry-client";

export default async function NewJournalEntryPage() {
  const { company } = await getAuthContext();
  const companyId = company.id;

  const accounts = await withTenantTransaction(companyId, async (tx) => {
    return getAllActiveLedgerAccounts(tx, companyId);
  });

  return <NewJournalEntryClient companyId={companyId} accounts={accounts} />;
}
