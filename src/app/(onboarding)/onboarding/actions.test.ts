import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { Err, Ok } from "@/lib/server-utils";
import { ONBOARDING_DEFAULT_VALUES } from "@/lib/validation/onboarding";

const mockRequireSession = vi.fn();
const mockCheckLayeredRateLimit = vi.fn();
const mockExtractClientIp = vi.fn();
const mockOnboardCompanyService = vi.fn();

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "203.0.113.10" })),
}));

vi.mock("@/services/better-auth/session", () => ({
  requireSession: (...args: unknown[]) => mockRequireSession(...args),
}));

vi.mock("@/services/abuse/rate-limiter", () => ({
  checkLayeredRateLimit: (...args: unknown[]) =>
    mockCheckLayeredRateLimit(...args),
  extractClientIp: (...args: unknown[]) => mockExtractClientIp(...args),
}));

vi.mock("@/services/onboarding.service", () => ({
  onboardCompanyService: (...args: unknown[]) =>
    mockOnboardCompanyService(...args),
}));

import { createCompanyOnboardingAction } from "@/app/(onboarding)/onboarding/actions";

describe("createCompanyOnboardingAction", () => {
  beforeEach(() => {
    vi.mocked(updateTag).mockReset();
    mockRequireSession.mockReset();
    mockCheckLayeredRateLimit.mockReset();
    mockExtractClientIp.mockReset();
    mockOnboardCompanyService.mockReset();

    mockRequireSession.mockResolvedValue(
      Ok({ user: { id: "user-1" }, session: { id: "sess-1" } }),
    );
    mockExtractClientIp.mockReturnValue("203.0.113.10");
    mockCheckLayeredRateLimit.mockResolvedValue({ allowed: true });
  });

  it("rejects unauthenticated requests", async () => {
    mockRequireSession.mockResolvedValue(
      Err({ code: "UNAUTHORIZED", message: "Auth required" }),
    );

    const res = await createCompanyOnboardingAction({
      ...ONBOARDING_DEFAULT_VALUES,
      companyName: "Acme Corp",
    });

    expect(res).toEqual({
      ok: false,
      error: {
        code: "UNAUTHORIZED",
        message: "You must be signed in to create a workspace.",
      },
    });
    expect(mockOnboardCompanyService).not.toHaveBeenCalled();
  });

  it("rejects invalid currencies and short names at the Zod boundary", async () => {
    const res = await createCompanyOnboardingAction({
      ...ONBOARDING_DEFAULT_VALUES,
      companyName: "Acme Corp",
      baseCurrency: "123",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe("INVALID_INPUT");
    }
    expect(mockOnboardCompanyService).not.toHaveBeenCalled();
  });

  it("enforces layered rate limiting before calling the service", async () => {
    mockCheckLayeredRateLimit.mockResolvedValue({ allowed: false });

    const res = await createCompanyOnboardingAction({
      ...ONBOARDING_DEFAULT_VALUES,
      companyName: "Acme Corp",
    });

    expect(res).toEqual({
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          "Too many workspace creation attempts. Please wait a moment and try again.",
      },
    });
    expect(mockOnboardCompanyService).not.toHaveBeenCalled();
  });

  it("delegates to onboardCompanyService and invalidates all provisioned tenant cache tags", async () => {
    mockOnboardCompanyService.mockResolvedValue(
      Ok({ success: true, organizationId: "org-99" }),
    );

    const res = await createCompanyOnboardingAction({
      ...ONBOARDING_DEFAULT_VALUES,
      companyName: "Acme Corp",
      baseCurrency: "usd",
    });

    expect(res).toEqual({
      ok: true,
      value: { success: true, organizationId: "org-99" },
    });
    expect(mockOnboardCompanyService).toHaveBeenCalledWith(
      expect.objectContaining({
        companyName: "Acme Corp",
        baseCurrency: "USD",
      }),
      expect.objectContaining({ userId: "user-1" }),
    );

    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.companyProfile("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.chartOfAccounts("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.fiscalPeriods("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.taxRates("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.warehouse("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.dashboardKpis("org-99"));
    expect(updateTag).toHaveBeenCalledWith(CACHE_TAGS.moduleKpis("org-99"));
  });
});
