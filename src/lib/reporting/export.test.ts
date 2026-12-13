import { describe, expect, it } from "vitest";
import { buildCsvDocument } from "@/lib/reporting/export-csv";
import { renderReportPdfBuffer } from "@/lib/reporting/export-pdf";
import { renderInvoicePdfBuffer } from "@/lib/reporting/invoice-pdf";
import type { InvoiceDetailWithLines } from "@/dal/invoices/queries";

describe("reporting export utilities", () => {
  it("neutralizes CSV formula injection prefixes and escapes commas/quotes", () => {
    const csv = buildCsvDocument(
      ["Account", "Note", "Amount"],
      [
        ["=SUM(A1:A2)", "Normal, text", 100],
        ["+1+1", 'Quoted "value"', -25],
      ],
    );

    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain('"+1+1"'.replace(/"/g, "") ? "'+1+1" : "");
    expect(csv).toContain('"Normal, text"');
    expect(csv).toContain('"Quoted ""value"""');
  });

  it("renders valid PDF bytes for reports", async () => {
    const bytes = await renderReportPdfBuffer({
      title: "Profit & Loss Statement",
      subtitle: "Period: 2026-08-01 to 2026-08-31",
      companyName: "Quantix Corp",
      summaryLines: [{ label: "Net Income", value: "$450.00" }],
      columns: ["Section", "Code", "Account", "Amount"],
      rows: [["Revenue", "4010", "Sales Revenue", "$1,000.00"]],
    });

    const header = Buffer.from(bytes.slice(0, 5)).toString("utf8");
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(500);
  });

  it("renders valid PDF bytes for invoices", async () => {
    const invoice = {
      id: "inv-1",
      organizationId: "org-1",
      customerId: "cust-1",
      fiscalPeriodId: "per-1",
      invoiceNumber: "INV-0001",
      status: "unpaid",
      issueDate: "2026-08-01",
      dueDate: "2026-08-31",
      subtotal: "200.00",
      taxTotal: "20.00",
      total: "220.00",
      journalEntryId: "je-1",
      sourceOrderId: null,
      pdfUrl: null,
      sentAt: null,
      notes: "Thank you for your business.",
      idempotencyKey: null,
      createdBy: "user-1",
      createdAt: new Date("2026-08-01T00:00:00Z"),
      updatedAt: new Date("2026-08-01T00:00:00Z"),
      customerName: "Acme Ltd",
      customerEmail: "billing@acme.test",
      sourceOrderNumber: null,
      amountPaid: "0",
      payments: [],
      lines: [
        {
          id: "l1",
          organizationId: "org-1",
          invoiceId: "inv-1",
          productId: "p1",
          description: "Consulting Hours",
          quantity: "2",
          unitPrice: "100.00",
          taxRateId: null,
          taxAmount: "20.00",
          lineTotal: "220.00",
          lineOrder: 0,
          createdAt: new Date("2026-08-01T00:00:00Z"),
          updatedAt: new Date("2026-08-01T00:00:00Z"),
        },
      ],
    } as InvoiceDetailWithLines;

    const bytes = await renderInvoicePdfBuffer(invoice, {
      companyName: "Quantix Corp",
      baseCurrency: "USD",
    });

    const header = Buffer.from(bytes.slice(0, 5)).toString("utf8");
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(500);
  });
});
