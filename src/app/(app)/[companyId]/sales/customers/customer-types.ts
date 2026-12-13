import type { Customer } from "@/services/drizzle/schemas";
import type { CustomerKpis } from "@/services/module-kpis/module-kpis.service";

export interface CustomersClientProps {
  companyId: string;
  customers: Customer[];
  totalCustomers: number;
  userRole: string;
  kpis: CustomerKpis;
}
