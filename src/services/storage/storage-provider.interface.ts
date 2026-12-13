import { Result } from "@/lib/server-utils";

export type StorageError = {
  code:
    | "PRESIGN_FAILED"
    | "DELETE_FAILED"
    | "INVALID_INPUT"
    | "FORBIDDEN"
    | "RATE_LIMITED";
  message: string;
};

export interface PresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  headers?: Record<string, string>;
}

export interface IStorageProvider {
  /**
   * Generates a presigned upload URL for direct client-to-storage PUT upload.
   */
  getPresignedUploadUrl(
    filename: string,
    contentType: string,
    folder?: string,
  ): Promise<Result<PresignedUploadResult, StorageError>>;

  /**
   * Generates a short-lived presigned download URL for a private object key.
   */
  getPresignedDownloadUrl(
    key: string,
    expiresInSeconds?: number,
  ): Promise<Result<string, StorageError>>;

  /**
   * Uploads a server-generated buffer (e.g. PDF) directly to storage.
   */
  uploadBuffer(
    key: string,
    buffer: Uint8Array,
    contentType: string,
  ): Promise<Result<string, StorageError>>;

  /**
   * Deletes an object from storage by its key or public URL.
   */
  deleteFile(keyOrUrl: string): Promise<Result<void, StorageError>>;
}
