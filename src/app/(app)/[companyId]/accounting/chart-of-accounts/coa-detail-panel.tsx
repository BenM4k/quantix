"use client";

import type { UseFormReturn } from "react-hook-form";
import { AlertCircle, BookOpen, Landmark, Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LedgerAccount } from "@/services/drizzle/schemas";
import type { UpdateAccountInput } from "@/lib/schemas/accounting";
import { EmptyState } from "@/components/layout/split-panel-shell";

interface AccountDetailPanelProps {
  account: LedgerAccount | null;
  isLocked: boolean;
  isPending: boolean;
  editForm: UseFormReturn<UpdateAccountInput>;
  onEditSubmit: (data: UpdateAccountInput) => void;
  successMessage: string | null;
  errorMessage: string | null;
  canUpdate: boolean;
}

export function AccountDetailPanel({
  account,
  isLocked,
  isPending,
  editForm,
  onEditSubmit,
  successMessage,
  errorMessage,
  canUpdate,
}: AccountDetailPanelProps) {
  if (!account) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Select an account"
        description="Click any ledger account on the left to inspect normal balances and accounting rules."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/20 text-sm font-bold text-indigo-300">
              {account.isBankAccount ? (
                <Landmark className="h-5 w-5" aria-hidden="true" />
              ) : (
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-white">{account.name}</h2>
              <p className="mt-0.5 font-mono text-xs text-indigo-300">
                Code: {account.code} · Normal: {account.normalBalance.toUpperCase()}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              account.isActive
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-white/10 bg-white/10 text-zinc-400",
            )}
          >
            {account.isActive ? "Active Account" : "Inactive"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Accounting Type
            </span>
            <p className="mt-1 font-mono text-lg font-black capitalize text-foreground">
              {account.type}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Normal Balance Rule
            </span>
            <p className="mt-1 font-mono text-lg font-black capitalize text-foreground">
              {account.normalBalance}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Classification
            </span>
            <p className="mt-1 font-mono text-lg font-black text-foreground">
              {account.isBankAccount ? "Bank Depository" : "General Ledger"}
            </p>
          </div>
        </div>

        {isLocked && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/20 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            <span>
              This account contains posted transactions. Core debit/credit rules
              are locked to enforce statutory ledger integrity.
            </span>
          </div>
        )}

        {canUpdate && (
          <div className="space-y-4">
            {errorMessage && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/20 p-3 text-xs text-rose-700 dark:text-rose-300">
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                {successMessage}
              </div>
            )}
            <form
              id="edit-acc-form"
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                    Account Code *
                  </label>
                  <input
                    {...editForm.register("code")}
                    className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                    Account Name *
                  </label>
                  <input
                    {...editForm.register("name")}
                    className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center gap-6 pt-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
                  <input
                    type="checkbox"
                    {...editForm.register("isBankAccount")}
                    className="h-4 w-4 rounded-md border-border bg-background/80 accent-primary"
                  />
                  <span>Is Bank Account</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
                  <input
                    type="checkbox"
                    {...editForm.register("isActive")}
                    className="h-4 w-4 rounded-md border-border bg-background/80 accent-primary"
                  />
                  <span>Active in Chart</span>
                </label>
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/25 pt-5">
        <div className="flex items-center gap-1.5 text-xs text-foreground/70">
          <ShieldCheck className="h-4 w-4 text-foreground/80" aria-hidden="true" />
          <span>Double-entry compliant</span>
        </div>
        {canUpdate && (
          <button
            form="edit-acc-form"
            type="submit"
            disabled={isPending}
            className="flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
          >
            {isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Save Account</span>
          </button>
        )}
      </div>
    </div>
  );
}
