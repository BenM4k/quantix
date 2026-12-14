import { describe, expect, it } from "vitest";
import type { ErrorEvent } from "@sentry/nextjs";
import { sanitizeSentryEvent, sanitizeSentryLog, sanitizeSentrySpan } from "@/lib/sentry-privacy";

describe("sentry-privacy", () => {
  it("strips user PII while preserving user.id and redacts secrets/emails across ErrorEvent", () => {
    const rawEvent: ErrorEvent = {
      type: undefined,
      message: "Failed sending invoice to alice@example.com with Bearer super-secret-jwt",
      user: {
        id: "user_123",
        email: "alice@example.com",
        username: "alice",
        ip_address: "203.0.113.7",
      },
      tags: {
        email: "alice@example.com",
        tenant: "org_1",
      },
      extra: {
        customerPhone: "+1-555-0199",
        taxId: "TIN-998877",
        nested: {
          password: "my-password",
          note: "Contact bob@company.org",
        },
      },
      contexts: {
        customer: {
          contactPhone: "555-1234",
          company: "Acme Corp",
        },
      },
      breadcrumbs: [
        {
          message: "POST by owner@acme.com",
          data: {
            token: "tok_abc",
            route: "/invoices",
          },
        },
      ],
      request: {
        url: "https://quantix.app/api/auth?token=secret123&email=user@acme.com&page=1",
        headers: {
          authorization: "Bearer secret_header_token",
          cookie: "better-auth.session=xyz",
          "x-request-id": "req-1",
        },
        cookies: { session: "secret-cookie" },
        data: {
          password: "hunter2",
          amount: 100,
        },
      },
      exception: {
        values: [
          {
            type: "Error",
            value: "Rejected for charlie@example.com",
          },
        ],
      },
    };

    const scrubbed = sanitizeSentryEvent(rawEvent);

    expect(scrubbed.user).toEqual({ id: "user_123" });
    expect(scrubbed.message).toBe(
      "Failed sending invoice to [REDACTED_EMAIL] with Bearer [REDACTED]",
    );
    expect(scrubbed.tags).toEqual({ email: "[REDACTED]", tenant: "org_1" });
    expect(scrubbed.extra).toEqual({
      customerPhone: "[REDACTED]",
      taxId: "[REDACTED]",
      nested: {
        password: "[REDACTED]",
        note: "Contact [REDACTED_EMAIL]",
      },
    });
    expect(scrubbed.contexts?.customer).toEqual({
      contactPhone: "[REDACTED]",
      company: "Acme Corp",
    });
    expect(scrubbed.breadcrumbs?.[0]).toEqual({
      message: "POST by [REDACTED_EMAIL]",
      data: {
        token: "[REDACTED]",
        route: "/invoices",
      },
    });
    expect(scrubbed.request?.headers).toEqual({
      authorization: "[REDACTED]",
      cookie: "[REDACTED]",
      "x-request-id": "req-1",
    });
    expect(scrubbed.request?.cookies).toEqual({ redacted: "[REDACTED]" });
    expect(scrubbed.request?.data).toEqual({
      password: "[REDACTED]",
      amount: 100,
    });
    expect(scrubbed.request?.url).toContain("token=%5BREDACTED%5D");
    expect(scrubbed.request?.url).toContain("page=1");
    expect(scrubbed.request?.url).not.toContain("secret123");
    expect(scrubbed.exception?.values?.[0]?.value).toBe(
      "Rejected for [REDACTED_EMAIL]",
    );
  });

  it("scrubs streamed span names and attributes", () => {
    const rawSpan = {
      trace_id: "trace_1",
      span_id: "span_1",
      name: "GET /users/alice@example.com",
      start_timestamp: 1000,
      status: "ok" as const,
      is_segment: true,
      attributes: {
        email: "alice@example.com",
        phoneNumber: "+15550100",
        "org.id": "org_1",
      },
    };

    const scrubbed = sanitizeSentrySpan(rawSpan);

    expect(scrubbed.name).toBe("GET /users/[REDACTED_EMAIL]");
    expect(scrubbed.attributes).toEqual({
      email: "[REDACTED]",
      phoneNumber: "[REDACTED]",
      "org.id": "org_1",
    });
  });

  it("scrubs PII and sensitive attributes from Sentry structured logs", () => {
    const rawLog = {
      level: "info" as const,
      message: "Dispatched receipt to alice@example.com with Bearer secret_tok",
      attributes: {
        companyId: "org_1",
        invoiceNumber: "INV-0042",
        email: "alice@example.com",
        token: "tok_abc",
        taxId: "TIN-1234",
        password: "hidden",
      },
    };

    const scrubbed = sanitizeSentryLog(rawLog);

    expect(scrubbed.message).toBe(
      "Dispatched receipt to [REDACTED_EMAIL] with Bearer [REDACTED]",
    );
    expect(scrubbed.attributes).toEqual({
      companyId: "org_1",
      invoiceNumber: "INV-0042",
      email: "[REDACTED]",
      token: "[REDACTED]",
      taxId: "[REDACTED]",
      password: "[REDACTED]",
    });
  });
});
