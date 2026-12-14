import { describe, expect, it } from "vitest";
import {
  appendCallbackParam,
  normalizeSafeCallback,
} from "@/features/auth/utils/safe-callback";

describe("safe-callback utilities", () => {
  it("accepts safe relative paths and rejects open redirects", () => {
    expect(normalizeSafeCallback("/dashboard")).toBe("/dashboard");
    expect(
      normalizeSafeCallback("/accept-invitation?invitationId=inv-123"),
    ).toBe("/accept-invitation?invitationId=inv-123");

    expect(normalizeSafeCallback("//evil.com/steal")).toBeNull();
    expect(normalizeSafeCallback("/\\evil.com")).toBeNull();
    expect(normalizeSafeCallback("https://evil.com/phish")).toBeNull();
    expect(normalizeSafeCallback("javascript:alert(1)")).toBeNull();
    expect(normalizeSafeCallback("")).toBeNull();
    expect(normalizeSafeCallback(null, "/dashboard")).toBe("/dashboard");
    expect(normalizeSafeCallback("https://evil.com", "/dashboard")).toBe(
      "/dashboard",
    );
  });

  it("appends valid callback parameters and omits unsafe ones", () => {
    expect(
      appendCallbackParam("/sign-up", "/accept-invitation?invitationId=inv-1"),
    ).toBe(
      "/sign-up?callback=%2Faccept-invitation%3FinvitationId%3Dinv-1",
    );

    expect(
      appendCallbackParam("/sign-in?foo=bar", "/dashboard"),
    ).toBe("/sign-in?foo=bar&callback=%2Fdashboard");

    expect(appendCallbackParam("/sign-up", "https://evil.com")).toBe(
      "/sign-up",
    );
    expect(appendCallbackParam("/sign-up", null)).toBe("/sign-up");
  });
});
