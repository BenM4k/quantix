"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  isNavGroupActive,
  SIDEBAR_NAV_GROUPS,
} from "@/components/navigation/app-nav-config";
import { useAppShell } from "@/components/navigation/app-shell-context";
import { SidebarNavGroups } from "@/components/navigation/sidebar-nav-groups";

function SidebarBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/app" className="group flex min-w-0 items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-105">
        <span className="text-xs font-black tracking-tighter">QX</span>
      </div>
      {!compact && (
        <span className="truncate whitespace-nowrap text-base font-black tracking-tight text-foreground">
          Quantix
        </span>
      )}
    </Link>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } =
    useAppShell();

  return (
    <>
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-sidebar-border px-3",
            collapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          {!collapsed && <SidebarBrand />}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className="text-muted-foreground hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto px-2.5 py-3">
          {collapsed ? (
            <nav
              aria-label="Workspace navigation"
              className="flex flex-col items-center gap-1.5"
            >
              {SIDEBAR_NAV_GROUPS.map((group) => {
                const Icon = group.icon;
                const active = isNavGroupActive(pathname, group);
                return (
                  <Tooltip key={group.id}>
                    <TooltipTrigger
                      render={<Link href={group.href} />}
                      aria-label={group.label}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </TooltipTrigger>
                    <TooltipContent side="right">{group.label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </nav>
          ) : (
            <SidebarNavGroups />
          )}
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="h-14 justify-center border-b border-sidebar-border px-4 py-0">
            <SheetTitle className="flex items-center">
              <SidebarBrand />
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-3 py-3">
            <SidebarNavGroups onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
