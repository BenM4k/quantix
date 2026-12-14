import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getPaginatedCustomers } from "@/dal/customer/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { Skeleton } from "@/components/ui/skeleton";
import { NewQuoteClient } from "./new-quote-client";

async function AsyncNewQuote() {
  const { company } = await getAuthContext();

  const orgId = company.id;
  const { customers, products, taxRates } = await withTenantTransaction(
    orgId,
    async (tx) => {
      const custRes = await getPaginatedCustomers(tx, orgId, { page: 1, pageSize: 200 });
      const prodRes = await getPaginatedProducts(tx, orgId, { page: 1, pageSize: 200 });
      const trRes = await getCompanyTaxRates(tx, orgId);
      return {
        customers: custRes.rows,
        products: prodRes.rows,
        taxRates: trRes,
      };
    },
  );

  return (
    <NewQuoteClient
      companyId={orgId}
      customers={customers}
      products={products}
      taxRates={taxRates}
    />
  );
}

export default function NewQuotePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <AsyncNewQuote />
    </Suspense>
  );
}
