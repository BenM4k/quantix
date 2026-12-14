"use client";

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

interface PoCancelDialogProps {
  open: boolean;
  poNumber: string;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PoCancelDialog({
  open,
  poNumber,
  isPending,
  onConfirm,
  onCancel,
}: PoCancelDialogProps) {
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
            Cancel {poNumber}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This permanently cancels the purchase order before goods are received.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep Open</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            data-agent-confirm="Cancel Purchase Order"
            onClick={onConfirm}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Cancel Purchase Order
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
