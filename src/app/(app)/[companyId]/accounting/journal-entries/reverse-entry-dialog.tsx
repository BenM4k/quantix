"use client";

import type * as React from "react";
import { Loader2, RotateCcw } from "lucide-react";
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

interface ReverseEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryNumber: string;
  reverseReason: string;
  onReasonChange: (reason: string) => void;
  errorMessage: string | null;
  isPending: boolean;
  onConfirm: (e: React.FormEvent) => void;
}

export function ReverseEntryDialog({
  open,
  onOpenChange,
  entryNumber,
  reverseReason,
  onReasonChange,
  errorMessage,
  isPending,
  onConfirm,
}: ReverseEntryDialogProps) {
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
          <AlertDialogTitle className="flex items-center gap-2 text-base font-bold text-amber-500">
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>Reverse Transaction #{entryNumber}</span>
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            This action will generate a new reversing transaction swapping Debits
            and Credits for Transaction #{entryNumber}. Both remain permanently
            in the ledger.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <Field>
          <FieldLabel>Reason for Reversal (Optional)</FieldLabel>
          <Input
            aria-label="Reason for reversal"
            value={reverseReason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="e.g. Inadvertent duplicate entry"
          />
        </Field>

        <AlertDialogFooter className="border-t border-border/40 pt-4">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={isPending}
            data-agent-confirm="Confirm Journal Reversal"
            onClick={() => onConfirm({ preventDefault() {} } as React.FormEvent)}
            className="bg-amber-600 font-bold text-white hover:bg-amber-700"
          >
            {isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Confirm Reversal
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
