import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, FileText, Scale } from "lucide-react";

export function AccountingWorkspacesGrid({ companyId }: { companyId: string }) {
  const cards = [
    {
      title: "Chart of Accounts",
      description:
        "Assets, liabilities, equity, revenues, and expenses with debit/credit balance enforcement.",
      href: `/${companyId}/accounting/chart-of-accounts`,
      linkLabel: "Open",
      icon: BookOpen,
      badgeCls:
        "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    {
      title: "Journal Entries",
      description:
        "Automated invoice/payment postings and manual adjustments with strict balanced validation.",
      href: `/${companyId}/accounting/journal-entries`,
      linkLabel: "Open",
      icon: FileText,
      badgeCls:
        "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Fiscal Periods & Closing",
      description:
        "Open, lock, and close monthly/annual periods to prevent unauthorized backdated postings.",
      href: `/${companyId}/accounting/periods`,
      linkLabel: "Open",
      icon: Calendar,
      badgeCls:
        "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      title: "Financial Statements Hub",
      description:
        "Generate P&L statements, balance sheets, and tax reports in the dedicated Reports module.",
      href: `/${companyId}/reports`,
      linkLabel: "View Reports",
      icon: Scale,
      badgeCls:
        "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
  ];

  return (
    <div className="space-y-4 lg:col-span-2">
      <h2 className="text-base font-bold text-foreground">Financial Workspaces</h2>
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
