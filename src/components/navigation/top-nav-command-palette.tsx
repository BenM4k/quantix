"use client";

import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Building2,
  Clock,
  FileText,
  Home,
  Layers,
  Package,
  Plus,
  Scale,
  Sliders,
  TrendingUp,
  UserCheck,
  Users,
  Warehouse,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

interface TopNavCommandPaletteProps {
  companyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TopNavCommandPalette({
  companyId,
  open,
  onOpenChange,
}: TopNavCommandPaletteProps) {
  const router = useRouter();
  const base = `/${companyId}`;

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const categories = [
    { label: "Overview", href: base, icon: Home, cls: "text-indigo-500" },
    { label: "Operations", href: `${base}/operations`, icon: Layers, cls: "text-blue-500" },
    { label: "Sales", href: `${base}/sales`, icon: UserCheck, cls: "text-emerald-500" },
    { label: "Accounting", href: `${base}/accounting`, icon: BookOpen, cls: "text-amber-500" },
    { label: "Reports", href: `${base}/reports`, icon: BarChart3, cls: "text-purple-500" },
    { label: "Settings", href: `${base}/settings`, icon: Sliders, cls: "text-slate-500" },
  ];

  const quickActions = [
    { label: "Create Product", href: `${base}/inventory/products`, cls: "text-emerald-500" },
    { label: "Add Customer", href: `${base}/sales/customers`, cls: "text-blue-500" },
    { label: "New Sales Order", href: `${base}/sales/orders/new`, cls: "text-indigo-500" },
    { label: "New Quote", href: `${base}/sales/quotes/new`, cls: "text-sky-500" },
    { label: "New Manual Journal Entry", href: `${base}/accounting/journal-entries/new`, cls: "text-purple-500" },
  ];

  const modules = [
    { label: "Products Master", href: `${base}/inventory/products`, icon: Package },
    { label: "Stock Activity Ledger", href: `${base}/inventory/stock-ledger`, icon: Layers },
    { label: "Invoices", href: `${base}/sales/invoices`, icon: FileText },
    { label: "Chart of Accounts", href: `${base}/accounting/chart-of-accounts`, icon: BookOpen },
    { label: "Profit & Loss", href: `${base}/accounting/reports/p-and-l`, icon: TrendingUp },
    { label: "Balance Sheet", href: `${base}/accounting/reports/balance-sheet`, icon: Scale },
    { label: "AR Aging Report", href: `${base}/sales/reports/ar-aging`, icon: Clock },
    { label: "Company Settings", href: `${base}/settings/company`, icon: Building2 },
    { label: "Warehouse Settings", href: `${base}/settings/warehouse`, icon: Warehouse },
    { label: "User Management", href: `${base}/settings/users`, icon: Users },
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search commands, modules, records..." />
      <CommandList className="p-2">
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="ERP Categories">
          {categories.map(({ label, href, icon: Icon, cls }) => (
            <CommandItem key={href} onSelect={() => navigate(href)}>
              <Icon className={`mr-2 h-4 w-4 ${cls}`} aria-hidden="true" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Quick Actions">
          {quickActions.map(({ label, href, cls }) => (
            <CommandItem key={label} onSelect={() => navigate(href)}>
              <Plus className={`mr-2 h-4 w-4 ${cls}`} aria-hidden="true" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="All Modules">
          {modules.map(({ label, href, icon: Icon }) => (
            <CommandItem key={href} onSelect={() => navigate(href)}>
              <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
