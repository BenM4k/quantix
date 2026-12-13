import "server-only";

import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import { vendor, type NewVendor, type Vendor } from "@/services/drizzle/schemas";

export async function getVendors(
  tx: Tx,
  organizationId: string,
  options?: { search?: string; activeOnly?: boolean },
): Promise<Vendor[]> {
  const conditions = [eq(vendor.organizationId, organizationId)];
  if (options?.activeOnly) {
    conditions.push(eq(vendor.active, true));
  }
  if (options?.search?.trim()) {
    const q = `%${options.search.trim()}%`;
    const match = or(
      ilike(vendor.name, q),
      ilike(vendor.email, q),
      ilike(vendor.taxId, q),
    );
    if (match) conditions.push(match);
  }

  return tx
    .select()
    .from(vendor)
    .where(and(...conditions))
    .orderBy(desc(vendor.active), asc(vendor.name));
}

export async function getVendorById(
  tx: Tx,
  organizationId: string,
  vendorId: string,
): Promise<Vendor | undefined> {
  const [row] = await tx
    .select()
    .from(vendor)
    .where(and(eq(vendor.organizationId, organizationId), eq(vendor.id, vendorId)))
    .limit(1);
  return row;
}

export async function insertVendor(tx: Tx, data: NewVendor): Promise<Vendor> {
  const [created] = await tx.insert(vendor).values(data).returning();
  return created;
}

export async function updateVendor(
  tx: Tx,
  organizationId: string,
  vendorId: string,
  data: Partial<Omit<NewVendor, "id" | "organizationId">>,
): Promise<Vendor | undefined> {
  const [updated] = await tx
    .update(vendor)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(vendor.organizationId, organizationId), eq(vendor.id, vendorId)))
    .returning();
  return updated;
}

export async function deactivateVendor(
  tx: Tx,
  organizationId: string,
  vendorId: string,
): Promise<Vendor | undefined> {
  return updateVendor(tx, organizationId, vendorId, { active: false });
}
