export interface LandingNavLink {
  index: string;
  href: string;
  label: string;
}

export const LANDING_NAV_LINKS: ReadonlyArray<LandingNavLink> = [
  { index: "01", href: "#loop", label: "Loop" },
  { index: "02", href: "#capabilities", label: "Capabilities" },
  { index: "03", href: "#pricing", label: "Pricing" },
];

/** Destination of the primary CTA depending on the visitor's session. */
export function getPrimaryCtaHref(
  isLoggedIn: boolean,
  activeOrganizationId?: string | null,
): string {
  if (!isLoggedIn) return "/sign-up";
  return activeOrganizationId
    ? `/${activeOrganizationId}/inventory/products`
    : "/profile";
}
