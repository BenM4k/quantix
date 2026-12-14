import { getAuthContext } from "@/lib/auth-context";
import { getOrderListService } from "@/services/sales/sales-order.service";
import { fetchOrderKpis } from "@/services/module-kpis/module-kpis.service";
import { OrdersClient } from "./orders-client";

interface PageProps {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}

export default async function OrdersPage({ searchParams }: PageProps) {
  const sParams = await searchParams;
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const page = sParams.page ? parseInt(sParams.page, 10) : 1;

  const [res, kpis] = await Promise.all([
    getOrderListService(companyId, role, {
      search: sParams.search,
      status: sParams.status,
      page,
      limit: 50,
    }),
    fetchOrderKpis(companyId),
  ]);

  return (
    <OrdersClient
      companyId={companyId}
      orders={res.ok ? res.value.rows : []}
      totalOrders={res.ok ? res.value.total : 0}
      userRole={role}
      kpis={kpis}
    />
  );
}
