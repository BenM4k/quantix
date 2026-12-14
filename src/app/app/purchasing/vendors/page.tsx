import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { listVendorsService } from "@/services/purchasing/vendor.service";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorsClient } from "./vendors-client";

async function AsyncVendorsContent() {
  const { company, role } = await getAuthContext();
  const res = await listVendorsService(company.id, role);
  const vendors = res.ok ? res.value : [];

  return (
    <VendorsClient
      companyId={company.id}
      vendors={vendors}
      userRole={role}
    />
  );
}

export default function VendorsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <AsyncVendorsContent />
    </Suspense>
  );
}
