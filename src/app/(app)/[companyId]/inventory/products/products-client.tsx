"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Package, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { productSchema, type ProductInput } from "@/lib/schemas/product";
import { useProductManager } from "@/app/(app)/[companyId]/inventory/products/hooks/use-product-manager";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { ProductDetailPanel } from "@/app/(app)/[companyId]/inventory/products/product-detail-panel";
import {
  ProductFilterToolbar,
  ProductListTabs,
} from "@/app/(app)/[companyId]/inventory/products/product-toolbar";
import {
  DEFAULT_PRODUCT_INPUT,
  fmtProductCurrency,
  toProductFormValues,
  type ProductsClientProps,
} from "@/app/(app)/[companyId]/inventory/products/product-types";

const ProductFormDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/inventory/products/product-form-dialog").then(
      (m) => m.ProductFormDialog,
    ),
  { ssr: false },
);

const ProductDeleteDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/inventory/products/product-delete-dialog").then(
      (m) => m.ProductDeleteDialog,
    ),
  { ssr: false },
);

export function ProductsClient({
  companyId,
  products,
  totalProducts,
  stockSummaries = {},
  userRole,
}: ProductsClientProps) {
  const {
    isCreateOpen,
    setIsCreateOpen,
    selectedProduct,
    errorMessage,
    successMessage,
    isPending,
    confirmDeleteId,
    setConfirmDeleteId,
    openCreateDialog,
    openProductSheet,
    handleCreateSubmit,
    handleEditSubmit,
    handleDeleteProduct,
  } = useProductManager(companyId, products);

  const canCreate = canX(userRole, { id: companyId }, "product:create");
  const canUpdate = canX(userRole, { id: companyId }, "product:update");
  const canDelete = canX(userRole, { id: companyId }, "product:delete");

  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const createForm = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_PRODUCT_INPUT,
  });

  const editForm = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: DEFAULT_PRODUCT_INPUT,
  });

  React.useEffect(() => {
    if (selectedProduct) {
      editForm.reset(toProductFormValues(selectedProduct));
    }
  }, [selectedProduct, editForm]);

  const filtered = products.filter((p) => {
    const matches =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    const qty = stockSummaries[p.id] ? Number(stockSummaries[p.id].quantityOnHand) : 0;
    if (activeTab === "in_stock") return qty > 0;
    if (activeTab === "low_stock")
      return p.reorderThreshold && qty <= Number(p.reorderThreshold);
    return true;
  });

  const inStockCount = products.filter((p) => {
    const s = stockSummaries[p.id];
    return s && Number(s.quantityOnHand) > 0;
  }).length;

  return (
    <>
      <SplitPanelShell
        title="Product Master"
        subtitle={`${totalProducts} total SKUs · catalog parameters and stock valuation`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={openCreateDialog}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Product</span>
            </button>
          )
        }
        filterToolbar={
          <ProductFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <ProductListTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            inStockCount={inStockCount}
          />
        }
        listTitle="Product Catalog"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Package} title="No products found" />
          ) : (
            filtered.map((prod) => {
              const qty = stockSummaries[prod.id] ? Number(stockSummaries[prod.id].quantityOnHand) : 0;
              return (
                <ListRow
                  key={prod.id}
                  id={prod.id}
                  primary={prod.name}
                  secondary={prod.sku}
                  meta={`Stock: ${qty} ${prod.uom}`}
                  amount={fmtProductCurrency(prod.sellPrice)}
                  selected={selectedProduct?.id === prod.id}
                  onClick={() => openProductSheet(prod)}
                  badge={<span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold", prod.active ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300" : "border-white/10 bg-white/10 text-zinc-400")}>{prod.active ? "Active" : "Draft"}</span>}
                />
              );
            })
          )
        }
        detailChildren={
          <ProductDetailPanel
            product={selectedProduct}
            stockSummary={selectedProduct ? stockSummaries[selectedProduct.id] : undefined}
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
        <ProductFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          form={createForm}
          onSubmit={handleCreateSubmit}
          isPending={isPending}
        />
      )}

      {confirmDeleteId && selectedProduct && (
        <ProductDeleteDialog
          open={Boolean(confirmDeleteId)}
          productName={selectedProduct.name}
          isPending={isPending}
          onConfirm={() => handleDeleteProduct(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </>
  );
}
