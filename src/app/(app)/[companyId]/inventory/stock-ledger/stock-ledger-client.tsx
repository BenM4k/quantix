"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Layers, Plus } from "lucide-react";
import type { StockLedgerWithDetails } from "@/dal/stock/queries";
import type { Product } from "@/services/drizzle/schemas";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { StockMovementDetailPanel } from "@/app/(app)/[companyId]/inventory/stock-ledger/stock-ledger-detail-panel";
import {
  fmtStockDate,
  StockLedgerFilterToolbar,
  StockLedgerListTabs,
} from "@/app/(app)/[companyId]/inventory/stock-ledger/stock-ledger-toolbar";

const AdjustStockDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/inventory/stock-ledger/adjust-stock-dialog").then(
      (m) => m.AdjustStockDialog,
    ),
  { ssr: false },
);

interface StockLedgerClientProps {
  companyId: string;
  entries: StockLedgerWithDetails[];
  totalEntries: number;
  products: Product[];
  userRole: string;
}

export function StockLedgerClient({
  companyId,
  entries,
  totalEntries,
  products,
  userRole,
}: StockLedgerClientProps) {
  const router = useRouter();
  const [isAdjustOpen, setIsAdjustOpen] = React.useState(false);
  const [selectedEntry, setSelectedEntry] =
    React.useState<StockLedgerWithDetails | null>(entries[0] || null);

  const canAdjust = canX(userRole, { id: companyId }, "stock:adjust");
  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const filtered = entries.filter((e) => {
    const matches =
      !search ||
      e.productName.toLowerCase().includes(search.toLowerCase()) ||
      e.productSku.toLowerCase().includes(search.toLowerCase()) ||
      e.movementType.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    const isPos = Number(e.quantity) > 0;
    if (activeTab === "inflow") return isPos;
    if (activeTab === "outflow") return !isPos;
    return true;
  });

  const inflowCount = entries.filter((e) => Number(e.quantity) > 0).length;
  const outflowCount = entries.filter((e) => Number(e.quantity) < 0).length;

  return (
    <>
      <SplitPanelShell
        title="Stock Activity Ledger"
        subtitle={`${totalEntries} total entries · immutable inventory movements and cost layers`}
        headerAction={
          canAdjust && (
            <button
              type="button"
              onClick={() => setIsAdjustOpen(true)}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Adjust Stock</span>
            </button>
          )
        }
        filterToolbar={
          <StockLedgerFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <StockLedgerListTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            inflowCount={inflowCount}
            outflowCount={outflowCount}
          />
        }
        listTitle="Movement Journal"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Layers} title="No movements found" />
          ) : (
            filtered.map((entry) => {
              const qty = Number(entry.quantity);
              const isPos = qty > 0;
              return (
                <ListRow
                  key={entry.id}
                  id={entry.id}
                  primary={entry.productName}
                  secondary={`#${entry.sequenceNumber} · ${fmtStockDate(entry.createdAt)}`}
                  amount={isPos ? `+${qty}` : `${qty}`}
                  selected={selectedEntry?.id === entry.id}
                  onClick={() => setSelectedEntry(entry)}
                  badge={
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                        isPos
                          ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                          : "border-rose-500/30 bg-rose-500/20 text-rose-300",
                      )}
                    >
                      {entry.movementType.replace("_", " ")}
                    </span>
                  }
                />
              );
            })
          )
        }
        detailChildren={<StockMovementDetailPanel entry={selectedEntry} />}
      />

      {isAdjustOpen && (
        <AdjustStockDialog
          companyId={companyId}
          open={isAdjustOpen}
          onOpenChange={setIsAdjustOpen}
          products={products}
          onSuccess={() => router.refresh()}
        />
      )}
    </>
  );
}
