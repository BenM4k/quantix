"use client";

import {
  ArrowUpRight,
  Ban,
  Calendar,
  FileText,
  Link as LinkIcon,
  Plus,
  Waves,
} from "lucide-react";
import { canX } from "@/lib/permissions";
import type { InvoiceDetailWithLines } from "@/dal/invoices/queries";
import { EmptyState } from "@/components/layout/split-panel-shell";
import { fmtInvoiceCurrency } from "@/app/(app)/[companyId]/sales/invoices/invoice-types";

export function InvoiceDetailPanel({
  detail,
  companyId,
  userRole,
  onPayment,
  onVoid,
}: {
  detail: InvoiceDetailWithLines | null;
  companyId: string;
  userRole: string;
  onPayment: () => void;
  onVoid: () => void;
}) {
  const canVoid = canX(userRole, { id: companyId }, "invoice:void");
  const canPay = canX(userRole, { id: companyId }, "payment:record");

  if (!detail) {
    return (
      <EmptyState
        icon={FileText}
        title="Select an invoice"
        description="Click any invoice on the left to inspect detailed line items and record transactions."
      />
    );
  }

  const balance = Math.max(0, Number(detail.total) - Number(detail.amountPaid));

  return (
    <div className="flex h-full flex-col justify-between gap-6 text-white">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 border-b border-primary/25 pb-4 md:grid-cols-3">
          <div>
            <span className="block text-[11px] font-medium tracking-wide text-foreground/70">
              Invoice details
            </span>
            <div className="mt-1 flex items-center gap-2.5">
              <h2 className="text-2xl font-black text-foreground">{detail.invoiceNumber}</h2>
              <span className="rounded-full border border-primary/30 bg-primary/20 px-2.5 py-0.5 text-[10px] font-bold text-foreground">
                {detail.status === "unpaid" ? "Unsent" : detail.status.toUpperCase()}
              </span>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-medium tracking-wide text-foreground/70">
              Company
            </span>
            <div className="mt-1 flex items-center gap-2">
              <h3 className="text-lg font-black text-foreground">BrightWave</h3>
              <Waves className="h-4 w-4 text-foreground/80" aria-hidden="true" />
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-medium tracking-wide text-foreground/70">
              Customer
            </span>
            <div className="mt-1 flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/30 bg-primary/20 text-xs font-bold text-foreground">
                {detail.customerName ? detail.customerName.slice(0, 2).toUpperCase() : "JC"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">
                  {detail.customerName || "James Carter"}
                </p>
                <p className="truncate text-[10px] text-foreground/70">Marketing Director</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {detail.lines.map((l) => (
            <div
              key={l.id}
              className="group flex min-h-[92px] cursor-pointer flex-col justify-between rounded-2xl border border-primary/25 bg-primary/20 p-4 transition-all hover:bg-primary/30"
            >
              <div className="flex items-center justify-between text-foreground">
                <p className="font-mono text-lg font-black tracking-tight">
                  {fmtInvoiceCurrency(l.lineTotal)}
                </p>
                <ArrowUpRight className="h-4 w-4 text-foreground/70 transition-colors group-hover:text-foreground" aria-hidden="true" />
              </div>
              <p className="mt-1 truncate text-xs font-medium text-foreground/90">
                {l.description}
              </p>
            </div>
          ))}
          <div className="flex min-h-[92px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-primary/30 p-4 text-foreground/70 transition-all hover:border-primary hover:bg-primary/10 hover:text-foreground">
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Add item</span>
          </div>
        </div>
      </div>

      <div className="border-t border-primary/25 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <div>
              <span className="block text-[11px] font-medium text-foreground/70">Sub Total</span>
              <span className="font-mono text-base font-bold text-foreground">
                {fmtInvoiceCurrency(detail.subtotal)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-foreground/70">Total</span>
              <span className="font-mono text-base font-bold text-foreground">
                {fmtInvoiceCurrency(detail.total)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold text-foreground/90">Balance Due</span>
              <span className="font-mono text-lg font-black text-foreground">
                {fmtInvoiceCurrency(balance)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {detail.pdfUrl && (
              <a
                href={detail.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/30 bg-primary/20 text-foreground transition-colors hover:bg-primary/30"
                title="Download PDF"
                aria-label="Download invoice PDF"
              >
                <LinkIcon className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/30 bg-primary/20 text-foreground transition-colors hover:bg-primary/30"
              title="Calendar Due"
              aria-label="Calendar due date"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </button>
            {canVoid && detail.status !== "void" && (
              <button
                type="button"
                onClick={onVoid}
                className="flex h-10 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
              >
                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Void</span>
              </button>
            )}
            {canPay && detail.status !== "void" && detail.status !== "paid" && (
              <button
                type="button"
                onClick={onPayment}
                className="flex h-10 items-center gap-1.5 rounded-full bg-primary px-6 text-xs font-black text-primary-foreground shadow-xl transition-all hover:bg-primary/90"
              >
                <span>Payout now</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
