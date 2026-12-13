"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Layers,
  ShieldCheck,
  Warehouse,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { StockLedgerWithDetails } from "@/dal/stock/queries";
import { EmptyState } from "@/components/layout/split-panel-shell";
import { fmtStockCurrency } from "@/app/(app)/[companyId]/inventory/stock-ledger/stock-ledger-toolbar";

export function StockMovementDetailPanel({
  entry,
}: {
  entry: StockLedgerWithDetails | null;
}) {
  if (!entry) {
    return (
      <EmptyState
        icon={Layers}
        title="Select a stock movement"
        description="Click any ledger transaction on the left to inspect unit costs and movement origins."
      />
    );
  }

  const qty = Number(entry.quantity);
  const isPositive = qty > 0;
  const unitCost = Number(entry.unitCost);
  const extendedValuation = Math.abs(qty) * unitCost;

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Movement Audit #{entry.sequenceNumber}
            </span>
            <h2 className="mt-1 text-xl font-black text-white">
              {entry.productName}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-indigo-300">
              SKU: {entry.productSku}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              isPositive
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/20 text-rose-300",
            )}
          >
            {entry.movementType.replace("_", " ").toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Quantity Changed
            </span>
            <p
              className={cn(
                "mt-1 flex items-center gap-1 font-mono text-xl font-black",
                isPositive
                  ? "text-emerald-600 dark:text-emerald-300"
                  : "text-rose-600 dark:text-rose-300",
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              )}
              {isPositive ? `+${qty}` : qty}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Unit Cost Applied
            </span>
            <p className="mt-1 font-mono text-xl font-black text-foreground">
              {fmtStockCurrency(unitCost)}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Transaction Value
            </span>
            <p className="mt-1 font-mono text-xl font-black text-foreground">
              {fmtStockCurrency(extendedValuation)}
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-primary/25 bg-primary/20 p-5">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="mb-1 block text-[10px] font-semibold text-foreground/70">
                Facility / Warehouse
              </span>
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <Warehouse className="h-3.5 w-3.5 text-foreground/70" aria-hidden="true" />
                <span>{entry.warehouseName || "Main Facility"}</span>
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[10px] font-semibold text-foreground/70">
                Recorded Timestamp
              </span>
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <Calendar className="h-3.5 w-3.5 text-foreground/70" aria-hidden="true" />
                <span>{new Date(entry.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {entry.reason && (
            <div className="border-t border-primary/20 pt-2 text-xs">
              <span className="mb-1 block text-[10px] font-semibold text-foreground/70">
                Adjustment Reason / Memo
              </span>
              <p className="leading-relaxed text-foreground/90">{entry.reason}</p>
            </div>
          )}

          {entry.sourceId && (
            <div className="border-t border-primary/20 pt-2 text-xs text-foreground/70">
              Source Transaction Ref:{" "}
              <span className="font-mono font-bold text-foreground">
                {entry.sourceId}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-primary/25 pt-5 text-xs text-foreground/70">
        <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Immutable double-entry inventory audit</span>
        </div>
        <span className="font-mono text-[11px] text-foreground/70">
          Seq #{entry.sequenceNumber}
        </span>
      </div>
    </div>
  );
}

