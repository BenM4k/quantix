import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import { creditNote, type CreditNote } from "@/services/drizzle/schemas";

export async function getCreditNotesByInvoiceId(
  tx: Tx,
  organizationId: string,
  invoiceId: string,
): Promise<CreditNote[]> {
  return tx
    .select()
    .from(creditNote)
    .where(
      and(
        eq(creditNote.organizationId, organizationId),
        eq(creditNote.invoiceId, invoiceId),
      ),
    )
    .orderBy(desc(creditNote.createdAt));
}

export async function getInvoiceCreditNoteTotal(
  tx: Tx,
  organizationId: string,
  invoiceId: string,
): Promise<number> {
  const [row] = await tx
    .select({
      total: sql<string>`COALESCE(SUM(${creditNote.amount}), 0)::text`,
    })
    .from(creditNote)
    .where(
      and(
        eq(creditNote.organizationId, organizationId),
        eq(creditNote.invoiceId, invoiceId),
      ),
    );

  return Number(row?.total ?? 0);
}
