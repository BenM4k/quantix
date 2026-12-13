"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import {
  createAccountSchema,
  updateAccountSchema,
  type CreateAccountInput,
  type UpdateAccountInput,
} from "@/lib/schemas/accounting";
import { useAccountManager } from "@/app/(app)/[companyId]/accounting/chart-of-accounts/hooks/use-account-manager";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { AccountDetailPanel } from "@/app/(app)/[companyId]/accounting/chart-of-accounts/coa-detail-panel";
import {
  CoaFilterToolbar,
  CoaListTabs,
} from "@/app/(app)/[companyId]/accounting/chart-of-accounts/coa-toolbar";
import {
  DEFAULT_CREATE_ACCOUNT,
  DEFAULT_UPDATE_ACCOUNT,
  toAccountUpdateValues,
  type ChartOfAccountsClientProps,
} from "@/app/(app)/[companyId]/accounting/chart-of-accounts/coa-types";

const CoaFormDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/accounting/chart-of-accounts/coa-form-dialog").then(
      (m) => m.CoaFormDialog,
    ),
  { ssr: false },
);

const TYPE_BADGE: Record<string, string> = {
  asset: "border-blue-500/30 bg-blue-500/20 text-blue-300",
  liability: "border-amber-500/30 bg-amber-500/20 text-amber-300",
  revenue: "border-emerald-500/30 bg-emerald-500/20 text-emerald-300",
  expense: "border-purple-500/30 bg-purple-500/20 text-purple-300",
  equity: "border-indigo-500/30 bg-indigo-500/20 text-indigo-300",
};

export function ChartOfAccountsClient({
  companyId,
  accounts,
  totalAccounts,
  userRole,
  hasActivityMap,
}: ChartOfAccountsClientProps) {
  const {
    isCreateOpen,
    setIsCreateOpen,
    selectedAccount,
    errorMessage,
    successMessage,
    isPending,
    openCreateDialog,
    openAccountSheet,
    handleCreateSubmit,
    handleEditSubmit,
  } = useAccountManager(companyId, accounts);

  const canCreate = canX(userRole, { id: companyId }, "account:create");
  const canUpdate = canX(userRole, { id: companyId }, "account:edit");

  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const createForm = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: DEFAULT_CREATE_ACCOUNT,
  });

  const editForm = useForm<UpdateAccountInput>({
    resolver: zodResolver(updateAccountSchema),
    defaultValues: DEFAULT_UPDATE_ACCOUNT,
  });

  React.useEffect(() => {
    if (selectedAccount) {
      editForm.reset(toAccountUpdateValues(selectedAccount));
    }
  }, [selectedAccount, editForm]);

  const filtered = accounts.filter((a) => {
    const matches =
      !search ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.code.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    return activeTab === "all" || a.type === activeTab;
  });

  return (
    <>
      <SplitPanelShell
        title="Chart of Accounts"
        subtitle={`${totalAccounts} total ledger accounts · debit/credit balance definitions`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={openCreateDialog}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Account</span>
            </button>
          )
        }
        filterToolbar={
          <CoaFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={<CoaListTabs activeTab={activeTab} onTabChange={setActiveTab} />}
        listTitle="General Ledger Accounts"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={BookOpen} title="No accounts found" />
          ) : (
            filtered.map((acc) => (
              <ListRow
                key={acc.id}
                id={acc.id}
                primary={acc.name}
                secondary={`Code: ${acc.code}`}
                meta={`Normal: ${acc.normalBalance.toUpperCase()}`}
                amount={acc.isBankAccount ? "Bank" : undefined}
                selected={selectedAccount?.id === acc.id}
                onClick={() => openAccountSheet(acc)}
                badge={
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize",
                      TYPE_BADGE[acc.type] ?? TYPE_BADGE.expense,
                    )}
                  >
                    {acc.type}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <AccountDetailPanel
            account={selectedAccount}
            isLocked={selectedAccount ? Boolean(hasActivityMap[selectedAccount.id]) : false}
            isPending={isPending}
            editForm={editForm}
            onEditSubmit={handleEditSubmit}
            successMessage={successMessage}
            errorMessage={errorMessage}
            canUpdate={canUpdate}
          />
        }
      />

      {isCreateOpen && (
        <CoaFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          form={createForm}
          onSubmit={handleCreateSubmit}
          isPending={isPending}
        />
      )}
    </>
  );
}
