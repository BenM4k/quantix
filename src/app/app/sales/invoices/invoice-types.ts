import type {
  InvoiceDetailWithLines,
  InvoiceWithCustomerAndPaid,
} from "@/dal/invoices/queries";
import type { InvoiceKpis } from "@/services/module-kpis/module-kpis.service";

export type PaymentMethod = "cash" | "bank_transfer" | "card" | "other";

export interface InvoicesClientProps {
  companyId: string;
  invoices: InvoiceWithCustomerAndPaid[];
  totalInvoices: number;
  selectedInvoiceDetail: InvoiceDetailWithLines | null;
  userRole: string;
  kpis: InvoiceKpis;
}

export function fmtInvoiceCurrency(v: string | number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);
}
