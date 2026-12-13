"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import { canX } from "@/lib/permissions";
import type { OrderWithCustomer } from "@/dal/sales-order/queries";
import type { OrderKpis } from "@/services/module-kpis/module-kpis.service";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { OrderDetailPanel } from "@/app/(app)/[companyId]/sales/orders/order-detail-panel";
import {
  fmtOrderCurrency,
  fmtOrderDate,
  OrderFilterToolbar,
  OrderListTabs,
  OrderStatusPill,
} from "@/app/(app)/[companyId]/sales/orders/order-toolbar";

interface OrdersClientProps {
  companyId: string;
  orders: OrderWithCustomer[];
  totalOrders: number;
  userRole: string;
  kpis: OrderKpis;
}

export function OrdersClient({
  companyId,
  orders,
  totalOrders,
  userRole,
}: OrdersClientProps) {
  const canCreate = canX(userRole, { id: companyId }, "order:create");
  const [selected, setSelected] = React.useState<OrderWithCustomer | null>(
    orders[0] || null,
  );
  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const filtered = orders.filter((o) => {
    const matches =
      !search ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    return activeTab === "all" || o.status === activeTab;
  });

  const confirmedCount = orders.filter((o) => o.status === "confirmed").length;
  const draftCount = orders.filter((o) => o.status === "draft").length;

  return (
    <SplitPanelShell
      title="Sales Orders"
      subtitle={`${totalOrders} total · manage and track customer orders`}
      headerAction={
        canCreate && (
          <Link
            href={`/${companyId}/sales/orders/new`}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Sales Order</span>
          </Link>
        )
      }
      filterToolbar={
        <OrderFilterToolbar search={search} onSearchChange={setSearch} />
      }
      listTabs={
        <OrderListTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          confirmedCount={confirmedCount}
          draftCount={draftCount}
        />
      }
      listTitle="Orders Stream"
      listChildren={
        filtered.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No orders found" />
        ) : (
          filtered.map((order) => (
            <ListRow
              key={order.id}
              id={order.id}
              primary={order.orderNumber}
              secondary={order.customerName}
              meta={fmtOrderDate(order.orderDate)}
              amount={fmtOrderCurrency(order.total ?? 0)}
              selected={selected?.id === order.id}
              onClick={() => setSelected(order)}
              badge={<OrderStatusPill status={order.status} />}
            />
          ))
        )
      }
      detailChildren={<OrderDetailPanel order={selected} companyId={companyId} />}
    />
  );
}
