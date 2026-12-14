"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2 } from "lucide-react";
import type { InviteUserInput } from "@/lib/schemas/user";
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

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<InviteUserInput>;
  inviteError: string | null;
  isPending: boolean;
  onSubmit: (data: InviteUserInput) => void;
}

export function InviteUserDialog({
  open,
  onOpenChange,
  form,
  inviteError,
  isPending,
  onSubmit,
}: InviteUserDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Invite Team Member
          </DialogTitle>
          <DialogDescription>
            Send an email invitation and assign initial workspace permissions.
          </DialogDescription>
        </DialogHeader>

        {inviteError && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {inviteError}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FieldGroup>
            <Field>
              <FieldLabel>Email Address *</FieldLabel>
              <Input
                type="email"
                {...form.register("email")}
                placeholder="colleague@company.com"
              />
              {form.formState.errors.email && (
                <FieldError>{form.formState.errors.email.message}</FieldError>
              )}
            </Field>

            <Field>
              <FieldLabel>Assign Role *</FieldLabel>
              <select
                aria-label="Assign Role"
                {...form.register("role")}
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              >
                <option value="owner">Owner</option>
                <option value="admin">Admin</option>
                <option value="accountant">Accountant</option>
                <option value="staff">Staff</option>
              </select>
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
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Send Invitation
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

