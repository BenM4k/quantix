"use client";

import type { UseFormReturn } from "react-hook-form";
import type { Product } from "@/services/drizzle/schemas";
import type { StockAdjustmentFormInput } from "@/lib/schemas/stock-adjustment";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface AdjustStockFieldsProps {
  form: UseFormReturn<StockAdjustmentFormInput>;
  products: Product[];
  direction: "in" | "out";
}

export function AdjustStockFields({
  form,
  products,
  direction,
}: AdjustStockFieldsProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="adjust-product">Product</FieldLabel>
        <select
          id="adjust-product"
          {...form.register("productId")}
          className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-ring focus:outline-none"
        >
          <option value="" disabled>
            Select a product...
          </option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
        {form.formState.errors.productId && (
          <FieldError>{form.formState.errors.productId.message}</FieldError>
        )}
      </Field>

      <Field>
        <FieldLabel htmlFor="adjust-direction">Direction</FieldLabel>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={direction === "in" ? "default" : "outline"}
            onClick={() => form.setValue("direction", "in")}
            className="w-full"
          >
            + Stock In (Adjustment In)
          </Button>
          <Button
            type="button"
            variant={direction === "out" ? "default" : "outline"}
            onClick={() => form.setValue("direction", "out")}
            className="w-full"
          >
            - Stock Out (Adjustment Out)
          </Button>
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel htmlFor="adjust-qty">Quantity</FieldLabel>
          <Input
            id="adjust-qty"
            type="number"
            step="any"
            min="0.0001"
            {...form.register("quantity", { valueAsNumber: true })}
          />
          {form.formState.errors.quantity && (
            <FieldError>{form.formState.errors.quantity.message}</FieldError>
          )}
        </Field>

        {direction === "in" ? (
          <Field>
            <FieldLabel htmlFor="adjust-cost">Unit Cost ($)</FieldLabel>
            <Input
              id="adjust-cost"
              type="number"
              step="0.01"
              min="0"
              {...form.register("unitCost", { valueAsNumber: true })}
            />
            {form.formState.errors.unitCost && (
              <FieldError>{form.formState.errors.unitCost.message}</FieldError>
            )}
          </Field>
        ) : (
          <Field>
            <FieldLabel className="text-muted-foreground">
              Unit Cost ($)
            </FieldLabel>
            <Input
              disabled
              value="Auto (Avg Cost)"
              className="cursor-not-allowed bg-muted/50 text-muted-foreground"
            />
          </Field>
        )}
      </div>

      <Field>
        <FieldLabel htmlFor="adjust-reason">Reason</FieldLabel>
        <textarea
          id="adjust-reason"
          rows={3}
          placeholder="Reason for adjustment (e.g. Stock count variance, damaged goods, initial inventory)..."
          {...form.register("reason")}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus:ring-1 focus:ring-ring focus:outline-none"
        />
        {form.formState.errors.reason && (
          <FieldError>{form.formState.errors.reason.message}</FieldError>
        )}
      </Field>
    </FieldGroup>
  );
}

