"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Users } from "lucide-react";
import { canX } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import {
  inviteUserSchema,
  updateUserProfileSchema,
  type InviteUserInput,
  type UpdateUserProfileInput,
} from "@/lib/schemas/user";
import { useUserManager } from "@/app/(app)/[companyId]/settings/users/hooks/use-user-manager";
import {
  EmptyState,
  ListRow,
  SplitPanelShell,
} from "@/components/layout/split-panel-shell";
import { UserDetailPanel } from "@/app/(app)/[companyId]/settings/users/user-detail-panel";
import {
  UsersFilterToolbar,
  UsersListTabs,
} from "@/app/(app)/[companyId]/settings/users/users-toolbar";
import {
  DEFAULT_INVITE_USER,
  DEFAULT_PROFILE_FORM,
  type UsersClientProps,
} from "@/app/(app)/[companyId]/settings/users/users-types";

const InviteUserDialog = dynamic(
  () => import("@/app/(app)/[companyId]/settings/users/invite-user-dialog").then((m) => m.InviteUserDialog),
  { ssr: false },
);

const RemoveUserDialog = dynamic(
  () => import("@/app/(app)/[companyId]/settings/users/remove-user-dialog").then((m) => m.RemoveUserDialog),
  { ssr: false },
);

export function UsersClient({
  companyId,
  members,
  totalMembers,
  userRole,
}: UsersClientProps) {
  const {
    isInviteOpen,
    setIsInviteOpen,
    inviteError,
    isInvitePending,
    selectedMember,
    isSheetPending,
    sheetRole,
    setSheetRole,
    sheetMessage,
    confirmRemoveId,
    setConfirmRemoveId,
    openMemberSheet,
    handleInviteSubmit,
    handleProfileSubmit,
    handleRemoveMember,
  } = useUserManager(companyId, members);

  const canInvite = canX(userRole, { id: companyId }, "user:invite");
  const canUpdateRole = canX(userRole, { id: companyId }, "user:update-role");
  const canRemove = canX(userRole, { id: companyId }, "user:remove");

  const [search, setSearch] = React.useState("");
  const [listFilter, setListFilter] = React.useState<string>("all");

  const inviteForm = useForm<InviteUserInput>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: DEFAULT_INVITE_USER,
  });

  const profileForm = useForm<UpdateUserProfileInput>({
    resolver: zodResolver(updateUserProfileSchema),
    defaultValues: DEFAULT_PROFILE_FORM,
  });

  React.useEffect(() => {
    if (selectedMember) {
      profileForm.reset({
        memberId: selectedMember.id,
        name: selectedMember.user.name,
        imageUrl: selectedMember.user.image,
      });
    }
  }, [selectedMember, profileForm]);

  const filtered = members.filter((m) => {
    const matches =
      !search ||
      m.user.name.toLowerCase().includes(search.toLowerCase()) ||
      m.user.email.toLowerCase().includes(search.toLowerCase());
    if (!matches) return false;
    if (listFilter === "admin") return m.role === "admin" || m.role === "owner";
    if (listFilter === "staff") return m.role === "staff";
    return true;
  });

  return (
    <>
      <SplitPanelShell
        title="Users & Team Access"
        subtitle={`${totalMembers} active team members · access roles and membership`}
        headerAction={
          canInvite && (
            <button
              type="button"
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Invite Member</span>
            </button>
          )
        }
        filterToolbar={
          <UsersFilterToolbar search={search} onSearchChange={setSearch} />
        }
        listTabs={
          <UsersListTabs listFilter={listFilter} onFilterChange={setListFilter} />
        }
        listTitle="Team Members"
        listChildren={
          filtered.length === 0 ? (
            <EmptyState icon={Users} title="No team members found" />
          ) : (
            filtered.map((m) => (
              <ListRow
                key={m.id}
                id={m.id}
                primary={m.user.name}
                secondary={m.user.email}
                meta={new Date(m.createdAt).toLocaleDateString()}
                selected={selectedMember?.id === m.id}
                onClick={() => openMemberSheet(m)}
                badge={
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize",
                      m.role === "owner"
                        ? "border-purple-500/30 bg-purple-500/20 text-purple-300"
                        : m.role === "admin"
                          ? "border-indigo-500/30 bg-indigo-500/20 text-indigo-300"
                          : "border-white/10 bg-white/10 text-zinc-400",
                    )}
                  >
                    {m.role}
                  </span>
                }
              />
            ))
          )
        }
        detailChildren={
          <UserDetailPanel
            member={selectedMember}
            isPending={isSheetPending}
            sheetRole={sheetRole}
            onRoleChange={setSheetRole}
            sheetMessage={sheetMessage}
            profileForm={profileForm}
            onProfileSubmit={handleProfileSubmit}
            onRequestRemove={(id) => setConfirmRemoveId(id)}
            canUpdateRole={canUpdateRole}
            canRemove={canRemove}
          />
        }
      />

      {isInviteOpen && (
        <InviteUserDialog
          open={isInviteOpen}
          onOpenChange={setIsInviteOpen}
          form={inviteForm}
          inviteError={inviteError}
          isPending={isInvitePending}
          onSubmit={(data) => handleInviteSubmit(data, () => inviteForm.reset())}
        />
      )}

      {confirmRemoveId && selectedMember && (
        <RemoveUserDialog
          open={Boolean(confirmRemoveId)}
          userName={selectedMember.user.name}
          isPending={isSheetPending}
          onConfirm={() => handleRemoveMember(confirmRemoveId)}
          onCancel={() => setConfirmRemoveId(null)}
        />
      )}
    </>
  );
}
