"use client";

import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RecentInvoice } from "@/dal/dashboard/queries";
import {
  fmt,
  fmtDate,
  INVOICE_STATUS_STYLES,
} from "@/features/dashboard/components/dashboard-formatters";

export function InvoiceListRow({
  inv,
  selected,
  currency,
  onSelect,
}: {
  inv: RecentInvoice;
  selected: boolean;
  currency: string;
  onSelect: () => void;
}) {
  const s = INVOICE_STATUS_STYLES[inv.status] ?? INVOICE_STATUS_STYLES.draft;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left transition-all duration-150",
        selected
          ? "bg-primary text-primary-foreground shadow-md"
          : "text-white/90 hover:bg-white/5",
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
          selected ? "bg-white/20 text-white" : "bg-white/10 text-white/70",
        )}
      >
        {inv.customerName.substring(0, 2).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-semibold",
            selected ? "text-white" : "text-white/90",
          )}
        >
          {inv.invoiceNumber}
        </p>
        <p
          className={cn(
            "truncate text-[11px]",
            selected ? "text-white/70" : "text-white/45",
          )}
        >
          {fmtDate(inv.dueDate) !== "—"
            ? `In ${fmtDate(inv.dueDate)}`
            : "No due date"}
        </p>
      </div>

      <span
        className={cn(
          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
          selected ? "bg-white/20 text-white" : s.cls,
        )}
      >
        {s.label}
      </span>

      <p
        className={cn(
          "shrink-0 text-sm font-bold",
          selected ? "text-white" : "text-white/90",
        )}
      >
        {fmt(inv.total, currency)}
      </p>
    </button>
  );
}

export function InvoiceDetailPanel({
  inv,
  currency,
  orgId,
}: {
  inv: RecentInvoice | null;
  currency: string;
  orgId: string;
}) {
  const s = inv
    ? (INVOICE_STATUS_STYLES[inv.status] ?? INVOICE_STATUS_STYLES.draft)
    : INVOICE_STATUS_STYLES.draft;

  if (!inv) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <div className="text-center">
          <FileText className="mx-auto mb-2 h-10 w-10 text-white/20" aria-hidden="true" />
          <p className="text-sm text-white/40">Select an invoice to preview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-1 flex-col gap-4 overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_48%)] from-primary/90 to-primary bg-gradient-to-br p-5">
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
            Invoice details
          </p>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-extrabold text-white">{inv.invoiceNumber}</h3>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">
              {s.label}
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
            Customer
          </p>
          <p className="text-sm font-bold text-white">{inv.customerName}</p>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-2">
        {[
          { label: "Subtotal", value: fmt(parseFloat(inv.total) * 0.85, currency) },
          { label: "Total", value: fmt(inv.total, currency) },
          { label: "Balance Due", value: fmt(inv.total, currency) },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-white/60">{label}</p>
            <p className="mt-0.5 text-sm font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="relative z-10 flex gap-2">
        <div className="flex-1 rounded-xl bg-white/10 px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-white/60">Issued</p>
          <p className="mt-0.5 text-xs font-semibold text-white">{fmtDate(inv.issueDate)}</p>
        </div>
        <div className="flex-1 rounded-xl bg-white/10 px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-white/60">Due</p>
          <p className="mt-0.5 text-xs font-semibold text-white">{fmtDate(inv.dueDate)}</p>
        </div>
      </div>

      <Link
        href={`/${orgId}/sales/invoices`}
        className="relative z-10 mt-auto flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-primary transition-colors hover:bg-white/90"
      >
        View Full Invoice
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
