"use client";

import type { UseFormReturn } from "react-hook-form";
import { Loader2, Trash2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MemberWithUser } from "@/dal/user/queries";
import type { UpdateUserProfileInput } from "@/lib/schemas/user";
import { EmptyState } from "@/components/layout/split-panel-shell";

interface UserDetailPanelProps {
  member: MemberWithUser | null;
  isPending: boolean;
  sheetRole: string;
  onRoleChange: (role: string) => void;
  sheetMessage: { type: "success" | "error"; text: string } | null;
  profileForm: UseFormReturn<UpdateUserProfileInput>;
  onProfileSubmit: (data: UpdateUserProfileInput, canUpdateRole: boolean) => void;
  onRequestRemove: (id: string) => void;
  canUpdateRole: boolean;
  canRemove: boolean;
}

export function UserDetailPanel({
  member,
  isPending,
  sheetRole,
  onRoleChange,
  sheetMessage,
  profileForm,
  onProfileSubmit,
  onRequestRemove,
  canUpdateRole,
  canRemove,
}: UserDetailPanelProps) {
  if (!member) {
    return (
      <EmptyState
        icon={Users}
        title="Select a team member"
        description="Click any member on the left to inspect organization permissions and edit profile credentials."
      />
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-primary/25 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary/30 bg-primary/25 text-sm font-black text-foreground">
              {member.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={member.user.image} alt={member.user.name} className="h-full w-full object-cover" />
              ) : (
                member.user.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-foreground">{member.user.name}</h2>
              <p className="mt-0.5 text-xs text-foreground/80">{member.user.email}</p>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize",
              member.role === "owner"
                ? "border-purple-500/30 bg-purple-500/20 text-purple-600 dark:text-purple-300"
                : member.role === "admin"
                  ? "border-indigo-500/30 bg-indigo-500/20 text-indigo-600 dark:text-indigo-300"
                  : "border-primary/30 bg-primary/20 text-foreground",
            )}
          >
            {member.role}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Joined Organization
            </span>
            <p className="mt-1 text-sm font-bold text-foreground">
              {new Date(member.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/20 p-4">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              Access Tier
            </span>
            <p className="mt-1 text-sm font-bold capitalize text-foreground">{member.role} Level</p>
          </div>
        </div>

        <div className="space-y-4">
          {sheetMessage && (
            <div
              className={cn(
                "rounded-2xl border p-3 text-xs",
                sheetMessage.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/20 text-rose-700 dark:text-rose-300",
              )}
            >
              {sheetMessage.text}
            </div>
          )}

          <form
            id="edit-member-form"
            onSubmit={profileForm.handleSubmit((data) => onProfileSubmit(data, canUpdateRole))}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                Display Name
              </label>
              <input
                {...profileForm.register("name")}
                className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-foreground/80">
                Organization Role
              </label>
              <select
                aria-label="Organization role"
                disabled={!canUpdateRole}
                value={sheetRole}
                onChange={(e) => onRoleChange(e.target.value)}
                className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-50"
              >
                <option value="owner">Owner</option>
                <option value="admin">Admin</option>
                <option value="accountant">Accountant</option>
                <option value="staff">Staff</option>
              </select>
            </div>
          </form>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/25 pt-5">
        {canRemove && (
          <button
            type="button"
            onClick={() => onRequestRemove(member.id)}
            className="flex h-10 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove User</span>
          </button>
        )}

        <button
          form="edit-member-form"
          type="submit"
          disabled={isPending}
          className="ml-auto flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-xs font-extrabold text-primary-foreground shadow-lg transition-all hover:bg-primary/90"
        >
          {isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          <span>Save Changes</span>
        </button>
      </div>
    </div>
  );
}

