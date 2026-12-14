import React, { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getUserOrganizations } from "@/dal/auth/queries";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShellProvider } from "@/components/navigation/app-shell-context";
import { AppSidebar } from "@/components/navigation/app-sidebar";
import { TopNav } from "@/components/navigation/top-nav";
import { ScopedIntlProvider } from "@/components/providers/ScopedIntlProvider";
import { Skeleton } from "@/components/ui/skeleton";

export type UserOrganization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
};

async function AsyncTopNav() {
  const { user, company, role } = await getAuthContext();
  const organizations = await getUserOrganizations(user.id);

  return (
    <TopNav
      company={company}
      user={user}
      role={role}
      organizations={organizations}
    />
  );
}

function TopNavSkeleton() {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border/60 bg-background/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 animate-pulse">
        <Skeleton className="h-9 w-40 rounded-xl" />
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
    </header>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider>
      <AppShellProvider>
        <div className="flex min-h-screen w-full bg-background antialiased selection:bg-indigo-500/20">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Suspense fallback={<TopNavSkeleton />}>
              <AsyncTopNav />
            </Suspense>
            <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-7xl">
                <ScopedIntlProvider>{children}</ScopedIntlProvider>
              </div>
            </main>
          </div>
        </div>
      </AppShellProvider>
    </TooltipProvider>
  );
}
