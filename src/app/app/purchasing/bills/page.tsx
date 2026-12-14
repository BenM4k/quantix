import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { withTenantTransaction } from "@/lib/tenant-context";
import { getCompanyTaxRates } from "@/dal/company-profile/queries";
import { getPaginatedProducts } from "@/dal/product/queries";
import { getActiveExpenseAccounts } from "@/dal/purchasing/vendor-bills";
import { getPurchaseOrderDetailService, listPurchaseOrdersService } from "@/services/purchasing/purchase-order.service";
import { getVendorBillDetailService, listVendorBillsService } from "@/services/purchasing/vendor-bill.service";
import { listVendorsService } from "@/services/purchasing/vendor.service";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorBillsClient } from "./vendor-bills-client";

interface VendorBillsPageProps {
  searchParams: Promise<{ poId?: string }>;
}

async function AsyncVendorBillsContent({ searchParams }: VendorBillsPageProps) {
  const sParams = await searchParams;
  const { company, role } = await getAuthContext();

  const [billsRes, vendorsRes, posRes, meta] = await Promise.all([
    listVendorBillsService(company.id, role),
    listVendorsService(company.id, role, { activeOnly: true }),
    listPurchaseOrdersService(company.id, role),
    withTenantTransaction(company.id, async (tx) => {
      const prods = await getPaginatedProducts(tx, company.id, { page: 1, pageSize: 200 });
      const rates = await getCompanyTaxRates(tx, company.id);
      const expAccs = await getActiveExpenseAccounts(tx, company.id);
      return { products: prods.rows, taxRates: rates, expenseAccounts: expAccs };
    }),
  ]);

  const bills = billsRes.ok ? billsRes.value : [];
  const firstDetailRes = bills[0]
    ? await getVendorBillDetailService(company.id, bills[0].id, role)
    : null;
  const preselectedPoRes = sParams.poId
    ? await getPurchaseOrderDetailService(company.id, sParams.poId, role)
    : null;

  return (
    <VendorBillsClient
      companyId={company.id}
      bills={bills}
      initialDetail={firstDetailRes && firstDetailRes.ok ? firstDetailRes.value : null}
      vendors={vendorsRes.ok ? vendorsRes.value : []}
      purchaseOrders={posRes.ok ? posRes.value : []}
      preselectedPo={preselectedPoRes && preselectedPoRes.ok ? preselectedPoRes.value : null}
      products={meta.products}
      expenseAccounts={meta.expenseAccounts}
      taxRates={meta.taxRates}
      userRole={role}
    />
  );
}

export default function VendorBillsPage({ searchParams }: VendorBillsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <AsyncVendorBillsContent searchParams={searchParams} />
    </Suspense>
  );
}
