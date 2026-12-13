import { beforeEach, describe, expect, it, vi } from "vitest";
import { Ok } from "@/lib/server-utils";

const mockRequireTenantContext = vi.fn();
const mockCreateInvoiceService = vi.fn();
const mockVoidInvoiceService = vi.fn();
const mockRecordPaymentService = vi.fn();
const mockCreateCreditNoteService = vi.fn();
const mockInngestSend = vi.fn();

vi.mock("@/lib/require-tenant-context", () => ({
  requireTenantContext: (...args: unknown[]) => mockRequireTenantContext(...args),
}));
vi.mock("@/services/sales/invoice.service", () => ({
  createInvoiceService: (...args: unknown[]) => mockCreateInvoiceService(...args),
  voidInvoiceService: (...args: unknown[]) => mockVoidInvoiceService(...args),
}));
vi.mock("@/services/sales/payment.service", () => ({
  recordPaymentService: (...args: unknown[]) => mockRecordPaymentService(...args),
}));
vi.mock("@/services/sales/credit-note.service", () => ({
  createCreditNoteService: (...args: unknown[]) => mockCreateCreditNoteService(...args),
}));
vi.mock("@/lib/inngest", () => ({
  inngest: {
    send: (...args: unknown[]) => mockInngestSend(...args),
  },
}));

import {
  createCreditNoteAction,
  createInvoiceAction,
  recordPaymentAction,
  sendInvoiceEmailAction,
  voidInvoiceAction,
} from "@/app/(app)/[companyId]/sales/invoices/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("sales/invoices Server Actions", () => {
  beforeEach(() => {
    mockRequireTenantContext.mockReset();
    mockCreateInvoiceService.mockReset();
    mockVoidInvoiceService.mockReset();
    mockRecordPaymentService.mockReset();
    mockCreateCreditNoteService.mockReset();
    mockInngestSend.mockReset();

    mockRequireTenantContext.mockResolvedValue(
      Ok({ userId: "user-1", organizationId: "org-a", role: "owner" }),
    );
  });

  it("rejects mismatched client companyId on all invoice actions (IDOR defense)", async () => {
    const createRes = await createInvoiceAction("org-b", {
      customerId: "cust-1",
      issueDate: "2026-08-01",
      dueDate: "2026-08-31",
      lines: [{ productId: "prod-1", description: "Item", quantity: 1, unitPrice: 10 }],
    });
    const voidRes = await voidInvoiceAction("org-b", VALID_UUID, "Duplicate");
    const payRes = await recordPaymentAction("org-b", VALID_UUID, {
      amount: 50,
      method: "cash",
    });

    expect(createRes).toEqual({ ok: false, error: "Forbidden: organization mismatch." });
    expect(voidRes).toEqual({ ok: false, error: "Forbidden: organization mismatch." });
    expect(payRes).toEqual({ ok: false, error: "Forbidden: organization mismatch." });
    expect(mockCreateInvoiceService).not.toHaveBeenCalled();
    expect(mockVoidInvoiceService).not.toHaveBeenCalled();
    expect(mockRecordPaymentService).not.toHaveBeenCalled();
  });

  it("rejects invalid Zod inputs at the action boundary before calling services", async () => {
    const badPayAmount = await recordPaymentAction("org-a", VALID_UUID, {
      amount: -10,
      method: "cash",
    });
    const badInvoiceId = await voidInvoiceAction("org-a", "not-a-uuid", "Reason");
    const emptyReason = await voidInvoiceAction("org-a", VALID_UUID, "   ");

    expect(badPayAmount.ok).toBe(false);
    expect(badInvoiceId).toEqual({ ok: false, error: "Invalid invoice ID" });
    expect(emptyReason.ok).toBe(false);
    expect(mockRecordPaymentService).not.toHaveBeenCalled();
    expect(mockVoidInvoiceService).not.toHaveBeenCalled();
  });

  it("forwards authoritative ctx.value.organizationId to services on valid calls", async () => {
    mockCreateInvoiceService.mockResolvedValue(Ok({ id: VALID_UUID }));

    const res = await createInvoiceAction("org-a", {
      customerId: "cust-1",
      issueDate: "2026-08-01",
      dueDate: "2026-08-31",
      lines: [{ productId: "prod-1", description: "Item", quantity: 2, unitPrice: 25 }],
    });

    expect(res).toEqual({ ok: true, data: { id: VALID_UUID } });
    expect(mockCreateInvoiceService).toHaveBeenCalledWith(
      "org-a",
      expect.objectContaining({ customerId: "cust-1" }),
      "user-1",
      "owner",
    );
  });

  it("enqueues invoice email and creates credit notes scoped to ctx.value.organizationId", async () => {
    mockInngestSend.mockResolvedValue(undefined);
    mockCreateCreditNoteService.mockResolvedValue(Ok({ id: "cn-1" }));

    const emailRes = await sendInvoiceEmailAction("org-a", VALID_UUID);
    expect(emailRes).toEqual({ ok: true });
    expect(mockInngestSend).toHaveBeenCalledWith({
      name: "invoice/email.send",
      data: { invoiceId: VALID_UUID, companyId: "org-a" },
    });

    const cnRes = await createCreditNoteAction("org-a", {
      invoiceId: VALID_UUID,
      amount: 25,
      reason: "Partial refund",
    });
    expect(cnRes).toEqual({ ok: true, data: { id: "cn-1" } });
    expect(mockCreateCreditNoteService).toHaveBeenCalledWith(
      "org-a",
      expect.objectContaining({ invoiceId: VALID_UUID, amount: 25 }),
      "user-1",
      "owner",
    );
  });
});
