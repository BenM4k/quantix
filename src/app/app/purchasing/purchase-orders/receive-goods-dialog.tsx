"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import type { PurchaseOrderDetail } from "@/dal/purchasing/purchase-orders";
import type { ReceiveGoodsInputSchema } from "@/lib/schemas/purchasing";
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

interface ReceiveGoodsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  po: PurchaseOrderDetail;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (data: ReceiveGoodsInputSchema) => void;
}

export function ReceiveGoodsDialog({
  open,
  onOpenChange,
  po,
  isPending,
  errorMessage,
  onSubmit,
}: ReceiveGoodsDialogProps) {
  const unreceivedLines = po.lines.filter(
    (l) => Number(l.quantityOrdered) - Number(l.quantityReceived) > 0.0001,
  );
  const [receiptDate, setReceiptDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [idempotencyKey] = React.useState(() => crypto.randomUUID());
  const [quantities, setQuantities] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(
      unreceivedLines.map((l) => [l.id, Number(l.quantityOrdered) - Number(l.quantityReceived)]),
    ),
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = unreceivedLines
      .map((l) => ({
        purchaseOrderLineId: l.id,
        quantityReceived: Number(quantities[l.id] || 0),
        unitCost: Number(l.unitCost),
      }))
      .filter((l) => l.quantityReceived > 0);

    onSubmit({ receiptDate, idempotencyKey, lines });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Receive Goods — {po.poNumber}</DialogTitle>
          <DialogDescription>
            Record received quantities into stock ledger and post Dr Inventory / Cr GRNI.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <Field>
            <FieldLabel>Receipt Date *</FieldLabel>
            <Input
              type="date"
              value={receiptDate}
              onChange={(e) => setReceiptDate(e.target.value)}
            />
          </Field>

          <div className="space-y-2">
            {unreceivedLines.map((line) => {
              const maxRemaining = Number(line.quantityOrdered) - Number(line.quantityReceived);
              return (
                <div key={line.id} className="flex items-center justify-between gap-4 rounded-xl border border-border/60 p-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{line.description}</p>
                    <p className="text-muted-foreground">
                      Remaining: {maxRemaining} · Cost: ${Number(line.unitCost).toFixed(2)}
                    </p>
                  </div>
                  <Input
                    type="number"
                    step="any"
                    min={0}
                    max={maxRemaining}
                    aria-label={`Quantity received for ${line.description}`}
                    value={quantities[line.id] ?? 0}
                    onChange={(e) =>
                      setQuantities((prev) => ({
                        ...prev,
                        [line.id]: Number(e.target.value),
                      }))
                    }
                    className="h-9 w-24 text-right text-xs"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || unreceivedLines.length === 0}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Post Goods Receipt
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
