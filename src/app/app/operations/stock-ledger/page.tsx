import "server-only";

import { getAuthContext } from "@/lib/auth-context";
import { getStockLedgerEntriesService } from "@/services/inventory/stock-ledger.service";
import { getPaginatedProducts } from "@/dal/product/queries";
import { withTenantTransaction } from "@/lib/tenant-context";
import { StockLedgerClient } from "@/app/app/operations/stock-ledger/stock-ledger-client";

interface StockLedgerPageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    productId?: string;
    movementType?: string;
    search?: string;
  }>;
}

export default async function StockLedgerPage({
  searchParams,
}: StockLedgerPageProps) {
  const sParams = await searchParams;

  const { company, role } = await getAuthContext();

  const page = sParams.page ? parseInt(sParams.page, 10) : 1;
  const pageSize = sParams.pageSize ? parseInt(sParams.pageSize, 10) : 20;

  const ledgerResult = await getStockLedgerEntriesService(
    company.id,
    role,
    {
      page,
      pageSize,
      productId: sParams.productId,
      movementType: sParams.movementType,
      search: sParams.search,
    },
  );

  const productsRes = await withTenantTransaction(
    company.id,
    (tx) => getPaginatedProducts(tx, company.id, { page: 1, pageSize: 200 }),
  );

  const entries = ledgerResult.ok ? ledgerResult.value.rows : [];
  const totalEntries = ledgerResult.ok ? ledgerResult.value.total : 0;

  return (
    <StockLedgerClient
      companyId={company.id}
      entries={entries}
      totalEntries={totalEntries}
      products={productsRes.rows}
      userRole={role}
    />
  );
}
