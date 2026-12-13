"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPrimaryCtaHref } from "../../lib/landing-nav";
import { AnimateOnEnter } from "../animate-on-enter";
import { CountUpNumber } from "../count-up-number";
import { CtaLink } from "../cta-link";

interface PricingSectionProps {
  isLoggedIn: boolean;
  activeOrganizationId?: string | null;
}

const PLAN_SPECS = [
  "All ERP modules",
  "1 company",
  "Up to 2 users",
  "Accountant access",
  "CSV import",
];

const PRODUCT_FAQS = [
  {
    question: "Do I need an accountant to use Quantix CD?",
    answer:
      "No. Everyday quotes, invoices, payments, and stock movements automatically generate balanced double-entry journal entries and financial statements.",
  },
  {
    question: "Can I invite my accountant or team?",
    answer:
      "Yes. Assign granular owner, admin, accountant, or staff permissions so each person sees exactly what they need.",
  },
  {
    question: "Can I run more than one company?",
    answer:
      "Yes. Quantix CD isolates each company's books, warehouses, and reports behind a single login with one-click switching.",
  },
];

/** Band 4: Asymmetric editorial pricing + silky CSS-grid FAQ accordion. */
export function PricingSection({
  isLoggedIn,
  activeOrganizationId,
}: PricingSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const ctaHref = getPrimaryCtaHref(isLoggedIn, activeOrganizationId);

  return (
    <section id="pricing" className="scroll-mt-16 border-b border-border">
      <div className="mx-auto grid max-w-[68rem] px-5 sm:px-10 lg:grid-cols-12">
        <AnimateOnEnter className="py-20 lg:col-span-7 lg:border-r lg:border-border lg:py-28 lg:pr-14">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
            03 / Pricing
          </span>
          <h2 className="mt-4 font-serif text-3xl leading-[1.06] tracking-tight text-foreground sm:text-5xl">
            One flat price. Everything included.
          </h2>

          <div className="mt-10 flex flex-wrap items-baseline gap-4 border-y border-border py-8">
            <span className="font-sans text-[clamp(4rem,8vw,6rem)] font-semibold leading-none tracking-[-0.04em] text-foreground tabular-nums">
              <CountUpNumber prefix="$" value={29} duration={0.9} />
            </span>
            <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
              / month · cancel anytime · no credit card
            </span>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {PLAN_SPECS.map((spec) => (
              <li key={spec} className="inline-flex items-center gap-2">
                <span className="size-1 rounded-full bg-primary" aria-hidden="true" />
                {spec}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <CtaLink href={ctaHref} size="lg" withArrow>
              {isLoggedIn ? "Go to app" : "Start for free"}
            </CtaLink>
            <a
              href="#contact"
              className="text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Need multiple companies? Contact us
            </a>
          </div>
        </AnimateOnEnter>

        <div className="flex flex-col justify-center border-t border-border py-16 lg:col-span-5 lg:border-t-0 lg:py-28 lg:pl-14">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Common questions
          </span>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {PRODUCT_FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `pricing-faq-${idx}`;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex((cur) => (cur === idx ? null : idx))}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{faq.question}</span>
                    <Plus
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                        isOpen && "rotate-45 text-primary",
                      )}
                    />
                  </button>
                  <div
                    id={panelId}
                    aria-hidden={!isOpen}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-5 text-sm leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
