"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { Product, TaxRate, Vendor } from "@/services/drizzle/schemas";
import {
  createPurchaseOrderSchema,
  type CreatePurchaseOrderInputSchema,
} from "@/lib/schemas/purchasing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface PoFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendors: Vendor[];
  products: Product[];
  taxRates: TaxRate[];
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (data: CreatePurchaseOrderInputSchema) => void;
}

export function PoFormDialog({
  open,
  onOpenChange,
  vendors,
  products,
  taxRates,
  isPending,
  errorMessage,
  onSubmit,
}: PoFormDialogProps) {
  const today = new Date().toISOString().slice(0, 10);
  const form = useForm<CreatePurchaseOrderInputSchema>({
    resolver: zodResolver(createPurchaseOrderSchema),
    defaultValues: {
      vendorId: vendors[0]?.id ?? "",
      orderDate: today,
      expectedDate: "",
      notes: "",
      lines: [{ productId: "", description: "", quantityOrdered: 1, unitCost: 0, taxRateId: null }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const handleProductPick = (index: number, productId: string) => {
    form.setValue(`lines.${index}.productId`, productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      form.setValue(`lines.${index}.description`, prod.name);
      form.setValue(`lines.${index}.unitCost`, Number(prod.costPrice) || 0);
      if (prod.taxRateId) form.setValue(`lines.${index}.taxRateId`, prod.taxRateId);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">New Purchase Order</DialogTitle>
          <DialogDescription>Order stock items from an active vendor.</DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel>Vendor *</FieldLabel>
              <select
                aria-label="Vendor"
                {...form.register("vendorId")}
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              >
                <option value="">Select vendor...</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </Field>
            <Field>
              <FieldLabel>Order Date *</FieldLabel>
              <Input type="date" {...form.register("orderDate")} />
            </Field>
            <Field>
              <FieldLabel>Expected Date</FieldLabel>
              <Input type="date" {...form.register("expectedDate")} />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Order Lines</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  append({ productId: "", description: "", quantityOrdered: 1, unitCost: 0, taxRateId: null })
                }
              >
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Add Item
              </Button>
            </div>

            {fields.map((f, idx) => (
              <div key={f.id} className="grid grid-cols-1 items-end gap-2 rounded-xl border border-border/60 p-3 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <FieldLabel>Product *</FieldLabel>
                  <select
                    aria-label={`Product for line ${idx + 1}`}
                    onChange={(e) => handleProductPick(idx, e.target.value)}
                    defaultValue=""
                    className="w-full rounded-xl border border-border/60 bg-background px-2 py-2 text-xs"
                  >
                    <option value="">Select SKU...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel>Description</FieldLabel>
                  <Input {...form.register(`lines.${idx}.description`)} className="h-9 text-xs" />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel>Qty</FieldLabel>
                  <Input
                    type="number"
                    step="any"
                    {...form.register(`lines.${idx}.quantityOrdered`, { valueAsNumber: true })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel>Unit Cost</FieldLabel>
                  <Input
                    type="number"
                    step="any"
                    {...form.register(`lines.${idx}.unitCost`, { valueAsNumber: true })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove line ${idx + 1}`}
                    disabled={fields.length === 1}
                    onClick={() => remove(idx)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  </Button>
                </div>
                <div className="sm:col-span-12">
                  <select
                    aria-label={`Tax rate line ${idx + 1}`}
                    {...form.register(`lines.${idx}.taxRateId`)}
                    className="rounded-lg border border-border/60 bg-background px-2 py-1 text-xs"
                  >
                    <option value="">No tax (0%)</option>
                    {taxRates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name} ({Number(t.ratePercent)}%)</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Purchase Order
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
