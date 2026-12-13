import "server-only";

import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { withTenantTransaction } from "@/lib/tenant-context";
import { insertAuditLog } from "@/dal/audit/mutations";
import {
  deactivateVendor,
  getVendorById,
  getVendors,
  insertVendor,
  updateVendor,
} from "@/dal/purchasing/vendors";
import type { Vendor } from "@/services/drizzle/schemas";
import type {
  CreateVendorInputSchema,
  UpdateVendorInputSchema,
} from "@/lib/schemas/purchasing";

export type VendorServiceError = {
  code: "FORBIDDEN" | "NOT_FOUND" | "INVALID_INPUT" | "DB_ERROR";
  message: string;
};

export async function listVendorsService(
  companyId: string,
  userRole: string,
  options?: { search?: string; activeOnly?: boolean },
): Promise<Result<Vendor[], VendorServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendor:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view vendors." });
  }
  try {
    const rows = await withTenantTransaction(companyId, (tx) =>
      getVendors(tx, companyId, options),
    );
    return Ok(rows);
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch vendors.",
    });
  }
}

export async function createVendorService(
  companyId: string,
  input: CreateVendorInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<Vendor, VendorServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendor:create")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to create vendors." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const created = await insertVendor(tx, {
        organizationId: companyId,
        name: input.name,
        email: input.email || null,
        phone: input.phone || null,
        taxId: input.taxId || null,
        paymentTermsDays: input.paymentTermsDays ?? 30,
        active: true,
      });

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor",
        entityId: created.id,
        action: "create",
        after: { name: created.name, paymentTermsDays: created.paymentTermsDays },
      });

      return Ok(created);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to create vendor.",
    });
  }
}

export async function updateVendorService(
  companyId: string,
  vendorId: string,
  input: UpdateVendorInputSchema,
  userId: string,
  userRole: string,
): Promise<Result<Vendor, VendorServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendor:update")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to update vendors." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const existing = await getVendorById(tx, companyId, vendorId);
      if (!existing) {
        return Err({ code: "NOT_FOUND", message: "Vendor not found." });
      }

      const updated = await updateVendor(tx, companyId, vendorId, {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.email !== undefined ? { email: input.email || null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.taxId !== undefined ? { taxId: input.taxId || null } : {}),
        ...(input.paymentTermsDays !== undefined
          ? { paymentTermsDays: input.paymentTermsDays }
          : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      });

      if (!updated) {
        return Err({ code: "NOT_FOUND", message: "Vendor not found." });
      }

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor",
        entityId: vendorId,
        action: "update",
        before: { name: existing.name, active: existing.active },
        after: { name: updated.name, active: updated.active },
      });

      return Ok(updated);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to update vendor.",
    });
  }
}

export async function deactivateVendorService(
  companyId: string,
  vendorId: string,
  userId: string,
  userRole: string,
): Promise<Result<Vendor, VendorServiceError>> {
  if (!canX(userRole, { id: companyId }, "vendor:delete")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to delete vendors." });
  }
  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const updated = await deactivateVendor(tx, companyId, vendorId);
      if (!updated) {
        return Err({ code: "NOT_FOUND", message: "Vendor not found." });
      }

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "vendor",
        entityId: vendorId,
        action: "delete",
        after: { active: false },
      });

      return Ok(updated);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to archive vendor.",
    });
  }
}
