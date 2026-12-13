"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  stockAdjustmentFormSchema,
  type StockAdjustmentFormInput,
} from "@/lib/schemas/stock-adjustment";
import { recordStockMovementAction } from "@/app/(app)/[companyId]/inventory/stock-ledger/actions";
import type { Product } from "@/services/drizzle/schemas";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AdjustStockFields } from "@/app/(app)/[companyId]/inventory/stock-ledger/adjust-stock-fields";

interface AdjustStockDialogProps {
  companyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onSuccess?: () => void;
}

export function AdjustStockDialog({
  companyId,
  open,
  onOpenChange,
  products,
  onSuccess,
}: AdjustStockDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const form = useForm<StockAdjustmentFormInput>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: {
      productId: products.length > 0 ? products[0]!.id : "",
      direction: "in",
      quantity: 1,
      unitCost: 0,
      reason: "",
    },
  });

  const direction = form.watch("direction");

  const onSubmit = async (values: StockAdjustmentFormInput) => {
    setServerError(null);
    setIsPending(true);
    try {
      const res = await recordStockMovementAction(companyId, values);
      if (res.ok) {
        onOpenChange(false);
        onSuccess?.();
      } else {
        setServerError(res.error.message);
      }
    } catch (err: unknown) {
      setServerError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Adjust Stock</DialogTitle>
          <DialogDescription>
            Record a manual stock adjustment for a single product. Stock-in
            requires unit cost; stock-out resolves cost from current weighted
            average automatically.
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <AdjustStockFields form={form} products={products} direction={direction} />

          <DialogFooter className="border-t pt-4">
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
              Submit Stock Adjustment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
