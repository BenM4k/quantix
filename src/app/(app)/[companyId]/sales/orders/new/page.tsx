import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireTenantContext } from "@/lib/require-tenant-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getPaginatedCustomers } from "@/dal/customer/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { NewOrderClient } from "./new-order-client";

interface PageProps {
  params: Promise<{ companyId: string }>;
}

async function AsyncNewOrder({ params }: PageProps) {
  const { companyId } = await params;
  const ctx = await requireTenantContext();
  if (!ctx.ok) {
    redirect("/sign-in");
  }
  if (companyId !== ctx.value.organizationId) {
    notFound();
  }

  const orgId = ctx.value.organizationId;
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
    <NewOrderClient
      companyId={orgId}
      customers={customers}
      products={products}
      taxRates={taxRates}
    />
  );
}

export default function NewOrderPage({ params }: PageProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <AsyncNewOrder params={params} />
    </Suspense>
  );
}
