"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2, Package, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/services/drizzle/schemas";
import type { ProductInput } from "@/lib/schemas/product";
import { EmptyState } from "@/components/layout/split-panel-shell";
import type { StockSummaryItem } from "@/app/(app)/[companyId]/inventory/products/product-types";
import { ProductStockMetrics } from "@/app/(app)/[companyId]/inventory/products/product-toolbar";

interface ProductDetailPanelProps {
  product: Product | null;
  stockSummary?: StockSummaryItem;
  isPending: boolean;
  editForm: UseFormReturn<ProductInput>;
  onEditSubmit: (data: ProductInput) => void;
  onRequestDelete: (id: string) => void;
  successMessage: string | null;
  errorMessage: string | null;
  canUpdate: boolean;
  canDelete: boolean;
}

export function ProductDetailPanel({
  product,
  stockSummary,
  isPending,
  editForm,
  onEditSubmit,
  onRequestDelete,
  successMessage,
  errorMessage,
  canUpdate,
  canDelete,
}: ProductDetailPanelProps) {
  if (!product) {
    return (
      <EmptyState
        icon={Package}
        title="Select a product"
        description="Click any product SKU on the left to inspect stock valuations and pricing."
      />
    );
  }

  const qty = stockSummary ? Number(stockSummary.quantityOnHand) : 0;
  const avgCost = stockSummary ? Number(stockSummary.averageCost) : Number(product.costPrice);

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-400/30 bg-indigo-500/20 text-sm font-bold text-indigo-300">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <Package className="h-6 w-6 text-indigo-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-white">{product.name}</h2>
              <p className="mt-0.5 font-mono text-xs text-indigo-300">
                SKU: {product.sku} · {product.uom}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              product.active
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-white/10 bg-white/10 text-zinc-400",
            )}
          >
            {product.active ? "Active SKU" : "Archived"}
          </span>
        </div>

        <ProductStockMetrics
          qty={qty}
          avgCost={avgCost}
          totalValuation={qty * avgCost}
          uom={product.uom}
        />

        {canUpdate && (
          <div className="space-y-4">
            {errorMessage && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/20 p-3 text-xs text-rose-700 dark:text-rose-300">
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                {successMessage}
              </div>
            )}
            <form
              id="edit-prod-form"
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              className="grid grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Sell Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...editForm.register("sellPrice", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Cost Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...editForm.register("costPrice", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Unit of Measure
                </label>
                <select
                  {...editForm.register("uom")}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="unit">Unit</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="meter">Meter (m)</option>
                  <option value="liter">Liter (l)</option>
                  <option value="box">Box</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Reorder Alert Threshold
                </label>
                <input
                  type="number"
                  {...editForm.register("reorderThreshold", {
                    setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                  })}
                  placeholder="e.g. 10"
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/25 pt-5">
        {canDelete && (
          <button
            type="button"
            onClick={() => onRequestDelete(product.id)}
            className="flex h-10 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete SKU</span>
          </button>
        )}

        {canUpdate && (
          <button
            form="edit-prod-form"
            type="submit"
            disabled={isPending}
            className="ml-auto flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
          >
            {isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Save Changes</span>
          </button>
        )}
      </div>
    </div>
  );
}
