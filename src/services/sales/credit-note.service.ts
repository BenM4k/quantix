import "server-only";

import { withTenantTransaction } from "@/lib/tenant-context";
import { canX } from "@/lib/permissions";
import { Err, Ok, type Result } from "@/lib/server-utils";
import { getInvoiceDetailById, getLedgerAccountByCodes } from "@/dal/invoices/queries";
import { SYSTEM_GL_CODES } from "@/dal/ledger-account/mutations";
import {
  getCreditNotesByInvoiceId,
  getInvoiceCreditNoteTotal,
} from "@/dal/credit-notes/queries";
import { insertCreditNote } from "@/dal/credit-notes/mutations";
import { getCompanyWarehouse } from "@/dal/warehouse/queries";
import { getInvoiceSaleMovements, getProductStockSummary } from "@/dal/stock/queries";
import { getProductById } from "@/dal/product/queries";
import { insertAuditLog } from "@/dal/audit/mutations";
import { createJournalEntryCore } from "@/services/accounting/journal-entry.service";
import { recordMovementCore } from "@/services/inventory/stock-ledger.service";
import type { CreditNote } from "@/services/drizzle/schemas";
import type { SalesServiceError } from "./quote.service";

export interface CreditNoteRestockLineInput {
  productId: string;
  quantity: number;
}

