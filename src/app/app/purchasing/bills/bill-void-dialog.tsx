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
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface BillVoidDialogProps {
  open: boolean;
  billNumber: string;
  isPending: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function BillVoidDialog({
  open,
  billNumber,
  isPending,
  onConfirm,
  onCancel,
}: BillVoidDialogProps) {
  const [reason, setReason] = React.useState("Duplicate or incorrect vendor bill");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onCancel();
      }}
    >
      <AlertDialogContent className="max-w-md rounded-3xl p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Void {billNumber}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This posts a reversing journal entry and restores unbilled PO or stock quantities.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-2">
          <FieldLabel>Void Reason *</FieldLabel>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending || !reason.trim()}
            data-agent-confirm="Void Vendor Bill"
            onClick={() => onConfirm(reason.trim())}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Void Vendor Bill
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
