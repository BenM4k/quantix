"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2, Save, Trash2 } from "lucide-react";
import type { ProductInput } from "@/lib/schemas/product";

export function ProductDetailEditForm({
  form,
  onSubmit,
}: {
  form: UseFormReturn<ProductInput>;
  onSubmit: (data: ProductInput) => void;
}) {
  return (
    <form
      id="sheet-edit-product-form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4 pt-1"
    >
      <h4 className="border-b border-[#F1F5F9] pb-2 text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:border-neutral-800 dark:text-neutral-100">
        Parameters &amp; Pricing
      </h4>
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#334155] dark:text-neutral-300">
            Sell Price ($)
          </label>
          <input
            type="number"
            step="0.01"
            {...form.register("sellPrice", { valueAsNumber: true })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-[#0F172A] focus:ring-1 focus:ring-[#E3530F] focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#334155] dark:text-neutral-300">
            Cost Price ($)
          </label>
          <input
            type="number"
            step="0.01"
            {...form.register("costPrice", { valueAsNumber: true })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-[#0F172A] focus:ring-1 focus:ring-[#E3530F] focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#334155] dark:text-neutral-300">
            Unit of Measure
          </label>
          <select
            aria-label="Unit of Measure"
            {...form.register("uom")}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[#0F172A] focus:ring-1 focus:ring-[#E3530F] focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          >
            <option value="unit">Unit</option>
            <option value="kg">Kilogram (kg)</option>
            <option value="meter">Meter (m)</option>
            <option value="liter">Liter (l)</option>
            <option value="box">Box</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#334155] dark:text-neutral-300">
            Reorder Threshold
          </label>
          <input
            type="number"
            {...form.register("reorderThreshold", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
            placeholder="e.g. 10"
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-[#0F172A] focus:ring-1 focus:ring-[#E3530F] focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </div>
      </div>
      <div className="pt-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#334155] dark:text-neutral-300">
          <input
            type="checkbox"
            {...form.register("active")}
            className="rounded border-[#CBD5E1] text-[#E3530F] focus:ring-[#E3530F]"
          />
          <span>Active item available for invoices &amp; orders</span>
        </label>
      </div>
    </form>
  );
}

export function ProductDetailFooter({
  productId,
  canDelete,
  canUpdate,
  confirmDeleteId,
  setConfirmDeleteId,
  isPending,
  onDeleteProduct,
}: {
  productId: string;
  canDelete: boolean;
  canUpdate: boolean;
  confirmDeleteId: string | null;
  setConfirmDeleteId: (id: string | null) => void;
  isPending: boolean;
  onDeleteProduct: (id: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#F1F5F9] bg-[#F8FAFC] p-5 dark:border-neutral-800 dark:bg-neutral-900">
      {canDelete &&
        (confirmDeleteId === productId ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#DC2626]">Delete SKU?</span>
            <button
              type="button"
              onClick={() => onDeleteProduct(productId)}
              disabled={isPending}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              {isPending && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
              <span>Confirm</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="cursor-pointer rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#64748B] dark:border-neutral-700"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDeleteId(productId)}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#FECACA] px-3 py-2 text-xs font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        ))}

      {canUpdate && (
        <button
          form="sheet-edit-product-form"
          type="submit"
          disabled={isPending}
          className="ml-auto flex cursor-pointer items-center gap-2 rounded-lg bg-[#E3530F] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#C2410C]"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Save Changes</span>
        </button>
      )}
    </div>
  );
}

