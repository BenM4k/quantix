import { Suspense } from "react";
import type { Metadata } from "next";
import { LandingHeader } from "@/features/landing/components/landing-header";
import { AuthLandingHeader } from "@/features/landing/components/landing-auth-slots";
import { LandingHero } from "@/features/landing/components/landing-hero";
import { LandingCoreLoop } from "@/features/landing/components/landing-core-loop";
import { LandingFeatureGrid } from "@/features/landing/components/landing-feature-grid";
import { LandingComparison } from "@/features/landing/components/landing-comparison";
import { LandingSecurity } from "@/features/landing/components/landing-security";
import { LandingPricing } from "@/features/landing/components/landing-pricing";
import { LandingFAQ } from "@/features/landing/components/landing-faq";
import { LandingCtaBanner } from "@/features/landing/components/landing-cta-banner";
import { LandingFooter } from "@/features/landing/components/landing-footer";

export const metadata: Metadata = {
  title: "Quantix CD — Sales in. Statements out.",
  description:
    "Quantix CD turns your everyday sales activity into trustworthy financial statements — automatically. No accounting knowledge required.",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col selection:bg-orange-500/20 selection:text-orange-900">
      <Suspense fallback={<LandingHeader isLoggedIn={false} />}>
        <AuthLandingHeader />
      </Suspense>
      <main className="flex-1">
        <LandingHero isLoggedIn={false} />
        <LandingCoreLoop />
        <LandingFeatureGrid />
        <LandingComparison />
        <LandingSecurity />
        <LandingPricing />
        <LandingFAQ />
        <LandingCtaBanner isLoggedIn={false} />
      </main>
      <LandingFooter />
    </div>
  );
}
