"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Calendar, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { FiscalPeriod } from "@/services/drizzle/schemas";
import { closePeriodAction, generateFiscalYearAction, reopenPeriodAction } from "@/app/(app)/[companyId]/accounting/periods/actions";
import { EmptyState, ListRow, SplitPanelShell } from "@/components/layout/split-panel-shell";
import { PeriodDetailPanel } from "@/app/(app)/[companyId]/accounting/periods/period-detail-panel";
import { PeriodFilterToolbar, PeriodListTabs } from "@/app/(app)/[companyId]/accounting/periods/periods-toolbar";

const PeriodStatusConfirmDialog = dynamic(
  () => import("@/app/(app)/[companyId]/accounting/periods/period-status-confirm-dialog").then((m) => m.PeriodStatusConfirmDialog),
  { ssr: false },
);

const GenerateFyDialog = dynamic(
  () => import("@/app/(app)/[companyId]/accounting/periods/generate-fy-dialog").then((m) => m.GenerateFyDialog),
  { ssr: false },
);

interface PeriodsClientProps {
  companyId: string;
  periods: FiscalPeriod[];
  userRole: string;
}

export function PeriodsClient({ companyId, periods, userRole }: PeriodsClientProps) {
  const [selectedPeriod, setSelectedPeriod] = React.useState<FiscalPeriod | null>(periods[0] || null);
  const [actionType, setActionType] = React.useState<"close" | "reopen" | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const existingYears = periods.map((p) => new Date(p.startDate).getFullYear());
  const maxYear = existingYears.length > 0 ? Math.max(...existingYears) : new Date().getFullYear() - 1;

  const [isGenerateOpen, setIsGenerateOpen] = React.useState(false);
  const [generateYear, setGenerateYear] = React.useState(maxYear + 1);
  const [generateError, setGenerateError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");

  const handleGenerateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGenerateError(null);
    startTransition(async () => {
      const res = await generateFiscalYearAction(companyId, generateYear);
      if (res.ok) setIsGenerateOpen(false);
      else setGenerateError(res.error.message);
    });
  };

  const canClose = canX(userRole, { id: companyId }, "period:close");

  const handleConfirm = () => {
    if (!selectedPeriod || !actionType) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res =
        actionType === "close"
          ? await closePeriodAction(companyId, selectedPeriod.id)
          : await reopenPeriodAction(companyId, selectedPeriod.id);
      if (res.ok) setActionType(null);
      else setErrorMessage(res.error.message);
    });
  };

  const filtered = periods.filter((p) => {
    const matches =
      !search ||
      `period ${p.periodNumber}`.toLowerCase().includes(search.toLowerCase()) ||
      p.startDate.includes(search) ||
      p.endDate.includes(search);
    if (!matches) return false;
    if (activeTab === "open") return p.status === "open";
    if (activeTab === "closed") return p.status === "closed";
    return true;
  });

  const openCount = periods.filter((p) => p.status === "open").length;

  return (
    <>
      <SplitPanelShell
        title="Fiscal Periods"
        subtitle={`${periods.length} total periods · locking controls and fiscal closing`}
        headerAction={
          canClose && (
            <button
              type="button"
              onClick={() => setIsGenerateOpen(true)}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Generate Fiscal Year</span>
            </button>
          )
        }
        filterToolbar={
          <PeriodFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <PeriodListTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            openCount={openCount}
          />
        }
        listTitle="Fiscal Year Intervals"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Calendar} title="No fiscal periods found" />
          ) : (
            filtered.map((p) => (
              <ListRow
                key={p.id}
                id={p.id}
                primary={`Period ${p.periodNumber}`}
                secondary={`${p.startDate} → ${p.endDate}`}
                selected={selectedPeriod?.id === p.id}
                onClick={() => setSelectedPeriod(p)}
                badge={
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      p.status === "open"
                        ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                        : "border-rose-500/30 bg-rose-500/20 text-rose-300",
                    )}
                  >
                    {p.status === "open" ? "Open" : "Locked"}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <PeriodDetailPanel
            period={selectedPeriod}
            companyId={companyId}
            userRole={userRole}
            onClosePeriod={() => { setErrorMessage(null); setActionType("close"); }}
            onReopenPeriod={() => { setErrorMessage(null); setActionType("reopen"); }}
          />
        }
      />

      {selectedPeriod && actionType && (
        <PeriodStatusConfirmDialog
          open={Boolean(actionType)}
          period={selectedPeriod}
          actionType={actionType}
          errorMessage={errorMessage}
          isPending={isPending}
          onConfirm={handleConfirm}
          onCancel={() => {
            setActionType(null);
            setErrorMessage(null);
          }}
        />
      )}

      {isGenerateOpen && (
        <GenerateFyDialog
          open={isGenerateOpen}
          onOpenChange={setIsGenerateOpen}
          generateYear={generateYear}
          onYearChange={setGenerateYear}
          generateError={generateError}
          isPending={isPending}
          onSubmit={handleGenerateSubmit}
        />
      )}
    </>
  );
}
