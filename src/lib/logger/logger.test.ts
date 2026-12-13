import { describe, expect, it } from "vitest";
import { formatLogEntry } from "@/lib/logger";

describe("structured logger", () => {
  it("redacts sensitive fields recursively while preserving safe operational metadata", () => {
    const raw = formatLogEntry("audit", "Invoice created", {
      companyId: "org-1",
      password: "super-secret-password",
      nested: {
        accessToken: "tok_12345",
        apiKey: "re_live_123",
        invoiceNumber: "INV-0001",
      },
    });

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    expect(parsed.level).toBe("audit");
    expect(parsed.companyId).toBe("org-1");
    expect(parsed.password).toBe("[REDACTED]");
    expect(parsed.nested).toEqual({
      accessToken: "[REDACTED]",
      apiKey: "[REDACTED]",
      invoiceNumber: "INV-0001",
    });
  });
});
