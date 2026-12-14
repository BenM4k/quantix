"use client";

import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { FiscalPeriod } from "@/services/drizzle/schemas";
import { EmptyState } from "@/components/layout/split-panel-shell";

interface PeriodDetailPanelProps {
  period: FiscalPeriod | null;
  companyId: string;
  userRole: string;
  onClosePeriod: () => void;
  onReopenPeriod: () => void;
}

export function PeriodDetailPanel({
  period,
  companyId,
  userRole,
  onClosePeriod,
  onReopenPeriod,
}: PeriodDetailPanelProps) {
  const canClose = canX(userRole, { id: companyId }, "period:close");

  if (!period) {
    return (
      <EmptyState
        icon={Calendar}
        title="Select a fiscal period"
        description="Click any period on the left to review lock status and manage journal posting windows."
      />
    );
  }

  const isOpen = period.status === "open";

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Fiscal Period #{period.periodNumber}
            </span>
            <h2 className="mt-1 text-xl font-black text-white">
              Monthly Period {period.periodNumber}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-indigo-300">
              Window: {period.startDate} to {period.endDate}
            </p>
          </div>
          <span
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              isOpen
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/20 text-rose-300",
            )}
          >
            {isOpen ? (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Lock className="h-3 w-3" aria-hidden="true" />
            )}
            {isOpen ? "Open for Postings" : "Period Locked"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Start Date
            </span>
            <p className="mt-1 font-mono text-lg font-black text-foreground">
              {period.startDate}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              End Date
            </span>
            <p className="mt-1 font-mono text-lg font-black text-foreground">
              {period.endDate}
            </p>
          </div>
        </div>

        {isOpen ? (
          <div className="space-y-2 rounded-2xl border border-primary/25 bg-primary/20 p-5 text-xs">
            <span className="block font-bold text-foreground">Active Fiscal Status</span>
            <p className="leading-relaxed text-foreground/90">
              This period is currently accepting sales invoices, manual journal
              vouchers, and automated double-entry postings. Closing this period
              will lock all transactions to preserve audit integrity.
            </p>
          </div>
        ) : (
          <div className="space-y-1 rounded-2xl border border-amber-400/30 bg-amber-500/20 p-4 text-xs text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Statutory Close Protocol Enforced</span>
            </div>
            <p className="leading-relaxed">
              Backdated transactions to this period are rejected by the
              database. Reopening is a high-privilege action logged in the audit
              trail.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-primary/25 pt-5">
        <div className="flex items-center gap-1.5 text-xs text-foreground/70">
          <ShieldCheck className="h-4 w-4 text-foreground/80" aria-hidden="true" />
          <span>Statutory Period Control</span>
        </div>

        {canClose &&
          (isOpen ? (
            <button
              type="button"
              onClick={onClosePeriod}
              className="flex h-10 items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close Period</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onReopenPeriod}
              className="flex h-10 items-center gap-2 rounded-full bg-amber-500 px-5 text-xs font-extrabold text-amber-950 shadow-lg transition-all hover:bg-amber-400"
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reopen Period</span>
            </button>
          ))}
      </div>
    </div>
  );
}
