"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/services/drizzle/schemas";
import { productSchema, type ProductInput } from "@/lib/schemas/product";
import type { StockSummary } from "@/app/(app)/[companyId]/operations/products/components/types";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { fmtOperationCurrency } from "@/app/(app)/[companyId]/operations/products/components/product-table-row";
import {
  ProductDetailEditForm,
  ProductDetailFooter,
} from "@/app/(app)/[companyId]/operations/products/components/product-detail-sections";

interface ProductDetailSheetProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  stockSummary?: StockSummary;
  canUpdate: boolean;
  canDelete: boolean;
  isPending: boolean;
  confirmDeleteId: string | null;
  setConfirmDeleteId: (id: string | null) => void;
  onDeleteProduct: (id: string) => void;
  onEditSubmit: (data: ProductInput) => void;
  errorMessage: string | null;
  successMessage: string | null;
}

export function ProductDetailSheet({
  product,
  isOpen,
  onClose,
  stockSummary,
  canUpdate,
  canDelete,
  isPending,
  confirmDeleteId,
  setConfirmDeleteId,
  onDeleteProduct,
  onEditSubmit,
  errorMessage,
  successMessage,
}: ProductDetailSheetProps) {
  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: "",
      name: "",
      uom: "unit",
      sellPrice: 0,
      costPrice: 0,
      reorderThreshold: null,
      imageUrl: null,
      active: true,
    },
  });

  React.useEffect(() => {
    if (product) {
      form.reset({
        id: product.id,
        sku: product.sku,
        name: product.name,
        uom: product.uom,
        sellPrice: Number(product.sellPrice),
        costPrice: Number(product.costPrice),
        reorderThreshold: product.reorderThreshold
          ? Number(product.reorderThreshold)
          : null,
        imageUrl: product.imageUrl,
        active: product.active,
      });
    }
  }, [product, form]);

  if (!product) return null;

  const qty = stockSummary ? Number(stockSummary.quantityOnHand) : 0;
  const avgCost = stockSummary ? Number(stockSummary.averageCost) : Number(product.costPrice);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col border-l border-[#E2E8F0] bg-white p-0 sm:max-w-xl dark:border-neutral-800 dark:bg-neutral-900"
      >
        <SheetHeader className="border-b border-[#F1F5F9] p-6 text-left dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#FED7C2] bg-[#FFF1EB] text-sm font-bold text-[#E3530F] dark:border-neutral-700 dark:bg-neutral-800">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <Package className="h-5 w-5 text-[#E3530F]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <SheetTitle className="truncate text-base font-bold text-[#0F172A] dark:text-neutral-100">
                  {product.name}
                </SheetTitle>
                <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold", product.active ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]" : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]")}>
                  {product.active ? "● Active" : "● Archived"}
                </span>
              </div>
              <SheetDescription className="mt-0.5 font-mono text-xs text-[#64748B]">
                SKU: {product.sku} · Unit: {product.uom}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {errorMessage && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#16A34A]">
              {successMessage}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Qty on Hand</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-neutral-100">{qty.toLocaleString("en-US")}</p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Avg Unit Cost</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-neutral-100">{fmtOperationCurrency(avgCost)}</p>
            </div>
            <div className="rounded-lg border border-[#FED7C2] bg-[#FFF7F3] p-3.5 dark:border-neutral-800 dark:bg-neutral-800/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#E3530F]">Stock Value</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#E3530F]">{fmtOperationCurrency(qty * avgCost)}</p>
            </div>
          </div>

          {canUpdate && <ProductDetailEditForm form={form} onSubmit={onEditSubmit} />}
        </div>

        <ProductDetailFooter
          productId={product.id}
          canDelete={canDelete}
          canUpdate={canUpdate}
          confirmDeleteId={confirmDeleteId}
          setConfirmDeleteId={setConfirmDeleteId}
          isPending={isPending}
          onDeleteProduct={onDeleteProduct}
        />
      </SheetContent>
    </Sheet>
  );
}
