import React from "react";
import { getAuthContext } from "@/lib/auth-context";
import { getMembersService, getPendingInvitationsService } from "@/services/user/user.service";
import { UsersClient } from "./users-client";

export default async function UserManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const { company, role } = await getAuthContext();

  const page = Number(resolvedSearchParams.page) || 1;
  const pageSize = Number(resolvedSearchParams.pageSize) || 20;
  const search =
    typeof resolvedSearchParams.search === "string"
      ? resolvedSearchParams.search
      : undefined;
  const roleFilter =
    typeof resolvedSearchParams.role === "string"
      ? resolvedSearchParams.role
      : undefined;

  const [membersRes, invitationsRes] = await Promise.all([
    getMembersService(company.id, role, {
      page,
      pageSize,
      search,
      role: roleFilter,
    }),
    getPendingInvitationsService(company.id, role),
  ]);

  const members = membersRes.ok ? membersRes.value.rows : [];
  const totalMembers = membersRes.ok ? membersRes.value.total : 0;
  const invitations = invitationsRes.ok ? invitationsRes.value : [];

  return (
    <UsersClient
      companyId={company.id}
      members={members}
      totalMembers={totalMembers}
      invitations={invitations}
      userRole={role}
    />
  );
}
