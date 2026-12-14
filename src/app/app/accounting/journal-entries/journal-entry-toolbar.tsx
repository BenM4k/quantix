"use client";

import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function fmtJournalCurrency(v: string | number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);
}

const ENTRY_TABS = [
  { key: "all", label: "All Entries" },
  { key: "manual", label: "Manual" },
  { key: "invoice", label: "Invoices" },
  { key: "payment", label: "Payments" },
] as const;

export function JournalEntryFilterToolbar({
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
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-4 py-1.5 font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <span>All sources</span>
          <ChevronDown
            className="h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          aria-label="Search entry number or memo"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search entry # or memo..."
          className="h-9 w-48 rounded-full border border-border/80 bg-card pr-4 pl-9 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none sm:w-56"
        />
      </div>
    </>
  );
}

export function JournalEntryListTabs({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
}) {
  return (
    <>
      {ENTRY_TABS.map(({ key, label }) => (
        <button
          type="button"
          key={key}
          onClick={() => onTabChange(key)}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
            activeTab === key
              ? "bg-primary font-bold text-primary-foreground shadow-sm"
              : "text-foreground/80 hover:bg-primary/20 hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </>
  );
}
