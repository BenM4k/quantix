import React, { Suspense } from "react";
import { headers } from "next/headers";
import { getAuthContext } from "@/lib/auth-context";
import { auth } from "@/services/better-auth/auth";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopNav } from "@/components/navigation/top-nav";
import { ScopedIntlProvider } from "@/components/providers/ScopedIntlProvider";
import { Skeleton } from "@/components/ui/skeleton";

export type UserOrganization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
};

async function AsyncTopNav({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const [{ companyId }, reqHeaders] = await Promise.all([params, headers()]);
  const { user, company, role } = await getAuthContext(companyId);

  let organizations: UserOrganization[] = [];
  try {
    const list = await auth.api.listOrganizations({ headers: reqHeaders });
    if (list) {
      organizations = list.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo ?? null,
      }));
    }
  } catch {
    // Ignore error fallback
  }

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
    <header className="sticky top-0 z-40 h-14 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 animate-pulse">
        <Skeleton className="h-7 w-40 rounded-lg" />
        <div className="hidden md:flex items-center gap-3">
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
        <Skeleton className="h-8 w-28 rounded-full" />
      </div>
    </header>
  );
}

export default function CompanyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ companyId: string }>;
}) {
  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col w-full bg-background antialiased selection:bg-indigo-500/20">
        <Suspense fallback={<TopNavSkeleton />}>
          <AsyncTopNav params={params} />
        </Suspense>
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <ScopedIntlProvider>{children}</ScopedIntlProvider>
        </main>
      </div>
    </TooltipProvider>
  );
}
