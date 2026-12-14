import {
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ClipboardList,
  Clock,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Home,
  Landmark,
  Layers,
  LayoutDashboard,
  Package,
  Scale,
  Sliders,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Warehouse,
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

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface SidebarNavGroup {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  defaultOpen?: boolean;
  items: SidebarNavItem[];
}

const BASE = "/app";

export const SIDEBAR_NAV_GROUPS: SidebarNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    href: BASE,
    icon: Home,
    defaultOpen: true,
    items: [
      { id: "overview", label: "Overview", href: BASE, icon: Home, exact: true },
      {
        id: "quick-dashboard",
        label: "Quick Dashboard",
        href: `${BASE}/dashboard`,
        icon: LayoutDashboard,
        exact: true,
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    href: `${BASE}/operations`,
    icon: Layers,
    defaultOpen: true,
    items: [
      {
        id: "operations-overview",
        label: "Overview",
        href: `${BASE}/operations`,
        icon: Layers,
        exact: true,
      },
      {
        id: "products",
        label: "Products",
        href: `${BASE}/operations/products`,
        icon: Package,
      },
      {
        id: "stock-ledger",
        label: "Stock Ledger",
        href: `${BASE}/operations/stock-ledger`,
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: "sales",
    label: "Sales",
    href: `${BASE}/sales`,
    icon: UserCheck,
    defaultOpen: true,
    items: [
      {
        id: "sales-overview",
        label: "Overview",
        href: `${BASE}/sales`,
        icon: UserCheck,
        exact: true,
      },
      {
        id: "invoices",
        label: "Invoices",
        href: `${BASE}/sales/invoices`,
        icon: FileText,
      },
      {
        id: "orders",
        label: "Sales Orders",
        href: `${BASE}/sales/orders`,
        icon: ClipboardList,
      },
      {
        id: "quotes",
        label: "Quotes",
        href: `${BASE}/sales/quotes`,
        icon: FilePlus2,
      },
      {
        id: "customers",
        label: "Customers",
        href: `${BASE}/sales/customers`,
        icon: Users,
      },
    ],
  },
  {
    id: "purchasing",
    label: "Purchasing",
    href: `${BASE}/purchasing`,
    icon: Truck,
    items: [
      {
        id: "purchasing-overview",
        label: "Overview",
        href: `${BASE}/purchasing`,
        icon: Truck,
        exact: true,
      },
      {
        id: "vendors",
        label: "Vendors",
        href: `${BASE}/purchasing/vendors`,
        icon: Users,
      },
      {
        id: "purchase-orders",
        label: "Purchase Orders",
        href: `${BASE}/purchasing/purchase-orders`,
        icon: ClipboardList,
      },
      {
        id: "vendor-bills",
        label: "Vendor Bills",
        href: `${BASE}/purchasing/bills`,
        icon: FileText,
      },
    ],
  },
  {
    id: "accounting",
    label: "Accounting",
    href: `${BASE}/accounting`,
    icon: BookOpen,
    items: [
      {
        id: "accounting-overview",
        label: "Overview",
        href: `${BASE}/accounting`,
        icon: BookOpen,
        exact: true,
      },
      {
        id: "chart-of-accounts",
        label: "Chart of Accounts",
        href: `${BASE}/accounting/chart-of-accounts`,
        icon: Landmark,
      },
      {
        id: "journal-entries",
        label: "Transactions",
        href: `${BASE}/accounting/journal-entries`,
        icon: FileText,
      },
      {
        id: "fiscal-periods",
        label: "Fiscal Periods",
        href: `${BASE}/accounting/periods`,
        icon: Calendar,
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    href: `${BASE}/reports`,
    icon: BarChart3,
    items: [
      {
        id: "reports-overview",
        label: "Overview",
        href: `${BASE}/reports`,
        icon: BarChart3,
        exact: true,
      },
      {
        id: "profit-and-loss",
        label: "Profit & Loss",
        href: `${BASE}/reports/p-and-l`,
        icon: TrendingUp,
      },
      {
        id: "balance-sheet",
        label: "Balance Sheet",
        href: `${BASE}/reports/balance-sheet`,
        icon: Scale,
      },
      {
        id: "ar-aging",
        label: "AR Aging",
        href: `${BASE}/reports/ar-aging`,
        icon: Clock,
      },
      {
        id: "ap-aging",
        label: "AP Aging",
        href: `${BASE}/reports/ap-aging`,
        icon: Clock,
      },
      {
        id: "stock-valuation",
        label: "Stock Valuation",
        href: `${BASE}/reports/stock-valuation`,
        icon: Package,
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    href: `${BASE}/settings`,
    icon: Sliders,
    items: [
      {
        id: "settings-overview",
        label: "Overview",
        href: `${BASE}/settings`,
        icon: Sliders,
        exact: true,
      },
      {
        id: "company-profile",
        label: "Company Profile",
        href: `${BASE}/settings/company`,
        icon: Building2,
      },
      {
        id: "warehouse",
        label: "Warehouse",
        href: `${BASE}/settings/warehouse`,
        icon: Warehouse,
      },
      {
        id: "users-access",
        label: "Users & Access",
        href: `${BASE}/settings/users`,
        icon: Users,
      },
    ],
  },
];

export function isNavItemActive(
  pathname: string,
  item: SidebarNavItem,
): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function isNavGroupActive(
  pathname: string,
  group: SidebarNavGroup,
): boolean {
  return group.items.some((item) => isNavItemActive(pathname, item));
}

export function getActiveNavGroupId(pathname: string): string | null {
  const match = SIDEBAR_NAV_GROUPS.find((group) =>
    isNavGroupActive(pathname, group),
  );
  return match?.id ?? null;
}
