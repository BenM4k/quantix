"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { requireTenantContext } from "@/lib/require-tenant-context";
import {
  createVendorSchema,
  updateVendorSchema,
  type CreateVendorInputSchema,
  type UpdateVendorInputSchema,
} from "@/lib/schemas/purchasing";
import {
  createVendorService,
  deactivateVendorService,
  updateVendorService,
} from "@/services/purchasing/vendor.service";

export async function createVendorAction(
  companyId: string,
  input: CreateVendorInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = createVendorSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid vendor input." };
  }

  const res = await createVendorService(
    ctx.value.organizationId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendors(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/vendors`);
  return { ok: true as const, data: res.value };
}

export async function updateVendorAction(
  companyId: string,
  vendorId: string,
  input: UpdateVendorInputSchema,
) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const parsed = updateVendorSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message || "Invalid vendor input." };
  }

  const res = await updateVendorService(
    ctx.value.organizationId,
    vendorId,
    parsed.data,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendors(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/vendors`);
  return { ok: true as const, data: res.value };
}

export async function deleteVendorAction(companyId: string, vendorId: string) {
  const ctx = await requireTenantContext();
  if (!ctx.ok) return { ok: false as const, error: ctx.error.message };
  if (companyId && companyId !== ctx.value.organizationId) {
    return { ok: false as const, error: "Forbidden: organization mismatch." };
  }

  const res = await deactivateVendorService(
    ctx.value.organizationId,
    vendorId,
    ctx.value.userId,
    ctx.value.role,
  );
  if (!res.ok) return { ok: false as const, error: res.error.message };

  updateTag(CACHE_TAGS.vendors(ctx.value.organizationId));
  updateTag(CACHE_TAGS.moduleKpis(ctx.value.organizationId));
  revalidatePath(`/${ctx.value.organizationId}/purchasing/vendors`);
  return { ok: true as const, data: res.value };
}
