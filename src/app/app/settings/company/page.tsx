import { getAuthContext } from "@/lib/auth-context";
import { getCompanySettingsService } from "@/services/company/settings.service";
import { CompanySettingsClient } from "./company-settings-client";

export default async function CompanySettingsPage() {
  const { company, role } = await getAuthContext();
  const companyId = company.id;

  const res = await getCompanySettingsService(companyId, role);

  if (!res.ok) throw new Error(res.error.message);

  return (
    <CompanySettingsClient
      companyId={companyId}
      profile={res.value.profile}
      hasAccountingActivity={res.value.hasAccountingActivity}
      userRole={role}
    />
  );
}
