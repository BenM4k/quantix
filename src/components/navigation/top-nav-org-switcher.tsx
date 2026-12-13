"use client";

import { Building2, Check, ChevronDown, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { OrganizationItem } from "@/components/navigation/top-nav-config";

interface TopNavOrgSwitcherProps {
  company: {
    id: string;
    name: string;
    logo?: string | null;
  };
  organizations: OrganizationItem[];
  isSwitching: boolean;
  onSwitchCompany: (orgId: string) => void;
}

export function TopNavOrgSwitcher({
  company,
  organizations,
  isSwitching,
  onSwitchCompany,
}: TopNavOrgSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isSwitching}
        aria-label="Switch organization"
        className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/80 bg-card px-3 py-2 text-xs font-medium text-foreground shadow-xs transition-all hover:bg-muted/60"
      >
        <div className="flex h-4.5 w-4.5 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/15 text-primary">
          {company.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={company.logo}
              alt={company.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Building2 className="h-3 w-3 text-primary" aria-hidden="true" />
          )}
        </div>
        <span className="max-w-[110px] truncate font-semibold sm:max-w-[140px]">
          {company.name}
        </span>
        {isSwitching ? (
          <Loader2
            className="h-3 w-3 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            className="h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Organizations
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.map((org) => {
          const isCurrent = org.id === company.id;
          return (
            <DropdownMenuItem
              key={org.id}
              value={org.id}
              onSelect={() => onSwitchCompany(org.id)}
              className="flex cursor-pointer items-center justify-between text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Building2
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{org.name}</span>
              </div>
              {isCurrent && (
                <Check
                  className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                  aria-hidden="true"
                />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
