"use server";

import { z } from "zod";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { Err, type Result } from "@/lib/server-utils";
import { checkRateLimit } from "@/services/abuse/rate-limiter";
import { getStorageProvider } from "./storage-factory";
import {
  type PresignedUploadResult,
  type StorageError,
} from "./storage-provider.interface";

const ALLOWED_FOLDERS = [
  "products",
  "warehouses",
  "avatars",
  "invoices",
  "attachments",
  "uploads",
] as const;

const ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
] as const;

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const presignUploadSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, "Filename is required")
    .max(255)
    .refine((name) => !name.includes("..") && !name.includes("/") && !name.includes("\\"), {
      message: "Invalid filename",
    }),
  contentType: z.enum(ALLOWED_CONTENT_TYPES),
  folder: z.enum(ALLOWED_FOLDERS).optional(),
  fileSizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional(),
});

function extractStorageKey(keyOrUrl: string): string {
  const trimmed = keyOrUrl.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.pathname.replace(/^\/+/, "");
    } catch {
      return "";
    }
  }
  return trimmed.replace(/^\/uploads\//, "").replace(/^\/+/, "");
}

export async function getPresignedUploadUrlAction(input: {
  filename: string;
  contentType: string;
  folder?: string;
  fileSizeBytes?: number;
}): Promise<Result<PresignedUploadResult, StorageError>> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({
      code: "PRESIGN_FAILED",
      message: "Authentication and active organization required to upload assets",
    });
  }

  const rateLimit = await checkRateLimit(
    "storage_upload",
    `${ctx.value.organizationId}:${ctx.value.userId}`,
  );
  if (!rateLimit.allowed) {
    return Err({
      code: "RATE_LIMITED",
      message: "Upload rate limit exceeded. Please try again shortly.",
    });
  }

  const parsed = presignUploadSchema.safeParse(input);
  if (!parsed.success) {
    return Err({
      code: "INVALID_INPUT",
      message: parsed.error.issues[0]?.message || "Invalid upload parameters",
    });
  }

  const folder = parsed.data.folder ?? "uploads";
  const tenantFolder = `${ctx.value.organizationId}/${folder}`;

  const provider = getStorageProvider();
  return provider.getPresignedUploadUrl(
    parsed.data.filename,
    parsed.data.contentType,
    tenantFolder,
  );
}

export async function getPresignedDownloadUrlAction(
  keyOrUrl: string,
): Promise<Result<string, StorageError>> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({
      code: "FORBIDDEN",
      message: "Authentication required to access assets",
    });
  }

  const key = extractStorageKey(keyOrUrl);
  if (!key || key.includes("..") || !key.startsWith(`${ctx.value.organizationId}/`)) {
    return Err({
      code: "FORBIDDEN",
      message: "Forbidden: file does not belong to active organization",
    });
  }

  const provider = getStorageProvider();
  return provider.getPresignedDownloadUrl(key);
}

export async function deleteStorageFileAction(
  keyOrUrl: string,
): Promise<Result<void, StorageError>> {
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    return Err({
      code: "DELETE_FAILED",
      message: "Authentication required to delete assets",
    });
  }

  const key = extractStorageKey(keyOrUrl);
  if (!key || key.includes("..") || !key.startsWith(`${ctx.value.organizationId}/`)) {
    return Err({
      code: "FORBIDDEN",
      message: "Forbidden: file does not belong to active organization",
    });
  }

  const provider = getStorageProvider();
  return provider.deleteFile(key);
}
