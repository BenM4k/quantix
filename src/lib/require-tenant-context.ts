import "server-only";

import {
  getDefaultOrganizationIdForUser,
  getUserMembershipForOrganization,
  setSessionActiveOrganization,
} from "@/dal/auth/queries";
import { requireSession } from "@/services/better-auth/session";
import { Err, Ok, type Result } from "@/lib/server-utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * The resolved tenant context every server action operates on.
 * Always comes from the server-side session — never from client input.
 */
export type TenantContext = {
  userId: string;
  organizationId: string;
  /** The user's role inside this organization, as set by Better Auth. */
  role: string;
};

export type TenantContextError =
  | { code: "UNAUTHORIZED"; message: string }
  | { code: "NO_ACTIVE_ORGANIZATION"; message: string }
  | { code: "NOT_A_MEMBER"; message: string };

// ---------------------------------------------------------------------------
// Gate
// ---------------------------------------------------------------------------

/**
 * The single entry point for all tenant-scoped server actions.
 *
 * Validates:
 *  1. User is authenticated (has a valid session).
 *  2. User has an active organization (or falls back to their first membership).
 *  3. User is an active member of that organization (fetches their role).
 */
export async function requireTenantContext(): Promise<
  Result<TenantContext, TenantContextError>
> {
  const sessionResult = await requireSession();

  if (!sessionResult.ok) {
    return sessionResult;
  }

  const { user, session } = sessionResult.value;
  let organizationId = session.activeOrganizationId ?? null;
  let membership = organizationId
    ? await getUserMembershipForOrganization(user.id, organizationId)
    : null;

  if (!organizationId || !membership) {
    const fallbackOrgId = await getDefaultOrganizationIdForUser(user.id);
    if (fallbackOrgId) {
      const fallbackMembership = await getUserMembershipForOrganization(
        user.id,
        fallbackOrgId,
      );
      if (fallbackMembership) {
        await setSessionActiveOrganization(session.id, fallbackOrgId);
        organizationId = fallbackOrgId;
        membership = fallbackMembership;
      }
    }
  }

  if (!membership) {
    if (session.activeOrganizationId) {
      await setSessionActiveOrganization(session.id, null);
    }
    return Err({
      code: "NO_ACTIVE_ORGANIZATION",
      message: "No active organization selected",
    });
  }

  return Ok({
    userId: user.id,
    organizationId: membership.organizationId,
    role: membership.role,
  });
}
