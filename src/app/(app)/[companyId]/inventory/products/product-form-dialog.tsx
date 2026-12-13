"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import type { ProductInput } from "@/lib/schemas/product";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<ProductInput>;
  onSubmit: (data: ProductInput) => void;
  isPending: boolean;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
  isPending,
}: ProductFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Create New Product</DialogTitle>
          <DialogDescription>
            Add a catalog SKU with unit of measure, sell price, and cost basis.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>SKU Code *</FieldLabel>
                <Input {...form.register("sku")} placeholder="SKU-001" />
                {form.formState.errors.sku && (
                  <FieldError>{form.formState.errors.sku.message}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel>Product Name *</FieldLabel>
                <Input {...form.register("name")} placeholder="Item title" />
                {form.formState.errors.name && (
                  <FieldError>{form.formState.errors.name.message}</FieldError>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field>
                <FieldLabel>Unit (UOM)</FieldLabel>
                <select
                  aria-label="Unit of Measure"
                  {...form.register("uom")}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
                >
                  <option value="unit">Unit</option>
                  <option value="kg">Kilogram</option>
                  <option value="meter">Meter</option>
                  <option value="liter">Liter</option>
                  <option value="box">Box</option>
                </select>
              </Field>
              <Field>
                <FieldLabel>Sell Price ($)</FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  {...form.register("sellPrice", { valueAsNumber: true })}
                />
              </Field>
              <Field>
                <FieldLabel>Cost Price ($)</FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  {...form.register("costPrice", { valueAsNumber: true })}
                />
              </Field>
            </div>
          </FieldGroup>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Save Product
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
