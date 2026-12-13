"use client";

import * as React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { voidInvoiceAction } from "@/app/(app)/[companyId]/sales/invoices/actions";

interface InvoiceVoidDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  invoiceId: string;
  invoiceNumber: string;
  onSuccess: () => void;
}

export function InvoiceVoidDialog({
  open,
  onOpenChange,
  companyId,
  invoiceId,
  invoiceNumber,
  onSuccess,
}: InvoiceVoidDialogProps) {
  const [voidReason, setVoidReason] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleConfirmVoid = () => {
    if (!voidReason.trim()) {
      setErrorMessage("Please provide a reason for voiding this invoice.");
      return;
    }
    setErrorMessage(null);
    startTransition(async () => {
      const res = await voidInvoiceAction(companyId, invoiceId, voidReason);
      if (res.ok) {
        setVoidReason("");
        onOpenChange(false);
        onSuccess();
      } else {
        setErrorMessage(res.error || "An error occurred");
      }
    });
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onOpenChange(false);
        }
      }}
    >
      <AlertDialogContent className="max-w-md rounded-3xl p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Void Invoice {invoiceNumber}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            This will reverse accounting entries and restore inventory stock.
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <Field>
          <FieldLabel>Reason for Void *</FieldLabel>
          <Input
            aria-label="Reason for void"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            placeholder="e.g. Duplicate invoice"
            required
          />
        </Field>

        <AlertDialogFooter className="border-t border-border/40 pt-4">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            data-agent-confirm="Void Invoice"
            onClick={handleConfirmVoid}
          >
            {isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Void Invoice
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
