"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import type { CreateAccountInput } from "@/lib/schemas/accounting";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface CoaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<CreateAccountInput>;
  onSubmit: (data: CreateAccountInput) => void;
  isPending: boolean;
}

export function CoaFormDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
  isPending,
}: CoaFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Create Ledger Account
          </DialogTitle>
          <DialogDescription>
            Define account code, classification, and normal debit/credit balance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>Account Code *</FieldLabel>
                <Input {...form.register("code")} placeholder="e.g. 1010" />
                {form.formState.errors.code && (
                  <FieldError>{form.formState.errors.code.message}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel>Account Name *</FieldLabel>
                <Input
                  {...form.register("name")}
                  placeholder="e.g. Operating Bank"
                />
                {form.formState.errors.name && (
                  <FieldError>{form.formState.errors.name.message}</FieldError>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>Account Type *</FieldLabel>
                <select
                  aria-label="Account Type"
                  {...form.register("type")}
                  className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
                >
                  <option value="asset">Asset</option>
                  <option value="liability">Liability</option>
                  <option value="equity">Equity</option>
                  <option value="revenue">Revenue</option>
                  <option value="expense">Expense</option>
                </select>
              </Field>
              <Field>
                <FieldLabel>Normal Balance</FieldLabel>
                <Input
                  disabled
                  value={form.watch("normalBalance")}
                  className="capitalize"
                />
              </Field>
            </div>
            <div className="flex items-center gap-6 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  {...form.register("isBankAccount")}
                  className="h-4 w-4 rounded-md border-border accent-primary"
                />
                <span>Is Bank Account</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  {...form.register("isActive")}
                  className="h-4 w-4 rounded-md border-border accent-primary"
                />
                <span>Active Account</span>
              </label>
            </div>
          </FieldGroup>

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
              Save Account
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
