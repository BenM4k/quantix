"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Truck } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { Vendor } from "@/services/drizzle/schemas";
import { createVendorSchema, type CreateVendorInputSchema, type UpdateVendorInputSchema } from "@/lib/schemas/purchasing";
import { EmptyState, ListRow, SplitPanelShell } from "@/components/layout/split-panel-shell";
import { createVendorAction, deleteVendorAction, updateVendorAction } from "./actions";
import { VendorDetailPanel } from "./vendor-detail-panel";
import { VendorFilterToolbar, VendorListTabs } from "./vendor-toolbar";

const VendorFormDialog = dynamic(() => import("./vendor-form-dialog").then((m) => m.VendorFormDialog), { ssr: false });
const VendorDeleteDialog = dynamic(() => import("./vendor-delete-dialog").then((m) => m.VendorDeleteDialog), { ssr: false });

export function VendorsClient({
  companyId,
  vendors,
  userRole,
}: {
  companyId: string;
  vendors: Vendor[];
  userRole: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = React.useState<string | null>(vendors[0]?.id ?? null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const canCreate = canX(userRole, { id: companyId }, "vendor:create");
  const canUpdate = canX(userRole, { id: companyId }, "vendor:update");
  const canDelete = canX(userRole, { id: companyId }, "vendor:delete");

  const createForm = useForm<CreateVendorInputSchema>({
    resolver: zodResolver(createVendorSchema),
    defaultValues: { name: "", email: "", phone: "", taxId: "", paymentTermsDays: 30 },
  });

  const selectedVendor = vendors.find((v) => v.id === selectedId) ?? vendors[0] ?? null;

  const filtered = vendors.filter((v) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      v.name.toLowerCase().includes(q) ||
      (v.email && v.email.toLowerCase().includes(q)) ||
      (v.taxId && v.taxId.toLowerCase().includes(q));
    if (!matchesSearch) return false;
    if (statusFilter === "active") return v.active;
    if (statusFilter === "inactive") return !v.active;
    return true;
  });

  const handleCreate = (data: CreateVendorInputSchema) => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await createVendorAction(companyId, data);
      if (res.ok) {
        setIsCreateOpen(false);
        createForm.reset();
        setSelectedId(res.data.id);
        router.refresh();
      } else {
        setErrorMessage(res.error);
      }
    });
  };

  const handleUpdate = (vendorId: string, data: UpdateVendorInputSchema) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const res = await updateVendorAction(companyId, vendorId, data);
      if (res.ok) {
        setSuccessMessage("Vendor updated.");
        router.refresh();
      } else {
        setErrorMessage(res.error);
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteId) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res = await deleteVendorAction(companyId, confirmDeleteId);
      if (res.ok) {
        setConfirmDeleteId(null);
        router.refresh();
      } else {
        setErrorMessage(res.error);
      }
    });
  };

  return (
    <>
      <SplitPanelShell
        title="Vendors & Suppliers"
        subtitle={`${vendors.length} suppliers · AP terms and contact master`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setIsCreateOpen(true);
              }}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Vendor</span>
            </button>
          )
        }
        filterToolbar={<VendorFilterToolbar search={search} onSearchChange={setSearch} />}
        listTabs={<VendorListTabs statusFilter={statusFilter} onFilterChange={setStatusFilter} />}
        listTitle="Supplier Directory"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Truck} title="No vendors found" />
          ) : (
            filtered.map((v) => (
              <ListRow
                key={v.id}
                id={v.id}
                primary={v.name}
                secondary={v.email || v.phone || "No contact info"}
                meta={`Net ${v.paymentTermsDays}d`}
                selected={selectedVendor?.id === v.id}
                onClick={() => {
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setSelectedId(v.id);
                }}
                badge={
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      v.active
                        ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                        : "border-white/10 bg-white/10 text-zinc-400",
                    )}
                  >
                    {v.active ? "Active" : "Inactive"}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <VendorDetailPanel
            key={selectedVendor?.id ?? "none"}
            vendor={selectedVendor}
            isPending={isPending}
            onUpdate={handleUpdate}
            onRequestDelete={setConfirmDeleteId}
            errorMessage={errorMessage}
            successMessage={successMessage}
            canUpdate={canUpdate}
            canDelete={canDelete}
          />
        }
      />

      {isCreateOpen && (
        <VendorFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          form={createForm}
          onSubmit={handleCreate}
          isPending={isPending}
          errorMessage={errorMessage}
        />
      )}

      {confirmDeleteId && selectedVendor && (
        <VendorDeleteDialog
          open={Boolean(confirmDeleteId)}
          vendorName={selectedVendor.name}
          isPending={isPending}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </>
  );
}
