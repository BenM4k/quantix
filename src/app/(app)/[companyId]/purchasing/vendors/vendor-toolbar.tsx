"use client";

import { Search } from "lucide-react";

export function VendorFilterToolbar({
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
        aria-label="Search vendors"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search vendor name, email, or tax ID..."
        className="w-full rounded-xl border border-border/60 bg-background py-2.5 pl-10 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
      />
    </div>
  );
}

export function VendorListTabs({
  statusFilter,
  onFilterChange,
}: {
  statusFilter: string;
  onFilterChange: (val: string) => void;
}) {
  const tabs = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "inactive", label: "Inactive" },
  ];

  return (
    <div className="flex gap-1 border-b border-white/10 px-4 py-2">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onFilterChange(t.id)}
          className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-colors ${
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
