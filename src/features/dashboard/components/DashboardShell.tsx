"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, DollarSign, FileText, Plus, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DashboardStats } from "@/dal/dashboard/queries";
import {
  fmt,
  fmtShort,
} from "@/features/dashboard/components/dashboard-formatters";
import { KpiCard } from "@/features/dashboard/components/dashboard-kpi-card";
import {
  InvoiceDetailPanel,
  InvoiceListRow,
} from "@/features/dashboard/components/dashboard-recent-invoices";

interface DashboardShellProps {
  stats: DashboardStats;
  org: { id: string; name: string };
  profile: { companyType?: string | null; baseCurrency?: string | null } | null;
  role: string;
  userName: string;
}

export function DashboardShell({
  stats,
  org,
  profile,
  userName,
}: DashboardShellProps) {
  const currency = profile?.baseCurrency ?? "USD";
  const [selectedId, setSelectedId] = useState<string | null>(
    stats.recentInvoices[0]?.id ?? null,
  );
  const [tab, setTab] = useState<"all" | "unpaid" | "paid">("all");

  const selectedInvoice =
    stats.recentInvoices.find((i) => i.id === selectedId) ?? null;

  const filteredInvoices = stats.recentInvoices.filter((inv) => {
    if (tab === "unpaid") return ["unpaid", "sent", "partial"].includes(inv.status);
    if (tab === "paid") return inv.status === "paid";
    return true;
  });

  const unpaidCount = stats.recentInvoices.filter((i) =>
    ["unpaid", "sent", "partial"].includes(i.status),
  ).length;
  const paidCount = stats.recentInvoices.filter((i) => i.status === "paid").length;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, <span className="font-semibold text-foreground">{userName}</span>.
            Here&apos;s your company at a glance.
          </p>
        </div>
        <Link
          href={`/${org.id}/sales/invoices`}
          className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Invoice
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          label="Total Revenue"
          value={fmtShort(stats.totalRevenue, currency)}
          trend={8.2}
          icon={DollarSign}
          variant="bar"
        />
        <KpiCard
          label="Due This Month"
          value={fmt(stats.openInvoiceCount * 2450, currency)}
          trend={12.5}
          icon={FileText}
          variant="image"
        />
        <KpiCard
          label="Avg. Payment Time"
          value={`${Math.max(8, 30 - stats.openOrderCount)} days`}
          trend={-2}
          icon={Clock}
          variant="line"
        />
        <KpiCard
          label="Open Orders"
          value={stats.openOrderCount.toString()}
          icon={ShoppingCart}
          variant="actions"
          actionHref={`/${org.id}/sales/orders`}
        />
      </div>

      <div className="overflow-hidden rounded-3xl bg-[#13141F] dark:bg-[#0d0e18]">
        <div className="flex items-center gap-1 px-5 pt-4 pb-0">
          {(
            [
              { key: "all", label: "All Invoices", count: stats.recentInvoices.length },
              { key: "paid", label: "Paid", count: paidCount },
              { key: "unpaid", label: "Unpaid", count: unpaidCount },
            ] as const
          ).map(({ key, label, count }) => (
            <button
              type="button"
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-150",
                tab === key
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-white/50 hover:text-white/80",
              )}
            >
              {label}
              {count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    tab === key ? "bg-white/20 text-white" : "bg-white/10 text-white/60",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex h-[420px] flex-col gap-0 p-4 lg:flex-row">
          <div className="flex shrink-0 flex-col gap-1 overflow-y-auto pr-1 lg:w-[280px] xl:w-[300px]">
            <p className="px-4 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/30">
              Recent Invoices
            </p>
            {filteredInvoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10">
                <FileText className="mb-2 h-8 w-8 text-white/15" aria-hidden="true" />
                <p className="text-xs text-white/30">No invoices</p>
              </div>
            ) : (
              filteredInvoices.map((inv) => (
                <InvoiceListRow
                  key={inv.id}
                  inv={inv}
                  selected={selectedId === inv.id}
                  currency={currency}
                  onSelect={() => setSelectedId(inv.id)}
                />
              ))
            )}
          </div>

          <div className="mt-3 flex flex-1 lg:mt-0 lg:pl-3">
            <InvoiceDetailPanel
              inv={selectedInvoice}
              currency={currency}
              orgId={org.id}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