export interface CreateCreditNoteInput {
  invoiceId: string;
  amount: number;
  reason: string;
  issueDate?: string;
  restockLines?: CreditNoteRestockLineInput[];
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

export async function createCreditNoteService(
  companyId: string,
  input: CreateCreditNoteInput,
  userId: string,
  userRole?: string,
): Promise<Result<CreditNote, SalesServiceError>> {
  if (userRole && !canX(userRole, { id: companyId }, "invoice:void")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to issue credit notes." });
  }

  if (input.amount <= 0) {
    return Err({ code: "INVALID_INPUT", message: "Credit note amount must be greater than zero." });
  }

  if (!input.reason || input.reason.trim() === "") {
    return Err({ code: "INVALID_INPUT", message: "A reason is required to issue a credit note." });
  }

  try {
    return await withTenantTransaction(companyId, async (tx) => {
      const inv = await getInvoiceDetailById(tx, companyId, input.invoiceId);
      if (!inv) {
        return Err({ code: "NOT_FOUND", message: "Invoice not found." });
      }

      if (inv.status === "void") {
        return Err({
          code: "INVALID_STATUS",
          message: "Cannot issue a credit note against a voided invoice.",
        });
      }

      const alreadyCredited = await getInvoiceCreditNoteTotal(tx, companyId, input.invoiceId);
      const remainingCreditable = roundMoney(Number(inv.total) - alreadyCredited);
      if (input.amount > remainingCreditable + 0.0001) {
        return Err({
          code: "INVALID_INPUT",
          message: `Credit note amount (${input.amount.toFixed(2)}) exceeds remaining creditable total (${remainingCreditable.toFixed(2)}).`,
        });
      }

      const arAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.ACCOUNTS_RECEIVABLE, "1100"]);
      const revAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.SALES_REVENUE, "4000"]);
      const taxAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.TAX_PAYABLE, "2200"]);
      const cogsAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.COGS, "5000"]);
      const invAcc = await getLedgerAccountByCodes(tx, companyId, [SYSTEM_GL_CODES.INVENTORY, "1300"]);

      if (!arAcc || !revAcc || !taxAcc || !cogsAcc || !invAcc) {
        return Err({
          code: "INVALID_INPUT",
          message: "Required Chart of Accounts GL codes not configured.",
        });
      }

      const invTotal = Number(inv.total);
      const invTax = Number(inv.taxTotal);
      const taxRatio = invTotal > 0 ? invTax / invTotal : 0;
      const taxCredit = roundMoney(input.amount * taxRatio);
      const revCredit = roundMoney(input.amount - taxCredit);

      const jeLines: Array<{
        accountId: string;
        debit: number;
        credit: number;
        description: string;
      }> = [];

      if (revCredit > 0) {
        jeLines.push({
          accountId: revAcc.id,
          debit: revCredit,
          credit: 0,
          description: `Revenue credit for Invoice ${inv.invoiceNumber}`,
        });
      }
      if (taxCredit > 0) {
        jeLines.push({
          accountId: taxAcc.id,
          debit: taxCredit,
          credit: 0,
          description: `Tax reversal for Invoice ${inv.invoiceNumber}`,
        });
      }
      jeLines.push({
        accountId: arAcc.id,
        debit: 0,
        credit: roundMoney(input.amount),
        description: `AR credit note for Invoice ${inv.invoiceNumber}`,
      });

      // Optional restock at historical COGS cost
      let restockCogs = 0;
      if (input.restockLines && input.restockLines.length > 0) {
        const defaultWh = await getCompanyWarehouse(tx, companyId);
        const saleMovements = await getInvoiceSaleMovements(tx, companyId, input.invoiceId);
        const cogsCostByProduct = new Map<string, number>();
        for (const mov of saleMovements) {
          if (!cogsCostByProduct.has(mov.productId)) {
            cogsCostByProduct.set(mov.productId, Number(mov.unitCost));
          }
        }

        for (const line of input.restockLines) {
          let unitCost = cogsCostByProduct.get(line.productId);
          if (unitCost === undefined && defaultWh) {
            const summary = await getProductStockSummary(
              tx,
              companyId,
              line.productId,
              defaultWh.id,
            );
            if (summary) unitCost = Number(summary.averageCost);
          }
          if (unitCost === undefined) {
            const prod = await getProductById(tx, companyId, line.productId);
            unitCost = prod ? Number(prod.costPrice) : 0;
          }

          const movRes = await recordMovementCore(
            tx,
            companyId,
            {
              productId: line.productId,
              warehouseId: defaultWh?.id,
              movementType: "sale_reversal",
              quantity: line.quantity,
              unitCost,
              sourceType: "credit_note",
              sourceId: input.invoiceId,
              reason: `Credit Note for Invoice ${inv.invoiceNumber}: ${input.reason}`,
            },
            userId,
          );

          if (!movRes.ok) {
            return Err({
              code: "INVALID_INPUT",
              message: `Failed to restock product ${line.productId}: ${movRes.error.message}`,
            });
          }

          restockCogs += roundMoney(line.quantity * Number(movRes.value.unitCost));
        }

        if (restockCogs > 0) {
          jeLines.push({
            accountId: invAcc.id,
            debit: restockCogs,
            credit: 0,
            description: `Inventory return for Invoice ${inv.invoiceNumber}`,
          });
          jeLines.push({
            accountId: cogsAcc.id,
            debit: 0,
            credit: restockCogs,
            description: `COGS reversal for Invoice ${inv.invoiceNumber}`,
          });
        }
      }

      const entryDate = input.issueDate || new Date().toISOString().split("T")[0];
      const jeRes = await createJournalEntryCore(
        tx,
        companyId,
        {
          entryDate,
          description: `Credit Note for Invoice ${inv.invoiceNumber}: ${input.reason}`,
          sourceType: "adjustment",
          sourceId: input.invoiceId,
          lines: jeLines,
        },
        userId,
      );

      if (!jeRes.ok) {
        return Err({
          code: "INVALID_INPUT",
          message: `Journal entry posting failed: ${jeRes.error.message}`,
        });
      }

      const created = await insertCreditNote(tx, {
        organizationId: companyId,
        invoiceId: input.invoiceId,
        amount: String(roundMoney(input.amount)),
        reason: input.reason.trim(),
        journalEntryId: jeRes.value.id,
        createdBy: userId,
      });

      await insertAuditLog(tx, {
        organizationId: companyId,
        userId,
        entityType: "credit_note",
        entityId: created.id,
        action: "create",
        after: {
          invoiceId: input.invoiceId,
          amount: String(roundMoney(input.amount)),
          reason: input.reason.trim(),
          restockCogs,
        },
      });

      return Ok(created);
    });
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to create credit note.",
    });
  }
}

export async function getCreditNotesForInvoiceService(
  companyId: string,
  userRole: string,
  invoiceId: string,
): Promise<Result<CreditNote[], SalesServiceError>> {
  if (!canX(userRole, { id: companyId }, "invoice:view")) {
    return Err({ code: "FORBIDDEN", message: "Permission denied to view credit notes." });
  }

  try {
    const rows = await withTenantTransaction(companyId, (tx) =>
      getCreditNotesByInvoiceId(tx, companyId, invoiceId),
    );
    return Ok(rows);
  } catch (cause) {
    return Err({
      code: "DB_ERROR",
      message: cause instanceof Error ? cause.message : "Failed to fetch credit notes.",
    });
  }
}
