"use client";

import * as React from "react";
import { Loader2, Plus } from "lucide-react";
import type { PurchaseOrderDetail, PurchaseOrderSummary } from "@/dal/purchasing/purchase-orders";
import type { LedgerAccount, Product, TaxRate, Vendor } from "@/services/drizzle/schemas";
import type { CreateVendorBillInputSchema } from "@/lib/schemas/purchasing";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getPurchaseOrderDetailAction } from "../purchase-orders/actions";
import { BillLineRow, poToDraftBillLines, type DraftBillLine } from "./bill-line-row";

interface BillFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  vendors: Vendor[];
  purchaseOrders: PurchaseOrderSummary[];
  preselectedPo: PurchaseOrderDetail | null;
  products: Product[];
  expenseAccounts: LedgerAccount[];
  taxRates: TaxRate[];
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (data: CreateVendorBillInputSchema) => void;
}

export function BillFormDialog({
  open,
  onOpenChange,
  companyId,
  vendors,
  purchaseOrders,
  preselectedPo,
  products,
  expenseAccounts,
  taxRates,
  isPending,
  errorMessage,
  onSubmit,
}: BillFormDialogProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [vendorId, setVendorId] = React.useState(preselectedPo?.vendorId ?? vendors[0]?.id ?? "");
  const [sourcePurchaseOrderId, setSourcePurchaseOrderId] = React.useState<string>(preselectedPo?.id ?? "");
  const [vendorInvoiceRef, setVendorInvoiceRef] = React.useState("");
  const [billDate, setBillDate] = React.useState(today);
  const [dueDate, setDueDate] = React.useState(today);
  const [idempotencyKey] = React.useState(() => crypto.randomUUID());
  const [lines, setLines] = React.useState<DraftBillLine[]>(() => {
    const matched = preselectedPo ? poToDraftBillLines(preselectedPo) : [];
    return matched.length > 0
      ? matched
      : [{ key: crypto.randomUUID(), description: "", quantity: 1, unitPrice: 0, taxRateId: null }];
  });

  const handlePoChange = async (poId: string) => {
    setSourcePurchaseOrderId(poId);
    if (!poId) return;
    const res = await getPurchaseOrderDetailAction(companyId, poId);
    if (res.ok) {
      setVendorId(res.data.vendorId);
      const matched = poToDraftBillLines(res.data);
      if (matched.length > 0) setLines(matched);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      vendorId,
      vendorInvoiceRef: vendorInvoiceRef || null,
      billDate,
      dueDate,
      sourcePurchaseOrderId: sourcePurchaseOrderId || null,
      idempotencyKey,
      lines: lines.map(({ key: _k, ...l }) => l),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">New Vendor Bill</DialogTitle>
          <DialogDescription>
            Post a 3-way matched PO bill (clears GRNI) or a direct inventory/expense bill.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel>Match Purchase Order (Optional)</FieldLabel>
              <select
                aria-label="Purchase Order"
                value={sourcePurchaseOrderId}
                onChange={(e) => void handlePoChange(e.target.value)}
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              >
                <option value="">Direct Bill (No PO)</option>
                {purchaseOrders
                  .filter((p) => p.status === "partially_received" || p.status === "received")
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.poNumber} — {p.vendorName}</option>
                  ))}
              </select>
            </Field>
            <Field>
              <FieldLabel>Vendor *</FieldLabel>
              <select
                aria-label="Vendor"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
              >
                <option value="">Select vendor...</option>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </Field>
            <Field>
              <FieldLabel>Vendor Invoice #</FieldLabel>
              <Input value={vendorInvoiceRef} onChange={(e) => setVendorInvoiceRef(e.target.value)} placeholder="SUP-2026-01" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field>
                <FieldLabel>Bill Date *</FieldLabel>
                <Input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} />
              </Field>
              <Field>
                <FieldLabel>Due Date *</FieldLabel>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-muted-foreground">Bill Lines</span>
              {!sourcePurchaseOrderId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      { key: crypto.randomUUID(), description: "", quantity: 1, unitPrice: 0, taxRateId: null },
                    ])
                  }
                >
                  <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Add Line
                </Button>
              )}
            </div>
            {lines.map((line, idx) => (
              <BillLineRow
                key={line.key}
                line={line}
                index={idx}
                products={products}
                expenseAccounts={expenseAccounts}
                taxRates={taxRates}
                canRemove={lines.length > 1}
                onChange={(i, patch) => setLines((prev) => prev.map((item, j) => (j === i ? { ...item, ...patch } : item)))}
                onRemove={(i) => setLines((prev) => prev.filter((_, j) => j !== i))}
              />
            ))}
          </div>

          <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Post Vendor Bill
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
