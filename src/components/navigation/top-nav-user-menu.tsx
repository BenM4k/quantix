"use client";

import { useRouter } from "next/navigation";
import { Home, LogOut, Settings, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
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

export function TopNavUserMenu({
  user,
  role,
  isLoggingOut,
  onLogout,
}: TopNavUserMenuProps) {
  const router = useRouter();
  const initials = user.name ? user.name.substring(0, 2).toUpperCase() : null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-primary/30 bg-primary text-xs font-extrabold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
      >
        <Avatar className="h-9 w-9">
          {user.image ? (
            <AvatarImage src={user.image} alt={user.name} />
          ) : null}
          <AvatarFallback className="bg-primary text-xs font-extrabold text-primary-foreground">
            {initials ?? <User className="h-4 w-4" aria-hidden="true" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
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
        <DropdownMenuSeparator />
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
