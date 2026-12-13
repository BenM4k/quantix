"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import type { CreateVendorInputSchema } from "@/lib/schemas/purchasing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface VendorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<CreateVendorInputSchema>;
  onSubmit: (data: CreateVendorInputSchema) => void;
  isPending: boolean;
  errorMessage: string | null;
}

export function VendorFormDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
  isPending,
  errorMessage,
}: VendorFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Add Vendor / Supplier</DialogTitle>
          <DialogDescription>
            Register supplier contact details and default payment terms.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Vendor Name *</FieldLabel>
                <Input {...form.register("name")} placeholder="Global Supply Co." />
                {form.formState.errors.name && (
                  <FieldError>{form.formState.errors.name.message}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel>Accounts Email</FieldLabel>
                <Input {...form.register("email")} type="email" placeholder="ap@supplier.com" />
              </Field>
              <Field>
                <FieldLabel>Phone</FieldLabel>
                <Input {...form.register("phone")} placeholder="+1 555 0140" />
              </Field>
              <Field>
                <FieldLabel>Tax ID / VAT</FieldLabel>
                <Input {...form.register("taxId")} placeholder="US-445566" />
              </Field>
            </div>
            <Field>
              <FieldLabel>Payment Terms (Days)</FieldLabel>
              <Input
                type="number"
                {...form.register("paymentTermsDays", { valueAsNumber: true })}
              />
            </Field>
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
            <Button type="submit" disabled={isPending} className="bg-primary font-bold text-primary-foreground">
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Vendor
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
