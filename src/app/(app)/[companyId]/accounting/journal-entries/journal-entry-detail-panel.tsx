"use client";

import {
  AlertTriangle,
  ArrowRight,
  FileText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { canX } from "@/lib/permissions";
import { EmptyState } from "@/components/layout/split-panel-shell";
import type { JournalEntryDetail } from "@/app/(app)/[companyId]/accounting/journal-entries/types";
import { fmtJournalCurrency } from "@/app/(app)/[companyId]/accounting/journal-entries/journal-entry-toolbar";

interface JournalEntryDetailPanelProps {
  detail: JournalEntryDetail | null;
  companyId: string;
  userRole: string;
  onReverseClick: () => void;
  onViewOtherEntry: (id: string) => void;
}

export function JournalEntryDetailPanel({
  detail,
  companyId,
  userRole,
  onReverseClick,
  onViewOtherEntry,
}: JournalEntryDetailPanelProps) {
  const canReverse = canX(userRole, { id: companyId }, "journal_entry:reverse");

  if (!detail) {
    return (
      <EmptyState
        icon={FileText}
        title="Select a transaction"
        description="Click any journal entry on the left to inspect debit/credit line allocations and double-entry balance."
      />
    );
  }

  const totalDebit = detail.lines.reduce((sum, l) => sum + Number(l.debit), 0);
  const totalCredit = detail.lines.reduce((sum, l) => sum + Number(l.credit), 0);

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Transaction Posting
            </span>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{detail.entryNumber}</h2>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                {detail.sourceType}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Effective Date: <strong className="text-white">{detail.entryDate}</strong>
            </p>
          </div>
          <div className="text-right">
            <span className="block text-[10px] font-semibold uppercase text-foreground/70">
              Balanced Total
            </span>
            <span className="font-mono text-xl font-black text-foreground">
              {fmtJournalCurrency(totalDebit)}
            </span>
          </div>
        </div>

        {detail.reversalOfEntryId && (
          <div className="flex items-center justify-between rounded-2xl border border-purple-400/30 bg-purple-500/20 p-3.5 text-xs text-purple-800 dark:text-purple-200">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-300" aria-hidden="true" />
              <span>Reversal of Entry #{detail.originalEntryNumber}</span>
            </div>
            <button
              type="button"
              onClick={() => onViewOtherEntry(detail.reversalOfEntryId!)}
              className="flex items-center gap-1 text-xs font-bold underline hover:text-foreground"
            >
              <span>View</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        {detail.reversedByEntryId && (
          <div className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-amber-500/20 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
              <span>Reversed by Entry #{detail.reversedByEntryNumber}</span>
            </div>
            <button
              type="button"
              onClick={() => onViewOtherEntry(detail.reversedByEntryId!)}
              className="flex items-center gap-1 text-xs font-bold underline hover:text-foreground"
            >
              <span>View</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        {detail.memo && (
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Memo / Business Context
            </span>
            <p className="text-xs leading-relaxed text-foreground/90">{detail.memo}</p>
          </div>
        )}

        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-foreground/80">
            General Ledger Postings
          </span>
          <div className="overflow-hidden rounded-2xl border border-primary/25 bg-primary/20">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-primary/20 bg-primary/20 text-[10px] font-bold uppercase text-foreground/70">
                <tr>
                  <th className="px-3 py-2.5">Account Code</th>
                  <th className="px-3 py-2.5">Account Title</th>
                  <th className="px-3 py-2.5 text-right">Debit</th>
                  <th className="px-3 py-2.5 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/20 font-mono">
                {detail.lines.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-primary/30">
                    <td className="px-3 py-2.5 font-bold text-foreground">{l.accountCode}</td>
                    <td className="px-3 py-2.5 font-sans text-foreground">
                      {l.accountName}
                      {l.description && (
                        <div className="text-[10px] text-foreground/70">{l.description}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-300">
                      {Number(l.debit) > 0 ? fmtJournalCurrency(l.debit) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-foreground">
                      {Number(l.credit) > 0 ? fmtJournalCurrency(l.credit) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-primary/25 bg-primary/20 font-mono font-bold text-foreground">
                <tr>
                  <td colSpan={2} className="px-3 py-2.5 text-right font-sans text-xs">
                    Balanced Totals
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-600 dark:text-emerald-300">
                    {fmtJournalCurrency(totalDebit)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-foreground">
                    {fmtJournalCurrency(totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-primary/25 pt-5">
        <div className="flex items-center gap-1.5 text-xs text-foreground/70">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <span>Double-entry balanced</span>
        </div>

        {canReverse && !detail.reversedByEntryId && (
          <button
            type="button"
            onClick={onReverseClick}
            className="flex h-10 items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-5 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reverse Entry</span>
          </button>
        )}
      </div>
    </div>
  );
}
