export interface InvoiceEmailTemplateProps {
  companyName: string;
  customerName: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  totalFormatted: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderInvoiceEmailHtml(props: InvoiceEmailTemplateProps): string {
  const company = escapeHtml(props.companyName);
  const customer = escapeHtml(props.customerName);
  const invNum = escapeHtml(props.invoiceNumber);

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invNum} from ${company}</title>
      </head>
      <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
        <div style="max-width:560px;margin:24px auto;background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;padding:32px;">
          <h1 style="font-size:20px;margin:0 0 8px 0;color:#e3502f;">${company}</h1>
          <h2 style="font-size:18px;margin:0 0 16px 0;">Invoice ${invNum}</h2>
          <p style="font-size:14px;line-height:22px;color:#334155;">
            Hello ${customer},
          </p>
          <p style="font-size:14px;line-height:22px;color:#334155;">
            Please find attached your invoice <strong>${invNum}</strong> issued on <strong>${escapeHtml(props.issueDate)}</strong>.
          </p>
          <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:20px 0;">
            <p style="margin:0 0 6px 0;font-size:13px;color:#64748b;">Amount Due</p>
            <p style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#0f172a;">${escapeHtml(props.totalFormatted)}</p>
            <p style="margin:0;font-size:12px;color:#64748b;">Due Date: ${escapeHtml(props.dueDate)}</p>
          </div>
          <p style="font-size:12px;color:#64748b;margin-top:24px;">
            Sent via Quantix ERP.
          </p>
        </div>
      </body>
    </html>
  `;
}
