import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getQuoteDetailService } from "@/services/sales/quote.service";
import { getPaginatedCustomers } from "@/dal/customer/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { EditQuoteClient } from "./edit-quote-client";

interface PageProps {
  params: Promise<{ companyId: string; id: string }>;
}

async function AsyncEditQuote({ params }: PageProps) {
  const { companyId, id } = await params;
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    redirect("/sign-in");
  }
  if (companyId !== ctx.value.organizationId) {
    notFound();
  }

  const orgId = ctx.value.organizationId;
  const res = await getQuoteDetailService(orgId, ctx.value.role, id);
  if (!res.ok) notFound();

  const { customers, products, taxRates } = await withTenantTransaction(orgId, async (tx) => {
    const [custRes, prodRes, trRes] = await Promise.all([
      getPaginatedCustomers(tx, orgId, { page: 1, pageSize: 200 }),
      getPaginatedProducts(tx, orgId, { page: 1, pageSize: 200 }),
      getCompanyTaxRates(tx, orgId),
    ]);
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
      userRole={ctx.value.role}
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
