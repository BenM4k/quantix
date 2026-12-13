"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { KpiCard } from "@/components/layout/kpi-card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EmptyState,
  ListRow,
  ShellContext,
  type KpiDef,
  type ListRowProps,
} from "@/components/layout/split-panel-parts";

interface SplitPanelShellProps {
  kpis?: KpiDef[];
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  filterToolbar?: React.ReactNode;
  listTabs?: React.ReactNode;
  listChildren: React.ReactNode;
  listEmpty?: React.ReactNode;
  listTitle?: string;
  detailChildren: React.ReactNode;
  className?: string;
}

export function SplitPanelShell({
  kpis,
  title,
  subtitle,
  headerAction,
  filterToolbar,
  listTabs,
  listChildren,
  listEmpty,
  listTitle = "Records",
  detailChildren,
  className,
}: SplitPanelShellProps) {
  const [sheetOpen, setSheetOpen] = React.useState(false);

  return (
    <ShellContext.Provider value={{ openDetail: () => setSheetOpen(true) }}>
      <div className={cn("flex flex-col gap-6", className)}>
        {kpis && kpis.length > 0 && (
          <div
            className={cn(
              "grid gap-4",
              kpis.length === 4
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                : kpis.length === 3
                  ? "grid-cols-1 sm:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2",
            )}
          >
            {kpis.map((kpi) => (
              <KpiCard key={kpi.label} {...kpi} />
            ))}
          </div>
        )}

        {(title || headerAction) && (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              {title && (
                <h1 className="text-2xl font-black tracking-tight text-[#0F172A] sm:text-3xl dark:text-neutral-100">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
              )}
            </div>
            {headerAction && (
              <div className="flex shrink-0 items-center gap-2">{headerAction}</div>
            )}
          </div>
        )}

        {filterToolbar && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {filterToolbar}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex flex-col justify-between gap-3 border-b border-[#F1F5F9] px-5 py-4 sm:flex-row sm:items-center dark:border-neutral-800">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-neutral-100">
              {listTitle}
            </h3>
            {listTabs && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1 text-xs dark:border-neutral-700 dark:bg-neutral-800 [&>button]:cursor-pointer [&>button]:rounded-md [&>button]:px-3 [&>button]:py-1.5 [&>button]:font-medium [&>button]:transition-colors">
                {listTabs}
              </div>
            )}
          </div>

          <Table>
            <TableHeader className="border-b border-[#E2E8F0] bg-[#F8FAFC] dark:border-neutral-800 dark:bg-neutral-900/90">
              <TableRow className="border-[#E2E8F0] hover:bg-transparent dark:border-neutral-800">
                <TableHead className="py-3 pl-5 text-[10px] font-bold uppercase tracking-widest text-[#64748B]">DESCRIPTION</TableHead>
                <TableHead className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#64748B]">STATUS</TableHead>
                <TableHead className="py-3 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B]">AMOUNT</TableHead>
                <TableHead className="py-3 pr-5 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B]">DETAILS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#F1F5F9] text-xs dark:divide-neutral-800/80">
              {listEmpty ?? listChildren}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="flex h-full w-full flex-col border-l border-[#E2E8F0] bg-white p-0 sm:max-w-xl dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex-1 overflow-y-auto">{detailChildren}</div>
        </SheetContent>
      </Sheet>
    </ShellContext.Provider>
  );
}

export { EmptyState, KpiCard, ListRow, type KpiDef, type ListRowProps };
