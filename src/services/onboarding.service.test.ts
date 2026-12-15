import { beforeEach, describe, expect, it, vi } from "vitest";
import { ONBOARDING_DEFAULT_VALUES, type OnboardingInput } from "@/lib/validation/onboarding";

const mockCreateOrganization = vi.fn();
const mockSetActiveOrganization = vi.fn();
const mockDeleteOrganization = vi.fn();
const mockOrganizationSlugExists = vi.fn();
const mockGetDefaultOrganizationIdForUser = vi.fn();
const mockSetSessionActiveOrganization = vi.fn();
const mockWithTenantTransaction = vi.fn();
const mockCreateCompanyProfile = vi.fn();
const mockCreateTaxRate = vi.fn();
const mockSeedDefaultChartOfAccounts = vi.fn();
const mockSeedDefaultBankAccount = vi.fn();
const mockUpsertWarehouse = vi.fn();
const mockCreateFiscalYearWithPeriods = vi.fn();
const mockInsertAuditLog = vi.fn();
const mockLoggerError = vi.fn();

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
  getDefaultOrganizationIdForUser: (...args: unknown[]) =>
    mockGetDefaultOrganizationIdForUser(...args),
  setSessionActiveOrganization: (...args: unknown[]) =>
    mockSetSessionActiveOrganization(...args),
}));

vi.mock("@/lib/tenant-context", () => ({
  withTenantTransaction: (...args: unknown[]) =>
    mockWithTenantTransaction(...args),
}));

vi.mock("@/dal/company-profile/mutations", () => ({
  createCompanyProfile: (...args: unknown[]) =>
    mockCreateCompanyProfile(...args),
  createTaxRate: (...args: unknown[]) => mockCreateTaxRate(...args),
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

vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: (...args: unknown[]) => mockLoggerError(...args),
    audit: vi.fn(),
  },
}));

import {
  onboardCompanyService,
  resolveOnboardingGateService,
} from "@/services/onboarding.service";

function buildInput(overrides: Partial<OnboardingInput> = {}): OnboardingInput {
  return {
    ...ONBOARDING_DEFAULT_VALUES,
    companyName: "Acme Corp",
    ...overrides,
  };
}

describe("resolveOnboardingGateService", () => {
  beforeEach(() => {
    mockGetDefaultOrganizationIdForUser.mockReset();
    mockSetSessionActiveOrganization.mockReset();
  });

  it("renders the initial form when the user has no organization", async () => {
    mockGetDefaultOrganizationIdForUser.mockResolvedValue(null);

    const decision = await resolveOnboardingGateService(
      { id: "sess-1", userId: "user-1", activeOrganizationId: null },
      false,
    );

    expect(decision).toEqual({
      action: "render_form",
      isAdditionalCompany: false,
    });
  });

  it("syncs activeOrganizationId and redirects existing members when new=1 is not set", async () => {
    mockGetDefaultOrganizationIdForUser.mockResolvedValue("org-1");

    const decision = await resolveOnboardingGateService(
      { id: "sess-1", userId: "user-1", activeOrganizationId: null },
      false,
    );

    expect(mockSetSessionActiveOrganization).toHaveBeenCalledWith(
      "sess-1",
      "org-1",
    );
    expect(decision).toEqual({ action: "redirect_dashboard" });
  });

  it("allows additional company onboarding when new=1 is requested", async () => {
    const decision = await resolveOnboardingGateService(
      { id: "sess-1", userId: "user-1", activeOrganizationId: "org-1" },
      true,
    );

    expect(decision).toEqual({
      action: "render_form",
      isAdditionalCompany: true,
    });
  });
});

