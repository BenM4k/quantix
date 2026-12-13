"use client";

import * as React from "react";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { canX } from "@/lib/permissions";
import type { QuoteWithCustomer } from "@/dal/quote/queries";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { QuoteDetailPanel } from "@/app/(app)/[companyId]/sales/quotes/quote-detail-panel";
import {
  fmtQuoteCurrency,
  fmtQuoteDate,
  QuoteFilterToolbar,
  QuoteListTabs,
  QuoteStatusPill,
} from "@/app/(app)/[companyId]/sales/quotes/quote-toolbar";

interface QuotesClientProps {
  companyId: string;
  quotes: QuoteWithCustomer[];
  totalQuotes: number;
  userRole: string;
}

export function QuotesClient({
  companyId,
  quotes,
  totalQuotes,
  userRole,
}: QuotesClientProps) {
  const canCreate = canX(userRole, { id: companyId }, "quote:create");
  const [selected, setSelected] = React.useState<QuoteWithCustomer | null>(
    quotes[0] || null,
  );
  const [search, setSearch] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<string>("all");

  const filtered = quotes.filter((q) => {
    const matches =
      !search ||
      q.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
      q.customerName.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    return activeTab === "all" || q.status === activeTab;
  });

  const draftCount = quotes.filter((q) => q.status === "draft").length;
  const sentCount = quotes.filter((q) => q.status === "sent").length;

  return (
    <SplitPanelShell
      title="Sales Quotes"
      subtitle={`${totalQuotes} total · manage customer quotations and estimations`}
      headerAction={
        canCreate && (
          <Link
            href={`/${companyId}/sales/quotes/new`}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Quote</span>
          </Link>
        )
      }
      filterToolbar={
        <QuoteFilterToolbar search={search} onSearchChange={setSearch} />
      }
      listTabs={
        <QuoteListTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          draftCount={draftCount}
          sentCount={sentCount}
        />
      }
      listTitle="Quotes Stream"
      listChildren={
        filtered.length === 0 ? (
          <EmptyState icon={FileText} title="No quotes found" />
        ) : (
          filtered.map((quote) => (
            <ListRow
              key={quote.id}
              id={quote.id}
              primary={quote.quoteNumber}
              secondary={quote.customerName}
              meta={fmtQuoteDate(quote.quoteDate)}
              amount={fmtQuoteCurrency(quote.total ?? 0)}
              selected={selected?.id === quote.id}
              onClick={() => setSelected(quote)}
              badge={<QuoteStatusPill status={quote.status} />}
            />
          ))
        )
      }
      detailChildren={<QuoteDetailPanel quote={selected} companyId={companyId} />}
    />
  );
}
