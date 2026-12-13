import { revalidateTag } from "next/cache";
import { inngest } from "@/lib/inngest";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getInvoiceDetailById } from "@/dal/invoices/queries";
import { updateInvoicePdfUrl } from "@/dal/invoices/mutations";
import { getCompanyProfile, getOrganizationById } from "@/dal/company-profile/queries";
import { renderInvoicePdfBuffer } from "@/lib/reporting/invoice-pdf";
import { getStorageProvider } from "@/services/storage/storage-factory";
import { logger } from "@/lib/logger";

export const generateInvoicePdf = inngest.createFunction(
  {
    id: "generate-invoice-pdf",
    triggers: [{ event: "invoice/pdf.generate" }],
  },
  async ({ event, step }) => {
    const { invoiceId, companyId } = event.data as {
      invoiceId: string;
      companyId: string;
    };

    const invoiceData = await step.run("load-invoice", async () => {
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

    if (!invoiceData.inv) {
      logger.warn("generateInvoicePdf: invoice not found", { companyId, invoiceId });
      return { skipped: true };
    }

    const storageKey = await step.run("render-and-upload-pdf", async () => {
      const pdfBytes = await renderInvoicePdfBuffer(invoiceData.inv!, {
        companyName: invoiceData.companyName,
        baseCurrency: invoiceData.baseCurrency,
      });

      const key = `${companyId}/invoices/${invoiceId}.pdf`;
      const provider = getStorageProvider();
      const uploadRes = await provider.uploadBuffer(key, pdfBytes, "application/pdf");

      if (!uploadRes.ok) {
        throw new Error(`Failed to upload invoice PDF: ${uploadRes.error.message}`);
      }

      await withTenantTransaction(companyId, async (tx) => {
        await updateInvoicePdfUrl(tx, companyId, invoiceId, uploadRes.value);
      });

      return uploadRes.value;
    });

    revalidateTag(CACHE_TAGS.invoices(companyId), "max");

    return { pdfKey: storageKey };
  },
);
