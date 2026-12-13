"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Plus } from "lucide-react";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { InvoiceDetailPanel } from "@/app/(app)/[companyId]/sales/invoices/invoice-detail-panel";
import {
  InvoiceFilterToolbar,
  InvoiceListTabs,
  InvoiceStatusPill,
} from "@/app/(app)/[companyId]/sales/invoices/invoice-toolbar";
import {
  fmtInvoiceCurrency,
  type InvoicesClientProps,
} from "@/app/(app)/[companyId]/sales/invoices/invoice-types";

const InvoicePaymentDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/sales/invoices/invoice-payment-dialog").then(
      (m) => m.InvoicePaymentDialog,
    ),
  { ssr: false },
);

const InvoiceVoidDialog = dynamic(
  () =>
    import("@/app/(app)/[companyId]/sales/invoices/invoice-void-dialog").then(
      (m) => m.InvoiceVoidDialog,
    ),
  { ssr: false },
);

export function InvoicesClient({
  companyId,
  invoices,
  totalInvoices,
  selectedInvoiceDetail,
  userRole,
}: InvoicesClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [activeTab, setActiveTab] = React.useState<string>("unpaid");
  const [isPaymentOpen, setIsPaymentOpen] = React.useState(false);
  const [isVoidOpen, setIsVoidOpen] = React.useState(false);
  const [nowMs] = React.useState(() => Date.now());

  const openInvoice = (id: string) => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("selected", id);
    router.push(`/${companyId}/sales/invoices?${p.toString()}`);
  };

  const handleSearch = (v: string) => {
    setSearch(v);
    const p = new URLSearchParams(searchParams.toString());
    if (v) p.set("search", v);
    else p.delete("search");
    router.push(`/${companyId}/sales/invoices?${p.toString()}`);
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      !search ||
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (activeTab === "draft") return inv.status === "draft";
    if (activeTab === "unpaid")
      return inv.status === "unpaid" || inv.status === "partial";
    if (activeTab === "paid") return inv.status === "paid";
    return true;
  });

  const unpaidCount = invoices.filter(
    (i) => i.status === "unpaid" || i.status === "partial",
  ).length;
  const draftCount = invoices.filter((i) => i.status === "draft").length;

  const defaultPaymentAmount = selectedInvoiceDetail
    ? Math.max(
        0,
        Number(selectedInvoiceDetail.total) -
          Number(selectedInvoiceDetail.amountPaid),
      )
    : 0;

  return (
    <>
      <SplitPanelShell
        title="Invoices"
        subtitle={`${totalInvoices} total invoices · manage and track customer receipts`}
        headerAction={
          <Link
            href={`/${companyId}/sales/invoices`}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create an invoice</span>
          </Link>
        }
        filterToolbar={
          <InvoiceFilterToolbar search={search} onSearchChange={handleSearch} />
        }
        listTabs={
          <InvoiceListTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            draftCount={draftCount}
            unpaidCount={unpaidCount}
          />
        }
        listTitle="Unpaid Invoices"
        listChildren={
          filteredInvoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No invoices found"
              description="Try adjusting your filters or search term."
            />
          ) : (
            filteredInvoices.map((inv) => (
              <ListRow
                key={inv.id}
                id={inv.id}
                primary={inv.invoiceNumber}
                secondary={
                  inv.dueDate
                    ? `In ${Math.max(1, Math.round((new Date(inv.dueDate).getTime() - nowMs) / (1000 * 60 * 60 * 24)))} days`
                    : inv.customerName
                }
                amount={fmtInvoiceCurrency(inv.total)}
                selected={selectedInvoiceDetail?.id === inv.id}
                onClick={() => openInvoice(inv.id)}
                badge={
                  <InvoiceStatusPill
                    status={inv.status}
                    isSelected={selectedInvoiceDetail?.id === inv.id}
                  />
                }
              />
            ))
          )
        }
        detailChildren={
          <InvoiceDetailPanel
            detail={selectedInvoiceDetail}
            companyId={companyId}
            userRole={userRole}
            onPayment={() => setIsPaymentOpen(true)}
            onVoid={() => setIsVoidOpen(true)}
          />
        }
      />

      {isPaymentOpen && selectedInvoiceDetail && (
        <InvoicePaymentDialog
          open={isPaymentOpen}
          onOpenChange={setIsPaymentOpen}
          companyId={companyId}
          invoiceId={selectedInvoiceDetail.id}
          invoiceNumber={selectedInvoiceDetail.invoiceNumber}
          defaultAmount={defaultPaymentAmount}
          onSuccess={() => router.refresh()}
        />
      )}

      {isVoidOpen && selectedInvoiceDetail && (
        <InvoiceVoidDialog
          open={isVoidOpen}
          onOpenChange={setIsVoidOpen}
          companyId={companyId}
          invoiceId={selectedInvoiceDetail.id}
          invoiceNumber={selectedInvoiceDetail.invoiceNumber}
          onSuccess={() => router.refresh()}
        />
      )}
    </>
  );
}
