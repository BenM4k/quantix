import { beforeEach, describe, expect, it, vi } from "vitest";
import { Ok } from "@/lib/server-utils";

const mockRequireTenantContext = vi.fn();
const mockGetPresignedUploadUrl = vi.fn();
const mockGetPresignedDownloadUrl = vi.fn();
const mockDeleteFile = vi.fn();

vi.mock("@/lib/require-tenant-context", () => ({
  requireTenantContext: (...args: unknown[]) => mockRequireTenantContext(...args),
}));
vi.mock("@/services/storage/storage-factory", () => ({
  getStorageProvider: () => ({
    getPresignedUploadUrl: (...args: unknown[]) => mockGetPresignedUploadUrl(...args),
    getPresignedDownloadUrl: (...args: unknown[]) => mockGetPresignedDownloadUrl(...args),
    deleteFile: (...args: unknown[]) => mockDeleteFile(...args),
  }),
}));

import {
  deleteStorageFileAction,
  getPresignedDownloadUrlAction,
  getPresignedUploadUrlAction,
} from "@/services/storage/storage.actions";
import { clearRateLimitStore } from "@/services/abuse/rate-limiter";

describe("storage.actions", () => {
  beforeEach(() => {
    clearRateLimitStore();
    mockRequireTenantContext.mockReset();
    mockGetPresignedUploadUrl.mockReset();
    mockGetPresignedDownloadUrl.mockReset();
    mockDeleteFile.mockReset();

    mockRequireTenantContext.mockResolvedValue(
      Ok({ userId: "user-1", organizationId: "org-a", role: "owner" }),
    );
  });

  it("prefixes uploads with active organizationId and validates MIME/size/path traversal", async () => {
    mockGetPresignedUploadUrl.mockResolvedValue(
      Ok({ uploadUrl: "https://r2/put", publicUrl: "https://cdn/k", key: "org-a/products/p.webp" }),
    );

    const validRes = await getPresignedUploadUrlAction({
      filename: "product.webp",
      contentType: "image/webp",
      folder: "products",
      fileSizeBytes: 120_000,
    });

    expect(validRes.ok).toBe(true);
    expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith(
      "product.webp",
      "image/webp",
      "org-a/products",
    );

    const traversalRes = await getPresignedUploadUrlAction({
      filename: "../evil.png",
      contentType: "image/png",
      folder: "products",
    });
    const badMimeRes = await getPresignedUploadUrlAction({
      filename: "payload.html",
      contentType: "text/html",
      folder: "products",
    });
    const tooLargeRes = await getPresignedUploadUrlAction({
      filename: "huge.png",
      contentType: "image/png",
      folder: "products",
      fileSizeBytes: 10 * 1024 * 1024,
    });

    expect(traversalRes.ok).toBe(false);
    expect(badMimeRes.ok).toBe(false);
    expect(tooLargeRes.ok).toBe(false);
  });

  it("blocks cross-tenant download and delete requests while allowing active org keys", async () => {
    const crossDownload = await getPresignedDownloadUrlAction("org-b/products/secret.png");
    const crossDelete = await deleteStorageFileAction("org-b/products/secret.png");

    expect(crossDownload).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Forbidden: file does not belong to active organization" },
    });
    expect(crossDelete).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Forbidden: file does not belong to active organization" },
    });
    expect(mockGetPresignedDownloadUrl).not.toHaveBeenCalled();
    expect(mockDeleteFile).not.toHaveBeenCalled();

    mockGetPresignedDownloadUrl.mockResolvedValue(Ok("https://r2/signed-get"));
    mockDeleteFile.mockResolvedValue(Ok(undefined));

    const ownDownload = await getPresignedDownloadUrlAction("org-a/products/item.png");
    const ownDelete = await deleteStorageFileAction("org-a/products/item.png");

    expect(ownDownload).toEqual({ ok: true, value: "https://r2/signed-get" });
    expect(ownDelete).toEqual({ ok: true, value: undefined });
  });

  it("returns RATE_LIMITED after exceeding upload presign limit", async () => {
    mockGetPresignedUploadUrl.mockResolvedValue(
      Ok({ uploadUrl: "https://r2/put", publicUrl: "https://cdn/k", key: "org-a/products/p.webp" }),
    );

    for (let i = 0; i < 40; i++) {
      const okRes = await getPresignedUploadUrlAction({
        filename: "item.webp",
        contentType: "image/webp",
        folder: "products",
      });
      expect(okRes.ok).toBe(true);
    }

    const blockedRes = await getPresignedUploadUrlAction({
      filename: "item.webp",
      contentType: "image/webp",
      folder: "products",
    });

    expect(blockedRes).toEqual({
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message: "Upload rate limit exceeded. Please try again shortly.",
      },
    });
  });
});
