import "server-only";

import { eq } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import {
  companyProfile,
  taxRate,
  type CompanyProfile,
  type NewCompanyProfile,
  type NewTaxRate,
  type TaxRate,
} from "@/services/drizzle/schemas";

export async function createCompanyProfile(
  tx: Tx,
  input: NewCompanyProfile,
): Promise<CompanyProfile> {
  const [profile] = await tx
    .insert(companyProfile)
    .values(input)
    .returning();
  return profile;
}

export async function createTaxRate(
  tx: Tx,
  input: NewTaxRate,
): Promise<TaxRate | undefined> {
  const [created] = await tx
    .insert(taxRate)
    .values(input)
    .returning();
  return created;
}

export async function updateCompanyProfile(
  tx: Tx,
  organizationId: string,
  data: Partial<NewCompanyProfile>,
): Promise<CompanyProfile | null> {
  const [updated] = await tx
    .update(companyProfile)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(companyProfile.organizationId, organizationId))
    .returning();

  return updated ?? null;
}
