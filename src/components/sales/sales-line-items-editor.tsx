"use client";

import type { Path, UseFormReturn } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product, TaxRate } from "@/services/drizzle/schemas";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  attachSalesLineTaxes,
  computeSalesTotals,
  type SalesLineItemValue,
  SalesTotalsSummary,
} from "./sales-line-totals";

export {
  attachSalesLineTaxes,
  computeSalesTotals,
  type SalesLineItemValue,
  SalesTotalsSummary,
};

interface SalesLineItemsEditorProps<T extends { lines: SalesLineItemValue[] }> {
  form: UseFormReturn<T>;
  fields: Array<{ id: string }>;
  watchedLines: SalesLineItemValue[];
  products: Product[];
  taxRates: TaxRate[];
  onAddLine: () => void;
  onRemoveLine: (index: number) => void;
  onProductSelect?: (index: number, productId: string) => void;
  isEditable?: boolean;
  elevated?: boolean;
}

export function SalesLineItemsEditor<T extends { lines: SalesLineItemValue[] }>({
  form,
  fields,
  watchedLines,
  products,
  taxRates,
  onAddLine,
  onRemoveLine,
  onProductSelect,
  isEditable = true,
  elevated = false,
}: SalesLineItemsEditorProps<T>) {
  return (
    <div
      className={cn(
        elevated
          ? "glass-surface-elevated space-y-6 rounded-3xl border border-border/80 p-8 shadow-2xl md:p-10"
          : "space-y-4",
      )}
    >
      <div className={cn("flex items-center justify-between", elevated && "border-b border-border/40 pb-4")}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Line Items
        </h3>
        {isEditable && (
          <Button type="button" variant="outline" size="sm" onClick={onAddLine}>
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" /> Add Line
          </Button>
        )}
      </div>

      <div className={cn(elevated ? "space-y-4" : "space-y-3")}>
        {fields.map((field, index) => (
          <div
            key={field.id}
            className={cn(
              "flex flex-col items-end gap-3 border md:flex-row",
              elevated
                ? "gap-4 rounded-2xl border-border/60 bg-[var(--surface-solid)] p-4 md:p-6"
                : "rounded-xl border-border/60 bg-card p-4",
            )}
          >
            <div className="w-full md:w-1/4">
              <FieldLabel>Product{onProductSelect ? " *" : ""}</FieldLabel>
              {onProductSelect ? (
                <select
                  aria-label={`Product for line ${index + 1}`}
                  value={watchedLines[index]?.productId || ""}
                  onChange={(e) => onProductSelect(index, e.target.value)}
                  className="h-11 w-full rounded-xl border border-border/80 bg-[var(--surface-solid-raised)] px-4 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${Number(p.sellPrice).toFixed(2)})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label={`Product for line ${index + 1}`}
                  {...form.register(`lines.${index}.productId` as Path<T>)}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="w-full md:w-1/4">
              <FieldLabel>Description</FieldLabel>
              <Input
                {...form.register(`lines.${index}.description` as Path<T>)}
                placeholder={onProductSelect ? "Item description" : undefined}
              />
            </div>

            <div className="w-full md:w-32">
              <FieldLabel>Qty{onProductSelect ? " *" : ""}</FieldLabel>
              <Input
                type="number"
                step="any"
                {...form.register(`lines.${index}.quantity` as Path<T>, { valueAsNumber: true })}
              />
            </div>

            <div className="w-full md:w-36">
              <FieldLabel>Unit Price ($){onProductSelect ? " *" : ""}</FieldLabel>
              <Input
                type="number"
                step="any"
                {...form.register(`lines.${index}.unitPrice` as Path<T>, { valueAsNumber: true })}
              />
            </div>

            <div className="w-full md:w-36">
              <FieldLabel>Tax Rate</FieldLabel>
              <select
                aria-label={`Tax rate for line ${index + 1}`}
                {...form.register(`lines.${index}.taxRateId` as Path<T>)}
                className={cn(
                  "w-full rounded-xl text-sm",
                  elevated
                    ? "h-11 border border-border/80 bg-[var(--surface-solid-raised)] px-4 py-2.5 text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
                    : "border border-border/60 bg-background px-3 py-2",
                )}
              >
                <option value="">None (0%)</option>
                {taxRates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({Number(t.ratePercent)}%)
                  </option>
                ))}
              </select>
            </div>

            {isEditable && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove line ${index + 1}`}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onRemoveLine(index)}
                disabled={fields.length === 1}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
