import {
  BarChart3,
  BookOpen,
  Home,
  Layers,
  Sliders,
  Truck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

export interface OrganizationItem {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
}

export interface TopNavProps {
  company: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
  };
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
  };
  role?: string;
  organizations: OrganizationItem[];
}

export interface NavCategory {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  isActive: boolean;
}

export function getNavCategories(
  companyId: string,
  pathname: string,
): NavCategory[] {
  const base = `/${companyId}`;
  return [
    {
      id: "overview",
      label: "Overview",
      href: base,
      icon: Home,
      isActive: pathname === base || pathname === `${base}/overview`,
    },
    {
      id: "operations",
      label: "Operations",
      href: `${base}/operations`,
      icon: Layers,
      isActive:
        pathname.startsWith(`${base}/operations`) ||
        pathname.startsWith(`${base}/inventory`),
    },
    {
      id: "sales",
      label: "Sales",
      href: `${base}/sales`,
      icon: UserCheck,
      isActive: pathname.startsWith(`${base}/sales`),
    },
    {
      id: "purchasing",
      label: "Purchasing",
      href: `${base}/purchasing`,
      icon: Truck,
      isActive: pathname.startsWith(`${base}/purchasing`),
    },
    {
      id: "accounting",
      label: "Accounting",
      href: `${base}/accounting`,
      icon: BookOpen,
      isActive: pathname.startsWith(`${base}/accounting`),
    },
    {
      id: "reports",
      label: "Reports",
      href: `${base}/reports`,
      icon: BarChart3,
      isActive:
        pathname.startsWith(`${base}/reports`) ||
        pathname.includes("/reports/"),
    },
    {
      id: "settings",
      label: "Settings",
      href: `${base}/settings`,
      icon: Sliders,
      isActive: pathname.startsWith(`${base}/settings`),
    },
  ];
}
