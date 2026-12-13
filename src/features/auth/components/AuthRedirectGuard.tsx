import { redirect } from "next/navigation";
import { getSession } from "@/services/better-auth/session";

export async function AuthRedirectGuard({
  searchParams,
}: {
  searchParams: Promise<{ callback?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);

  if (session) {
    if (params.callback && params.callback.startsWith("/") && !params.callback.startsWith("//")) {
      redirect(params.callback);
    }
    if (!session.session.activeOrganizationId) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }

  return null;
}