describe("onboardCompanyService", () => {
  beforeEach(() => {
    mockCreateOrganization.mockReset();
    mockSetActiveOrganization.mockReset();
    mockDeleteOrganization.mockReset();
    mockOrganizationSlugExists.mockReset();
    mockWithTenantTransaction.mockReset();
    mockCreateCompanyProfile.mockReset();
    mockCreateTaxRate.mockReset();
    mockSeedDefaultChartOfAccounts.mockReset();
    mockSeedDefaultBankAccount.mockReset();
    mockUpsertWarehouse.mockReset();
    mockCreateFiscalYearWithPeriods.mockReset();
    mockInsertAuditLog.mockReset();
    mockLoggerError.mockReset();

    mockSetActiveOrganization.mockResolvedValue(undefined);
    mockDeleteOrganization.mockResolvedValue(undefined);
    mockCreateCompanyProfile.mockResolvedValue({ organizationId: "org-new" });
    mockCreateFiscalYearWithPeriods.mockResolvedValue({ id: "fy-1" });
    mockWithTenantTransaction.mockImplementation(
      async (_orgId: string, fn: (tx: unknown) => Promise<unknown>) => fn({}),
    );
  });

  it("provisions company profile, CoA, custom bank/warehouse, fiscal year, optional tax rate, and audit log", async () => {
    mockOrganizationSlugExists.mockResolvedValue(false);
    mockCreateOrganization.mockResolvedValue({ id: "org-new" });

    const res = await onboardCompanyService(
      buildInput({
        companyName: "Kinshasa Logistics",
        companySlug: "kin-logistics",
        companyType: "retail",
        baseCurrency: "CDF",
        dateFormat: "DD/MM/YYYY",
        fiscalYearStartMonth: 4,
        defaultTaxName: "VAT 16%",
        defaultTaxRatePercent: "16",
        warehouseName: "Gombe Hub",
        warehouseAddress: "14 Ave Kalemie",
        bankAccountName: "Rawbank CDF",
      }),
      { userId: "user-1", requestHeaders: new Headers() },
    );

    expect(res).toEqual({
      ok: true,
      value: { success: true, organizationId: "org-new" },
    });
    expect(mockSeedDefaultBankAccount).toHaveBeenCalledWith(
      expect.anything(),
      "org-new",
      "Rawbank CDF",
    );
    expect(mockUpsertWarehouse).toHaveBeenCalledWith(
      expect.anything(),
      "org-new",
      { name: "Gombe Hub", address: "14 Ave Kalemie" },
    );
    expect(mockCreateTaxRate).toHaveBeenCalledWith(expect.anything(), {
      organizationId: "org-new",
      name: "VAT 16%",
      ratePercent: "16.0000",
      isDefault: true,
      active: true,
    });
    expect(mockInsertAuditLog).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        organizationId: "org-new",
        userId: "user-1",
        entityType: "company_profile",
        action: "create",
      }),
    );
  });

  it("appends a random suffix when the base organization slug already exists", async () => {
    mockOrganizationSlugExists.mockResolvedValue(true);
    mockCreateOrganization.mockResolvedValue({ id: "org-new" });

    const res = await onboardCompanyService(buildInput(), {
      userId: "user-1",
      requestHeaders: new Headers(),
    });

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

  it("deletes the created organization and sanitizes errors when provisioning fails", async () => {
    mockOrganizationSlugExists.mockResolvedValue(false);
    mockCreateOrganization.mockResolvedValue({ id: "org-partial" });
    mockCreateCompanyProfile.mockRejectedValue(
      new Error("duplicate key value violates unique constraint"),
    );

    const res = await onboardCompanyService(
      buildInput({ companyName: "Broken Co", companyType: "retail" }),
      { userId: "user-1", requestHeaders: new Headers() },
    );

    expect(res).toEqual({
      ok: false,
      error: {
        code: "ONBOARDING_ERROR",
        message: "Unable to complete workspace setup. Please try again.",
      },
    });
    expect(mockDeleteOrganization).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { organizationId: "org-partial" },
      }),
    );
    expect(mockLoggerError).toHaveBeenCalled();
  });

  it("maps Better Auth organization limit errors cleanly", async () => {
    mockOrganizationSlugExists.mockResolvedValue(false);
    mockCreateOrganization.mockRejectedValue({
      code: "ORGANIZATION_LIMIT_REACHED",
      message: "You have reached the maximum number of organizations",
    });

    const res = await onboardCompanyService(buildInput(), {
      userId: "user-1",
      requestHeaders: new Headers(),
    });

    expect(res).toEqual({
      ok: false,
      error: {
        code: "ORGANIZATION_LIMIT_REACHED",
        message:
          "You have reached the maximum number of organizations for your account.",
      },
    });
  });
});
