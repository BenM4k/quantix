import "server-only";

import { Ok, Err, Result } from "@/lib/server-utils";
import {
  IStorageProvider,
  PresignedUploadResult,
  StorageError,
} from "../storage-provider.interface";

export class LocalStorageProvider implements IStorageProvider {
  async getPresignedUploadUrl(
    filename: string,
    _contentType: string,
    folder = "uploads",
  ): Promise<Result<PresignedUploadResult, StorageError>> {
    const safeName = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const normalizedFolder = folder.replace(/^\/+|\/+$/g, "");
    const key = normalizedFolder ? `${normalizedFolder}/${safeName}` : safeName;
    const url = `/uploads/${key}`;

    return Ok({
      uploadUrl: url,
      publicUrl: url,
      key,
    });
  }

  async getPresignedDownloadUrl(
    key: string,
    _expiresInSeconds = 900,
  ): Promise<Result<string, StorageError>> {
    if (!key) {
      return Err({ code: "INVALID_INPUT", message: "Storage key is required" });
    }
    return Ok(`/uploads/${key.replace(/^\/+/, "")}`);
  }

  async uploadBuffer(
    key: string,
    _buffer: Uint8Array,
    _contentType: string,
  ): Promise<Result<string, StorageError>> {
    const cleanKey = key.replace(/^\/+/, "");
    return Ok(cleanKey);
  }

  async deleteFile(_keyOrUrl: string): Promise<Result<void, StorageError>> {
    return Ok(undefined);
  }
}
