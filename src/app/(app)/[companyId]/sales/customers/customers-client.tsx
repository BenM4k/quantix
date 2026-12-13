"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { customerSchema, type CustomerInput } from "@/lib/schemas/customer";
import { useCustomerManager } from "@/app/(app)/[companyId]/sales/customers/hooks/use-customer-manager";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { CustomerDetailPanel } from "@/app/(app)/[companyId]/sales/customers/customer-detail-panel";
import {
  CustomerFilterToolbar,
  CustomerListTabs,
} from "@/app/(app)/[companyId]/sales/customers/customer-toolbar";
import type { CustomersClientProps } from "@/app/(app)/[companyId]/sales/customers/customer-types";

const CustomerFormDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/sales/customers/customer-form-dialog").then(
      (m) => m.CustomerFormDialog,
    ),
  { ssr: false },
);

const CustomerDeleteDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/sales/customers/customer-delete-dialog").then(
      (m) => m.CustomerDeleteDialog,
    ),
  { ssr: false },
);

const DEFAULT_CUSTOMER: CustomerInput = {
  name: "",
  email: "",
  phone: "",
  taxId: "",
  paymentTermsDays: 30,
  active: true,
};

export function CustomersClient({
  companyId,
  customers,
  totalCustomers,
  userRole,
}: CustomersClientProps) {
  const {
    isCreateOpen,
    setIsCreateOpen,
    selectedCustomer,
    errorMessage,
    successMessage,
    isPending,
    confirmDeleteId,
    setConfirmDeleteId,
    openCreateDialog,
    openCustomerSheet,
    handleCreateSubmit,
    handleEditSubmit,
    handleDeleteCustomer,
  } = useCustomerManager(companyId, customers);

  const canCreate = canX(userRole, { id: companyId }, "customer:create");
  const canUpdate = canX(userRole, { id: companyId }, "customer:update");
  const canDelete = canX(userRole, { id: companyId }, "customer:delete");

  const createForm = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: DEFAULT_CUSTOMER,
  });

  const editForm = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: DEFAULT_CUSTOMER,
  });

  React.useEffect(() => {
    if (selectedCustomer) {
      editForm.reset({
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.email || "",
        phone: selectedCustomer.phone || "",
        taxId: selectedCustomer.taxId || "",
        paymentTermsDays: selectedCustomer.paymentTermsDays,
        active: selectedCustomer.active,
      });
    }
  }, [selectedCustomer, editForm]);

  const [search, setSearch] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState<string>("all");

  const filtered = customers.filter((c) => {
    const matches =
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.email ?? "").toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    if (activeFilter === "active") return c.active;
    if (activeFilter === "inactive") return !c.active;
    return true;
  });

  const activeCount = customers.filter((c) => c.active).length;

  return (
    <>
      <SplitPanelShell
        title="Customers Directory"
        subtitle={`${totalCustomers} total · manage customer portfolio and billing parameters`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={openCreateDialog}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Customer</span>
            </button>
          )
        }
        filterToolbar={
          <CustomerFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <CustomerListTabs
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            activeCount={activeCount}
          />
        }
        listTitle="Customer Accounts"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Building2} title="No customers found" />
          ) : (
            filtered.map((c) => (
              <ListRow
                key={c.id}
                id={c.id}
                primary={c.name}
                secondary={c.email || c.phone || "No direct contact"}
                meta={`Net ${c.paymentTermsDays}d`}
                selected={selectedCustomer?.id === c.id}
                onClick={() => openCustomerSheet(c)}
                badge={<span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold", c.active ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300" : "border-white/10 bg-white/10 text-zinc-400")}>{c.active ? "Active" : "Inactive"}</span>}
              />
            ))
          )
        }
        detailChildren={
          <CustomerDetailPanel
            customer={selectedCustomer}
            isPending={isPending}
            editForm={editForm}
            onEditSubmit={handleEditSubmit}
            onRequestDelete={(id) => setConfirmDeleteId(id)}
            successMessage={successMessage}
            errorMessage={errorMessage}
            canUpdate={canUpdate}
            canDelete={canDelete}
          />
        }
      />

      {isCreateOpen && (
        <CustomerFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          form={createForm}
          onSubmit={handleCreateSubmit}
          isPending={isPending}
        />
      )}

      {confirmDeleteId && selectedCustomer && (
        <CustomerDeleteDialog
          open={Boolean(confirmDeleteId)}
          customerName={selectedCustomer.name}
          isPending={isPending}
          onConfirm={() => handleDeleteCustomer(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </>
  );
}
