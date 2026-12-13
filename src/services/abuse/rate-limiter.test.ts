import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockCaptureException, mockLoggerError, mockLoggerWarn } = vi.hoisted(() => ({
  mockCaptureException: vi.fn(),
  mockLoggerError: vi.fn(),
  mockLoggerWarn: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: (...args: unknown[]) => mockCaptureException(...args),
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
    warn: (...args: unknown[]) => mockLoggerWarn(...args),
    info: vi.fn(),
  },
}));

import {
  checkLayeredRateLimit,
  checkRateLimit,
  clearRateLimitStore,
  extractClientIp,
} from "@/services/abuse/rate-limiter";

describe("rate-limiter", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    clearRateLimitStore();
    mockCaptureException.mockReset();
    mockLoggerError.mockReset();
    mockLoggerWarn.mockReset();
  });

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalNodeEnv ?? "test");
    vi.unstubAllEnvs();
  });

  it("enforces sliding-window limits and resets cleanly via clearRateLimitStore", async () => {
    for (let i = 0; i < 20; i++) {
      const res = await checkRateLimit("auth_sign_in", "ip:1.2.3.4");
      expect(res.allowed).toBe(true);
    }

    const blocked = await checkRateLimit("auth_sign_in", "ip:1.2.3.4");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    clearRateLimitStore();
    const afterClear = await checkRateLimit("auth_sign_in", "ip:1.2.3.4");
    expect(afterClear.allowed).toBe(true);
  });

  it("applies tighter per-IP+identifier limit before aggregate IP limit", async () => {
    for (let i = 0; i < 8; i++) {
      const res = await checkLayeredRateLimit(
        "auth_sign_in",
        "203.0.113.10",
        "Alice@Example.com",
      );
      expect(res.allowed).toBe(true);
    }

    // 9th attempt for same email from same IP is blocked even though IP cap is 20
    const blockedSameId = await checkLayeredRateLimit(
      "auth_sign_in",
      "203.0.113.10",
      "alice@example.com",
    );
    expect(blockedSameId.allowed).toBe(false);

    // Different identifier sharing the same NAT IP is still permitted
    const otherUser = await checkLayeredRateLimit(
      "auth_sign_in",
      "203.0.113.10",
      "bob@example.com",
    );
    expect(otherUser.allowed).toBe(true);
  });

  it("extracts client IP in cf-connecting-ip > x-forwarded-for > x-real-ip precedence", () => {
    expect(
      extractClientIp(
        new Headers({
          "cf-connecting-ip": "198.51.100.1",
          "x-forwarded-for": "203.0.113.5, 10.0.0.1",
          "x-real-ip": "10.0.0.2",
        }),
      ),
    ).toBe("198.51.100.1");

    expect(
      extractClientIp(
        new Headers({
          "x-forwarded-for": "203.0.113.5, 10.0.0.1",
          "x-real-ip": "10.0.0.2",
        }),
      ),
    ).toBe("203.0.113.5");

    expect(extractClientIp(new Headers({ "x-real-ip": "10.0.0.2" }))).toBe("10.0.0.2");
    expect(extractClientIp(new Headers())).toBe("127.0.0.1");
  });

  it("fails closed for auth endpoints and fails open for exports when Redis is missing in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");

    const authRes = await checkLayeredRateLimit("auth_sign_in", "198.51.100.99", "u@test.com");
    expect(authRes.allowed).toBe(false);
    expect(authRes.degraded).toBe(true);

    const exportRes = await checkRateLimit("report_export", "org-1:user-1");
    expect(exportRes.allowed).toBe(true);
    expect(exportRes.degraded).toBe(true);
    expect(mockLoggerError).toHaveBeenCalledTimes(2);
    expect(mockCaptureException).toHaveBeenCalledTimes(2);
  });
});
