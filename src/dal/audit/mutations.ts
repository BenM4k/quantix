import "server-only";

import type { Tx } from "@/services/drizzle";
import { auditLog, type AuditAction, type AuditLog } from "@/services/drizzle/schemas";

export interface InsertAuditLogInput {
  organizationId: string;
  userId?: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  correlationId?: string | null;
}

export async function insertAuditLog(
  tx: Tx,
  input: InsertAuditLogInput,
): Promise<AuditLog> {
  const [row] = await tx
    .insert(auditLog)
    .values({
      organizationId: input.organizationId,
      userId: input.userId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      before: input.before ?? null,
      after: input.after ?? null,
      correlationId: input.correlationId ?? null,
    })
    .returning();

  return row;
}
