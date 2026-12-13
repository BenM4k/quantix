"use client";

import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtProductCurrency } from "@/app/(app)/[companyId]/inventory/products/product-types";

export function ProductStockMetrics({
  qty,
  avgCost,
  totalValuation,
  uom,
}: {
  qty: number;
  avgCost: number;
  totalValuation: number;
  uom: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
          Quantity on Hand
        </span>
        <p className="mt-1 font-mono text-xl font-black text-foreground">
          {qty} <span className="text-xs font-normal text-foreground/70">{uom}</span>
        </p>
      </div>
      <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
          Average Unit Cost
        </span>
        <p className="mt-1 font-mono text-xl font-black text-foreground">
          {fmtProductCurrency(avgCost)}
        </p>
      </div>
      <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
          Live Stock Value
        </span>
        <p className="mt-1 font-mono text-xl font-black text-foreground">
          {fmtProductCurrency(totalValuation)}
        </p>
      </div>
    </div>
  );
}

export function ProductFilterToolbar({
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
          <span>All units</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          aria-label="Search SKU or product name"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search SKU or name..."
          className="h-9 w-48 rounded-full border border-border/80 bg-card pr-4 pl-9 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none sm:w-56"
        />
      </div>
    </>
  );
}

export function ProductListTabs({
  activeTab,
  onTabChange,
  inStockCount,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  inStockCount: number;
}) {
  return (
    <>
      <button
        type="button"
        onClick={() => onTabChange("all")}
        className={cn(
          "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
          activeTab === "all"
            ? "bg-primary font-bold text-primary-foreground shadow-sm"
            : "text-foreground/80 hover:bg-primary/20 hover:text-foreground",
        )}
      >
        All SKUs
      </button>
      <button
        type="button"
        onClick={() => onTabChange("in_stock")}
        className={cn(
          "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
          activeTab === "in_stock"
            ? "bg-primary font-bold text-primary-foreground shadow-sm"
            : "text-foreground/80 hover:bg-primary/20 hover:text-foreground",
        )}
      >
        <span>In Stock</span>
        <span
          className={cn(
            "rounded-full px-1.5 text-[10px] font-bold",
            activeTab === "in_stock"
              ? "bg-primary-foreground/20 text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          {inStockCount}
        </span>
      </button>
    </>
  );
}
