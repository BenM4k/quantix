import "server-only";

import { Tx } from "@/services/drizzle";
import { bankAccount, ledgerAccount } from "@/services/drizzle/schemas";
import { and, eq } from "drizzle-orm";

export const SYSTEM_GL_CODES = {
  CASH: "1010",
  ACCOUNTS_RECEIVABLE: "1020",
  INVENTORY: "1030",
  ACCOUNTS_PAYABLE: "2010",
  GRNI: "2015",
  TAX_PAYABLE: "2020",
  OWNERS_EQUITY: "3010",
  SALES_REVENUE: "4010",
  GENERAL_EXPENSE: "5010",
  COGS: "5020",
} as const;

export const DEFAULT_CHART_OF_ACCOUNTS = [
  { code: SYSTEM_GL_CODES.CASH, name: "Cash", type: "asset" as const, normalBalance: "debit" as const, isBankAccount: true },
  { code: SYSTEM_GL_CODES.ACCOUNTS_RECEIVABLE, name: "Accounts Receivable", type: "asset" as const, normalBalance: "debit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.INVENTORY, name: "Inventory", type: "asset" as const, normalBalance: "debit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.ACCOUNTS_PAYABLE, name: "Accounts Payable", type: "liability" as const, normalBalance: "credit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.GRNI, name: "Accrued Purchases (GRNI)", type: "liability" as const, normalBalance: "credit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.TAX_PAYABLE, name: "Tax Payable", type: "liability" as const, normalBalance: "credit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.OWNERS_EQUITY, name: "Owner's Equity", type: "equity" as const, normalBalance: "credit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.SALES_REVENUE, name: "Sales Revenue", type: "revenue" as const, normalBalance: "credit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.GENERAL_EXPENSE, name: "General Expense", type: "expense" as const, normalBalance: "debit" as const, isBankAccount: false },
  { code: SYSTEM_GL_CODES.COGS, name: "Cost of Goods Sold", type: "expense" as const, normalBalance: "debit" as const, isBankAccount: false },
];

export async function createLedgerAccount(
  tx: Tx,
  input: {
    organizationId: string;
    code: string;
    name: string;
    type: "asset" | "liability" | "equity" | "revenue" | "expense";
    normalBalance: "debit" | "credit";
    parentAccountId?: string | null;
    isBankAccount?: boolean;
    isActive?: boolean;
  },
) {
  const [account] = await tx
    .insert(ledgerAccount)
    .values({
      organizationId: input.organizationId,
      code: input.code,
      name: input.name,
      type: input.type,
      normalBalance: input.normalBalance,
      parentAccountId: input.parentAccountId ?? null,
      isBankAccount: input.isBankAccount ?? false,
      isActive: input.isActive ?? true,
    })
    .returning();
  return account;
}

export async function updateLedgerAccount(
  tx: Tx,
  organizationId: string,
  id: string,
  input: Partial<{
    code: string;
    name: string;
    type: "asset" | "liability" | "equity" | "revenue" | "expense";
    normalBalance: "debit" | "credit";
    parentAccountId: string | null;
    isBankAccount: boolean;
    isActive: boolean;
  }>,
) {
  const [updated] = await tx
    .update(ledgerAccount)
    .set({
      ...input,
      updatedAt: new Date(),
    })
    .where(and(eq(ledgerAccount.organizationId, organizationId), eq(ledgerAccount.id, id)))
    .returning();
  return updated;
}

export async function seedDefaultChartOfAccounts(tx: Tx, organizationId: string) {
  const existing = await tx.query.ledgerAccount.findFirst({
    where: { organizationId },
  });
  if (existing) return;

  await tx.insert(ledgerAccount).values(
    DEFAULT_CHART_OF_ACCOUNTS.map((acc) => ({
      organizationId,
      code: acc.code,
      name: acc.name,
      type: acc.type,
      normalBalance: acc.normalBalance,
      isBankAccount: acc.isBankAccount,
      isActive: true,
    })),
  );
}

export async function seedDefaultBankAccount(
  tx: Tx,
  organizationId: string,
  name = "Primary Cash / Bank",
) {
  const existing = await tx
    .select({ id: bankAccount.id })
    .from(bankAccount)
    .where(eq(bankAccount.organizationId, organizationId))
    .limit(1);

  if (existing.length > 0) return;

  const [cashAccount] = await tx
    .select()
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.organizationId, organizationId),
        eq(ledgerAccount.code, SYSTEM_GL_CODES.CASH),
      ),
    )
    .limit(1);

  const targetAccount =
    cashAccount ??
    (
      await tx
        .select()
        .from(ledgerAccount)
        .where(
          and(
            eq(ledgerAccount.organizationId, organizationId),
            eq(ledgerAccount.isBankAccount, true),
            eq(ledgerAccount.isActive, true),
          ),
        )
        .limit(1)
    )[0];

  if (!targetAccount) return;

  await tx
    .insert(bankAccount)
    .values({
      organizationId,
      ledgerAccountId: targetAccount.id,
      name,
      openingBalance: "0",
    })
    .onConflictDoNothing();
}

export async function ensureGrniAccount(tx: Tx, organizationId: string) {
  const [existing] = await tx
    .select()
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.organizationId, organizationId),
        eq(ledgerAccount.code, SYSTEM_GL_CODES.GRNI),
      ),
    )
    .limit(1);

  if (existing) return existing;

  return createLedgerAccount(tx, {
    organizationId,
    code: SYSTEM_GL_CODES.GRNI,
    name: "Accrued Purchases (GRNI)",
    type: "liability",
    normalBalance: "credit",
    isBankAccount: false,
    isActive: true,
  });
}
