import { beforeEach, describe, expect, it, vi } from "vitest";

const mockCreateOrganization = vi.fn();
const mockSetActiveOrganization = vi.fn();
const mockDeleteOrganization = vi.fn();
const mockOrganizationSlugExists = vi.fn();
const mockWithTenantTransaction = vi.fn();
const mockCreateCompanyProfile = vi.fn();
const mockSeedDefaultChartOfAccounts = vi.fn();
const mockSeedDefaultBankAccount = vi.fn();
const mockUpsertWarehouse = vi.fn();
const mockCreateFiscalYearWithPeriods = vi.fn();

vi.mock("@/services/better-auth/auth", () => ({
  auth: {
    api: {
      createOrganization: (...args: unknown[]) => mockCreateOrganization(...args),
      setActiveOrganization: (...args: unknown[]) =>
        mockSetActiveOrganization(...args),
      deleteOrganization: (...args: unknown[]) => mockDeleteOrganization(...args),
    },
  },
}));

vi.mock("@/dal/auth/queries", () => ({
  organizationSlugExists: (...args: unknown[]) =>
    mockOrganizationSlugExists(...args),
}));

vi.mock("@/lib/tenant-context", () => ({
  withTenantTransaction: (...args: unknown[]) =>
    mockWithTenantTransaction(...args),
}));

vi.mock("@/dal/company-profile/mutations", () => ({
  createCompanyProfile: (...args: unknown[]) =>
    mockCreateCompanyProfile(...args),
}));

vi.mock("@/dal/ledger-account/mutations", () => ({
  seedDefaultChartOfAccounts: (...args: unknown[]) =>
    mockSeedDefaultChartOfAccounts(...args),
  seedDefaultBankAccount: (...args: unknown[]) =>
    mockSeedDefaultBankAccount(...args),
}));

vi.mock("@/dal/warehouse/queries", () => ({
  upsertWarehouse: (...args: unknown[]) => mockUpsertWarehouse(...args),
}));

vi.mock("@/dal/fiscal-period/mutations", () => ({
  createFiscalYearWithPeriods: (...args: unknown[]) =>
    mockCreateFiscalYearWithPeriods(...args),
}));

import { onboardCompanyService } from "@/services/onboarding.service";

describe("onboardCompanyService", () => {
  beforeEach(() => {
    mockCreateOrganization.mockReset();
    mockSetActiveOrganization.mockReset();
    mockDeleteOrganization.mockReset();
    mockOrganizationSlugExists.mockReset();
    mockWithTenantTransaction.mockReset();
    mockCreateCompanyProfile.mockReset();
    mockSeedDefaultChartOfAccounts.mockReset();
    mockSeedDefaultBankAccount.mockReset();
    mockUpsertWarehouse.mockReset();
    mockCreateFiscalYearWithPeriods.mockReset();

    mockSetActiveOrganization.mockResolvedValue(undefined);
    mockDeleteOrganization.mockResolvedValue(undefined);
    mockWithTenantTransaction.mockImplementation(
      async (_orgId: string, fn: (tx: unknown) => Promise<unknown>) => fn({}),
    );
  });

  it("appends a random suffix when the base organization slug already exists", async () => {
    mockOrganizationSlugExists.mockResolvedValue(true);
    mockCreateOrganization.mockResolvedValue({ id: "org-new" });

    const res = await onboardCompanyService(
      {
        companyName: "Acme Corp",
        companyType: "service",
        baseCurrency: "USD",
      },
      new Headers(),
    );

    expect(res).toEqual({
      ok: true,
      value: { success: true, organizationId: "org-new" },
    });
    expect(mockCreateOrganization).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          name: "Acme Corp",
          slug: expect.stringMatching(/^acme-corp-[0-9a-f]{6}$/),
        }),
      }),
    );
  });

  it("deletes the created organization if tenant provisioning fails", async () => {
    mockOrganizationSlugExists.mockResolvedValue(false);
    mockCreateOrganization.mockResolvedValue({ id: "org-partial" });
    mockCreateCompanyProfile.mockRejectedValue(new Error("seed failed"));

    const res = await onboardCompanyService(
      {
        companyName: "Broken Co",
        companyType: "retail",
        baseCurrency: "USD",
      },
      new Headers(),
    );

    expect(res).toEqual({
      ok: false,
      error: { code: "ONBOARDING_ERROR", message: "seed failed" },
    });
    expect(mockDeleteOrganization).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { organizationId: "org-partial" },
      }),
    );
  });
});
