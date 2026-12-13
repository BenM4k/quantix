import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/services/better-auth/auth";

export type AuthContext = {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
  };
  company: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
  };
  role: string;
};

/**
 * Resolves session, verifies active organization membership, and returns user, company, and role.
 * When `expectedCompanyId` is provided (e.g. from `[companyId]` route params), verifies the user
 * actually belongs to that organization (returning 404 via `notFound()` if not).
 * Redirects to /sign-in or /onboarding if unauthenticated or without an organization.
 */
export async function getAuthContext(expectedCompanyId?: string): Promise<AuthContext> {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });

  if (!session) {
    redirect("/sign-in");
  }

  let activeOrgId = session.session.activeOrganizationId;

  if (expectedCompanyId) {
    if (expectedCompanyId !== activeOrgId) {
      const userOrgs = await auth.api.listOrganizations({ headers: reqHeaders });
      const matchingOrg = userOrgs?.find((org) => org.id === expectedCompanyId);
      if (!matchingOrg) {
        notFound();
      }
      try {
        await auth.api.setActiveOrganization({
          headers: reqHeaders,
          body: { organizationId: matchingOrg.id },
        });
      } catch {
        // Session cookie may be read-only in RSC; activeOrgId override below still scopes this request
      }
      activeOrgId = matchingOrg.id;
    }
  } else if (!activeOrgId) {
    try {
      const userOrgs = await auth.api.listOrganizations({ headers: reqHeaders });
      if (userOrgs && userOrgs.length > 0) {
        const firstOrg = userOrgs[0];
        await auth.api.setActiveOrganization({
          headers: reqHeaders,
          body: { organizationId: firstOrg.id },
        });
        activeOrgId = firstOrg.id;
      }
    } catch {
      // Ignore fallback failure
    }
  }

  if (!activeOrgId) {
    redirect("/onboarding");
  }

  const activeOrg = await auth.api.getFullOrganization({
    headers: reqHeaders,
    query: { organizationId: activeOrgId },
  });

  const activeMember = await auth.api.getActiveMember({
    headers: reqHeaders,
  });

  if (!activeOrg || !activeMember || (expectedCompanyId && activeOrg.id !== expectedCompanyId)) {
    if (expectedCompanyId) {
      notFound();
    }
    redirect("/onboarding");
  }

  return {
    user: session.user,
    company: {
      id: activeOrg.id,
      name: activeOrg.name,
      slug: activeOrg.slug,
      logo: activeOrg.logo,
    },
    role: activeMember.role,
  };
}
