// @vitest-environment jsdom
import "@/test/ui-sdk-setup";

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockUsePathname = vi.fn(() => "/app");
const mockSetActiveCompanyAction = vi.fn();
const mockSignOutAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  usePathname: () => mockUsePathname(),
}));

vi.mock("@/app/profile/actions", () => ({
  setActiveCompanyAction: (...args: unknown[]) =>
    mockSetActiveCompanyAction(...args),
}));

vi.mock("@/app/api/auth/[...all]/actions/auth.actions", () => ({
  signOutAction: (...args: unknown[]) => mockSignOutAction(...args),
}));

vi.mock("@/components/navigation/top-nav-command-palette", () => ({
  TopNavCommandPalette: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Command palette" /> : null,
}));

vi.mock("@/features/onboarding/components/CreateOrganizationDialog", () => ({
  CreateOrganizationDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Create New Organization" /> : null,
}));

import { AppShellProvider } from "@/components/navigation/app-shell-context";
import { TopNav } from "@/components/navigation/top-nav";

const agent = createAgent();

const DEFAULT_PROPS = {
  company: { id: "org-1", name: "Acme Corp", slug: "acme-corp", logo: null },
  user: {
    id: "user-1",
    name: "Benny Mak",
    email: "benny@quantix.cd",
    image: null,
  },
  role: "owner",
  organizations: [
    { id: "org-1", name: "Acme Corp", slug: "acme-corp", logo: null },
    { id: "org-2", name: "Beta Ltd", slug: "beta-ltd", logo: null },
  ],
};

function renderTopNav() {
  return render(
    <AppShellProvider>
      <TopNav {...DEFAULT_PROPS} />
    </AppShellProvider>,
  );
}

describe("TopNav", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
    mockUsePathname.mockReset();
    mockUsePathname.mockReturnValue("/app");
    mockSetActiveCompanyAction.mockReset();
    mockSignOutAction.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders top utility controls without horizontal module nav links and opens search via Ctrl+K", async () => {
    renderTopNav();

    expect(screen.queryByRole("navigation", { name: "Workspace navigation" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open navigation menu" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Switch organization" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Open command search" })).toBeDefined();
    expect(screen.getByText("Ctrl+K")).toBeDefined();

    fireEvent.keyDown(document, { key: "k", ctrlKey: true });

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Command palette" })).toBeDefined();
    });
  });

  it("switches companies in-place via org switcher and exposes Create Organization", async () => {
    mockSetActiveCompanyAction.mockResolvedValue({ ok: true, value: undefined });

    renderTopNav();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Switch organization", action: "press" }],
      });
    });

    expect(screen.getByText("Create Organization")).toBeDefined();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Beta Ltd", action: "press" }],
      });
    });

    await waitFor(() => {
      expect(mockSetActiveCompanyAction).toHaveBeenCalledWith("org-2");
      expect(mockRefresh).toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  it("adapts user menu between Quick Dashboard and ERP Overview based on pathname", async () => {
    mockSignOutAction.mockResolvedValue({ ok: true, value: { success: true } });

    renderTopNav();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Account menu", action: "press" }],
      });
    });

    expect(screen.getByText("Quick Dashboard")).toBeDefined();
    expect(screen.queryByText("ERP Overview")).toBeNull();
    expect(screen.getByText("Profile & Account")).toBeDefined();
    expect(screen.getByText("Sign Out")).toBeDefined();

    cleanup();

    mockUsePathname.mockReturnValue("/app/dashboard");
    renderTopNav();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Account menu", action: "press" }],
      });
    });

    expect(screen.getByText("ERP Overview")).toBeDefined();
    expect(screen.queryByText("Quick Dashboard")).toBeNull();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Sign Out", action: "press" }],
      });
    });

    await waitFor(() => {
      expect(mockSignOutAction).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith("/sign-in");
    });
  });

  it("opens Create Organization dialog from org switcher without redirecting to /onboarding", async () => {
    renderTopNav();

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Switch organization", action: "press" }],
      });
    });

    await act(async () => {
      await agent.act({
        steps: [{ ref: "Create Organization", action: "press" }],
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: "Create New Organization" }),
      ).toBeDefined();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });
});
