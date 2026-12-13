import "server-only";

import type { Tx } from "@/services/drizzle";
import { creditNote, type CreditNote, type NewCreditNote } from "@/services/drizzle/schemas";

export async function insertCreditNote(
  tx: Tx,
  data: Omit<NewCreditNote, "id" | "createdAt" | "updatedAt">,
): Promise<CreditNote> {
  const [created] = await tx.insert(creditNote).values(data).returning();
  return created;
}
