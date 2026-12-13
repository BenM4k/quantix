import { beforeEach, describe, expect, it, vi } from "vitest";
import { Err, Ok } from "@/lib/server-utils";

const { mockCaptureException, mockSetUser, mockSetTag, mockWithScope, mockLoggerError } =
  vi.hoisted(() => ({
    mockCaptureException: vi.fn(),
    mockSetUser: vi.fn(),
    mockSetTag: vi.fn(),
    mockWithScope: vi.fn(),
    mockLoggerError: vi.fn(),
  }));

vi.mock("@sentry/nextjs", () => ({
  captureException: (...args: unknown[]) => mockCaptureException(...args),
  withScope: (cb: (scope: { setUser: typeof mockSetUser; setTag: typeof mockSetTag }) => void) => {
    mockWithScope();
    cb({ setUser: mockSetUser, setTag: mockSetTag });
  },
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

import { withActionErrorHandling } from "@/lib/action-error-handler";

describe("withActionErrorHandling", () => {
  beforeEach(() => {
    mockCaptureException.mockReset();
    mockSetUser.mockReset();
    mockSetTag.mockReset();
    mockWithScope.mockReset();
    mockLoggerError.mockReset();
  });

  it("passes through Ok and domain Err results untouched", async () => {
    const okRes = await withActionErrorHandling(
      { actionName: "testAction" },
      async () => Ok({ id: "1" }),
    );
    const errRes = await withActionErrorHandling(
      { actionName: "testAction" },
      async () => Err({ code: "BAD_INPUT", message: "Invalid" }),
    );

    expect(okRes).toEqual({ ok: true, value: { id: "1" } });
    expect(errRes).toEqual({ ok: false, error: { code: "BAD_INPUT", message: "Invalid" } });
    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it("captures unexpected exceptions with safe Sentry tags/userId and returns INTERNAL_ERROR", async () => {
    const res = await withActionErrorHandling(
      {
        actionName: "createInvoiceAction",
        userId: "user_1",
        userRole: "owner",
        organizationId: "org_1",
        fallbackMessage: "Could not save invoice",
      },
      async () => {
        throw new Error("boom");
      },
    );

    expect(res).toEqual({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Could not save invoice" },
    });
    expect(mockLoggerError).toHaveBeenCalledTimes(1);
    expect(mockWithScope).toHaveBeenCalledTimes(1);
    expect(mockSetUser).toHaveBeenCalledWith({ id: "user_1" });
    expect(mockSetTag).toHaveBeenCalledWith("action_name", "createInvoiceAction");
    expect(mockSetTag).toHaveBeenCalledWith("user_role", "owner");
    expect(mockSetTag).toHaveBeenCalledWith("organization_id", "org_1");
    expect(mockCaptureException).toHaveBeenCalledTimes(1);
  });

  it("re-throws Next.js redirect and HTTP fallback control-flow errors", async () => {
    const redirectErr = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/sign-in;307;",
    });

    await expect(
      withActionErrorHandling({ actionName: "guardedAction" }, async () => {
        throw redirectErr;
      }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(mockCaptureException).not.toHaveBeenCalled();
  });
});
