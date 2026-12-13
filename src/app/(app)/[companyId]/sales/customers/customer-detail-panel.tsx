"use client";

import type { UseFormReturn } from "react-hook-form";
import { Building2, Loader2, Mail, Phone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Customer } from "@/services/drizzle/schemas";
import type { CustomerInput } from "@/lib/schemas/customer";
import { EmptyState } from "@/components/layout/split-panel-shell";

interface CustomerDetailPanelProps {
  customer: Customer | null;
  isPending: boolean;
  editForm: UseFormReturn<CustomerInput>;
  onEditSubmit: (data: CustomerInput) => void;
  onRequestDelete: (id: string) => void;
  successMessage: string | null;
  errorMessage: string | null;
  canUpdate: boolean;
  canDelete: boolean;
}

export function CustomerDetailPanel({
  customer,
  isPending,
  editForm,
  onEditSubmit,
  onRequestDelete,
  successMessage,
  errorMessage,
  canUpdate,
  canDelete,
}: CustomerDetailPanelProps) {
  if (!customer) {
    return (
      <EmptyState
        icon={Building2}
        title="Select a customer"
        description="Click any customer on the left to inspect terms and contact details."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/20 text-base font-black text-indigo-300">
              {customer.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-white">{customer.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                {customer.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" aria-hidden="true" /> {customer.email}
                  </span>
                )}
                {customer.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" aria-hidden="true" /> {customer.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              customer.active
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-white/10 bg-white/10 text-zinc-400",
            )}
          >
            {customer.active ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Tax Identification", value: customer.taxId || "—" },
            { label: "Payment Terms", value: `Net ${customer.paymentTermsDays} Days` },
            {
              label: "Customer Since",
              value: customer.createdAt
                ? new Date(customer.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    year: "numeric",
                  })
                : "—",
            },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-2xl border border-primary/25 bg-primary/20 px-3.5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
                {label}
              </p>
              <p className="mt-1 truncate text-sm font-bold text-foreground">{value}</p>
            </div>
          ))}
        </div>

        {canUpdate && (
          <div className="space-y-4">
            {errorMessage && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/20 p-3 text-xs text-rose-700 dark:text-rose-300">
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                {successMessage}
              </div>
            )}
            <form
              id="edit-cust-form"
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              className="grid grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Company Name
                </label>
                <input
                  {...editForm.register("name")}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
                {editForm.formState.errors.name && (
                  <span className="mt-1 block text-[10px] text-rose-600 dark:text-rose-400">
                    {editForm.formState.errors.name.message}
                  </span>
                )}
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Billing Email
                </label>
                <input
                  {...editForm.register("email")}
                  type="email"
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Phone Contact
                </label>
                <input
                  {...editForm.register("phone")}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                  Tax / VAT ID
                </label>
                <input
                  {...editForm.register("taxId")}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/25 pt-5">
        {canDelete && (
          <button
            type="button"
            onClick={() => onRequestDelete(customer.id)}
            className="flex h-10 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        )}

        {canUpdate && (
          <button
            form="edit-cust-form"
            type="submit"
            disabled={isPending}
            className="ml-auto flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
          >
            {isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Save Changes</span>
          </button>
        )}
      </div>
    </div>
  );
}
