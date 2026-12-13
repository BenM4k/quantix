"use client";

import { Search } from "lucide-react";

export function PoFilterToolbar({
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
        aria-label="Search purchase orders"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search PO # or vendor name..."
        className="w-full rounded-xl border border-border/60 bg-background py-2.5 pl-10 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
      />
    </div>
  );
}

export function PoListTabs({
  statusFilter,
  onFilterChange,
}: {
  statusFilter: string;
  onFilterChange: (val: string) => void;
}) {
  const tabs = [
    { id: "all", label: "All" },
    { id: "draft", label: "Draft" },
    { id: "sent", label: "Sent" },
    { id: "partially_received", label: "Partial" },
    { id: "received", label: "Received" },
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

export function getPoBadgeStyle(status: string): string {
  if (status === "received") return "border-emerald-500/30 bg-emerald-500/20 text-emerald-300";
  if (status === "partially_received") return "border-amber-500/30 bg-amber-500/20 text-amber-300";
  if (status === "sent") return "border-indigo-500/30 bg-indigo-500/20 text-indigo-300";
  if (status === "cancelled") return "border-rose-500/30 bg-rose-500/20 text-rose-300";
  return "border-white/10 bg-white/10 text-zinc-400";
}
