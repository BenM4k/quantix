"use client";

import * as React from "react";
import { Package, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/services/drizzle/schemas";
import type { StockSummary } from "@/app/(app)/[companyId]/operations/products/components/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductTableRow } from "@/app/(app)/[companyId]/operations/products/components/product-table-row";

interface ProductDataTableProps {
  products: Product[];
  stockSummaries: Record<string, StockSummary>;
  selectedProductId?: string | null;
  onSelectProduct: (product: Product) => void;
  canCreate: boolean;
  onOpenCreate: () => void;
}

export function ProductDataTable({
  products,
  stockSummaries,
  selectedProductId,
  onSelectProduct,
  canCreate,
  onOpenCreate,
}: ProductDataTableProps) {
  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<"all" | "in_stock" | "low_stock">("all");

  const filtered = products.filter((p) => {
    const matches =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    const summary = stockSummaries[p.id];
    const qty = summary ? Number(summary.quantityOnHand) : 0;
    if (activeTab === "in_stock") return qty > 0;
    if (activeTab === "low_stock")
      return p.reorderThreshold !== null && qty <= Number(p.reorderThreshold);
    return true;
  });

  const inStockCount = products.filter((p) => {
    const s = stockSummaries[p.id];
    return s && Number(s.quantityOnHand) > 0;
  }).length;

  const lowStockCount = products.filter((p) => {
    const s = stockSummaries[p.id];
    const qty = s ? Number(s.quantityOnHand) : 0;
    return p.reorderThreshold !== null && qty <= Number(p.reorderThreshold);
  }).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1 text-xs dark:border-neutral-800 dark:bg-neutral-900">
            <button type="button" onClick={() => setActiveTab("all")} className={cn("cursor-pointer rounded-md px-3 py-1.5 font-medium transition-colors", activeTab === "all" ? "bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-neutral-800 dark:text-white" : "text-[#64748B] hover:text-[#0F172A] dark:text-neutral-400 dark:hover:text-white")}>
              All items ({products.length})
            </button>
            <button type="button" onClick={() => setActiveTab("in_stock")} className={cn("cursor-pointer rounded-md px-3 py-1.5 font-medium transition-colors", activeTab === "in_stock" ? "bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-neutral-800 dark:text-white" : "text-[#64748B] hover:text-[#0F172A] dark:text-neutral-400 dark:hover:text-white")}>
              In stock ({inStockCount})
            </button>
            <button type="button" onClick={() => setActiveTab("low_stock")} className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors", activeTab === "low_stock" ? "bg-white font-semibold text-[#D97706] shadow-xs dark:bg-neutral-800" : "text-[#64748B] hover:text-[#0F172A] dark:text-neutral-400 dark:hover:text-white")}>
              <span>Low stock</span>
              {lowStockCount > 0 && (
                <span className="rounded-full bg-[#FEF3C7] px-1.5 text-[10px] font-bold text-[#92400E]">
                  {lowStockCount}
                </span>
              )}
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
            <input
              aria-label="Search products or SKU"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or SKU..."
              className="h-8.5 w-48 rounded-lg border border-[#E2E8F0] bg-white pr-3 pl-8.5 text-xs text-[#0F172A] shadow-xs placeholder:text-[#64748B] focus:ring-1 focus:ring-[#E3530F] focus:outline-none sm:w-60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </div>
        </div>

        {canCreate && (
          <button type="button" onClick={onOpenCreate} className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[#E3530F] px-4 py-2 text-xs font-medium text-white shadow-xs transition-all duration-150 hover:bg-[#C2410C] hover:shadow-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Product</span>
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] px-5 py-4 dark:border-neutral-800">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-neutral-100">
              Product catalog
            </h3>
            <p className="text-xs text-[#64748B] dark:text-neutral-400">
              {filtered.length} {filtered.length === 1 ? "item" : "items"} listed
            </p>
          </div>
          <span className="font-mono text-xs text-[#64748B]">USD ($)</span>
        </div>

        <Table>
          <TableHeader className="border-b border-[#E2E8F0] bg-[#F8FAFC] dark:border-neutral-800 dark:bg-neutral-900/90">
            <TableRow className="border-[#E2E8F0] hover:bg-transparent dark:border-neutral-800">
              <TableHead className="py-3 pl-5 text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">DESCRIPTION / SKU</TableHead>
              <TableHead className="py-3 text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">UOM</TableHead>
              <TableHead className="py-3 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">QTY ON HAND</TableHead>
              <TableHead className="py-3 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">SELL PRICE</TableHead>
              <TableHead className="py-3 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">AVG COST</TableHead>
              <TableHead className="py-3 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">VALUATION</TableHead>
              <TableHead className="py-3 text-center text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">STATUS</TableHead>
              <TableHead className="py-3 pr-5 text-right text-[10px] font-bold uppercase tracking-widest text-[#64748B] sm:text-[11px] dark:text-neutral-400">DETAILS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-[#F1F5F9] text-xs dark:divide-neutral-800/80">
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Package className="h-8 w-8 stroke-1 text-[#64748B]" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-neutral-100">
                      No products found
                    </p>
                    <p className="max-w-sm text-xs text-[#64748B]">
                      {search
                        ? `No items match "${search}". Try adjusting your search query.`
                        : "Your catalog is empty. Click Create Product to add your first SKU."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((product) => (
                <ProductTableRow
                  key={product.id}
                  product={product}
                  summary={stockSummaries[product.id]}
                  isSelected={selectedProductId === product.id}
                  onSelect={() => onSelectProduct(product)}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
