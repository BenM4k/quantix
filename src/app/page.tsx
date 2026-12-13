import { Suspense } from "react";
import type { Metadata } from "next";
import { LandingHeader } from "@/features/landing/components/landing-header";
import { AuthLandingHeader } from "@/features/landing/components/landing-auth-slots";
import { LandingHero } from "@/features/landing/components/hero/landing-hero";
import { LoopSection } from "@/features/landing/components/loop/loop-section";
import { CapabilitiesSection } from "@/features/landing/components/capabilities/capabilities-section";
import { PricingSection } from "@/features/landing/components/pricing/pricing-section";
import { ClosingCtaSection } from "@/features/landing/components/cta/closing-cta-section";
import { LandingFooter } from "@/features/landing/components/landing-footer";

export const metadata: Metadata = {
  title: "Quantix CD — Sales in. Statements out.",
  description:
    "Quantix CD turns your everyday sales activity into trustworthy financial statements — automatically. No accounting knowledge required.",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20 selection:text-foreground">
      <Suspense fallback={<LandingHeader isLoggedIn={false} />}>
        <AuthLandingHeader />
      </Suspense>
      <main className="flex-1">
        <LandingHero isLoggedIn={false} />
        <LoopSection />
        <CapabilitiesSection />
        <PricingSection isLoggedIn={false} />
        <ClosingCtaSection isLoggedIn={false} />
      </main>
      <LandingFooter />
    </div>
  );
}
