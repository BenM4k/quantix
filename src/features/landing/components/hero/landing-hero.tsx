import { getPrimaryCtaHref } from "../../lib/landing-nav";
import { HeroLedgerTape } from "./hero-ledger-tape";
import { HeroStatement } from "./hero-statement";

interface LandingHeroProps {
  isLoggedIn: boolean;
  activeOrganizationId?: string | null;
}

/** Band 1: Statement-driven architectural hero + hairline live financial tape. */
export function LandingHero({ isLoggedIn, activeOrganizationId }: LandingHeroProps) {
  const ctaHref = getPrimaryCtaHref(isLoggedIn, activeOrganizationId);

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="landing-grid-bg pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden="true"
        className="landing-glow pointer-events-none absolute left-1/2 top-0 -z-10 h-[440px] w-[860px] -translate-x-1/2 -translate-y-1/3"
      />
      <HeroStatement ctaHref={ctaHref} />
      <HeroLedgerTape />
    </section>
  );
}
