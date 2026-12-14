"use client";

import { CreditCard, FileText, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VendorBillDetail } from "@/dal/purchasing/vendor-bills";
import { EmptyState } from "@/components/layout/split-panel-shell";
import { Button } from "@/components/ui/button";
import { getBillBadgeStyle } from "./bill-toolbar";

interface BillDetailPanelProps {
  bill: VendorBillDetail | null;
  isLoading: boolean;
  isPending: boolean;
  canVoid: boolean;
  canRecordPayment: boolean;
  onOpenPayment: () => void;
  onRequestVoid: () => void;
  errorMessage: string | null;
}

export function BillDetailPanel({
  bill,
  isLoading,
  isPending,
  canVoid,
  canRecordPayment,
  onOpenPayment,
  onRequestVoid,
  errorMessage,
}: BillDetailPanelProps) {
  if (isLoading) {
    return <div className="p-8 text-xs text-zinc-400">Loading vendor bill details...</div>;
  }
  if (!bill) {
    return (
      <EmptyState
        icon={FileText}
        title="Select a vendor bill"
        description="Choose a bill on the left to inspect AP lines, 3-way match links, or record a payment."
      />
    );
  }

  const paid = bill.payments.reduce((s, p) => s + Number(p.amount), 0);
  const balanceDue = Math.max(0, Number(bill.total) - paid);
  const isPayable = bill.status === "unpaid" || bill.status === "partial";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-black text-white">{bill.billNumber}</h2>
          <p className="text-xs text-zinc-400">
            Vendor: <strong className="text-zinc-200">{bill.vendorName}</strong> · Bill {bill.billDate} · Due {bill.dueDate}
            {bill.vendorInvoiceRef ? ` · Ref: ${bill.vendorInvoiceRef}` : ""}
          </p>
        </div>
        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase", getBillBadgeStyle(bill.status))}>
          {bill.status}
        </span>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Bill Total", value: `$${Number(bill.total).toFixed(2)}` },
          { label: "Amount Paid", value: `$${paid.toFixed(2)}` },
          { label: "Balance Due", value: `$${balanceDue.toFixed(2)}` },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-primary/25 bg-primary/20 px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground/70">{label}</p>
            <p className="mt-1 font-mono text-sm font-black text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {canRecordPayment && isPayable && balanceDue > 0.005 && (
          <Button size="sm" onClick={onOpenPayment} disabled={isPending}>
            <CreditCard className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Record Payment
          </Button>
        )}
        {canVoid && bill.status === "unpaid" && paid <= 0.0001 && (
          <Button size="sm" variant="destructive" onClick={onRequestVoid} disabled={isPending}>
            <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Void Bill
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/5 text-[10px] uppercase text-zinc-400">
            <tr>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2 text-right">Qty</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Tax</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {bill.lines.map((line) => (
              <tr key={line.id}>
                <td className="px-3 py-2 text-zinc-200">{line.description}</td>
                <td className="px-3 py-2 text-right font-mono">{Number(line.quantity)}</td>
                <td className="px-3 py-2 text-right font-mono">${Number(line.unitPrice).toFixed(2)}</td>
                <td className="px-3 py-2 text-right font-mono">${Number(line.taxAmount).toFixed(2)}</td>
                <td className="px-3 py-2 text-right font-mono font-bold">${Number(line.lineTotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {bill.payments.length > 0 && (
        <div className="space-y-2 border-t border-white/10 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Payments Recorded</h3>
          <div className="space-y-1.5">
            {bill.payments.map((pmt) => (
              <div key={pmt.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span className="capitalize text-zinc-300">
                  {pmt.method.replace("_", " ")} {pmt.reference ? `· ${pmt.reference}` : ""}
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  ${Number(pmt.amount).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
