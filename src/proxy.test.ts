import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { LOCALE_COOKIE_NAME } from "@/i18n/config";

describe("src/proxy.ts", () => {
  it("generates x-request-id and negotiates locale cookie from Accept-Language when absent", () => {
    const req = new NextRequest("https://quantix.app/", {
      headers: {
        "accept-language": "fr-CD,fr;q=0.9,en;q=0.5",
      },
    });

    const res = proxy(req);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(res.cookies.get(LOCALE_COOKIE_NAME)?.value).toBe("fr");
  });

  it("preserves incoming x-request-id and valid existing locale cookie", () => {
    const req = new NextRequest("https://quantix.app/sign-in", {
      headers: {
        "x-request-id": "req-fixed-123",
        "accept-language": "fr-FR",
        cookie: `${LOCALE_COOKIE_NAME}=en`,
      },
    });

    const res = proxy(req);
    expect(res.headers.get("x-request-id")).toBe("req-fixed-123");
    expect(res.cookies.get(LOCALE_COOKIE_NAME)).toBeUndefined();
  });
});
