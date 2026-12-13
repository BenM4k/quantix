"use client";

import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function InvoiceStatusPill({
  status,
  isSelected,
}: {
  status: string;
  isSelected?: boolean;
}) {
  if (isSelected) {
    return (
      <span className="shrink-0 rounded-full bg-primary-foreground px-3 py-1 text-[10px] font-black tracking-wide text-primary shadow-sm">
        {status === "unpaid"
          ? "Unsent"
          : status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  }
  const label =
    status === "unpaid"
      ? "Unsent"
      : status === "sent"
        ? "Viewed"
        : status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className="shrink-0 rounded-full border border-primary/30 bg-primary/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-foreground">
      {label}
    </span>
  );
}

export function InvoiceFilterToolbar({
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
          aria-label="Search invoices"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Enter invoice #..."
          className="h-9 w-48 rounded-full border border-border/80 bg-card pr-4 pl-9 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none sm:w-56"
        />
      </div>
    </>
  );
}

export function InvoiceListTabs({
  activeTab,
  onTabChange,
  draftCount,
  unpaidCount,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  draftCount: number;
  unpaidCount: number;
}) {
  return (
    <>
      {[
        { key: "all", label: "All Invoices", count: undefined },
        { key: "draft", label: "Draft", count: draftCount },
        { key: "unpaid", label: "Unpaid", count: unpaidCount },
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
                "text-[10px] font-black",
                activeTab === key
                  ? "flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-foreground px-1 text-primary"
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
