import React from "react";
import { getAuthContext } from "@/lib/auth-context";
import { canX } from "@/lib/permissions";
import { getWarehouseService } from "@/services/warehouse/warehouse.service";
import { WarehouseForm } from "./warehouse-form";

export default async function WarehouseSettingsPage() {
  const { company, role } = await getAuthContext();

  const warehouseRes = await getWarehouseService(company.id, role);
  const warehouse = warehouseRes.ok ? warehouseRes.value : null;

  const canEdit = canX(role, company, "warehouse:edit");

  return (
    <WarehouseForm
      companyId={company.id}
      initialData={warehouse}
      canEdit={canEdit}
    />
  );
}
