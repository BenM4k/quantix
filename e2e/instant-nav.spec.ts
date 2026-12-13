import { expect, test } from "@playwright/test";
import { instant } from "@next/playwright";

test.describe("Instant navigation & App Shell verification", () => {
  test("hard load on / renders root shell fallback under instant() then streams hero static shell", async ({
    page,
    baseURL,
  }) => {
    await instant(
      page,
      async () => {
        await page.goto("/");
        await expect(
          page.locator('[data-testid="root-shell-fallback"]'),
        ).toBeVisible();
      },
      { baseURL },
    );

    await expect(
      page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
    ).toContainText("Sales in.");
  });

  test("soft navigation / -> /sign-in commits prefetched auth shell immediately", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
    ).toContainText("Sales in.");

    await instant(page, async () => {
      await page
        .locator('a[href="/sign-in"]')
        .filter({ visible: true })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/sign-in");

      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
      ).toContainText("Welcome back");
      await expect(
        page
          .getByRole("button", { name: /Sign in with Passkey/i })
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
    });
  });

  test("soft navigation /sign-in -> /sign-up commits prefetched sign-up shell immediately", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await expect(
      page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
    ).toContainText("Welcome back");

    await instant(page, async () => {
      await page
        .locator('a[href="/sign-up"]')
        .filter({ visible: true })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/sign-up");

      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
      ).toBeVisible();
    });
  });

  test("soft navigation /sign-in -> /forgot-password commits prefetched recovery shell immediately", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await expect(
      page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
    ).toContainText("Welcome back");

    await instant(page, async () => {
      await page
        .locator('a[href="/forgot-password"]')
        .filter({ visible: true })
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/forgot-password");

      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first(),
      ).toContainText("Forgot Password");
    });
  });

  test("proxy.ts and next.config.ts security headers are present on responses", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-request-id"]).toBeTruthy();
  });
});
