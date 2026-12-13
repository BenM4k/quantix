import type { TaxRate } from "@/services/drizzle/schemas";

export interface SalesLineItemValue {
  productId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRateId?: string | null;
  taxAmount?: number;
}

export function computeSalesTotals(
  lines: SalesLineItemValue[],
  taxRates: TaxRate[],
) {
  const subtotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
    0,
  );
  const taxTotal = lines.reduce((sum, l) => {
    const qty = Number(l.quantity) || 0;
    const price = Number(l.unitPrice) || 0;
    const tr = taxRates.find((t) => t.id === l.taxRateId);
    const rate = tr && tr.ratePercent ? Number(tr.ratePercent) : 0;
    return sum + (qty * price * rate) / 100;
  }, 0);
  return { subtotal, taxTotal, total: subtotal + taxTotal };
}

export function attachSalesLineTaxes<T extends SalesLineItemValue>(
  lines: T[],
  taxRates: TaxRate[],
): T[] {
  return lines.map((l) => {
    const tr = taxRates.find((t) => t.id === l.taxRateId);
    const rate = tr && tr.ratePercent ? Number(tr.ratePercent) : 0;
    return { ...l, taxAmount: (l.quantity * l.unitPrice * rate) / 100 };
  });
}

export function SalesTotalsSummary({
  subtotal,
  taxTotal,
  total,
}: {
  subtotal: number;
  taxTotal: number;
  total: number;
}) {
  return (
    <div className="flex flex-col items-end space-y-2 rounded-2xl border border-border/80 bg-card p-6 text-sm">
      <div className="flex w-64 justify-between text-muted-foreground">
        <span>Subtotal:</span>
        <span>${subtotal.toFixed(2)}</span>
      </div>
      <div className="flex w-64 justify-between text-muted-foreground">
        <span>Tax:</span>
        <span>${taxTotal.toFixed(2)}</span>
      </div>
      <div className="flex w-64 justify-between border-t border-border/40 pt-2 text-lg font-bold text-foreground">
        <span>Total:</span>
        <span>${total.toFixed(2)}</span>
      </div>
    </div>
  );
}
