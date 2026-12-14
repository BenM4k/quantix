"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import {
  getActiveNavGroupId,
  isNavGroupActive,
  isNavItemActive,
  SIDEBAR_NAV_GROUPS,
} from "@/components/navigation/app-nav-config";

interface SidebarNavGroupsProps {
  onNavigate?: () => void;
}

interface GroupOpenOverride {
  open: boolean;
  forActiveGroup: string | null;
}

export function SidebarNavGroups({ onNavigate }: SidebarNavGroupsProps) {
  const pathname = usePathname();
  const activeGroupId = getActiveNavGroupId(pathname);
  const [overrides, setOverrides] = React.useState<
    Record<string, GroupOpenOverride>
  >({});

  return (
    <nav aria-label="Workspace navigation" className="space-y-1">
      {SIDEBAR_NAV_GROUPS.map((group) => {
        const GroupIcon = group.icon;
        const groupActive = isNavGroupActive(pathname, group);
        const override = overrides[group.id];
        const isOpen = override
          ? group.id === activeGroupId &&
            override.forActiveGroup !== activeGroupId
            ? true
            : override.open
          : Boolean(group.defaultOpen) || group.id === activeGroupId;

        return (
          <Collapsible
            key={group.id}
            open={isOpen}
            onOpenChange={(next) => {
              setOverrides((prev) => ({
                ...prev,
                [group.id]: { open: next, forActiveGroup: activeGroupId },
              }));
            }}
          >
            <CollapsibleTrigger
              className={cn(
                "group flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                groupActive
                  ? "text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/85 hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <GroupIcon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    groupActive ? "text-primary" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{group.label}</span>
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </CollapsibleTrigger>

            <CollapsiblePanel>
              <div className="ml-3.5 space-y-0.5 border-l border-sidebar-border/80 pt-1 pb-1 pl-2.5">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  const active = isNavItemActive(pathname, item);
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        active
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                          : "font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <ItemIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </CollapsiblePanel>
          </Collapsible>
        );
      })}
    </nav>
  );
}
