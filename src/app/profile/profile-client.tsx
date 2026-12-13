"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Home, Loader2, LogOut, Mail, ShieldCheck, User } from "lucide-react";
import { setActiveCompanyAction } from "@/app/profile/actions";
import { PasskeysSection } from "@/app/profile/passkeys-section";
import { signOutAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { Button } from "@/components/ui/button";
import {
  ProfileOrganizationsSection,
  type ProfileOrganizationItem,
} from "@/app/profile/profile-organizations-section";

interface ProfileClientProps {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    createdAt?: Date | string;
  };
  activeOrgId?: string | null;
  organizations: ProfileOrganizationItem[];
}

export function ProfileClient({
  user,
  activeOrgId,
  organizations,
}: ProfileClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [isLoggingOut, startLogoutTransition] = React.useTransition();
  const [activeId, setActiveId] = React.useState<string | null>(activeOrgId || null);
  const [error, setError] = React.useState<string | null>(null);

  const handleSetActive = (orgId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await setActiveCompanyAction(orgId);
      if (res.ok) {
        setActiveId(orgId);
        router.push(`/${orgId}/inventory/products`);
      } else {
        setError(res.error.message);
      }
    });
  };

  const handleLogout = () => {
    setError(null);
    startLogoutTransition(async () => {
      const res = await signOutAction();
      if (res.ok) {
        router.push("/sign-in");
        router.refresh();
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <Button variant="outline" size="sm" onClick={() => router.push("/")} className="flex items-center gap-2">
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Home Page</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={isLoggingOut}
          onClick={handleLogout}
          className="flex items-center gap-2 border-destructive/30 text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          {isLoggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isLoggingOut ? "Signing Out..." : "Sign Out"}</span>
        </Button>
      </div>

      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          User Profile &amp; Organizations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account profile details and switch active company workspaces.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs font-medium text-destructive">
          {error}
        </div>
      )}

      <div className="space-y-6 rounded-2xl border border-border/60 bg-card/40 p-6 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-4 border-b border-border/40 pb-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/30 bg-primary/10 text-xl font-bold text-primary">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt={user.name} className="h-full w-full object-cover" />
            ) : user.name ? (
              user.name.substring(0, 2).toUpperCase()
            ) : (
              <User className="h-8 w-8 text-primary" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{user.email}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div className="space-y-1 rounded-xl border border-border/40 bg-muted/20 p-3.5">
            <span className="text-muted-foreground">Account Status</span>
            <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Active User</span>
            </div>
          </div>
          <div className="space-y-1 rounded-xl border border-border/40 bg-muted/20 p-3.5">
            <span className="text-muted-foreground">Registered Organizations</span>
            <div className="text-sm font-semibold text-foreground">
              {organizations.length} {organizations.length === 1 ? "Company" : "Companies"}
            </div>
          </div>
        </div>
      </div>

      <PasskeysSection />

      <ProfileOrganizationsSection
        organizations={organizations}
        activeId={activeId}
        isPending={isPending}
        onSetActive={handleSetActive}
      />
    </div>
  );
}
