"use client";

import * as React from "react";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { TableCell, TableRow } from "@/components/ui/table";

export interface KpiDef {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: number | null;
  trendLabel?: string;
  iconClassName?: string;
  variant?: "default" | "bars" | "sparkline" | "pills";
}

export const ShellContext = React.createContext<{ openDetail: () => void }>({
  openDetail: () => {},
});

export interface ListRowProps {
  id: string;
  primary: string;
  secondary?: string;
  meta?: string;
  badge?: React.ReactNode;
  amount?: string;
  selected?: boolean;
  onClick?: () => void;
  avatar?: React.ReactNode;
}

export function ListRow({
  primary,
  secondary,
  meta,
  badge,
  amount,
  selected,
  onClick,
  avatar,
}: ListRowProps) {
  const { openDetail } = React.useContext(ShellContext);

  return (
    <TableRow
      onClick={() => {
        onClick?.();
        openDetail();
      }}
      className={cn(
        "group cursor-pointer border-[#F1F5F9] transition-colors dark:border-neutral-800/60",
        selected
          ? "bg-[#FFF7F3] dark:bg-neutral-800/90"
          : "hover:bg-[#F8FAFC] dark:hover:bg-neutral-800/50",
      )}
    >
      <TableCell className="py-3 pl-5">
        <div className="flex items-center gap-3">
          {avatar ? (
            <div className="shrink-0">{avatar}</div>
          ) : (
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold",
                selected
                  ? "border-[#FED7C2] bg-[#FFF1EB] text-[#E3530F]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]",
              )}
            >
              {primary.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div
              className={cn(
                "truncate text-sm font-medium transition-colors",
                selected
                  ? "text-[#E3530F]"
                  : "text-[#0F172A] group-hover:text-[#E3530F] dark:text-neutral-100",
              )}
            >
              {primary}
            </div>
            {(secondary || meta) && (
              <div className="mt-0.5 truncate font-mono text-[11px] text-[#64748B]">
                {secondary || meta}
              </div>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell className="py-3">{badge}</TableCell>
      <TableCell className="py-3 text-right font-mono font-semibold text-[#0F172A] dark:text-neutral-100">
        {amount}
      </TableCell>
      <TableCell className="py-3 pr-5 text-right">
        <span className="inline-flex items-center text-xs font-medium text-[#64748B] transition-colors group-hover:text-[#E3530F]">
          <span>View</span>
          <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </TableCell>
    </TableRow>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
          <Icon className="h-6 w-6 stroke-1" aria-hidden="true" />
        </div>
      )}
      <p className="text-sm font-semibold text-[#0F172A] dark:text-neutral-100">
        {title}
      </p>
      {description && (
        <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-[#64748B]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
