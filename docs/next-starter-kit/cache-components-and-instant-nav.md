# Cache Components & Instant Navigation Guide (Next.js 16.3+)

Reusable architecture, configuration, i18n integration, revalidation hygiene, and automated E2E verification patterns for **Next.js 16.3+ Cache Components (`cacheComponents: true`)** and **Partial Prefetching (`partialPrefetching: true`)**.

---

## 1. Core `next.config.ts` Setup

Enable Cache Components, Partial Prefetching, React Compiler, semantic `cacheLife` profiles, and the opt-in testing API flag:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // IMPORTANT: stale >= 300s is required for inclusion in shared App Shells
    // under partialPrefetching: true.
    staticContent: { stale: 3600, revalidate: 86400, expire: 604800 },
    referenceData: { stale: 600, revalidate: 3600, expire: 86400 },
    catalog: { stale: 600, revalidate: 3600, expire: 86400 },
    entityDetail: { stale: 300, revalidate: 600, expire: 3600 },
  },
  experimental: {
    // Local production-build verification ONLY — never set to true in production
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
  },
};

export default nextConfig;
```

### Replacing Legacy Segment Configs
Under `cacheComponents: true`, remove legacy route segment configs:
- `export const dynamic = "force-dynamic"` → Remove (routes are dynamic by default).
- `export const dynamic = "force-static"` → `"use cache"` + `cacheLife("max")`.
- `export const revalidate = N` → `"use cache"` + `cacheLife("<profile>")`.
- `export const fetchCache = "force-cache"` → `"use cache"`.

---

## 2. Composable Caching Granularities

| Pattern | Mechanism | Typical Use Case |
| :--- | :--- | :--- |
| **Static Page + Cached Components** | Static shell with independent `"use cache"` subtrees | Marketing pages, landing pages, docs |
| **Dynamic Route + Cached Islands** | Route reads session/params inside `<Suspense>`, while shared data uses `"use cache"` | Dashboards, directories, detail pages |
| **Cached Page + Dynamic Islands** | `"use cache"` on the page with isolated uncached `<Suspense>` leaves | Mostly static pages with a small live user/status widget |
| **Mixed TTL Profiles** | Multiple `"use cache"` fetchers on one page with distinct `cacheLife()` profiles | Pages mixing frequently updated listings with daily reference data |

### Cache Variants
- **`"use cache"` (Default — Recommended):** Shared across all users. Read `cookies()`, `headers()`, or `searchParams` outside and pass only serializable arguments (primitives, plain objects, arrays, `Date`, `Map`, `Set`, JSX — no functions/symbols).
- **`"use cache: private"`:** Per-request server dedupe + browser router memory for `stale` duration; **excluded from static shells**. Prefer explicit `userId`/`tenantId` parameters in standard `"use cache"` when shared caching is safe.
- **`"use cache: remote"`:** Distributed shared cache across serverless instances for durable shells.

### Non-Negotiable Rules for `"use cache"`
1. **Inline `cacheLife()` and `cacheTag()` directly** inside every `"use cache"` function/component—do **not** hide them inside runtime `try/catch` wrapper utilities (mock `next/cache` in Vitest setup instead; see [`testing-and-troubleshooting.md`](./testing-and-troubleshooting.md)).
2. **`stale >= 300` seconds** for any cached data that should be included in prefetched App Shells under `partialPrefetching: true`.
3. **Avoid cache-key fragmentation:** Never key a `"use cache"` function on an entire free-text search/filter object (e.g. `{ query, lat, lng, sort }`). Cache the coarse base dataset once (`getCachedCatalogBaseData()`) and run deterministic in-memory filtering outside the cache boundary.
4. **Async & No `.map()` Callbacks:** `"use cache"` functions must be `async` and cannot be declared inline inside `.map()` callbacks (extract a named helper and `Promise.all(...)`).
5. **Tag Limits:** `cacheTag()` enforces max **256 characters** per tag and max **128 tags** per call.
6. **Nested Lifetimes:** An inner `"use cache"` can shorten an outer cache's lifetime, never extend it.

---

## 3. Revalidation Semantics (`updateTag` vs `revalidateTag`)

Centralize all tag builders in `src/lib/cache-tags.ts`:

```ts
// src/lib/cache-tags.ts
export const CACHE_TAGS = {
  catalog: "catalog:all",
  item: (id: string) => `item:${id}`,
  userProfile: (userId: string) => `user:profile:${userId}`,
} as const;
```

Choose the right invalidation API:

| API | Allowed In | Semantics | When to Use |
| :--- | :--- | :--- | :--- |
| **`updateTag(tag)`** | Server Actions only | Immediate expiration (**read-your-own-writes**) | User/admin mutations where the actor must immediately see their edit on the next render |
| **`revalidateTag(tag, "max")`** | Server Actions, Route Handlers, background jobs | Stale-while-revalidate (background refresh) | Webhooks, Inngest jobs, cross-user catalogs, feeds |

- Do **not** use the deprecated single-argument `revalidateTag(tag)` form.
- Reserve `await connection()` strictly for leaves that genuinely require per-request execution (`Date.now()`, `crypto.randomUUID()`, CSP nonces, 100% live views)—never as a quick workaround on cacheable routes.

---

## 4. Integrating `next-intl` with Cache Components

Reading `cookies()` or `headers()` inside `src/i18n/request.ts` turns every `getLocale()`, `getMessages()`, and `getTranslations()` call into a request-time read. Choose one of two clean architectures up front:

### Option A (Best for Full Hard-Nav Static Shells): `[locale]` Segment + `next/root-params` + `src/proxy.ts`
- Built into `next@16.3+` (no experimental flag needed; `next-intl@4.14+` deprecates `setRequestLocale` in favor of `next/root-params`).
- Put the root layout at `src/app/[locale]/layout.tsx` and export `generateStaticParams()` returning all supported locales (required when `cacheComponents: true`).
- Route via `src/proxy.ts` (`createMiddleware(routing)` from `next-intl/middleware`), using either `localePrefix: "as-needed"` (true multilingual SEO / `hreflang`) or `localePrefix: "never"` (clean URLs rewritten internally).
- Resolve the locale in `src/i18n/request.ts` via `rootParams.locale()`:
  ```ts
  import * as rootParams from "next/root-params";
  import { hasLocale } from "next-intl";
  import { getRequestConfig } from "next-intl/server";
  import { notFound } from "next/navigation";
  import { routing } from "./routing";

  export default getRequestConfig(async ({ locale }) => {
    if (!locale) {
      const paramValue = await rootParams.locale();
      if (hasLocale(routing.locales, paramValue)) {
        locale = paramValue;
      } else {
        notFound();
      }
    }
    return {
      locale,
      messages: (await import(`../../messages/${locale}.json`)).default,
    };
  });
  ```
- Calling `getTranslations()` inside `"use cache"` automatically includes `locale` in the cache key. (Note: `next/root-params` cannot be called in Client Components, Server Actions, or Route Handlers.)

### Option B (Cookie-Based i18n Without `/[locale]` Segment): Explicit-Locale Fast Path
If product constraints require pure cookie-based locale switching without a `[locale]` segment:
1. Check `explicitLocale` **before** calling `await cookies()` in `src/i18n/request.ts`:
   ```ts
   export default getRequestConfig(async ({ locale: explicitLocale }) => {
     const locale = isValidLocale(explicitLocale)
       ? explicitLocale
       : resolveFromCookie(await cookies());
     return {
       locale,
       messages: (await import(`../../messages/${locale}.json`)).default,
     };
   });
   ```
   This lets `"use cache"` helpers safely call `getTranslations({ locale, namespace })`.
2. Wrap root `NextIntlClientProvider` (`RootProviders`) inside `<Suspense fallback={<RootShellFallback />}>` in `src/app/layout.tsx`.
3. Mark translation-reading skeleton components (`*Skeleton`) with `"use client"` (`useTranslations`) so inner `<Suspense>` and `loading.tsx` boundaries prerender cleanly without reading server `cookies()`.
4. **Trade-off:** Hard loads commit `<RootShellFallback />` until `cookies()` resolves, while **soft navigations** (`<Link>` clicks under `partialPrefetching: true`) keep `RootProviders` mounted and commit every route's prefetched App Shell immediately.

---

## 5. Static Shell Hoist Checklist & Adoption Strategy

### Hoist Rules
1. **Never `await cookies()`, `headers()`, `params`, or `searchParams` above UI that can be static or cached.**
2. **Hoist shared chrome above `<Suspense>`:** Page headers, navbars (with an interactive guest/default fallback rather than gray shimmers), footers, and static headings belong outside `<Suspense>`.
3. **Keep LCP elements outside `<Suspense>`:** Hero headings and primary `<Image priority>` must render in the static/cached shell.
4. **Defer auth & viewer-specific leaves:** On public pages that also have logged-in actions (e.g. "Write a review", "Admin preview banner", "Redirect if authenticated"), render the public cached page immediately and isolate `getCurrentUser()` inside a tight `<Suspense fallback={...}>` leaf.
5. **Isolate `useSearchParams()`:** Never call `useSearchParams()` at the top of a form or page shell; isolate only the tiny banner/filter consumer in `<Suspense fallback={null}>`.
6. **Prerender dynamic detail pages:** Export `generateStaticParams()` for public high-traffic `[slug]` routes so their cached shells build at deploy time.
7. **Align `loading.tsx`:** Reuse the exact page chrome (navbar + footer + layout container + semantic theme tokens) inside `loading.tsx` so soft navigations never flash unstyled backgrounds.
8. **Prefetch selectively:** Under `partialPrefetching: true`, default `<Link>` prefetches one shared App Shell per route pattern (bandwidth-friendly on 3G). Reserve `<Link prefetch={true}>` for high-intent links where prefetching URL-specific cached content is worth the bytes.

### Top-Down Adoption for Existing Routes
- Walk **layouts before descendant pages**. Removing `export const instant = false` on a leaf while an ancestor still opts out hides validation errors.
- **Beware the `◐` false confidence trap:** A `◐ (Partial Prerender)` icon in `next build` output only proves *some* shell prerendered—if a coarse `<Suspense>` wraps `{children}`, the shell is just a skeleton frame. Always verify with `next build --debug-prerender` and the `@next/playwright` `instant()` rig.

---

## 6. Automated Instant Navigation Verification (`@next/playwright`)

Always verify Cache Components against a **production build**, never `next dev` (dev mode does not prefetch and has unreliable locking).

1. **Install `@next/playwright`** matching your exact `next` version.
2. **Build & Start Locally:**
   ```bash
   EXPOSE_TESTING_API=1 pnpm build
   EXPOSE_TESTING_API=1 pnpm start --port 3000
   ```
3. **Write Locked `instant()` Tests** covering both initial hard loads (`page.goto`) and soft navigations (`<Link>` clicks) at **desktop (`1280×800`)** and **mobile (`390×844` / `360px`)** viewports:
   ```ts
   import { test, expect } from "@playwright/test";
   import { instant } from "@next/playwright";

   test("soft navigation commits prefetched App Shell instantly", async ({ page }) => {
     await page.goto("/");
     await instant(page, async () => {
       await page.getByRole("link", { name: "Catalog" }).first().click();
       // Filter visible: Next.js 16 <Activity> keeps previous route DOM hidden (display: none)
       await expect(
         page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
       ).toBeVisible();
     });
   });
   ```
4. **Watch for `<Activity>` Offscreen DOM:** Next.js 16 preserves previous routes inside React 19 `<Activity mode="hidden">` (`display: none`). Always append `.filter({ visible: true }).first()` to Playwright locators after soft navigation.
5. **Document your rig** in a root `instant-nav.rig.md` (build commands, test fixtures, viewports, and any intentional trade-offs) and run it in CI to guard against static-shell regressions.
