import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth-context";
import { listVendorsService } from "@/services/purchasing/vendor.service";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorsClient } from "./vendors-client";

interface VendorsPageProps {
  params: Promise<{ companyId: string }>;
}

async function AsyncVendorsContent({ params }: VendorsPageProps) {
  const { companyId } = await params;
  const { company, role } = await getAuthContext(companyId);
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

export default function VendorsPage({ params }: VendorsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <AsyncVendorsContent params={params} />
    </Suspense>
  );
}
