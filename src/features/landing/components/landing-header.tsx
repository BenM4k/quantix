import { SiteHeader } from "./header/site-header";

interface LandingHeaderProps {
  isLoggedIn: boolean;
  activeOrganizationId?: string | null;
}

export function LandingHeader({
  isLoggedIn,
  activeOrganizationId,
}: LandingHeaderProps) {
  return (
    <SiteHeader
      isLoggedIn={isLoggedIn}
      activeOrganizationId={activeOrganizationId}
    />
  );
}
