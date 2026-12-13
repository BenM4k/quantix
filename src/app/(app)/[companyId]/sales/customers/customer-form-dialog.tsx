"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import type { CustomerInput } from "@/lib/schemas/customer";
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

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<CustomerInput>;
  onSubmit: (data: CustomerInput) => void;
  isPending: boolean;
}

export function CustomerFormDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
  isPending,
}: CustomerFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Create Customer Account
          </DialogTitle>
          <DialogDescription>
            Register customer billing contact details and default payment terms.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>Company Name *</FieldLabel>
                <Input {...form.register("name")} placeholder="Acme Corp." />
                {form.formState.errors.name && (
                  <FieldError>{form.formState.errors.name.message}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel>Billing Email</FieldLabel>
                <Input
                  {...form.register("email")}
                  type="email"
                  placeholder="billing@acme.com"
                />
              </Field>
              <Field>
                <FieldLabel>Phone Number</FieldLabel>
                <Input {...form.register("phone")} placeholder="+1 555 0199" />
              </Field>
              <Field>
                <FieldLabel>Tax ID / VAT</FieldLabel>
                <Input {...form.register("taxId")} placeholder="US-987654" />
              </Field>
            </div>
            <Field>
              <FieldLabel>Default Payment Terms (Days)</FieldLabel>
              <Input
                type="number"
                {...form.register("paymentTermsDays", { valueAsNumber: true })}
                defaultValue={30}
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
            <Button
              type="submit"
              disabled={isPending}
              className="bg-primary font-bold text-primary-foreground"
            >
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Create Customer
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
