// @vitest-environment jsdom
import "@/test/ui-sdk-setup";

import { act, cleanup, render, screen } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockUsePathname = vi.fn(() => "/app");

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShellProvider } from "@/components/navigation/app-shell-context";
import { AppSidebar } from "@/components/navigation/app-sidebar";

const agent = createAgent();

function renderSidebar() {
  return render(
    <TooltipProvider>
      <AppShellProvider>
        <AppSidebar />
      </AppShellProvider>
    </TooltipProvider>,
  );
}

describe("AppSidebar", () => {
  beforeEach(() => {
    mockUsePathname.mockReset();
    mockUsePathname.mockReturnValue("/app");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders grouped navigation sections and marks active route with aria-current", () => {
    renderSidebar();

    expect(screen.getByRole("button", { name: "Workspace" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Operations" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Sales" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Accounting" })).toBeDefined();

    const overviewLinks = screen.getAllByRole("link", { name: "Overview" });
    expect(overviewLinks[0].getAttribute("href")).toBe("/app");
    expect(overviewLinks[0].getAttribute("aria-current")).toBe("page");
    expect(
      screen.getByRole("link", { name: "Invoices" }).getAttribute("href"),
    ).toBe("/app/sales/invoices");
  });

  it("expands and collapses nav groups via Collapsible triggers", async () => {
    renderSidebar();

    expect(screen.queryByRole("link", { name: "Chart of Accounts" })).toBeNull();
    expect(screen.getByRole("link", { name: "Invoices" })).toBeDefined();

    const expandRes = await act(async () =>
      agent.act({
        steps: [{ ref: "Accounting", action: "press" }],
      }),
    );
    expect(expandRes.ok).toBe(true);

    const coaLink = screen.getByRole("link", { name: "Chart of Accounts" });
    expect(coaLink.getAttribute("href")).toBe("/app/accounting/chart-of-accounts");

    const collapseRes = await act(async () =>
      agent.act({
        steps: [{ ref: "Sales", action: "press" }],
      }),
    );
    expect(collapseRes.ok).toBe(true);

    expect(screen.queryByRole("link", { name: "Invoices" })).toBeNull();
  });

  it("auto-expands the group containing the active route", () => {
    mockUsePathname.mockReturnValue("/app/accounting/periods");
    renderSidebar();

    const periodsLink = screen.getByRole("link", { name: "Fiscal Periods" });
    expect(periodsLink.getAttribute("href")).toBe("/app/accounting/periods");
    expect(periodsLink.getAttribute("aria-current")).toBe("page");
  });

  it("toggles desktop sidebar collapse to icon rail and back", async () => {
    renderSidebar();

    expect(screen.getByRole("button", { name: "Accounting" })).toBeDefined();

    const collapseRes = await act(async () =>
      agent.act({
        steps: [{ ref: "Collapse sidebar", action: "press" }],
      }),
    );
    expect(collapseRes.ok).toBe(true);

    expect(screen.queryByRole("button", { name: "Accounting" })).toBeNull();
    expect(screen.getByRole("link", { name: "Accounting" }).getAttribute("href")).toBe(
      "/app/accounting",
    );

    const expandRes = await act(async () =>
      agent.act({
        steps: [{ ref: "Expand sidebar", action: "press" }],
      }),
    );
    expect(expandRes.ok).toBe(true);

    expect(screen.getByRole("button", { name: "Accounting" })).toBeDefined();
  });
});
