"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DynamicCreateOrganizationDialog = dynamic(
  () =>
    import("@/features/onboarding/components/CreateOrganizationDialog").then(
      (mod) => mod.CreateOrganizationDialog,
    ),
  { ssr: false },
);

export interface ProfileOrganizationItem {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
}

export function ProfileOrganizationsSection({
  organizations,
  activeId,
  isPending,
  onSetActive,
}: {
  organizations: ProfileOrganizationItem[];
  activeId: string | null;
  isPending: boolean;
  onSetActive: (orgId: string) => void;
}) {
  const router = useRouter();
  const [createOrgOpen, setCreateOrgOpen] = useState(false);

  return (
    <div className="space-y-6 rounded-2xl border border-border/60 bg-card/40 p-6 shadow-xl backdrop-blur-md">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border/40 pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Your Companies / Organizations
          </h2>
          <p className="text-xs text-muted-foreground">
            Select which company workspace you want to set as active.
          </p>
        </div>

        <Button
          onClick={() => setCreateOrgOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Organization</span>
        </Button>
      </div>

      {organizations.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-border/60 bg-muted/20 py-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-foreground">No companies found</p>
            <p className="text-xs text-muted-foreground">
              You are not a member of any company yet.
            </p>
          </div>
          <Button
            onClick={() => setCreateOrgOpen(true)}
            variant="outline"
            size="sm"
          >
            Create Organization
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-border/40">
          {organizations.map((org) => {
            const isActive = org.id === activeId;
            return (
              <div
                key={org.id}
                className="flex flex-col items-start justify-between gap-4 py-4 transition-colors sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card font-bold text-primary">
                    {org.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={org.logo} alt={org.name} className="h-full w-full object-cover" />
                    ) : (
                      <Building2 className="h-6 w-6 text-primary" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{org.name}</span>
                      {isActive && (
                        <Badge className="border-emerald-500/20 bg-emerald-500/10 text-[10px] font-semibold text-emerald-500">
                          <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                          Active Company
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">Slug: {org.slug}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isActive ? (
                    <Button
                      size="sm"
                      onClick={() => router.push("/app")}
                      className="flex items-center gap-1.5"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => onSetActive(org.id)}
                    >
                      {isPending && (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Set Active</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOrgOpen && (
        <DynamicCreateOrganizationDialog
          open={createOrgOpen}
          onOpenChange={setCreateOrgOpen}
        />
      )}
    </div>
  );
}

