import { getPrimaryCtaHref } from "../../lib/landing-nav";
import { AnimateOnEnter } from "../animate-on-enter";
import { CtaLink } from "../cta-link";

interface ClosingCtaSectionProps {
  isLoggedIn: boolean;
  activeOrganizationId?: string | null;
}

/** Band 7: Full-width high-contrast conversion section above the footer. */
export function ClosingCtaSection({
  isLoggedIn,
  activeOrganizationId,
}: ClosingCtaSectionProps) {
  const ctaHref = getPrimaryCtaHref(isLoggedIn, activeOrganizationId);

  return (
    <section className="relative w-full overflow-hidden border-b border-border bg-neutral-900 text-neutral-50 dark:bg-surface-solid">
      <div aria-hidden="true" className="landing-specular-line w-full" />
      <div
        aria-hidden="true"
        className="landing-grid-bg pointer-events-none absolute inset-0 opacity-30"
      />
      <div
        aria-hidden="true"
        className="landing-glow pointer-events-none absolute left-1/2 top-0 h-80 w-[44rem] -translate-x-1/2 -translate-y-1/2"
      />

      <AnimateOnEnter className="relative z-10 grid w-full items-end gap-10 px-5 py-20 sm:px-10 lg:grid-cols-12 lg:px-14 lg:py-24">
        <div className="space-y-4 lg:col-span-8">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
            Ready in under 8 minutes
          </span>
          <h2 className="font-serif text-4xl leading-[1.0] tracking-tight text-white sm:text-6xl text-balance">
            Your business is already generating the numbers.
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-neutral-300 sm:text-lg">
            Let Quantix CD turn everyday sales into statements you can trust.
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
          <CtaLink href={ctaHref} size="lg" withArrow>
            {isLoggedIn ? "Go to app" : "Start for free"}
          </CtaLink>
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-neutral-400">
            $29 / mo flat · no credit card
          </span>
        </div>
      </AnimateOnEnter>
    </section>
  );
}
