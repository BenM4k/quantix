"use client";

import * as React from "react";
import { CreditCard, Loader2 } from "lucide-react";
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
import { recordPaymentAction } from "@/app/(app)/[companyId]/sales/invoices/actions";
import type { PaymentMethod } from "@/app/(app)/[companyId]/sales/invoices/invoice-types";

interface InvoicePaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  invoiceId: string;
  invoiceNumber: string;
  defaultAmount: number;
  onSuccess: () => void;
}

export function InvoicePaymentDialog({
  open,
  onOpenChange,
  companyId,
  invoiceId,
  invoiceNumber,
  defaultAmount,
  onSuccess,
}: InvoicePaymentDialogProps) {
  const [paymentAmount, setPaymentAmount] = React.useState(defaultAmount);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("bank_transfer");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    startTransition(async () => {
      const res = await recordPaymentAction(companyId, invoiceId, {
        amount: Number(paymentAmount),
        method: paymentMethod,
      });
      if (res.ok) {
        onOpenChange(false);
        onSuccess();
      } else {
        setErrorMessage(res.error || "An error occurred");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <CreditCard className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            Record Payment — {invoiceNumber}
          </DialogTitle>
          <DialogDescription>
            Record a customer receipt against this invoice balance.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <FieldLabel>Payment Amount *</FieldLabel>
            <Input
              type="number"
              step="any"
              aria-label="Payment amount"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              required
            />
          </Field>
          <Field>
            <FieldLabel>Payment Method *</FieldLabel>
            <select
              aria-label="Payment method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
              <option value="card">Credit/Debit Card</option>
              <option value="other">Other</option>
            </select>
          </Field>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Confirm Payment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
