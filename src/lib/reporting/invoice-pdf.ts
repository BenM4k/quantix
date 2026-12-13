import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface InvoicePdfLineSource {
  description: string;
  quantity: string | number;
  unitPrice: string | number;
  taxAmount: string | number;
  lineTotal: string | number;
}

export interface InvoicePdfSource {
  invoiceNumber: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  status: string;
  subtotal: string | number;
  taxTotal: string | number;
  total: string | number;
  notes?: string | null;
  lines: InvoicePdfLineSource[];
}

function fmtMoney(amount: string | number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export async function renderInvoicePdfBuffer(
  inv: InvoicePdfSource,
  options: { companyName: string; baseCurrency: string },
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  page.drawText(options.companyName, {
    x: margin,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.89, 0.31, 0.18),
  });
  y -= 24;

  page.drawText(`INVOICE ${inv.invoiceNumber}`, {
    x: margin,
    y,
    size: 20,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 20;

  page.drawText(`Bill To: ${inv.customerName}`, {
    x: margin,
    y,
    size: 10,
    font: fontBold,
    color: rgb(0.12, 0.16, 0.23),
  });
  y -= 14;

  page.drawText(
    `Issue Date: ${inv.issueDate}    Due Date: ${inv.dueDate}    Status: ${inv.status.toUpperCase()}`,
    {
      x: margin,
      y,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.39, 0.45, 0.53),
    },
  );
  y -= 24;

  const drawHeaderRow = () => {
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: contentWidth,
      height: 18,
      color: rgb(0.94, 0.96, 0.98),
    });
    page.drawText("Description", { x: margin + 4, y: y + 1, size: 9, font: fontBold });
    page.drawText("Qty", { x: margin + 250, y: y + 1, size: 9, font: fontBold });
    page.drawText("Unit Price", { x: margin + 310, y: y + 1, size: 9, font: fontBold });
    page.drawText("Tax", { x: margin + 390, y: y + 1, size: 9, font: fontBold });
    page.drawText("Total", { x: margin + 445, y: y + 1, size: 9, font: fontBold });
    y -= 22;
  };

  drawHeaderRow();

  for (const line of inv.lines) {
    if (y < margin + 80) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      drawHeaderRow();
    }

    page.drawText(line.description.slice(0, 42), {
      x: margin + 4,
      y,
      size: 9,
      font: fontRegular,
    });
    page.drawText(String(Number(line.quantity)), {
      x: margin + 250,
      y,
      size: 9,
      font: fontRegular,
    });
    page.drawText(fmtMoney(line.unitPrice, options.baseCurrency), {
      x: margin + 310,
      y,
      size: 9,
      font: fontRegular,
    });
    page.drawText(fmtMoney(line.taxAmount, options.baseCurrency), {
      x: margin + 390,
      y,
      size: 9,
      font: fontRegular,
    });
    page.drawText(fmtMoney(line.lineTotal, options.baseCurrency), {
      x: margin + 445,
      y,
      size: 9,
      font: fontRegular,
    });
    y -= 16;
  }

  y -= 14;
  page.drawText(`Subtotal: ${fmtMoney(inv.subtotal, options.baseCurrency)}`, {
    x: margin + 330,
    y,
    size: 10,
    font: fontRegular,
  });
  y -= 14;
  page.drawText(`Tax Total: ${fmtMoney(inv.taxTotal, options.baseCurrency)}`, {
    x: margin + 330,
    y,
    size: 10,
    font: fontRegular,
  });
  y -= 16;
  page.drawText(`Total: ${fmtMoney(inv.total, options.baseCurrency)}`, {
    x: margin + 330,
    y,
    size: 12,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });

  if (inv.notes) {
    y -= 28;
    page.drawText(`Notes: ${inv.notes.slice(0, 120)}`, {
      x: margin,
      y,
      size: 9,
      font: fontRegular,
      color: rgb(0.39, 0.45, 0.53),
    });
  }

  return doc.save();
}
