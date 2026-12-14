import { redirect } from "next/navigation";
import {
  getDefaultOrganizationIdForUser,
  setSessionActiveOrganization,
} from "@/dal/auth/queries";
import { normalizeSafeCallback } from "@/features/auth/utils/safe-callback";
import { getSession } from "@/services/better-auth/session";

export async function AuthRedirectGuard({
  searchParams,
}: {
  searchParams: Promise<{ callback?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);

  if (session) {
    const safeCallback = normalizeSafeCallback(params.callback);
    if (safeCallback) {
      redirect(safeCallback);
    }

    let orgId = session.session.activeOrganizationId;
    if (!orgId) {
      orgId = await getDefaultOrganizationIdForUser(session.user.id);
      if (orgId) {
        await setSessionActiveOrganization(session.session.id, orgId);
      }
    }

    if (!orgId) {
      redirect("/onboarding");
    }

    redirect("/app/dashboard");
  }

  return null;
}
