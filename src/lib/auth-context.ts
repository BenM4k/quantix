import "server-only";

import { notFound, redirect } from "next/navigation";
import {
  getDefaultOrganizationIdForUser,
  getUserMembershipForOrganization,
  setSessionActiveOrganization,
} from "@/dal/auth/queries";
import { getSession } from "@/services/better-auth/session";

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
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  if (expectedCompanyId) {
    const membership = await getUserMembershipForOrganization(
      session.user.id,
      expectedCompanyId,
    );
    if (!membership) {
      notFound();
    }
    if (session.session.activeOrganizationId !== expectedCompanyId) {
      await setSessionActiveOrganization(session.session.id, expectedCompanyId);
    }

    return {
      user: session.user,
      company: membership.organization,
      role: membership.role,
    };
  }

  const activeOrgId =
    session.session.activeOrganizationId ??
    (await getDefaultOrganizationIdForUser(session.user.id));

  if (!activeOrgId) {
    redirect("/onboarding");
  }

  let membership = await getUserMembershipForOrganization(
    session.user.id,
    activeOrgId,
  );

  if (!membership) {
    const fallbackOrgId = await getDefaultOrganizationIdForUser(session.user.id);
    if (!fallbackOrgId) {
      await setSessionActiveOrganization(session.session.id, null);
      redirect("/onboarding");
    }
    membership = await getUserMembershipForOrganization(
      session.user.id,
      fallbackOrgId,
    );
    if (!membership) {
      redirect("/onboarding");
    }
  }

  if (session.session.activeOrganizationId !== membership.organizationId) {
    await setSessionActiveOrganization(
      session.session.id,
      membership.organizationId,
    );
  }

  return {
    user: session.user,
    company: membership.organization,
    role: membership.role,
  };
}
