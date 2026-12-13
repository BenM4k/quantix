import { describe, expect, it } from "vitest";
import { resolveAuthOrigins } from "@/services/better-auth/auth-origins";

function makeEnv(overrides: Record<string, string | undefined>): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    ...overrides,
  } as NodeJS.ProcessEnv;
}

describe("resolveAuthOrigins", () => {
  it("strips leading www. from rpID and includes apex + www sibling origins", () => {
    const config = resolveAuthOrigins(
      makeEnv({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://www.quantix.app/",
      }),
    );

    expect(config.baseURL).toBe("https://www.quantix.app");
    expect(config.rpID).toBe("quantix.app");
    expect(config.rpName).toBe("Quantix");
    expect(config.trustedOrigins).toContain("https://www.quantix.app");
    expect(config.trustedOrigins).toContain("https://quantix.app");
    expect(config.trustedOrigins).not.toContain("http://localhost:*");
    expect(config.passkeyOrigin).toEqual([
      "https://www.quantix.app",
      "https://quantix.app",
    ]);
  });

  it("includes Vercel preview URLs and custom trusted origins without wildcards in production", () => {
    const config = resolveAuthOrigins(
      makeEnv({
        NODE_ENV: "production",
        NEXT_PUBLIC_APP_URL: "https://quantix.app",
        VERCEL_URL: "quantix-git-feat-team.vercel.app",
        VERCEL_BRANCH_URL: "quantix-feat.vercel.app",
        BETTER_AUTH_TRUSTED_ORIGINS: "https://erp.example.com, invalid-url",
      }),
    );

    expect(config.rpID).toBe("quantix.app");
    expect(config.trustedOrigins).toContain("https://quantix.app");
    expect(config.trustedOrigins).toContain("https://www.quantix.app");
    expect(config.trustedOrigins).toContain("https://quantix-git-feat-team.vercel.app");
    expect(config.trustedOrigins).toContain("https://quantix-feat.vercel.app");
    expect(config.trustedOrigins).toContain("https://erp.example.com");
    expect(config.passkeyOrigin).toEqual(config.trustedOrigins);
  });

  it("allows localhost wildcards in trustedOrigins and omits passkeyOrigin outside production", () => {
    const config = resolveAuthOrigins(
      makeEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      }),
    );

    expect(config.baseURL).toBe("http://localhost:3000");
    expect(config.rpID).toBe("localhost");
    expect(config.trustedOrigins).toContain("http://localhost:3000");
    expect(config.trustedOrigins).toContain("http://localhost:*");
    expect(config.trustedOrigins).toContain("http://127.0.0.1:*");
    expect(config.passkeyOrigin).toBeUndefined();
  });
});
