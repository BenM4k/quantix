import { beforeEach, describe, expect, it, vi } from "vitest";
import { Err, Ok } from "@/lib/server-utils";

const mockRequireSession = vi.fn();
const mockGetDefaultOrganizationIdForUser = vi.fn();
const mockGetUserMembershipForOrganization = vi.fn();
const mockSetSessionActiveOrganization = vi.fn();

vi.mock("@/services/better-auth/session", () => ({
  requireSession: (...args: unknown[]) => mockRequireSession(...args),
}));

vi.mock("@/dal/auth/queries", () => ({
  getDefaultOrganizationIdForUser: (...args: unknown[]) =>
    mockGetDefaultOrganizationIdForUser(...args),
  getUserMembershipForOrganization: (...args: unknown[]) =>
    mockGetUserMembershipForOrganization(...args),
  setSessionActiveOrganization: (...args: unknown[]) =>
    mockSetSessionActiveOrganization(...args),
}));

import { requireTenantContext } from "@/lib/require-tenant-context";

describe("requireTenantContext", () => {
  beforeEach(() => {
    mockRequireSession.mockReset();
    mockGetDefaultOrganizationIdForUser.mockReset();
    mockGetUserMembershipForOrganization.mockReset();
    mockSetSessionActiveOrganization.mockReset();
    mockSetSessionActiveOrganization.mockResolvedValue(undefined);
  });

  it("propagates UNAUTHORIZED when session is missing", async () => {
    mockRequireSession.mockResolvedValue(
      Err({ code: "UNAUTHORIZED", message: "Authentication required" }),
    );

    const res = await requireTenantContext();
    expect(res).toEqual({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "Authentication required" },
    });
  });

  it("returns Ok when activeOrganizationId has a valid membership", async () => {
    mockRequireSession.mockResolvedValue(
      Ok({
        user: { id: "user-1" },
        session: { id: "sess-1", activeOrganizationId: "org-1" },
      }),
    );
    mockGetUserMembershipForOrganization.mockResolvedValue({
      organizationId: "org-1",
      role: "owner",
      organization: { id: "org-1", name: "Acme", slug: "acme", logo: null },
    });

    const res = await requireTenantContext();
    expect(res).toEqual({
      ok: true,
      value: { userId: "user-1", organizationId: "org-1", role: "owner" },
    });
    expect(mockSetSessionActiveOrganization).not.toHaveBeenCalled();
  });

  it("recovers existing company when session activeOrganizationId is null", async () => {
    mockRequireSession.mockResolvedValue(
      Ok({
        user: { id: "user-1" },
        session: { id: "sess-1", activeOrganizationId: null },
      }),
    );
    mockGetDefaultOrganizationIdForUser.mockResolvedValue("org-existing");
    mockGetUserMembershipForOrganization.mockResolvedValue({
      organizationId: "org-existing",
      role: "admin",
      organization: {
        id: "org-existing",
        name: "Existing Co",
        slug: "existing-co",
        logo: null,
      },
    });

    const res = await requireTenantContext();
    expect(res).toEqual({
      ok: true,
      value: {
        userId: "user-1",
        organizationId: "org-existing",
        role: "admin",
      },
    });
    expect(mockSetSessionActiveOrganization).toHaveBeenCalledWith(
      "sess-1",
      "org-existing",
    );
  });

  it("falls back to another valid organization when activeOrganizationId is stale", async () => {
    mockRequireSession.mockResolvedValue(
      Ok({
        user: { id: "user-1" },
        session: { id: "sess-1", activeOrganizationId: "org-removed" },
      }),
    );
    mockGetUserMembershipForOrganization
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        organizationId: "org-2",
        role: "staff",
        organization: { id: "org-2", name: "Beta", slug: "beta", logo: null },
      });
    mockGetDefaultOrganizationIdForUser.mockResolvedValue("org-2");

    const res = await requireTenantContext();
    expect(res).toEqual({
      ok: true,
      value: { userId: "user-1", organizationId: "org-2", role: "staff" },
    });
    expect(mockSetSessionActiveOrganization).toHaveBeenCalledWith(
      "sess-1",
      "org-2",
    );
  });

  it("clears stale activeOrganizationId and returns NO_ACTIVE_ORGANIZATION when user has no orgs", async () => {
    mockRequireSession.mockResolvedValue(
      Ok({
        user: { id: "user-1" },
        session: { id: "sess-1", activeOrganizationId: "org-removed" },
      }),
    );
    mockGetUserMembershipForOrganization.mockResolvedValue(null);
    mockGetDefaultOrganizationIdForUser.mockResolvedValue(null);

    const res = await requireTenantContext();
    expect(res).toEqual({
      ok: false,
      error: {
        code: "NO_ACTIVE_ORGANIZATION",
        message: "No active organization selected",
      },
    });
    expect(mockSetSessionActiveOrganization).toHaveBeenCalledWith("sess-1", null);
  });
});
