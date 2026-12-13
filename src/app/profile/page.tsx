import React, { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/services/better-auth/auth";
import { ProfileClient } from "./profile-client";
import { Skeleton } from "@/components/ui/skeleton";

export type UserOrganization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
};

async function AsyncProfileContent() {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });

  if (!session) {
    redirect("/sign-in");
  }

  const activeOrgId = session.session.activeOrganizationId;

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
    // Ignore list error
  }

  return (
    <ProfileClient
      user={session.user}
      activeOrgId={activeOrgId}
      organizations={organizations}
    />
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-8 max-w-4xl mx-auto py-8 px-4 animate-pulse">
      <Skeleton className="h-10 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <AsyncProfileContent />
    </Suspense>
  );
}
