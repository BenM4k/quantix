"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import type { VendorBillDetail } from "@/dal/purchasing/vendor-bills";
import type { RecordVendorPaymentInputSchema } from "@/lib/schemas/purchasing";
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

interface BillPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: VendorBillDetail;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (data: RecordVendorPaymentInputSchema) => void;
}

export function BillPaymentDialog({
  open,
  onOpenChange,
  bill,
  isPending,
  errorMessage,
  onSubmit,
}: BillPaymentDialogProps) {
  const paid = bill.payments.reduce((s, p) => s + Number(p.amount), 0);
  const remaining = Math.max(0, Math.round((Number(bill.total) - paid) * 100) / 100);

  const [amount, setAmount] = React.useState(remaining);
  const [paidAt, setPaidAt] = React.useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = React.useState<"bank_transfer" | "cash" | "card" | "other">("bank_transfer");
  const [reference, setReference] = React.useState("");
  const [idempotencyKey] = React.useState(() => crypto.randomUUID());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ amount, paidAt, method, reference: reference || null, idempotencyKey });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Pay {bill.billNumber}</DialogTitle>
          <DialogDescription>
            Record AP settlement for {bill.vendorName} (Dr AP / Cr Cash-Bank). Balance: ${remaining.toFixed(2)}.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <FieldLabel>Payment Amount *</FieldLabel>
            <Input
              type="number"
              step="0.01"
              min={0.01}
              max={remaining}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>Date *</FieldLabel>
              <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel>Method *</FieldLabel>
              <select
                aria-label="Payment method"
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </div>
          <Field>
            <FieldLabel>Reference</FieldLabel>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="CHK-1042" />
          </Field>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Record Payment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
