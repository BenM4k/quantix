import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/services/drizzle";
import { member, organization, session } from "@/services/drizzle/schemas";

export type UserOrganizationRecord = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
};

export type UserOrganizationMembership = {
  organizationId: string;
  role: string;
  organization: UserOrganizationRecord;
};

export async function getDefaultOrganizationIdForUser(
  userId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ organizationId: member.organizationId })
    .from(member)
    .where(eq(member.userId, userId))
    .orderBy(asc(member.createdAt))
    .limit(1);

  return row?.organizationId ?? null;
}

export async function getUserOrganizations(
  userId: string,
): Promise<UserOrganizationRecord[]> {
  return db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      logo: organization.logo,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(asc(member.createdAt));
}

export async function getUserMembershipForOrganization(
  userId: string,
  organizationId: string,
): Promise<UserOrganizationMembership | null> {
  const [row] = await db
    .select({
      organizationId: member.organizationId,
      role: member.role,
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        logo: organization.logo,
      },
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(
      and(
        eq(member.userId, userId),
        eq(member.organizationId, organizationId),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function setSessionActiveOrganization(
  sessionId: string,
  organizationId: string | null,
): Promise<void> {
  await db
    .update(session)
    .set({
      activeOrganizationId: organizationId,
      updatedAt: new Date(),
    })
    .where(eq(session.id, sessionId));
}

export async function organizationSlugExists(slug: string): Promise<boolean> {
  const [row] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.slug, slug))
    .limit(1);

  return Boolean(row);
}
