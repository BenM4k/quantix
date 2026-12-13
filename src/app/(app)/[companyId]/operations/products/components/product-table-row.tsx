"use client";

import { AlertTriangle, ArrowUpRight, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/services/drizzle/schemas";
import type { StockSummary } from "@/app/(app)/[companyId]/operations/products/components/types";
import { TableCell, TableRow } from "@/components/ui/table";

export function fmtOperationCurrency(v: string | number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);
}

export function ProductTableRow({
  product,
  summary,
  isSelected,
  onSelect,
}: {
  product: Product;
  summary?: StockSummary;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const qty = summary ? Number(summary.quantityOnHand) : 0;
  const cost = summary ? Number(summary.averageCost) : Number(product.costPrice);
  const valuation = qty * cost;
  const isLowStock =
    product.reorderThreshold !== null && qty <= Number(product.reorderThreshold);

  return (
    <TableRow
      onClick={onSelect}
      className={cn(
        "group cursor-pointer border-[#F1F5F9] transition-colors dark:border-neutral-800/60",
        isSelected
          ? "bg-[#FFF7F3] dark:bg-neutral-800/90"
          : "hover:bg-[#F8FAFC] dark:hover:bg-neutral-800/50",
      )}
    >
      <TableCell className="py-3 pl-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#E3530F] dark:border-neutral-700 dark:bg-neutral-800">
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <Package className="h-4 w-4 text-[#E3530F]" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="font-medium text-[#0F172A] transition-colors group-hover:text-[#E3530F] dark:text-neutral-100">
              {product.name}
            </div>
            <div className="font-mono text-[11px] text-[#64748B]">{product.sku}</div>
          </div>
        </div>
      </TableCell>
      <TableCell className="py-3 capitalize text-[#64748B] dark:text-neutral-300">
        {product.uom}
      </TableCell>
      <TableCell className="py-3 text-right font-mono">
        <span
          className={cn(
            "font-medium",
            qty === 0
              ? "text-[#64748B]"
              : isLowStock
                ? "text-[#D97706]"
                : "text-[#0F172A] dark:text-neutral-100",
          )}
        >
          {qty.toLocaleString("en-US")}
        </span>
        {isLowStock && qty > 0 && (
          <AlertTriangle className="-mt-0.5 ml-1 inline-block h-3 w-3 text-[#D97706]" aria-hidden="true" />
        )}
      </TableCell>
      <TableCell className="py-3 text-right font-mono font-medium text-[#0F172A] dark:text-neutral-100">
        {fmtOperationCurrency(product.sellPrice)}
      </TableCell>
      <TableCell className="py-3 text-right font-mono text-[#64748B] dark:text-neutral-400">
        {fmtOperationCurrency(cost)}
      </TableCell>
      <TableCell className="py-3 text-right font-mono font-semibold text-[#0F172A] dark:text-neutral-100">
        {fmtOperationCurrency(valuation)}
      </TableCell>
      <TableCell className="py-3 text-center">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-semibold",
            !product.active
              ? "text-[#64748B]"
              : isLowStock
                ? "text-[#D97706]"
                : "text-[#16A34A]",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              !product.active
                ? "bg-[#64748B]"
                : isLowStock
                  ? "bg-[#D97706]"
                  : "bg-[#16A34A]",
            )}
          />
          <span>
            {!product.active ? "Archived" : isLowStock ? "Low stock" : "Active"}
          </span>
        </span>
      </TableCell>
      <TableCell className="py-3 pr-5 text-right">
        <span className="inline-flex items-center text-xs font-medium text-[#64748B] transition-colors group-hover:text-[#E3530F]">
          <span>Inspect</span>
          <ArrowUpRight className="ml-0.5 h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </TableCell>
    </TableRow>
  );
}

