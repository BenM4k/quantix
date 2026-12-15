// @vitest-environment jsdom
import "@/test/ui-sdk-setup";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import enMessages from "../../../../messages/en.json";
import { OnboardingForm } from "@/features/onboarding/components/OnboardingForm";
import { CreateOrganizationDialog } from "@/features/onboarding/components/CreateOrganizationDialog";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockCreateCompanyOnboardingAction = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/app/(onboarding)/onboarding/actions", () => ({
  createCompanyOnboardingAction: (...args: unknown[]) =>
    mockCreateCompanyOnboardingAction(...args),
}));

const agent = createAgent();

function renderOnboardingForm(isAdditionalCompany = false) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <OnboardingForm
        isAdditionalCompany={isAdditionalCompany}
        currentYear={2026}
      />
    </NextIntlClientProvider>,
  );
}

describe("OnboardingForm (3-Step Wizard & @ui-sdk/react agent readiness)", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
    mockCreateCompanyOnboardingAction.mockReset();
    mockCreateCompanyOnboardingAction.mockResolvedValue({
      ok: true,
      value: { success: true, organizationId: "org-1" },
    });
  });

  it("blocks advancing Step 1 when Company Name is empty", async () => {
    renderOnboardingForm();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Company name must be at least 2 characters/i),
      ).toBeTruthy();
    });
    expect(screen.queryByText(/Base Currency/i)).toBeNull();
  });

  it("supports keyboard arrow navigation across Company Type RadioGroup", async () => {
    renderOnboardingForm();

    const serviceRadio = screen.getByRole("radio", { name: /Service/i });
    const retailRadio = screen.getByRole("radio", { name: /Retail \/ Trade/i });

    expect(serviceRadio.getAttribute("aria-checked")).toBe("true");
    expect(retailRadio.getAttribute("aria-checked")).toBe("false");

    await act(async () => {
      serviceRadio.focus();
      fireEvent.keyDown(serviceRadio, { key: "ArrowRight" });
    });

    await waitFor(() => {
      expect(retailRadio.getAttribute("aria-checked")).toBe("true");
      expect(serviceRadio.getAttribute("aria-checked")).toBe("false");
    });
  });

  it("completes all 3 wizard steps cleanly via @ui-sdk/react/agent", async () => {
    renderOnboardingForm(true);

    expect(screen.getByText(/Create New Organization/i)).toBeTruthy();
    expect(screen.getByText(/Back to Dashboard/i)).toBeTruthy();

    const snap1 = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "more");
    for (const entry of snap1) {
      expect(
        entry.label,
        `${entry.component} ${entry.ref} has no name: ${JSON.stringify(entry)}`,
      ).toBeTruthy();
    }

    const r1 = await agent.act({
      steps: [
        { ref: "Company Name", action: "setValue", args: ["Kinshasa Goods"] },
        { ref: "Business Model", action: "setValue", args: ["retail"] },
      ],
    });
    expect(r1.ok, `${r1.error?.message} | snap=${JSON.stringify(snap1)}`).toBe(
      true,
    );

    const rNext1 = await agent.act({
      steps: [{ ref: "Continue", action: "press" }],
    });
    expect(rNext1.ok, rNext1.error?.message).toBe(true);

    await waitFor(() => {
      expect(screen.getByLabelText(/Base Currency/i)).toBeTruthy();
    });

    const currencySelect = await agent.query({
      kind: "select",
      text: "Base Currency",
    });
    expect(Array.isArray(currencySelect)).toBe(true);
    if (!Array.isArray(currencySelect) || currencySelect.length === 0) {
      throw new Error("Base Currency select control not found by agent");
    }

    const r2 = await agent.act({
      steps: [
        { ref: currencySelect[0].ref, action: "setValue", args: ["CDF"] },
        { ref: "Continue", action: "press" },
      ],
    });
    expect(r2.ok, r2.error?.message).toBe(true);

    await waitFor(() => {
      expect(
        screen.getByText(/Workspace Provisioning Blueprint/i),
      ).toBeTruthy();
    });

    expect(screen.getByText(/Kinshasa Goods \(kinshasa-goods\)/i)).toBeTruthy();
    expect(screen.getByText(/CDF · YYYY-MM-DD/i)).toBeTruthy();
    expect(screen.getByText(/FY 2026 \(2026-01-01 → 2026-12-31\)/i)).toBeTruthy();

    const r3 = await agent.act({
      steps: [{ ref: "Create Workspace", action: "press" }],
    });
    expect(r3.ok, r3.error?.message).toBe(true);

    await waitFor(() => {
      expect(mockCreateCompanyOnboardingAction).toHaveBeenCalledWith(
        expect.objectContaining({
          companyName: "Kinshasa Goods",
          companyType: "retail",
          baseCurrency: "CDF",
          dateFormat: "YYYY-MM-DD",
          fiscalYearStartMonth: 1,
          warehouseName: "Main Warehouse",
          bankAccountName: "Primary Cash / Bank",
        }),
      );
      expect(mockPush).toHaveBeenCalledWith("/app/dashboard");
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("does not auto-submit when advancing to Step 3 and lets the user edit Primary Warehouse", async () => {
    renderOnboardingForm();

    await agent.act({
      steps: [{ ref: "Company Name", action: "setValue", args: ["Katanga Mining"] }],
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/Base Currency/i)).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/Primary Warehouse/i)).toBeTruthy();
    });

    expect(mockCreateCompanyOnboardingAction).not.toHaveBeenCalled();

    await agent.act({
      steps: [
        {
          ref: "Primary Warehouse",
          action: "setValue",
          args: ["Lubumbashi Depot"],
        },
      ],
    });

    expect(screen.getByText("Lubumbashi Depot")).toBeTruthy();
    expect(mockCreateCompanyOnboardingAction).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Create Workspace/i }));
    });

    await waitFor(() => {
      expect(mockCreateCompanyOnboardingAction).toHaveBeenCalledTimes(1);
      expect(mockCreateCompanyOnboardingAction).toHaveBeenCalledWith(
        expect.objectContaining({
          companyName: "Katanga Mining",
          warehouseName: "Lubumbashi Depot",
        }),
      );
    });
  });

  it("renders OnboardingWizard inside CreateOrganizationDialog for existing members", async () => {
    const onOpenChange = vi.fn();
    render(<CreateOrganizationDialog open onOpenChange={onOpenChange} />);

    expect(
      screen.getByRole("dialog", { name: /Create New Organization/i }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/Company Name/i)).toBeTruthy();
    expect(screen.queryByText(/Back to Dashboard/i)).toBeNull();
  });
});
