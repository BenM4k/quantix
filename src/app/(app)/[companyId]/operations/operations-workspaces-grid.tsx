import Link from "next/link";
import { ArrowRight, Layers, Package, TrendingUp, Warehouse } from "lucide-react";

export function OperationsWorkspacesGrid({ companyId }: { companyId: string }) {
  const cards = [
    {
      title: "Product Master Catalog",
      description:
        "Configure SKUs, units of measure, sell/cost pricing, and low-stock alert thresholds.",
      href: `/${companyId}/operations/products`,
      linkLabel: "Open",
      icon: Package,
      badgeCls:
        "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    {
      title: "Stock Activity Ledger",
      description:
        "Immutable audit trail of inventory adjustments, receipts, sales issues, and cost layers.",
      href: `/${companyId}/operations/stock-ledger`,
      linkLabel: "Open",
      icon: Layers,
      badgeCls:
        "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      title: "Warehouse Facilities",
      description:
        "Manage warehouse locations, address records, and primary fulfillment defaults.",
      href: `/${companyId}/settings/warehouse`,
      linkLabel: "Open",
      icon: Warehouse,
      badgeCls:
        "border-slate-500/20 bg-slate-500/10 text-slate-600 dark:text-slate-400",
    },
    {
      title: "Inventory Analytics Hub",
      description:
        "Access stock valuation, inventory turnover, and cost analysis in the Reports module.",
      href: `/${companyId}/reports`,
      linkLabel: "View Reports",
      icon: TrendingUp,
      badgeCls:
        "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400",
    },
  ];

  return (
    <div className="space-y-4 lg:col-span-2">
      <h2 className="text-base font-bold text-foreground">Operational Workspaces</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {cards.map(({ title, description, href, linkLabel, icon: Icon, badgeCls }) => (
          <div
            key={title}
            className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 transition-all hover:border-indigo-500/40 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${badgeCls}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <Link
                href={href}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                {linkLabel} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

