import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { QuantixLogo } from "@/features/landing/components/quantix-logo";
import { getCurrentYear } from "@/lib/static-year";

export const metadata: Metadata = {
  title: "Privacy & Security — Quantix CD",
  description:
    "How Quantix CD protects your accounting, inventory, and company data.",
};

const SECTIONS = [
  {
    index: "01",
    title: "Encryption in transit and at rest",
    body: "All traffic between your browser and Quantix CD is protected with TLS. Stored records, attachments, and database backups are encrypted at rest using AES-256.",
  },
  {
    index: "02",
    title: "Strict multi-tenant isolation",
    body: "Every company workspace is isolated at both the application boundary and PostgreSQL Row-Level Security policies, preventing cross-tenant access.",
  },
  {
    index: "03",
    title: "Automated backups & point-in-time recovery",
    body: "Continuous database backups and point-in-time recovery ensure financial ledgers, invoices, and stock movements can be restored reliably.",
  },
  {
    index: "04",
    title: "Role-based access control & audit trail",
    body: "Owner, admin, accountant, and staff roles enforce least-privilege permissions on sensitive actions, backed by immutable journal entries and audit logs.",
  },
  {
    index: "05",
    title: "Compliance & SOC 2 roadmap",
    body: "Quantix CD is engineered toward SOC 2 Type II readiness, with zero third-party ad tracking and strict minimization of operational telemetry.",
  },
];

export default async function PrivacyPage() {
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
          Legal &amp; Security
        </span>
        <h1 className="mt-4 font-serif text-4xl tracking-tight text-foreground sm:text-6xl">
          Privacy &amp; Security
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          How Quantix CD handles encryption, tenant isolation, backups, and access
          controls across your organization&apos;s financial data.
        </p>

        <div className="mt-14 divide-y divide-border border-y border-border">
          {SECTIONS.map((section) => (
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
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            Terms of Service
          </Link>
        </footer>
      </main>
    </div>
  );
}
