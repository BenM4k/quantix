import { getAuthContext } from "@/lib/auth-context";
import {
  getInvoiceListService,
  getInvoiceDetailService,
} from "@/services/sales/invoice.service";
import { fetchInvoiceKpis } from "@/services/module-kpis/module-kpis.service";
import { InvoicesClient } from "./invoices-client";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
    selected?: string;
  }>;
}

export default async function InvoicesPage({ searchParams }: PageProps) {
  const sParams = await searchParams;
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const page = sParams.page ? parseInt(sParams.page, 10) : 1;

  const [res, kpis] = await Promise.all([
    getInvoiceListService(companyId, role, {
      search: sParams.search,
      status: sParams.status,
      page,
      limit: 50,
    }),
    fetchInvoiceKpis(companyId),
  ]);

  const invoices = res.ok ? res.value.rows : [];
  const total = res.ok ? res.value.total : 0;

  let selectedDetail = null;
  if (sParams.selected) {
    const detailRes = await getInvoiceDetailService(
      companyId,
      role,
      sParams.selected,
    );
    if (detailRes.ok) selectedDetail = detailRes.value;
  }

  return (
    <InvoicesClient
      companyId={companyId}
      invoices={invoices}
      totalInvoices={total}
      selectedInvoiceDetail={selectedDetail}
      userRole={role}
      kpis={kpis}
    />
  );
}
