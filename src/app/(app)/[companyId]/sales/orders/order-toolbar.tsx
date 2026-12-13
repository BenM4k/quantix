"use client";

import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function fmtOrderCurrency(v: string | number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);
}

export function fmtOrderDate(d: string | null): string {
  return d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
}

const ORDER_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "border-white/10 bg-white/10 text-zinc-300" },
  confirmed: {
    label: "Confirmed",
    cls: "border-sky-500/30 bg-sky-500/20 text-sky-300",
  },
  converted: {
    label: "Converted",
    cls: "border-emerald-500/30 bg-emerald-500/20 text-emerald-300",
  },
  cancelled: {
    label: "Cancelled",
    cls: "border-rose-500/30 bg-rose-500/20 text-rose-300",
  },
};

export function OrderStatusPill({ status }: { status: string }) {
  const s = ORDER_STATUS_MAP[status] ?? ORDER_STATUS_MAP.draft;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide",
        s.cls,
      )}
    >
      {s.label}
    </span>
  );
}

export function OrderFilterToolbar({
  search,
  onSearchChange,
}: {
  search: string;
  onSearchChange: (value: string) => void;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-xs font-bold text-background shadow-xs">
          <span>Active filters</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-background text-[10px] font-bold text-foreground">
            {search ? 1 : 0}
          </span>
        </span>
        <button type="button" className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-4 py-1.5 font-semibold text-foreground transition-colors hover:bg-muted">
          <span>All customers</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
        <button type="button" className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-4 py-1.5 font-semibold text-foreground transition-colors hover:bg-muted">
          <span>All statuses</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          aria-label="Search orders"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search orders..."
          className="h-9 w-48 rounded-full border border-border/80 bg-card pr-4 pl-9 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none sm:w-56"
        />
      </div>
    </>
  );
}

export function OrderListTabs({
  activeTab,
  onTabChange,
  confirmedCount,
  draftCount,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  confirmedCount: number;
  draftCount: number;
}) {
  return (
    <>
      {[
        { key: "all", label: "All Orders", count: undefined },
        { key: "confirmed", label: "Confirmed", count: confirmedCount },
        { key: "draft", label: "Draft", count: draftCount },
      ].map(({ key, label, count }) => (
        <button
          type="button"
          key={key}
          onClick={() => onTabChange(key)}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
            activeTab === key
              ? "bg-primary font-bold text-primary-foreground shadow-sm"
              : "text-foreground/80 hover:bg-primary/20 hover:text-foreground",
          )}
        >
          <span>{label}</span>
          {count !== undefined && (
            <span
              className={cn(
                "rounded-full px-1.5 text-[10px] font-bold",
                activeTab === key
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {count}
            </span>
          )}
        </button>
      ))}
    </>
  );
}

