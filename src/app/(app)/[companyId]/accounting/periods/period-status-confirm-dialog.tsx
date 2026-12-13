"use client";

import { AlertTriangle, Loader2, Lock, Unlock } from "lucide-react";
import type { FiscalPeriod } from "@/services/drizzle/schemas";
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

interface PeriodStatusConfirmDialogProps {
  open: boolean;
  period: FiscalPeriod;
  actionType: "close" | "reopen";
  errorMessage: string | null;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PeriodStatusConfirmDialog({
  open,
  period,
  actionType,
  errorMessage,
  isPending,
  onConfirm,
  onCancel,
}: PeriodStatusConfirmDialogProps) {
  const isClose = actionType === "close";

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent className="max-w-md rounded-3xl p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-base font-bold">
            {isClose ? (
              <>
                <Lock className="h-5 w-5 text-rose-500" aria-hidden="true" />
                Close Period {period.periodNumber}
              </>
            ) : (
              <>
                <Unlock className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Reopen Period {period.periodNumber}
              </>
            )}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isClose
              ? `Closing ${period.startDate} to ${period.endDate} prevents future postings within this timeframe.`
              : `Reopening Period ${period.periodNumber} allows backdated postings and is audit logged.`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        {!isClose && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-500">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Warning:</strong> Reopening a closed fiscal period is a
              deliberate override enabling backdated postings.
            </span>
          </div>
        )}

        <AlertDialogFooter className="border-t border-border/40 pt-3">
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant={isClose ? "destructive" : "default"}
            disabled={isPending}
            data-agent-confirm={isClose ? "Confirm Close Period" : "Confirm Reopen Period"}
            onClick={onConfirm}
            className="flex items-center gap-2 font-bold"
          >
            {isPending && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>{isClose ? "Confirm Close" : "Confirm Reopen"}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
