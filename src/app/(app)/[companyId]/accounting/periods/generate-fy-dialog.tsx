"use client";

import type * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface GenerateFyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  generateYear: number;
  onYearChange: (year: number) => void;
  generateError: string | null;
  isPending: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function GenerateFyDialog({
  open,
  onOpenChange,
  generateYear,
  onYearChange,
  generateError,
  isPending,
  onSubmit,
}: GenerateFyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            Generate Fiscal Year
          </DialogTitle>
          <DialogDescription>
            Create 12 monthly accounting periods for the selected fiscal year.
          </DialogDescription>
        </DialogHeader>

        {generateError && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {generateError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="generate-year"
              className="text-xs font-semibold text-foreground"
            >
              Fiscal Year (YYYY) *
            </label>
            <input
              id="generate-year"
              type="number"
              required
              value={generateYear}
              onChange={(e) =>
                onYearChange(parseInt(e.target.value, 10) || new Date().getFullYear())
              }
              className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              placeholder="e.g. 2026"
            />
            <p className="text-[11px] text-muted-foreground">
              This will generate 12 monthly fiscal periods for {generateYear} based
              on your statutory company profile.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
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
              Generate Periods
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
