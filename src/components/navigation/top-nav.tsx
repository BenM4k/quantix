"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { setActiveCompanyAction } from "@/app/profile/actions";
import { signOutAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { cn } from "@/lib/utils";
import {
  getNavCategories,
  type TopNavProps,
} from "@/components/navigation/top-nav-config";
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
  const pathname = usePathname();
  const [openCommand, setOpenCommand] = React.useState(false);
  const [isSwitching, startSwitchTransition] = React.useTransition();
  const [isLoggingOut, startLogoutTransition] = React.useTransition();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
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
        router.push(`/${orgId}`);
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

  const navCategories = getNavCategories(company.id, pathname);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 px-4 py-4 backdrop-blur-md transition-all sm:px-6 sm:py-5 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link href="/" className="group flex shrink-0 items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md transition-transform group-hover:scale-105">
                <span className="text-sm font-black tracking-tighter">QX</span>
              </div>
              <span className="hidden text-base font-black tracking-tight text-foreground md:inline-block">
                Quantix
              </span>
            </Link>

            <TopNavOrgSwitcher
              company={company}
              organizations={organizations}
              isSwitching={isSwitching}
              onSwitchCompany={handleSwitchCompany}
            />
          </div>

          <nav className="hidden items-center rounded-full border border-primary/25 bg-primary/30 p-1.5 text-foreground shadow-md backdrop-blur-md lg:flex">
            {navCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all duration-150",
                    cat.isActive
                      ? "bg-primary font-bold text-primary-foreground shadow-sm"
                      : "text-foreground/80 hover:bg-primary/20 hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{cat.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenCommand(true)}
              aria-label="Open command search"
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/80 bg-card px-3 py-2 text-xs text-muted-foreground shadow-xs transition-all hover:bg-muted/60"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline-block">Search...</span>
              <kbd className="hidden h-4.5 items-center gap-0.5 rounded border border-border bg-muted px-1 font-mono text-[9px] font-medium text-muted-foreground sm:inline-flex">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle />

            <TopNavUserMenu
              user={user}
              role={role}
              isLoggingOut={isLoggingOut}
              onLogout={handleLogout}
            />
          </div>
        </div>

        <div className="no-scrollbar mt-2.5 flex overflow-x-auto pt-1 pb-0.5 lg:hidden">
          <nav className="mx-auto flex items-center rounded-full border border-primary/25 bg-primary/30 p-1 text-foreground shadow-md backdrop-blur-md">
            {navCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-150",
                    cat.isActive
                      ? "bg-primary font-bold text-primary-foreground shadow-sm"
                      : "text-foreground/80 hover:text-foreground",
                  )}
                >
                  <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{cat.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {openCommand && (
        <TopNavCommandPalette
          companyId={company.id}
          open={openCommand}
          onOpenChange={setOpenCommand}
        />
      )}
    </>
  );
}
