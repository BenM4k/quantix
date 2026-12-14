"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail, Phone, Trash2, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Vendor } from "@/services/drizzle/schemas";
import { updateVendorSchema, type UpdateVendorInputSchema } from "@/lib/schemas/purchasing";
import { EmptyState } from "@/components/layout/split-panel-shell";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface VendorDetailPanelProps {
  vendor: Vendor | null;
  isPending: boolean;
  onUpdate: (vendorId: string, data: UpdateVendorInputSchema) => void;
  onRequestDelete: (vendorId: string) => void;
  errorMessage: string | null;
  successMessage: string | null;
  canUpdate: boolean;
  canDelete: boolean;
}

export function VendorDetailPanel({
  vendor,
  isPending,
  onUpdate,
  onRequestDelete,
  errorMessage,
  successMessage,
  canUpdate,
  canDelete,
}: VendorDetailPanelProps) {
  const form = useForm<UpdateVendorInputSchema>({
    resolver: zodResolver(updateVendorSchema),
    values: vendor
      ? {
          name: vendor.name,
          email: vendor.email || "",
          phone: vendor.phone || "",
          taxId: vendor.taxId || "",
          paymentTermsDays: vendor.paymentTermsDays,
          active: vendor.active,
        }
      : undefined,
  });

  if (!vendor) {
    return (
      <EmptyState
        icon={Truck}
        title="Select a vendor"
        description="Choose any supplier on the left to inspect or update payment terms."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-indigo-500/20 text-base font-black text-indigo-300">
              {vendor.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-white">{vendor.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                {vendor.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" aria-hidden="true" /> {vendor.email}
                  </span>
                )}
                {vendor.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" aria-hidden="true" /> {vendor.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold",
              vendor.active
                ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "border-white/10 bg-white/10 text-zinc-400",
            )}
          >
            {vendor.active ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Tax ID", value: vendor.taxId || "—" },
            { label: "Payment Terms", value: `Net ${vendor.paymentTermsDays} Days` },
            {
              label: "Added",
              value: new Date(vendor.createdAt).toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              }),
            },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-2xl border border-primary/25 bg-primary/20 px-3.5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground/70">{label}</p>
              <p className="mt-1 text-sm font-black text-white">{value}</p>
            </div>
          ))}
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            {successMessage}
          </div>
        )}

        <form onSubmit={form.handleSubmit((data) => onUpdate(vendor.id, data))} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input {...form.register("name")} disabled={!canUpdate} />
            </Field>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input {...form.register("email")} type="email" disabled={!canUpdate} />
            </Field>
            <Field>
              <FieldLabel>Phone</FieldLabel>
              <Input {...form.register("phone")} disabled={!canUpdate} />
            </Field>
            <Field>
              <FieldLabel>Tax ID</FieldLabel>
              <Input {...form.register("taxId")} disabled={!canUpdate} />
            </Field>
            <Field>
              <FieldLabel>Payment Terms (Days)</FieldLabel>
              <Input
                type="number"
                {...form.register("paymentTermsDays", { valueAsNumber: true })}
                disabled={!canUpdate}
              />
            </Field>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            {canDelete && vendor.active ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onRequestDelete(vendor.id)}
                disabled={isPending}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Deactivate
              </Button>
            ) : (
              <span />
            )}

            {canUpdate && (
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Save Changes
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
