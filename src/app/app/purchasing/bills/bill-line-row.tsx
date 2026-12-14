"use client";

import { Trash2 } from "lucide-react";
import type { PurchaseOrderDetail } from "@/dal/purchasing/purchase-orders";
import type { LedgerAccount, Product, TaxRate } from "@/services/drizzle/schemas";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export interface DraftBillLine {
  key: string;
  purchaseOrderLineId?: string | null;
  productId?: string | null;
  expenseAccountId?: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRateId?: string | null;
}

export function poToDraftBillLines(po: PurchaseOrderDetail): DraftBillLine[] {
  return po.lines.flatMap((l) => {
    const unbilled = Number(l.quantityReceived) - Number(l.quantityBilled);
    if (unbilled <= 0.0001) return [];
    return [
      {
        key: l.id,
        purchaseOrderLineId: l.id,
        productId: l.productId,
        description: l.description,
        quantity: unbilled,
        unitPrice: Number(l.unitCost),
        taxRateId: l.taxRateId,
      },
    ];
  });
}

export function BillLineRow({
  line,
  index,
  products,
  expenseAccounts,
  taxRates,
  canRemove,
  onChange,
  onRemove,
}: {
  line: DraftBillLine;
  index: number;
  products: Product[];
  expenseAccounts: LedgerAccount[];
  taxRates: TaxRate[];
  canRemove: boolean;
  onChange: (index: number, patch: Partial<DraftBillLine>) => void;
  onRemove: (index: number) => void;
}) {
  const isPoMatched = Boolean(line.purchaseOrderLineId);

  return (
    <div className="grid grid-cols-1 items-end gap-2 rounded-xl border border-border/60 p-3 sm:grid-cols-12">
      {!isPoMatched && (
        <div className="sm:col-span-4">
          <FieldLabel>Product or Expense GL</FieldLabel>
          <select
            aria-label={`Account or product for line ${index + 1}`}
            value={
              line.productId
                ? `prod:${line.productId}`
                : line.expenseAccountId
                  ? `exp:${line.expenseAccountId}`
                  : ""
            }
            onChange={(e) => {
              const val = e.target.value;
              if (val.startsWith("prod:")) {
                const pid = val.slice(5);
                const prod = products.find((p) => p.id === pid);
                onChange(index, {
                  productId: pid,
                  expenseAccountId: null,
                  description: prod ? prod.name : line.description,
                  unitPrice: prod ? Number(prod.costPrice) || 0 : line.unitPrice,
                });
              } else if (val.startsWith("exp:")) {
                const aid = val.slice(4);
                const acc = expenseAccounts.find((a) => a.id === aid);
                onChange(index, {
                  productId: null,
                  expenseAccountId: aid,
                  description: acc ? acc.name : line.description,
                });
              } else {
                onChange(index, { productId: null, expenseAccountId: null });
              }
            }}
            className="w-full rounded-xl border border-border/60 bg-background px-2 py-2 text-xs"
          >
            <option value="">Default General Expense (5010)</option>
            <optgroup label="Inventory Products">
              {products.map((p) => (
                <option key={p.id} value={`prod:${p.id}`}>
                  [SKU] {p.sku} — {p.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Expense Accounts">
              {expenseAccounts.map((a) => (
                <option key={a.id} value={`exp:${a.id}`}>
                  [{a.code}] {a.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      )}

      <div className={isPoMatched ? "sm:col-span-5" : "sm:col-span-3"}>
        <FieldLabel>Description</FieldLabel>
        <Input
          value={line.description}
          onChange={(e) => onChange(index, { description: e.target.value })}
          className="h-9 text-xs"
        />
      </div>
      <div className="sm:col-span-2">
        <FieldLabel>Qty</FieldLabel>
        <Input
          type="number"
          step="any"
          value={line.quantity}
          onChange={(e) => onChange(index, { quantity: Number(e.target.value) })}
          className="h-9 text-xs"
        />
      </div>
      <div className="sm:col-span-2">
        <FieldLabel>Unit Price</FieldLabel>
        <Input
          type="number"
          step="any"
          value={line.unitPrice}
          onChange={(e) => onChange(index, { unitPrice: Number(e.target.value) })}
          className="h-9 text-xs"
        />
      </div>
      <div className="flex justify-end sm:col-span-1">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`Remove bill line ${index + 1}`}
          disabled={!canRemove}
          onClick={() => onRemove(index)}
        >
          <Trash2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </Button>
      </div>
      <div className="sm:col-span-12">
        <select
          aria-label={`Tax rate for bill line ${index + 1}`}
          value={line.taxRateId || ""}
          onChange={(e) => onChange(index, { taxRateId: e.target.value || null })}
          className="rounded-lg border border-border/60 bg-background px-2 py-1 text-xs"
        >
          <option value="">No tax (0%)</option>
          {taxRates.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({Number(t.ratePercent)}%)</option>
          ))}
        </select>
      </div>
    </div>
  );
}
