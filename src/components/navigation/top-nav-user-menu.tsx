"use client";

import { usePathname, useRouter } from "next/navigation";
import { Building2, Home, LayoutDashboard, LogOut, Settings, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TopNavUserMenuProps {
  user: {
    email: string;
    name: string;
    image?: string | null;
  };
  role?: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

function getUserInitials(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function TopNavUserMenu({
  user,
  role,
  isLoggingOut,
  onLogout,
}: TopNavUserMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const initials = getUserInitials(user.name);
  const onDashboard = pathname === "/app/dashboard";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full ring-1 ring-primary/30 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Avatar className="size-full after:hidden">
          {user.image ? (
            <AvatarImage src={user.image} alt={user.name} />
          ) : null}
          <AvatarFallback className="bg-primary text-xs font-extrabold text-primary-foreground">
            {initials ?? <User className="h-4 w-4" aria-hidden="true" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-muted-foreground">
                {user.email}
              </p>
              {role && (
                <span className="inline-block text-[10px] font-bold uppercase text-primary">
                  {role}
                </span>
              )}
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {!onDashboard ? (
          <DropdownMenuItem
            value="dashboard"
            onSelect={() => router.push("/app/dashboard")}
            className="cursor-pointer text-xs"
          >
            <LayoutDashboard className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick Dashboard</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            value="overview"
            onSelect={() => router.push("/app")}
            className="cursor-pointer text-xs"
          >
            <Building2 className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            <span>ERP Overview</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          value="profile"
          onSelect={() => router.push("/profile")}
          className="cursor-pointer text-xs"
        >
          <Settings className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
          <span>Profile & Account</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          value="landing"
          onSelect={() => router.push("/")}
          className="cursor-pointer text-xs"
        >
          <Home className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
          <span>Landing Page</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          value="sign-out"
          variant="destructive"
          onSelect={onLogout}
          disabled={isLoggingOut}
          className="cursor-pointer text-xs"
        >
          <LogOut className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
          <span>{isLoggingOut ? "Signing Out..." : "Sign Out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
