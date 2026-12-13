"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useJournalEntryManager } from "@/app/(app)/[companyId]/accounting/journal-entries/hooks/use-journal-entry-manager";
import type {
  EntryWithTotals,
  JournalEntryDetail,
} from "@/app/(app)/[companyId]/accounting/journal-entries/types";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { JournalEntryDetailPanel } from "@/app/(app)/[companyId]/accounting/journal-entries/journal-entry-detail-panel";
import {
  fmtJournalCurrency,
  JournalEntryFilterToolbar,
  JournalEntryListTabs,
} from "@/app/(app)/[companyId]/accounting/journal-entries/journal-entry-toolbar";

const ReverseEntryDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/accounting/journal-entries/reverse-entry-dialog").then(
      (m) => m.ReverseEntryDialog,
    ),
  { ssr: false },
);

interface JournalEntriesClientProps {
  companyId: string;
  entries: EntryWithTotals[];
  totalEntries: number;
  selectedEntryDetail: JournalEntryDetail | null;
  userRole: string;
}

const SOURCE_BADGE: Record<string, string> = {
  manual: "border-blue-500/30 bg-blue-500/20 text-blue-300",
  invoice: "border-emerald-500/30 bg-emerald-500/20 text-emerald-300",
  payment: "border-purple-500/30 bg-purple-500/20 text-purple-300",
};

export function JournalEntriesClient({
  companyId,
  entries,
  totalEntries,
  selectedEntryDetail,
  userRole,
}: JournalEntriesClientProps) {
  const {
    isReverseDialogOpen,
    setIsReverseDialogOpen,
    reverseReason,
    setReverseReason,
    errorMessage,
    isPending,
    openEntrySheet,
    handleReverseSubmit,
  } = useJournalEntryManager(companyId, selectedEntryDetail);

  const canCreate = canX(userRole, { id: companyId }, "journal_entry:create");

  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const filtered = entries.filter((e) => {
    const matches =
      !search ||
      e.entryNumber.toLowerCase().includes(search.toLowerCase()) ||
      (e.memo ?? "").toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    return activeTab === "all" || e.sourceType === activeTab;
  });

  return (
    <>
      <SplitPanelShell
        title="Journal Entries"
        subtitle={`${totalEntries} total transactions · double-entry general ledger log`}
        headerAction={
          canCreate && (
            <Link
              href={`/${companyId}/accounting/journal-entries/new`}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Transaction</span>
            </Link>
          )
        }
        filterToolbar={
          <JournalEntryFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <JournalEntryListTabs activeTab={activeTab} onTabChange={setActiveTab} />
        }
        listTitle="General Transactions"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={FileText} title="No transactions found" />
          ) : (
            filtered.map((entry) => (
              <ListRow
                key={entry.id}
                id={entry.id}
                primary={entry.entryNumber}
                secondary={entry.memo || "General journal posting"}
                meta={entry.entryDate}
                amount={fmtJournalCurrency(entry.totalDebit)}
                selected={selectedEntryDetail?.id === entry.id}
                onClick={() => openEntrySheet(entry.id)}
                badge={
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                      SOURCE_BADGE[entry.sourceType] ??
                        "border-white/10 bg-white/10 text-zinc-300",
                    )}
                  >
                    {entry.sourceType}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <JournalEntryDetailPanel
            detail={selectedEntryDetail}
            companyId={companyId}
            userRole={userRole}
            onReverseClick={() => setIsReverseDialogOpen(true)}
            onViewOtherEntry={(id) => openEntrySheet(id)}
          />
        }
      />

      {isReverseDialogOpen && selectedEntryDetail && (
        <ReverseEntryDialog
          open={isReverseDialogOpen}
          onOpenChange={setIsReverseDialogOpen}
          entryNumber={selectedEntryDetail.entryNumber}
          reverseReason={reverseReason}
          onReasonChange={setReverseReason}
          errorMessage={errorMessage}
          isPending={isPending}
          onConfirm={handleReverseSubmit}
        />
      )}
    </>
  );
}
