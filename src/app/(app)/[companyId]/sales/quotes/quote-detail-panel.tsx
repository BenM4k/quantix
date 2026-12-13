"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import type { QuoteWithCustomer } from "@/dal/quote/queries";
import { EmptyState } from "@/components/layout/split-panel-shell";
import {
  fmtQuoteCurrency,
  fmtQuoteDate,
  QuoteStatusPill,
} from "@/app/(app)/[companyId]/sales/quotes/quote-toolbar";

export function QuoteDetailPanel({
  quote,
  companyId,
}: {
  quote: QuoteWithCustomer | null;
  companyId: string;
}) {
  if (!quote) {
    return (
      <EmptyState
        icon={FileText}
        title="Select a quote"
        description="Click any quote on the left to inspect detailed estimate terms."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 border-b border-primary/25 pb-4 md:grid-cols-3">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Quote Ref
            </span>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-black text-foreground">{quote.quoteNumber}</h2>
              <QuoteStatusPill status={quote.status} />
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Customer Account
            </span>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-primary/30 bg-primary/20 text-xs font-bold text-foreground">
                {quote.customerName ? quote.customerName[0] : "C"}
              </div>
              <span className="truncate text-sm font-bold text-foreground">
                {quote.customerName}
              </span>
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Issue Date
            </span>
            <p className="mt-1 text-sm font-bold text-foreground">
              {fmtQuoteDate(quote.quoteDate)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Expiration Terms
            </span>
            <p className="mt-1 text-sm font-bold text-foreground">
              Valid for 30 days from issuance
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Quoted Valuation
            </span>
            <p className="mt-1 font-mono text-lg font-black text-foreground">
              {fmtQuoteCurrency(quote.total ?? 0)}
            </p>
          </div>
        </div>

        {quote.notes && (
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Estimation Notes
            </span>
            <p className="text-xs leading-relaxed text-foreground/90">{quote.notes}</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-primary/25 pt-5">
        <span className="text-xs font-medium text-foreground/70">
          Quantix Proposal Record
        </span>
        <Link
          href={`/${companyId}/sales/quotes/${quote.id}`}
          className="flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Edit Quote</span>
        </Link>
      </div>
    </div>
  );
}

