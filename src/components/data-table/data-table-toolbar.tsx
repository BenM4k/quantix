"use client";

import type * as React from "react";
import { Search } from "lucide-react";

interface DataTableToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  filterComponent?: React.ReactNode;
}

export function DataTableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filterComponent,
}: DataTableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1.5 text-xs font-bold text-background shadow-xs">
          <span>Active filters</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-background text-[10px] font-bold text-foreground">
            {searchValue ? 1 : 0}
          </span>
        </span>
        {filterComponent}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-48 rounded-full border border-border/80 bg-card pr-4 pl-9 text-xs text-foreground shadow-xs focus:ring-2 focus:ring-primary focus:outline-none sm:w-60"
          />
        </div>
      </div>
    </div>
  );
}

interface DataTableSelectionBarProps {
  selectedCount: number;
  onSelectAll: () => void;
  actions: React.ReactNode;
}

export function DataTableSelectionBar({
  selectedCount,
  onSelectAll,
  actions,
}: DataTableSelectionBarProps) {
  return (
    <div className="mb-4 flex items-center gap-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/20 px-4 py-2.5 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
      <span className="font-bold text-indigo-300">{selectedCount} selected</span>
      <button
        type="button"
        onClick={onSelectAll}
        className="text-zinc-400 transition-colors hover:text-white"
      >
        Select All
      </button>
      <div className="h-3.5 w-px bg-white/20" />
      <div className="flex items-center gap-1">{actions}</div>
    </div>
  );
}
