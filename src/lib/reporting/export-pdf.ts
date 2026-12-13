import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ReportPdfInput {
  title: string;
  subtitle: string;
  companyName: string;
  summaryLines: Array<{ label: string; value: string }>;
  columns: string[];
  rows: string[][];
}

export async function renderReportPdfBuffer(input: ReportPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawHeader = () => {
    page.drawText(input.companyName, {
      x: margin,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.89, 0.31, 0.18),
    });
    y -= 20;

    page.drawText(input.title, {
      x: margin,
      y,
      size: 18,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    y -= 16;

    page.drawText(input.subtitle, {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.39, 0.45, 0.53),
    });
    y -= 20;
  };

  drawHeader();

  for (const item of input.summaryLines) {
    page.drawText(`${item.label}: ${item.value}`, {
      x: margin,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    y -= 15;
  }

  y -= 10;

  const colCount = Math.max(1, input.columns.length);
  const colWidth = contentWidth / colCount;

  const drawTableHeader = () => {
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: contentWidth,
      height: 18,
      color: rgb(0.94, 0.96, 0.98),
    });
    input.columns.forEach((col, idx) => {
      page.drawText(col.slice(0, 26), {
        x: margin + idx * colWidth + 4,
        y: y + 1,
        size: 9,
        font: fontBold,
        color: rgb(0.2, 0.25, 0.33),
      });
    });
    y -= 22;
  };

  drawTableHeader();

  for (const row of input.rows) {
    if (y < margin + 24) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
      drawTableHeader();
    }

    row.forEach((cell, idx) => {
      page.drawText(String(cell ?? "").slice(0, 28), {
        x: margin + idx * colWidth + 4,
        y,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.12, 0.16, 0.23),
      });
    });
    y -= 15;
  }

  return doc.save();
}
