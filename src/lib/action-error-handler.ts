import "server-only";

import * as Sentry from "@sentry/nextjs";
import { logger } from "@/lib/logger";
import { Err, type Result } from "@/lib/server-utils";

function isNextControlFlowError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return false;
  }
  const digest = (error as { digest?: unknown }).digest;
  return (
    typeof digest === "string" &&
    (digest.startsWith("NEXT_REDIRECT") ||
      digest.startsWith("NEXT_HTTP_ERROR_FALLBACK"))
  );
}

export interface ActionErrorHandlerOptions {
  actionName: string;
  userId?: string;
  userRole?: string;
  organizationId?: string;
  fallbackMessage?: string;
}

export async function withActionErrorHandling<
  T,
  E extends { code: string; message: string },
>(
  options: ActionErrorHandlerOptions,
  fn: () => Promise<Result<T, E>>,
): Promise<Result<T, E | { code: "INTERNAL_ERROR"; message: string }>> {
  try {
    return await fn();
  } catch (error: unknown) {
    if (isNextControlFlowError(error)) {
      throw error;
    }

    logger.error("Unhandled exception in Server Action", {
      actionName: options.actionName,
      userRole: options.userRole,
      organizationId: options.organizationId,
      error,
    });

    try {
      Sentry.withScope((scope) => {
        if (options.userId) {
          scope.setUser({ id: options.userId });
        }
        scope.setTag("action_name", options.actionName);
        if (options.userRole) {
          scope.setTag("user_role", options.userRole);
        }
        if (options.organizationId) {
          scope.setTag("organization_id", options.organizationId);
        }
        Sentry.captureException(error);
      });
    } catch {
      // Never mask safe error return if Sentry capture fails
    }

    return Err({
      code: "INTERNAL_ERROR",
      message:
        options.fallbackMessage ??
        "An unexpected error occurred. Please try again.",
    });
  }
}
