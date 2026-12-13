import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { QuantixLogo } from "@/features/landing/components/quantix-logo";
import { getCurrentYear } from "@/lib/static-year";

export const metadata: Metadata = {
  title: "Terms of Service — Quantix CD",
  description:
    "Subscription, data ownership, and workspace terms for Quantix CD.",
};

const TERMS_SECTIONS = [
  {
    index: "01",
    title: "Scope of service",
    body: "Quantix CD provides multi-tenant quoting, invoicing, inventory tracking, and automated double-entry accounting tools for businesses and authorized advisors.",
  },
  {
    index: "02",
    title: "Subscriptions & cancellation",
    body: "The Starter plan is billed at $29 per month per organization with up to 2 users included. You may cancel at any time with no long-term lock-in.",
  },
  {
    index: "03",
    title: "Customer data ownership",
    body: "You retain full ownership of all invoices, product catalogs, customer records, and financial statements entered into or exported from your workspace.",
  },
  {
    index: "04",
    title: "Multi-entity & advisor access",
    body: "Organization owners are responsible for managing role assignments across admins, accountants, and staff within each company workspace.",
  },
];

export default async function TermsPage() {
  const year = await getCurrentYear();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-8">
          <QuantixLogo iconSize="sm" />
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Legal
        </span>
        <h1 className="mt-4 font-serif text-4xl tracking-tight text-foreground sm:text-6xl">
          Terms of Service
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Clear terms governing your Quantix CD workspace, subscription, and data
          ownership.
        </p>

        <div className="mt-14 divide-y divide-border border-y border-border">
          {TERMS_SECTIONS.map((section) => (
            <section
              key={section.index}
              className="grid gap-4 py-8 sm:grid-cols-12 sm:gap-8"
            >
              <div className="sm:col-span-4">
                <span className="font-mono text-xs text-primary">
                  {section.index}
                </span>
                <h2 className="mt-1 text-base font-semibold text-foreground">
                  {section.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-8">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>&copy; {year} Quantix CD</span>
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            Privacy &amp; Security
          </Link>
        </footer>
      </main>
    </div>
  );
}
