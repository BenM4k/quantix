"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { setActiveCompanyAction } from "@/app/profile/actions";
import { signOutAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import type { TopNavProps } from "@/components/navigation/app-nav-config";
import { useAppShell } from "@/components/navigation/app-shell-context";
import { TopNavOrgSwitcher } from "@/components/navigation/top-nav-org-switcher";
import { TopNavUserMenu } from "@/components/navigation/top-nav-user-menu";

const TopNavCommandPalette = dynamic(
  () =>
    import("@/components/navigation/top-nav-command-palette").then(
      (m) => m.TopNavCommandPalette,
    ),
  { ssr: false },
);

export function TopNav({ company, user, role, organizations }: TopNavProps) {
  const router = useRouter();
  const { setMobileOpen } = useAppShell();
  const [openCommand, setOpenCommand] = React.useState(false);
  const [isSwitching, startSwitchTransition] = React.useTransition();
  const [isLoggingOut, startLogoutTransition] = React.useTransition();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpenCommand((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSwitchCompany = (orgId: string) => {
    if (orgId === company.id) return;
    startSwitchTransition(async () => {
      const res = await setActiveCompanyAction(orgId);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  const handleLogout = () => {
    startLogoutTransition(async () => {
      const res = await signOutAction();
      if (res.ok) {
        router.push("/sign-in");
        router.refresh();
      }
    });
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 px-4 backdrop-blur-md transition-all sm:px-6 lg:px-8">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="border-border/80 bg-card text-foreground shadow-xs hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Link
              href="/app"
              aria-label="Quantix home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm lg:hidden"
            >
              <span className="text-xs font-black tracking-tighter">QX</span>
            </Link>

            <TopNavOrgSwitcher
              company={company}
              organizations={organizations}
              isSwitching={isSwitching}
              onSwitchCompany={handleSwitchCompany}
            />
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpenCommand(true)}
              aria-label="Open command search"
              className="gap-2 border-border/80 bg-card px-2.5 text-xs font-normal text-muted-foreground shadow-xs hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-3"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline-block">Search...</span>
              <kbd className="hidden h-5 items-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
                Ctrl+K
              </kbd>
            </Button>

            <ThemeToggle />

            <TopNavUserMenu
              user={user}
              role={role}
              isLoggingOut={isLoggingOut}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </header>

      {openCommand && (
        <TopNavCommandPalette
          open={openCommand}
          onOpenChange={setOpenCommand}
        />
      )}
    </>
  );
}
