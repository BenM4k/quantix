import { getSession } from "@/services/better-auth/session";
import { LandingHeader } from "./landing-header";

export async function AuthLandingHeader() {
  const session = await getSession();
  return (
    <LandingHeader
      isLoggedIn={!!session}
      activeOrganizationId={session?.session?.activeOrganizationId}
    />
  );
}
