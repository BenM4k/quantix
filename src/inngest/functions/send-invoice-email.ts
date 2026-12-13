import { inngest } from "@/lib/inngest";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getInvoiceDetailById } from "@/dal/invoices/queries";
import { updateInvoice } from "@/dal/invoices/mutations";
import { getCompanyProfile, getOrganizationById } from "@/dal/company-profile/queries";
import { renderInvoicePdfBuffer } from "@/lib/reporting/invoice-pdf";
import { renderInvoiceEmailHtml } from "@/services/resend/invoice-email-template";
import { resend } from "@/services/resend/client";
import { logger } from "@/lib/logger";

export const sendInvoiceEmail = inngest.createFunction(
  {
    id: "send-invoice-email",
    triggers: [{ event: "invoice/email.send" }],
  },
  async ({ event, step }) => {
    const { invoiceId, companyId } = event.data as {
      invoiceId: string;
      companyId: string;
    };

    const payload = await step.run("load-invoice-for-email", async () => {
      return withTenantTransaction(companyId, async (tx) => {
        const [inv, org, profile] = await Promise.all([
          getInvoiceDetailById(tx, companyId, invoiceId),
          getOrganizationById(tx, companyId),
          getCompanyProfile(tx, companyId),
        ]);

        return {
          inv,
          companyName: org?.name ?? "Quantix",
          baseCurrency: profile?.baseCurrency ?? "USD",
        };
      });
    });

    if (!payload.inv || !payload.inv.customerEmail) {
      logger.warn("sendInvoiceEmail skipped: missing invoice or customerEmail", {
        companyId,
        invoiceId,
      });
      return { skipped: true };
    }

    const inv = payload.inv;

    await step.run("send-email-via-resend", async () => {
      const pdfBytes = await renderInvoicePdfBuffer(inv, {
        companyName: payload.companyName,
        baseCurrency: payload.baseCurrency,
      });

      const totalFormatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: payload.baseCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(inv.total));

      const html = renderInvoiceEmailHtml({
        companyName: payload.companyName,
        customerName: inv.customerName,
        invoiceNumber: inv.invoiceNumber,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        totalFormatted,
      });

      if (!resend) {
        logger.warn("RESEND_API_KEY not configured; invoice email logged only", {
          companyId,
          invoiceId,
          to: inv.customerEmail,
        });
        return { dryRun: true };
      }

      const { error } = await resend.emails.send({
        from: "Quantix ERP <invoices@bennymak.best>",
        to: [inv.customerEmail!],
        subject: `Invoice ${inv.invoiceNumber} from ${payload.companyName}`,
        html,
        attachments: [
          {
            filename: `${inv.invoiceNumber}.pdf`,
            content: Buffer.from(pdfBytes),
          },
        ],
      });

      if (error) {
        throw new Error(`Resend failed: ${error.message}`);
      }

      return { sent: true };
    });

    await step.run("mark-invoice-sent", async () => {
      await withTenantTransaction(companyId, async (tx) => {
        await updateInvoice(tx, companyId, invoiceId, {
          sentAt: new Date(),
          ...(inv.status === "unpaid" || inv.status === "draft"
            ? { status: "sent" }
            : {}),
        });
      });
    });

    return { sent: true, invoiceId };
  },
);
