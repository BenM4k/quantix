import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Clock, FileText, Plus, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "Purchasing & AP Overview | Quantix",
  description: "Vendors, purchase orders, goods receipts, and accounts payable management.",
};

export default async function PurchasingOverviewPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;

  const cards = [
    {
      title: "Vendors & Suppliers",
      description: "Maintain supplier master records, tax identifiers, and default AP payment terms.",
      href: `/${companyId}/purchasing/vendors`,
      icon: Truck,
      accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    },
    {
      title: "Purchase Orders & GRN",
      description: "Issue POs to suppliers and record partial or full goods receipts into inventory (GRNI).",
      href: `/${companyId}/purchasing/purchase-orders`,
      icon: ClipboardList,
      accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    },
    {
      title: "Vendor Bills & Payments",
      description: "Post 3-way matched PO bills or direct expense/stock bills, void entries, and settle AP.",
      href: `/${companyId}/purchasing/bills`,
      icon: FileText,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    {
      title: "AP Aging Report",
      description: "Review unpaid vendor obligations across 0-30, 31-60, 61-90, and 90+ day aging brackets.",
      href: `/${companyId}/reports/ap-aging`,
      icon: Clock,
      accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Purchasing &amp; Accounts Payable
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track suppliers, purchase orders, goods receipts, 3-way matched vendor bills, and AP settlements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${companyId}/purchasing/purchase-orders`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Purchase Orders</span>
          </Link>
          <Link
            href={`/${companyId}/purchasing/bills`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vendor Bills</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-border/80 bg-card p-5 space-y-3 hover:border-indigo-500/40 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center border ${card.accent}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <Link
                  href={card.href}
                  className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <h3 className="font-bold text-foreground text-sm">{card.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{card.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
