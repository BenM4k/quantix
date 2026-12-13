import { generateInvoicePdf } from "./functions/generate-invoice-pdf";
import { sendInvoiceEmail } from "./functions/send-invoice-email";
import { sendTransactionalEmail } from "./functions/send-transactional-email";

export const functions = [
  generateInvoicePdf,
  sendInvoiceEmail,
  sendTransactionalEmail,
];
