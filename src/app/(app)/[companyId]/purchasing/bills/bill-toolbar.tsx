"use client";

import { Search } from "lucide-react";

export function BillFilterToolbar({
  search,
  onSearchChange,
}: {
  search: string;
  onSearchChange: (val: string) => void;
}) {
  return (
    <div className="relative flex-1">
      <Search
        className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label="Search vendor bills"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search BILL # or vendor..."
        className="w-full rounded-xl border border-border/60 bg-background py-2.5 pl-10 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
      />
    </div>
  );
}

export function BillListTabs({
  statusFilter,
  onFilterChange,
}: {
  statusFilter: string;
  onFilterChange: (val: string) => void;
}) {
  const tabs = [
    { id: "all", label: "All" },
    { id: "unpaid", label: "Unpaid" },
    { id: "partial", label: "Partial" },
    { id: "paid", label: "Paid" },
    { id: "void", label: "Void" },
  ];

  return (
    <div className="flex flex-wrap gap-1 border-b border-white/10 px-4 py-2">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onFilterChange(t.id)}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
            statusFilter === t.id
              ? "bg-primary/20 text-primary"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function getBillBadgeStyle(status: string): string {
  if (status === "paid") return "border-emerald-500/30 bg-emerald-500/20 text-emerald-300";
  if (status === "partial") return "border-amber-500/30 bg-amber-500/20 text-amber-300";
  if (status === "unpaid") return "border-rose-500/30 bg-rose-500/20 text-rose-300";
  return "border-white/10 bg-white/10 text-zinc-400";
}
