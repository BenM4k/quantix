// @vitest-environment jsdom
import "@/test/ui-sdk-setup";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { getPrimaryCtaHref } from "@/features/landing/lib/landing-nav";
import { HeroStatement } from "@/features/landing/components/hero/hero-statement";
import { LoopSection } from "@/features/landing/components/loop/loop-section";
import { CapabilitiesSection } from "@/features/landing/components/capabilities/capabilities-section";
import { PricingSection } from "@/features/landing/components/pricing/pricing-section";
import { FooterNewsletter } from "@/features/landing/components/footer-newsletter";

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === "undefined") {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
      root = null;
      rootMargin = "";
      thresholds = [];
    } as unknown as typeof IntersectionObserver;
  }

  if (typeof window.matchMedia !== "function") {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      },
    })) as typeof window.matchMedia;
  }
});

describe("Landing page components", () => {
  it("resolves primary CTA destination from auth and active organization", () => {
    expect(getPrimaryCtaHref(false)).toBe("/sign-up");
    expect(getPrimaryCtaHref(true, "org-123")).toBe("/org-123/inventory/products");
    expect(getPrimaryCtaHref(true, null)).toBe("/profile");
  });

  it("renders HeroStatement headline, CTAs, and interactive ledger simulator", () => {
    render(<HeroStatement ctaHref="/sign-up" />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("Sales in.");
    expect(heading.textContent).toContain("Statements out.");

    expect(screen.getByRole("link", { name: /Start for free/i }).getAttribute("href")).toBe(
      "/sign-up",
    );
    expect(screen.getByRole("link", { name: /Explore the loop/i }).getAttribute("href")).toBe(
      "#loop",
    );

    const simulateButton = screen.getByRole("button", {
      name: /Simulate \+\$1,240 sale/i,
    });
    fireEvent.click(simulateButton);

    expect(screen.getByText("$25,520.00")).toBeDefined();
    expect(screen.getByText("JE-2208")).toBeDefined();
  });

  it("switches LoopSection canvas immediately when a workflow step is clicked", () => {
    render(<LoopSection />);

    for (const label of ["Quote", "Invoice", "Payment", "Stock", "Journal", "Reports"]) {
      expect(screen.getByRole("button", { name: new RegExp(label, "i") })).toBeDefined();
    }

    const journalButton = screen.getByRole("button", { name: /Journal/i });
    fireEvent.click(journalButton);

    expect(journalButton.getAttribute("aria-current")).toBe("step");
    expect(screen.getByText("Journal entry JE-2207")).toBeDefined();
  });

  it("switches CapabilitiesSection fixed stage on tab click without layout shift", async () => {
    render(<CapabilitiesSection />);

    const stockTab = screen.getByRole("tab", { name: /Real-time stock & COGS/i });
    fireEvent.click(stockTab);

    expect(stockTab.getAttribute("aria-selected")).toBe("true");
    await waitFor(() => {
      expect(screen.getByText("Keyboard")).toBeDefined();
      expect(screen.getByText("$4,640")).toBeDefined();
    });
  });

  it("toggles PricingSection FAQ accordion and renders $29 CTA", () => {
    render(<PricingSection isLoggedIn={false} />);

    expect(screen.getByText("$29")).toBeDefined();
    expect(screen.getByRole("link", { name: /Start for free/i }).getAttribute("href")).toBe(
      "/sign-up",
    );

    const teamQuestion = screen.getByRole("button", {
      name: /Can I invite my accountant or team\?/i,
    });
    expect(teamQuestion.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(teamQuestion);
    expect(teamQuestion.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByText(/Assign granular owner, admin, accountant, or staff permissions/i),
    ).toBeDefined();
  });

  it("validates email and confirms subscription in FooterNewsletter", () => {
    render(<FooterNewsletter />);

    const input = screen.getByLabelText("Email address");
    const submit = screen.getByRole("button", { name: "Subscribe to updates" });

    fireEvent.change(input, { target: { value: "invalid-email" } });
    fireEvent.click(submit);
    expect(screen.getByRole("alert").textContent).toContain(
      "Please enter a valid email address.",
    );

    fireEvent.change(input, { target: { value: "founder@quantix.cd" } });
    fireEvent.click(submit);
    expect(screen.getByRole("status").textContent).toContain(
      "Thanks — we'll keep you posted.",
    );
  });
});
