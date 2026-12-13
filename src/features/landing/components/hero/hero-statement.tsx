"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT_EXPO } from "../animate-on-enter";
import { CtaLink } from "../cta-link";
import { HeroLiveEngine } from "./hero-live-engine";

interface HeroStatementProps {
  ctaHref: string;
}

const HEADLINE_LINES = [
  { text: "Sales in.", accent: false },
  { text: "Statements ", accentWord: "out." },
];

/** Asymmetric 12-column editorial hero paired with the live double-entry ledger engine. */
export function HeroStatement({ ctaHref }: HeroStatementProps) {
  const reduced = useReducedMotion();

  return (
    <div className="mx-auto max-w-[92rem] px-5 sm:px-10 lg:px-14">
      <div className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">
        <div className="lg:col-span-6">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
          >
            <span className="landing-pulse-dot size-1.5 rounded-full bg-primary" />
            Quantix CD · Accounting &amp; Inventory ERP
          </motion.div>

          <h1 className="mt-6 font-serif text-[clamp(3.5rem,7vw,6.25rem)] leading-[0.95] tracking-[-0.025em] text-foreground">
            {HEADLINE_LINES.map((line, i) => (
              <span key={line.text} className="block overflow-hidden pb-[0.08em]">
                <motion.span
                  className="block"
                  initial={reduced ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: 0.75,
                    delay: 0.06 + i * 0.1,
                    ease: EASE_OUT_EXPO,
                  }}
                >
                  {line.text}
                  {line.accentWord ? (
                    <span className="italic text-primary">{line.accentWord}</span>
                  ) : null}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: EASE_OUT_EXPO }}
            className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg"
          >
            Every quote, invoice, payment, and stock movement posts straight into
            your general ledger — automatically.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.36, ease: EASE_OUT_EXPO }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <CtaLink href={ctaHref} size="lg" withArrow>
              Start for free
            </CtaLink>
            <CtaLink href="#loop" size="lg" variant="secondary">
              Explore the loop
            </CtaLink>
          </motion.div>
        </div>

        <div className="lg:col-span-6">
          <HeroLiveEngine />
        </div>
      </div>
    </div>
  );
}
