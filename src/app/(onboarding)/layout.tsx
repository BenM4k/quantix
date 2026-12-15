import { Suspense } from "react";
import Link from "next/link";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ScopedIntlProvider } from "@/components/providers/ScopedIntlProvider";
import { OnboardingFormSkeleton } from "@/features/onboarding/components/OnboardingFormSkeleton";
import { getCurrentYear } from "@/lib/static-year";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const year = await getCurrentYear();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="w-full border-b border-border/50 bg-background/60 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-foreground hover:opacity-90 transition-opacity"
          >
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground glow-sm">
              Q
            </div>
            <span className="text-base font-extrabold tracking-tight">
              Quantix CD
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<OnboardingFormSkeleton />}>
          <ScopedIntlProvider namespaces={["common", "onboarding"]}>
            {children}
          </ScopedIntlProvider>
        </Suspense>
      </main>

      <footer className="py-5 text-center text-xs text-muted-foreground">
        &copy; {year} Quantix CD. Sales in. Statements out.
      </footer>
    </div>
  );
}
