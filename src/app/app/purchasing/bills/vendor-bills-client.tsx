"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { FileText, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { PurchaseOrderDetail, PurchaseOrderSummary } from "@/dal/purchasing/purchase-orders";
import type { VendorBillDetail, VendorBillSummary } from "@/dal/purchasing/vendor-bills";
import type { LedgerAccount, Product, TaxRate, Vendor } from "@/services/drizzle/schemas";
import type { CreateVendorBillInputSchema, RecordVendorPaymentInputSchema } from "@/lib/schemas/purchasing";
import { EmptyState, ListRow, SplitPanelShell } from "@/components/layout/split-panel-shell";
import { createVendorBillAction, getVendorBillDetailAction, recordVendorPaymentAction, voidVendorBillAction } from "./actions";
import { BillDetailPanel } from "./bill-detail-panel";
import { BillFilterToolbar, BillListTabs, getBillBadgeStyle } from "./bill-toolbar";

const BillFormDialog = dynamic(() => import("./bill-form-dialog").then((m) => m.BillFormDialog), { ssr: false });
const BillPaymentDialog = dynamic(() => import("./bill-payment-dialog").then((m) => m.BillPaymentDialog), { ssr: false });
const BillVoidDialog = dynamic(() => import("./bill-void-dialog").then((m) => m.BillVoidDialog), { ssr: false });

export function VendorBillsClient({
  companyId, bills, initialDetail, vendors, purchaseOrders, preselectedPo, products, expenseAccounts, taxRates, userRole,
}: {
  companyId: string; bills: VendorBillSummary[]; initialDetail: VendorBillDetail | null;
  vendors: Vendor[]; purchaseOrders: PurchaseOrderSummary[]; preselectedPo: PurchaseOrderDetail | null;
  products: Product[]; expenseAccounts: LedgerAccount[]; taxRates: TaxRate[]; userRole: string;
}) {
  const router = useRouter();
  const [selectedDetail, setSelectedDetail] = React.useState<VendorBillDetail | null>(initialDetail);
  const [isLoadingDetail, setIsLoadingDetail] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [isCreateOpen, setIsCreateOpen] = React.useState(Boolean(preselectedPo));
  const [isPaymentOpen, setIsPaymentOpen] = React.useState(false);
  const [isVoidOpen, setIsVoidOpen] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const canCreate = canX(userRole, { id: companyId }, "vendorBill:create");
  const canVoid = canX(userRole, { id: companyId }, "vendorBill:void");
  const canPay = canX(userRole, { id: companyId }, "vendorPayment:record");

  const loadBillDetail = async (billId: string) => {
    setIsLoadingDetail(true);
    setErrorMessage(null);
    const res = await getVendorBillDetailAction(companyId, billId);
    if (res.ok) setSelectedDetail(res.data);
    else setErrorMessage(res.error);
    setIsLoadingDetail(false);
  };

  const filtered = bills.filter((b) => {
    const q = search.toLowerCase();
    const matches = !q || b.billNumber.toLowerCase().includes(q) || b.vendorName.toLowerCase().includes(q);
    if (!matches) return false;
    return statusFilter === "all" || b.status === statusFilter;
  });

  const handleCreate = (data: CreateVendorBillInputSchema) => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await createVendorBillAction(companyId, data);
      if (res.ok) {
        setIsCreateOpen(false);
        await loadBillDetail(res.data.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  const handlePayment = (data: RecordVendorPaymentInputSchema) => {
    if (!selectedDetail) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res = await recordVendorPaymentAction(companyId, selectedDetail.id, data);
      if (res.ok) {
        setIsPaymentOpen(false);
        await loadBillDetail(selectedDetail.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  const handleVoid = (reason: string) => {
    if (!selectedDetail) return;
    setErrorMessage(null);
    startTransition(async () => {
      const res = await voidVendorBillAction(companyId, selectedDetail.id, reason);
      if (res.ok) {
        setIsVoidOpen(false);
        await loadBillDetail(selectedDetail.id);
        router.refresh();
      } else setErrorMessage(res.error);
    });
  };

  return (
    <>
      <SplitPanelShell
        title="Vendor Bills & AP"
        subtitle={`${bills.length} vendor bills · 3-way matching & AP payments`}
        headerAction={
          canCreate && (
            <button
              type="button"
              onClick={() => { setErrorMessage(null); setIsCreateOpen(true); }}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Bill</span>
            </button>
          )
        }
        filterToolbar={<BillFilterToolbar search={search} onSearchChange={setSearch} />}
        listTabs={<BillListTabs statusFilter={statusFilter} onFilterChange={setStatusFilter} />}
        listTitle="Vendor Bills"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={FileText} title="No vendor bills found" />
          ) : (
            filtered.map((b) => (
              <ListRow
                key={b.id}
                id={b.id}
                primary={b.billNumber}
                secondary={b.vendorName}
                meta={`$${Number(b.total).toFixed(2)} · Due ${b.dueDate}`}
                selected={selectedDetail?.id === b.id}
                onClick={() => loadBillDetail(b.id)}
                badge={
                  <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize", getBillBadgeStyle(b.status))}>
                    {b.status}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <BillDetailPanel
            bill={selectedDetail}
            isLoading={isLoadingDetail}
            isPending={isPending}
            canVoid={canVoid}
            canRecordPayment={canPay}
            onOpenPayment={() => { setErrorMessage(null); setIsPaymentOpen(true); }}
            onRequestVoid={() => setIsVoidOpen(true)}
            errorMessage={errorMessage}
          />
        }
      />

      {isCreateOpen && (
        <BillFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          companyId={companyId}
          vendors={vendors}
          purchaseOrders={purchaseOrders}
          preselectedPo={preselectedPo}
          products={products}
          expenseAccounts={expenseAccounts}
          taxRates={taxRates}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={handleCreate}
        />
      )}
      {isPaymentOpen && selectedDetail && (
        <BillPaymentDialog
          open={isPaymentOpen}
          onOpenChange={setIsPaymentOpen}
          bill={selectedDetail}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={handlePayment}
        />
      )}
      {isVoidOpen && selectedDetail && (
        <BillVoidDialog
          open={isVoidOpen}
          billNumber={selectedDetail.billNumber}
          isPending={isPending}
          onConfirm={handleVoid}
          onCancel={() => setIsVoidOpen(false)}
        />
      )}
    </>
  );
}
