import "server-only";

import { and, desc, eq } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import { auditLog, type AuditLog } from "@/services/drizzle/schemas";

export async function getAuditLogsForEntity(
  tx: Tx,
  organizationId: string,
  entityType: string,
  entityId: string,
): Promise<AuditLog[]> {
  return tx
    .select()
    .from(auditLog)
    .where(
      and(
        eq(auditLog.organizationId, organizationId),
        eq(auditLog.entityType, entityType),
        eq(auditLog.entityId, entityId),
      ),
    )
    .orderBy(desc(auditLog.createdAt));
}

export async function getRecentAuditLogs(
  tx: Tx,
  organizationId: string,
  limit = 50,
): Promise<AuditLog[]> {
  return tx
    .select()
    .from(auditLog)
    .where(eq(auditLog.organizationId, organizationId))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}
