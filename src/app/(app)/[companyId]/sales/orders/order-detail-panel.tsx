"use client";

import Link from "next/link";
import { FileText, ShoppingBag } from "lucide-react";
import type { OrderWithCustomer } from "@/dal/sales-order/queries";
import { EmptyState } from "@/components/layout/split-panel-shell";
import {
  fmtOrderCurrency,
  fmtOrderDate,
  OrderStatusPill,
} from "@/app/(app)/[companyId]/sales/orders/order-toolbar";

export function OrderDetailPanel({
  order,
  companyId,
}: {
  order: OrderWithCustomer | null;
  companyId: string;
}) {
  if (!order) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Select an order"
        description="Click any sales order on the left to view fulfillment parameters and customer terms."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 border-b border-primary/25 pb-4 md:grid-cols-3">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Order Details
            </span>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-black text-foreground">{order.orderNumber}</h2>
              <OrderStatusPill status={order.status} />
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Customer Account
            </span>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-primary/30 bg-primary/20 text-xs font-bold text-foreground">
                {order.customerName ? order.customerName[0] : "C"}
              </div>
              <span className="truncate text-sm font-bold text-foreground">
                {order.customerName}
              </span>
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Order Date
            </span>
            <p className="mt-1 text-sm font-bold text-foreground">
              {fmtOrderDate(order.orderDate)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Source Quote Ref
            </span>
            <p className="mt-1 font-mono text-sm font-extrabold text-foreground">
              {order.sourceQuoteNumber || "Direct Sales Order"}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Order Value
            </span>
            <p className="mt-1 font-mono text-lg font-black text-foreground">
              {fmtOrderCurrency(order.total ?? 0)}
            </p>
          </div>
        </div>

        {order.notes && (
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Fulfillment Notes
            </span>
            <p className="text-xs leading-relaxed text-foreground/90">{order.notes}</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-primary/25 pt-5">
        <span className="text-xs font-medium text-foreground/70">
          Quantix Pipeline Record
        </span>
        <Link
          href={`/${companyId}/sales/orders/${order.id}`}
          className="flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Edit Order</span>
        </Link>
      </div>
    </div>
  );
}

