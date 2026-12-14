import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getQuoteDetailService } from "@/services/sales/quote.service";
import { getPaginatedCustomers } from "@/dal/customer/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { EditQuoteClient } from "./edit-quote-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function AsyncEditQuote({ params }: PageProps) {
  const { id } = await params;
  const { company, role } = await getAuthContext();

  const orgId = company.id;
  const res = await getQuoteDetailService(orgId, role, id);
  if (!res.ok) notFound();

  const { customers, products, taxRates } = await withTenantTransaction(orgId, async (tx) => {
    const custRes = await getPaginatedCustomers(tx, orgId, { page: 1, pageSize: 200 });
    const prodRes = await getPaginatedProducts(tx, orgId, { page: 1, pageSize: 200 });
    const trRes = await getCompanyTaxRates(tx, orgId);
    return {
      customers: custRes.rows,
      products: prodRes.rows,
      taxRates: trRes,
    };
  });

  return (
    <EditQuoteClient
      companyId={orgId}
      quote={res.value}
      customers={customers}
      products={products}
      taxRates={taxRates}
      userRole={role}
    />
  );
}

export default function EditQuotePage({ params }: PageProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <AsyncEditQuote params={params} />
    </Suspense>
  );
}
