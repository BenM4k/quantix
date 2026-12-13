import "server-only";

import { and, asc, desc, eq, ilike, sql } from "drizzle-orm";
import type { Tx } from "@/services/drizzle";
import {
  ledgerAccount,
  vendor,
  vendorBill,
  vendorBillLine,
  vendorPayment,
  type LedgerAccount,
  type NewVendorBill,
  type NewVendorBillLine,
  type NewVendorPayment,
  type VendorBill,
  type VendorBillLine,
  type VendorBillStatus,
  type VendorPayment,
} from "@/services/drizzle/schemas";

export type VendorBillSummary = VendorBill & {
  vendorName: string;
  amountPaid: string;
};

export type VendorBillDetail = VendorBill & {
  vendorName: string;
  vendorEmail: string | null;
  lines: VendorBillLine[];
  payments: VendorPayment[];
};

export async function getVendorBills(
  tx: Tx,
  organizationId: string,
  options?: { search?: string; status?: string; vendorId?: string },
): Promise<VendorBillSummary[]> {
  const conditions = [eq(vendorBill.organizationId, organizationId)];
  if (options?.status && options.status !== "all") {
    conditions.push(eq(vendorBill.status, options.status as VendorBillStatus));
  }
  if (options?.vendorId && options.vendorId !== "all") {
    conditions.push(eq(vendorBill.vendorId, options.vendorId));
  }
  if (options?.search?.trim()) {
    conditions.push(ilike(vendorBill.billNumber, `%${options.search.trim()}%`));
  }

  const rows = await tx
    .select({
      id: vendorBill.id,
      organizationId: vendorBill.organizationId,
      vendorId: vendorBill.vendorId,
      fiscalPeriodId: vendorBill.fiscalPeriodId,
      billNumber: vendorBill.billNumber,
      vendorInvoiceRef: vendorBill.vendorInvoiceRef,
      status: vendorBill.status,
      billDate: vendorBill.billDate,
      dueDate: vendorBill.dueDate,
      subtotal: vendorBill.subtotal,
      taxTotal: vendorBill.taxTotal,
      total: vendorBill.total,
      journalEntryId: vendorBill.journalEntryId,
      sourcePurchaseOrderId: vendorBill.sourcePurchaseOrderId,
      notes: vendorBill.notes,
      idempotencyKey: vendorBill.idempotencyKey,
      createdBy: vendorBill.createdBy,
      createdAt: vendorBill.createdAt,
      updatedAt: vendorBill.updatedAt,
      vendorName: vendor.name,
      amountPaid: sql<string>`COALESCE((
        SELECT SUM(${vendorPayment.amount})
        FROM ${vendorPayment}
        WHERE ${vendorPayment.vendorBillId} = ${vendorBill.id}
          AND ${vendorPayment.organizationId} = ${organizationId}
      ), 0)::text`,
    })
    .from(vendorBill)
    .leftJoin(
      vendor,
      and(eq(vendor.id, vendorBill.vendorId), eq(vendor.organizationId, organizationId)),
    )
    .where(and(...conditions))
    .orderBy(desc(vendorBill.createdAt));

  return rows.map((r) => ({
    ...r,
    vendorName: r.vendorName ?? "Unknown",
    amountPaid: r.amountPaid ?? "0",
  }));
}

export async function getVendorBillById(
  tx: Tx,
  organizationId: string,
  billId: string,
): Promise<VendorBillDetail | undefined> {
  const [header] = await tx
    .select({
      bill: vendorBill,
      vendorName: vendor.name,
      vendorEmail: vendor.email,
    })
    .from(vendorBill)
    .leftJoin(
      vendor,
      and(eq(vendor.id, vendorBill.vendorId), eq(vendor.organizationId, organizationId)),
    )
    .where(and(eq(vendorBill.organizationId, organizationId), eq(vendorBill.id, billId)))
    .limit(1);

  if (!header) return undefined;

  const [lines, payments] = await Promise.all([
    tx
      .select()
      .from(vendorBillLine)
      .where(
        and(
          eq(vendorBillLine.organizationId, organizationId),
          eq(vendorBillLine.vendorBillId, billId),
        ),
      )
      .orderBy(asc(vendorBillLine.lineOrder)),
    tx
      .select()
      .from(vendorPayment)
      .where(
        and(
          eq(vendorPayment.organizationId, organizationId),
          eq(vendorPayment.vendorBillId, billId),
        ),
      )
      .orderBy(desc(vendorPayment.paidAt)),
  ]);

  return {
    ...header.bill,
    vendorName: header.vendorName ?? "Unknown",
    vendorEmail: header.vendorEmail ?? null,
    lines,
    payments,
  };
}

export async function getVendorBillByIdempotencyKey(
  tx: Tx,
  organizationId: string,
  idempotencyKey: string,
): Promise<VendorBill | undefined> {
  const [row] = await tx
    .select()
    .from(vendorBill)
    .where(
      and(
        eq(vendorBill.organizationId, organizationId),
        eq(vendorBill.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);
  return row;
}

export async function insertVendorBillWithLines(
  tx: Tx,
  header: NewVendorBill,
  lines: Omit<NewVendorBillLine, "vendorBillId">[],
): Promise<VendorBill> {
  const [created] = await tx.insert(vendorBill).values(header).returning();
  if (lines.length > 0) {
    await tx.insert(vendorBillLine).values(
      lines.map((l) => ({
        ...l,
        vendorBillId: created.id,
      })),
    );
  }
  return created;
}

export async function updateVendorBill(
  tx: Tx,
  organizationId: string,
  billId: string,
  data: Partial<Omit<NewVendorBill, "id" | "organizationId">>,
): Promise<VendorBill | undefined> {
  const [updated] = await tx
    .update(vendorBill)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(vendorBill.organizationId, organizationId), eq(vendorBill.id, billId)))
    .returning();
  return updated;
}

export async function getVendorPaymentByIdempotencyKey(
  tx: Tx,
  organizationId: string,
  idempotencyKey: string,
): Promise<VendorPayment | undefined> {
  const [row] = await tx
    .select()
    .from(vendorPayment)
    .where(
      and(
        eq(vendorPayment.organizationId, organizationId),
        eq(vendorPayment.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);
  return row;
}

export async function insertVendorPayment(
  tx: Tx,
  data: NewVendorPayment,
): Promise<VendorPayment> {
  const [created] = await tx.insert(vendorPayment).values(data).returning();
  return created;
}

export async function getVendorBillPaymentTotal(
  tx: Tx,
  organizationId: string,
  billId: string,
): Promise<number> {
  const [row] = await tx
    .select({
      total: sql<string>`COALESCE(SUM(${vendorPayment.amount}), 0)::text`,
    })
    .from(vendorPayment)
    .where(
      and(
        eq(vendorPayment.organizationId, organizationId),
        eq(vendorPayment.vendorBillId, billId),
      ),
    );
  return Number(row?.total ?? 0);
}

export async function getActiveExpenseAccounts(
  tx: Tx,
  organizationId: string,
): Promise<LedgerAccount[]> {
  return tx
    .select()
    .from(ledgerAccount)
    .where(
      and(
        eq(ledgerAccount.organizationId, organizationId),
        eq(ledgerAccount.type, "expense"),
        eq(ledgerAccount.isActive, true),
      ),
    )
    .orderBy(asc(ledgerAccount.code));
}
