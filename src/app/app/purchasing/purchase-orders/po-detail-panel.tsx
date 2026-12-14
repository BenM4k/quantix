"use client";

import Link from "next/link";
import { ClipboardList, FilePlus2, PackageCheck, Send, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PurchaseOrderDetail } from "@/dal/purchasing/purchase-orders";
import { EmptyState } from "@/components/layout/split-panel-shell";
import { Button } from "@/components/ui/button";
import { getPoBadgeStyle } from "./po-toolbar";

interface PoDetailPanelProps {
  companyId: string;
  po: PurchaseOrderDetail | null;
  isLoading: boolean;
  isPending: boolean;
  canUpdate: boolean;
  canReceive: boolean;
  canCancel: boolean;
  canCreateBill: boolean;
  onMarkSent: () => void;
  onOpenReceive: () => void;
  onRequestCancel: () => void;
  errorMessage: string | null;
}

export function PoDetailPanel({
  companyId: _companyId,
  po,
  isLoading,
  isPending,
  canUpdate,
  canReceive,
  canCancel,
  canCreateBill,
  onMarkSent,
  onOpenReceive,
  onRequestCancel,
  errorMessage,
}: PoDetailPanelProps) {
  if (isLoading) {
    return <div className="p-8 text-xs text-zinc-400">Loading purchase order details...</div>;
  }
  if (!po) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Select a purchase order"
        description="Choose a PO on the left to inspect ordered items, receipts, or record delivery."
      />
    );
  }

  const canReceiveMore = po.status === "draft" || po.status === "sent" || po.status === "partially_received";
  const hasUnbilledReceipt = po.lines.some(
    (l) => Number(l.quantityReceived) - Number(l.quantityBilled) > 0.0001,
  );
  const hasAnyReceipt = po.lines.some((l) => Number(l.quantityReceived) > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-black text-white">{po.poNumber}</h2>
          <p className="text-xs text-zinc-400">
            Vendor: <strong className="text-zinc-200">{po.vendorName}</strong> · Order Date {po.orderDate}
          </p>
        </div>
        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase", getPoBadgeStyle(po.status))}>
          {po.status.replace("_", " ")}
        </span>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canUpdate && po.status === "draft" && (
          <Button size="sm" variant="outline" onClick={onMarkSent} disabled={isPending}>
            <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Mark Sent
          </Button>
        )}
        {canReceive && canReceiveMore && (
          <Button size="sm" onClick={onOpenReceive} disabled={isPending}>
            <PackageCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Receive Goods (GRN)
          </Button>
        )}
        {canCreateBill && hasUnbilledReceipt && (
          <Link href={`/app/purchasing/bills?poId=${po.id}`}>
            <Button size="sm" variant="secondary">
              <FilePlus2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Create Matched Bill
            </Button>
          </Link>
        )}
        {canCancel && (po.status === "draft" || po.status === "sent") && !hasAnyReceipt && (
          <Button size="sm" variant="destructive" onClick={onRequestCancel} disabled={isPending}>
            <XCircle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Cancel PO
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/5 text-[10px] uppercase text-zinc-400">
            <tr>
              <th className="px-3 py-2">Item</th>
              <th className="px-3 py-2 text-right">Ordered</th>
              <th className="px-3 py-2 text-right">Received</th>
              <th className="px-3 py-2 text-right">Billed</th>
              <th className="px-3 py-2 text-right">Unit Cost</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {po.lines.map((line) => (
              <tr key={line.id}>
                <td className="px-3 py-2 text-zinc-200">{line.description}</td>
                <td className="px-3 py-2 text-right font-mono">{Number(line.quantityOrdered)}</td>
                <td className="px-3 py-2 text-right font-mono text-emerald-300">{Number(line.quantityReceived)}</td>
                <td className="px-3 py-2 text-right font-mono text-indigo-300">{Number(line.quantityBilled)}</td>
                <td className="px-3 py-2 text-right font-mono">${Number(line.unitCost).toFixed(2)}</td>
                <td className="px-3 py-2 text-right font-mono font-bold">${Number(line.lineTotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end gap-6 text-xs text-zinc-300">
        <span>Subtotal: <strong className="font-mono">${Number(po.subtotal).toFixed(2)}</strong></span>
        <span>Tax: <strong className="font-mono">${Number(po.taxTotal).toFixed(2)}</strong></span>
        <span>Total: <strong className="font-mono text-white">${Number(po.total).toFixed(2)}</strong></span>
      </div>

      {po.receipts.length > 0 && (
        <div className="space-y-2 border-t border-white/10 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Goods Receipts</h3>
          <div className="space-y-1.5">
            {po.receipts.map((grn) => (
              <div key={grn.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span className="font-mono font-semibold text-white">{grn.receiptNumber}</span>
                <span className="text-zinc-400">{grn.warehouseName} · {grn.receiptDate}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
