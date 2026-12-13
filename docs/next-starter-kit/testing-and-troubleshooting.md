# Testing Infrastructure & Troubleshooting Playbook

Reusable Vitest 5, React Testing Library (`@ui-sdk/react`), and Playwright (`@next/playwright`) test configurations, pre-commit quality gates, and battle-tested traps/fixes for Next.js 16 + React 19 stacks.

---

## 1. Vitest 5 Setup

### 1.1 `vitest.config.ts`
Default to `environment: "node"` for fast server/domain tests, alias `server-only` to an empty stub, and load `next/cache` mocks globally:

```ts
// vitest.config.ts
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 30000,
    setupFiles: ["./src/test/next-cache-setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules/**", "e2e/**"],
    alias: {
      "server-only": path.resolve(__dirname, "./empty-server-only.js"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

### 1.2 Shared Test Helpers
- **`empty-server-only.js`:** `export {};` — avoids `server-only` throws in Node/Vitest without passing `--conditions=react-server` globally (which breaks tests importing `next/navigation` or React client context).
- **`src/test/next-cache-setup.ts`:**
  ```ts
  import { vi } from "vitest";

  vi.mock("next/cache", () => ({
    cacheLife: vi.fn(),
    cacheTag: vi.fn(),
    revalidateTag: vi.fn(),
    updateTag: vi.fn(),
    revalidatePath: vi.fn(),
  }));
  ```
  Mocking `next/cache` in Vitest setup lets production `"use cache"` functions call `cacheLife()` and `cacheTag()` directly without runtime `try/catch` wrappers.
- **`src/test/ui-sdk-setup.ts`** (for `.tsx` component tests):
  ```ts
  import { cleanup } from "@testing-library/react";
  import { afterEach } from "vitest";

  declare global {
    var __UI_SDK_STRICT__: boolean | undefined;
  }

  globalThis.__UI_SDK_STRICT__ = true;

  if (typeof window !== "undefined") {
    HTMLElement.prototype.showPopover = function () {};
    HTMLElement.prototype.hidePopover = function () {};
    Element.prototype.getAnimations = () => [];
    Element.prototype.scrollIntoView = function () {};
    Element.prototype.checkVisibility = () => true;
    Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
    document.elementFromPoint = () => null;
    document.elementsFromPoint = () => [];
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    document.head.append(
      Object.assign(document.createElement("style"), {
        textContent: "[popover] { display: block !important }",
      })
    );
  }

  afterEach(cleanup);
  ```
  Begin every `.tsx` UI test with:
  ```tsx
  // @vitest-environment jsdom
  import "@/test/ui-sdk-setup";
  ```
  Wrap rendered components in `<NextIntlClientProvider locale="en" messages={enMessages}>` so tests validate real translation keys alongside component behavior.

---

## 2. Pre-Commit Quality Gates

Run before completing any feature or PR:
```bash
pnpm tsc --noEmit    # Strict TypeScript + IntlMessages key check
pnpm lint            # ESLint + React Compiler / React Hooks rules
pnpm vitest run      # Unit, service, action, and RTL component tests
```
When changing layouts, `<Suspense>` boundaries, `"use cache"` functions, or `next.config.ts`:
```bash
EXPOSE_TESTING_API=1 pnpm build
EXPOSE_TESTING_API=1 pnpm start --port 3000
PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000 pnpm playwright test
```

---

## 3. Framework & Stack Gotchas (Curated Reference)

### Next.js 16 & React 19
1. **Async `params` & `searchParams`:** Route parameters and query params are Promises in Next.js 16—always `await params` and `await searchParams`.
2. **`next/dynamic(..., { ssr: false })` in Server Components:** Forbidden in Server Components (`layout.tsx`, `page.tsx`); causes Turbopack build errors. Always call `dynamic(..., { ssr: false })` inside a `"use client"` wrapper leaf (e.g. `ClientShellAddons` or `FeatureModals`).
3. **Synchronous `setState` inside `useEffect`:** Fails React 19 ESLint (`react-hooks/set-state-in-effect`) and triggers cascading renders. Derive loading/fallback states in render; call `setState` only inside async `.then()`/`.catch()` or timer callbacks with cleanup.
4. **Coarse Root `<Suspense>` Masks Every Child Shell:** Placing `<Suspense>` above `{children}` in root layout hides every inner boundary during hard loads, even if `next build` displays the `◐` Partial Prerender glyph. Prefer `next/root-params` (`[locale]`) or keep inner boundaries aligned for soft navigations.
5. **Next.js 16 `<Activity>` Offscreen DOM in Playwright:** Soft navigations preserve previous routes inside `<Activity mode="hidden">` (`display: none`). Always filter Playwright locators with `.filter({ visible: true }).first()`.
6. **Unconditional Modal Mounting Bloats Chunks:** Statically importing dialogs and rendering `<MyModal open={false} />` ships modal code in the initial route chunk. Always pair `next/dynamic(..., { ssr: false })` with `{isOpen && <MyModal ... />}`.

### `@ui-sdk/react` & Styling
7. **`Select` Stops Opening After Soft Navigation (`<Activity>`):** `@ui-sdk/core`'s internal popup state desyncs from the browser Popover API after `<Activity>` hide/restore. Remount `<UiSelect key={activityEpoch}>` on restore via `useLayoutEffect` cleanup while preserving uncontrolled `defaultValue`.
8. **`AlertDialogAction` Auto-Closes Async Modals:** `AlertDialogAction` wraps `AlertDialogClose` and closes immediately on click. Use a normal `<Button type="button" onClick={onConfirm} disabled={isSubmitting}>` for async confirmations and guard `onOpenChange` with `if (!nextOpen && !isSubmitting) onCancel()`.
9. **Tailwind v4 Layer Precedence:** Declare `@layer ui-sdk;` at the very top of `globals.css` **before** `@import "tailwindcss";`, otherwise `@ui-sdk` base rules can win specificity over Tailwind utilities.
10. **Empty Form Submissions with `noValidate`:** Uncontrolled `<form action={...} noValidate>` skips client checks and dispatches premature server requests. Use `react-hook-form` + `zodResolver` (or explicit client validation) before calling Server Actions.

### Auth, Database & Infrastructure
11. **Better Auth Signed Cookies in Integration Tests:** Inserting a raw `session` row and setting `better-auth.session_token=<token>` fails because Better Auth signs cookies with `BETTER_AUTH_SECRET`. Call `auth.api.signInEmail({ body: { email, password }, asResponse: true })` and forward the returned `Set-Cookie` header.
12. **Direct User Inserts Without Credential Accounts:** Inserting directly into `user` without a `providerId: "credential"` row in `account` leaves the user unable to sign in. Always provision both rows atomically inside one transaction using `better-auth/crypto` password hashing.
13. **Passkey `INVALID_ORIGIN` / `rpID` Mismatch:** Strip `www.` from `rpID`, include apex/`www.` siblings and Vercel preview URLs in `trustedOrigins` + production `passkey.origin`, and omit `passkey.origin` outside production (`@simplewebauthn/server` does exact string matching, not wildcards).
14. **Neon HTTP Driver (`neon()`) vs. Transactions:** The HTTP driver does not support interactive `db.transaction()`. Use `Pool` from `@neondatabase/serverless` with `drizzle-orm/neon-serverless`.
15. **PostGIS System Tables in Drizzle Kit:** Set `extensionsFilters: ["postgis"]` in `drizzle.config.ts` so `drizzle-kit generate` ignores `spatial_ref_sys`. Always pass `(lng, lat)` to `ST_MakePoint`.
16. **Hand-Editing Applied SQL Migrations:** Never edit applied files in `drizzle/`. Always update TypeScript schemas and run `drizzle-kit generate`.
17. **Process-Local Rate Limiters Reset on Cold Starts:** Always use shared Redis (`@upstash/ratelimit`) in production; restrict in-memory rate limiters strictly to `NODE_ENV === "test"`.
18. **Sentry v11 Config Import Path:** Import `withSentryConfig` from `@sentry/nextjs/config`, not `@sentry/nextjs`. Register PII scrubbing in both `beforeSend` and `beforeSendSpan`.
19. **MapLibre GL v6 Worker Under Turbopack:** Turbopack does not emit MapLibre's dynamic worker URL automatically. Copy `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` to `public/` in `prebuild` and call the named export `setWorkerUrl("/maplibre-gl-worker.mjs")` inside a lazy `"use client"` map wrapper.
20. **React Server Conditions vs. `next/navigation` in Vitest:** Avoid running the entire Vitest suite with `NODE_OPTIONS='--conditions=react-server'` (breaks client hooks/`next/navigation` with `createContext is not a function`). Alias `server-only` in `vitest.config.ts` instead.
21. **Vitest `vi.clearAllMocks()` vs. `mockResolvedValueOnce`:** `vi.clearAllMocks()` clears call history but does **not** drain unconsumed `mockResolvedValueOnce` queues. Call `.mockReset()` in `beforeEach` on any mock that may not be invoked in every test.
