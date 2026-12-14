import { getAuthContext } from "@/lib/auth-context";
import { getQuoteListService } from "@/services/sales/quote.service";
import { QuotesClient } from "./quotes-client";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function QuotesPage({ searchParams }: PageProps) {
  const sParams = await searchParams;
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const page = sParams.page ? parseInt(sParams.page, 10) : 1;

  const res = await getQuoteListService(companyId, role, {
    search: sParams.search,
    status: sParams.status,
    page,
    limit: 50,
  });

  const quotes = res.ok ? res.value.rows : [];
  const total = res.ok ? res.value.total : 0;

  return (
    <QuotesClient
      companyId={companyId}
      quotes={quotes}
      totalQuotes={total}
      userRole={role}
    />
  );
}
