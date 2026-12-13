import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import {
  getPurchaseOrderDetailService,
  listPurchaseOrdersService,
} from "@/services/purchasing/purchase-order.service";
import { Skeleton } from "@/components/ui/skeleton";
import { PurchaseOrdersClient } from "./purchase-orders-client";
import { listVendorsService } from "@/services/purchasing/vendor.service";

interface PurchaseOrdersPageProps {
  params: Promise<{ companyId: string }>;
}

async function AsyncPurchaseOrdersContent({ params }: PurchaseOrdersPageProps) {
  const { companyId } = await params;
  const { company, role } = await getAuthContext(companyId);

  const [posRes, vendorsRes, meta] = await Promise.all([
    listPurchaseOrdersService(company.id, role),
    listVendorsService(company.id, role, { activeOnly: true }),
    withTenantTransaction(company.id, async (tx) => {
      const [prods, rates] = await Promise.all([
        getPaginatedProducts(tx, company.id, { page: 1, pageSize: 200 }),
        getCompanyTaxRates(tx, company.id),
      ]);
      return { products: prods.rows, taxRates: rates };
    }),
  ]);

  const purchaseOrders = posRes.ok ? posRes.value : [];
  const vendors = vendorsRes.ok ? vendorsRes.value : [];
  const firstDetailRes = purchaseOrders[0]
    ? await getPurchaseOrderDetailService(company.id, purchaseOrders[0].id, role)
    : null;
  const initialDetail =
    firstDetailRes && firstDetailRes.ok ? firstDetailRes.value : null;

  return (
    <PurchaseOrdersClient
      companyId={company.id}
      purchaseOrders={purchaseOrders}
      initialDetail={initialDetail}
      vendors={vendors}
      products={meta.products}
      taxRates={meta.taxRates}
      userRole={role}
    />
  );
}

export default function PurchaseOrdersPage({ params }: PurchaseOrdersPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <AsyncPurchaseOrdersContent params={params} />
    </Suspense>
  );
}
