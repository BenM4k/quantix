"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ClipboardList, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { PurchaseOrderDetail, PurchaseOrderSummary } from "@/dal/purchasing/purchase-orders";
import type { Product, TaxRate, Vendor } from "@/services/drizzle/schemas";
import type { CreatePurchaseOrderInputSchema, ReceiveGoodsInputSchema } from "@/lib/schemas/purchasing";
import { EmptyState, ListRow, SplitPanelShell } from "@/components/layout/split-panel-shell";
import { createPurchaseOrderAction, getPurchaseOrderDetailAction, receiveGoodsAction, updatePurchaseOrderStatusAction } from "./actions";
import { PoDetailPanel } from "./po-detail-panel";
import { getPoBadgeStyle, PoFilterToolbar, PoListTabs } from "./po-toolbar";

const PoFormDialog = dynamic(() => import("./po-form-dialog").then((m) => m.PoFormDialog), { ssr: false });
const ReceiveGoodsDialog = dynamic(() => import("./receive-goods-dialog").then((m) => m.ReceiveGoodsDialog), { ssr: false });
const PoCancelDialog = dynamic(() => import("./po-cancel-dialog").then((m) => m.PoCancelDialog), { ssr: false });

export function PurchaseOrdersClient({
  companyId, purchaseOrders, initialDetail, vendors, products, taxRates, userRole,
}: {
  companyId: string; purchaseOrders: PurchaseOrderSummary[]; initialDetail: PurchaseOrderDetail | null;
  vendors: Vendor[]; products: Product[]; taxRates: TaxRate[]; userRole: string;
}) {
  const router = useRouter();
  const [selectedDetail, setSelectedDetail] = React.useState<PurchaseOrderDetail | null>(initialDetail);
  const [isLoadingDetail, setIsLoadingDetail] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [isReceiveOpen, setIsReceiveOpen] = React.useState(false);
  const [isCancelOpen, setIsCancelOpen] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const canCreate = canX(userRole, { id: companyId }, "purchaseOrder:create");
  const canUpdate = canX(userRole, { id: companyId }, "purchaseOrder:update");
  const canReceive = canX(userRole, { id: companyId }, "purchaseOrder:receive");
  const canCancel = canX(userRole, { id: companyId }, "purchaseOrder:cancel");
  const canCreateBill = canX(userRole, { id: companyId }, "vendorBill:create");

  const loadPoDetail = async (poId: string) => {
    setIsLoadingDetail(true);
    setErrorMessage(null);
    const res = await getPurchaseOrderDetailAction(companyId, poId);
    if (res.ok) setSelectedDetail(res.data);
    else setErrorMessage(res.error);
    setIsLoadingDetail(false);
  };

  const filtered = purchaseOrders.filter((po) => {
    const q = search.toLowerCase();
    const matches = !q || po.poNumber.toLowerCase().includes(q) || po.vendorName.toLowerCase().includes(q);
    if (!matches) return false;
    return statusFilter === "all" || po.status === statusFilter;
  });

  const handleCreate = (data: CreatePurchaseOrderInputSchema) => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await createPurchaseOrderAction(companyId, data);
      if (res.ok) {
        setIsCreateOpen(false);
        await loadPoDetail(res.data.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  const handleStatusChange = (status: "sent" | "cancelled") => {
    if (!selectedDetail) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res = await updatePurchaseOrderStatusAction(companyId, selectedDetail.id, status);
      if (res.ok) {
        setIsCancelOpen(false);
        await loadPoDetail(selectedDetail.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  const handleReceive = (data: ReceiveGoodsInputSchema) => {
    if (!selectedDetail) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res = await receiveGoodsAction(companyId, selectedDetail.id, data);
      if (res.ok) {
        setIsReceiveOpen(false);
        await loadPoDetail(selectedDetail.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  return (
    <>
      <SplitPanelShell
        title="Purchase Orders"
        subtitle={`${purchaseOrders.length} orders · procurement & goods receipt`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={() => { setErrorMessage(null); setIsCreateOpen(true); }}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New PO</span>
            </button>
          )
        }
        filterToolbar={<PoFilterToolbar search={search} onSearchChange={setSearch} />}
        listTabs={<PoListTabs statusFilter={statusFilter} onFilterChange={setStatusFilter} />}
        listTitle="Purchase Orders"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No purchase orders found" />
          ) : (
            filtered.map((po) => (
              <ListRow
                key={po.id}
                id={po.id}
                primary={po.poNumber}
                secondary={po.vendorName}
                meta={`$${Number(po.total).toFixed(2)} · ${po.orderDate}`}
                selected={selectedDetail?.id === po.id}
                onClick={() => loadPoDetail(po.id)}
                badge={
                  <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize", getPoBadgeStyle(po.status))}>
                    {po.status.replace("_", " ")}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <PoDetailPanel
            companyId={companyId}
            po={selectedDetail}
            isLoading={isLoadingDetail}
            isPending={isPending}
            canUpdate={canUpdate}
            canReceive={canReceive}
            canCancel={canCancel}
            canCreateBill={canCreateBill}
            onMarkSent={() => handleStatusChange("sent")}
            onOpenReceive={() => { setErrorMessage(null); setIsReceiveOpen(true); }}
            onRequestCancel={() => setIsCancelOpen(true)}
            errorMessage={errorMessage}
          />
        }
      />

      {isCreateOpen && (
        <PoFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          vendors={vendors}
          products={products}
          taxRates={taxRates}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={handleCreate}
        />
      )}
      {isReceiveOpen && selectedDetail && (
        <ReceiveGoodsDialog
          open={isReceiveOpen}
          onOpenChange={setIsReceiveOpen}
          po={selectedDetail}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={handleReceive}
        />
      )}
      {isCancelOpen && selectedDetail && (
        <PoCancelDialog
          open={isCancelOpen}
          poNumber={selectedDetail.poNumber}
          isPending={isPending}
          onConfirm={() => handleStatusChange("cancelled")}
          onCancel={() => setIsCancelOpen(false)}
        />
      )}
    </>
  );
}
