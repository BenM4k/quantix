import type { LedgerAccount } from "@/services/drizzle/schemas";
import type {
  CreateAccountInput,
  UpdateAccountInput,
} from "@/lib/schemas/accounting";

export interface ChartOfAccountsClientProps {
  companyId: string;
  accounts: LedgerAccount[];
  totalAccounts: number;
  userRole: string;
  hasActivityMap: Record<string, boolean>;
}

export const DEFAULT_CREATE_ACCOUNT: CreateAccountInput = {
  code: "",
  name: "",
  type: "asset",
  normalBalance: "debit",
  parentAccountId: null,
  isBankAccount: false,
  isActive: true,
};

export const DEFAULT_UPDATE_ACCOUNT: UpdateAccountInput = {
  code: "",
  name: "",
  type: "asset",
  normalBalance: "debit",
  parentAccountId: null,
  isBankAccount: false,
  isActive: true,
};

export function toAccountUpdateValues(account: LedgerAccount): UpdateAccountInput {
  return {
    code: account.code,
    name: account.name,
    type: account.type,
    normalBalance: account.normalBalance,
    parentAccountId: account.parentAccountId || null,
    isBankAccount: account.isBankAccount,
    isActive: account.isActive,
  };
}
