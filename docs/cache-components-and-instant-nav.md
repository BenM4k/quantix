# Cache Components & Instant Navigation Guide (Next.js 16.5+)

Migration and implementation guide for adopting **Next.js 16.5+ Cache Components (`cacheComponents: true`)**, **Partial Prefetching (`partialPrefetching: true`)**, **`next-intl` v4**, and **`@next/playwright` `instant()` verification** in Quantix, following [`docs/next-starter-kit/cache-components-and-instant-nav.md`](./next-starter-kit/cache-components-and-instant-nav.md).

---

## 1. Active `next.config.ts` Configuration

`next.config.ts` enables React Compiler, Cache Components, Partial Prefetching, optimized image formats, semantic `cacheLife` profiles (`stale >= 300s`), opt-in `exposeTestingApiInProductionBuild`, `next-intl` (`createNextIntlPlugin("./src/i18n/request.ts")`), and Sentry v11 (`withSentryConfig`):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  cacheLife: {
    // stale >= 300s is required for inclusion in shared App Shells under partialPrefetching
    staticContent: { stale: 3600, revalidate: 86400, expire: 604800 },
    referenceData: { stale: 600, revalidate: 3600, expire: 86400 },
    catalog: { stale: 300, revalidate: 1800, expire: 86400 },
    entityDetail: { stale: 300, revalidate: 600, expire: 3600 },
  },
  experimental: {
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
  },
};

export default nextConfig;
```

*(Note: verify exact option names in `node_modules/next/dist/docs/` for Next.js `16.5.1` before enabling.)*

---

## 2. Quantix Cache Tags & Revalidation Strategy

Centralize tenant-scoped cache tags in `src/lib/cache-tags.ts` (respecting the 256-char / 128-tag limits):

```ts
export const CACHE_TAGS = {
  companyProfile: (orgId: string) => `company:profile:${orgId}`,
  chartOfAccounts: (orgId: string) => `coa:${orgId}`,
  fiscalPeriods: (orgId: string) => `periods:${orgId}`,
  taxRates: (orgId: string) => `tax:${orgId}`,
  products: (orgId: string) => `products:${orgId}`,
  customers: (orgId: string) => `customers:${orgId}`,
  warehouse: (orgId: string) => `warehouse:${orgId}`,
  dashboardKpis: (orgId: string) => `dashboard:kpis:${orgId}`,
  invoices: (orgId: string) => `invoices:${orgId}`,
} as const;
```

### Invalidation Rules
- **Server Actions (Actor Read-Your-Own-Writes):** Call `updateTag(tag)` when creating/updating products, customers, accounts, fiscal periods, invoices, or company settings so the actor immediately sees fresh data on the next render.
- **Background / Webhook Updates (Inngest PDF/Email, Billing Webhooks):** Call `revalidateTag(tag, "max")` for stale-while-revalidate refresh.
- Never use deprecated single-argument `revalidateTag(tag)` or `revalidatePath()` when targeted tag invalidation applies.

---

## 3. `"use cache"` Rules & Tenant Safety

1. **Tenant-Keyed Arguments:** Every `"use cache"` function reading tenant data MUST accept `organizationId: string` as an explicit parameter so cache keys are strictly isolated per tenant. Do **not** read `headers()` or `cookies()` inside `"use cache"`.
2. **Inline `cacheLife()` and `cacheTag()`:** Call both directly inside each `"use cache"` function (mocked globally in Vitest via `src/test/next-cache-setup.ts`).
3. **Avoid Cache-Key Fragmentation:** Cache coarse list datasets (e.g., active CoA accounts, tax rates, active product lookup list) with `cacheLife("catalog")` and run search/filter queries in-memory or in dynamic `<Suspense>` leaves for paginated tables.
4. **No `Date.now()` / `crypto.randomUUID()` in Static/Cached Renders:** Keep default report date computations (`new Date()`) inside request-scoped `<Suspense>` leaves or pass resolved date strings from searchParams.

---

## 4. Route-by-Route Shell Hoisting Plan

| Route Group | Current Bottleneck | Target Architecture |
| :--- | :--- | :--- |
| **`/` (Landing Page)** | Awaits `getSession()` at top of `src/app/page.tsx`, forcing the entire marketing page dynamic. | Hoist hero, features, pricing, FAQ, and footer into a static/cached shell (`"use cache"`). Isolate the header/CTA auth-aware button ("Go to Dashboard" vs "Sign In") inside `<Suspense fallback={<GuestCta />}>`. |
| **`(auth)/*`** | Static forms; ensure no top-level `headers()`/`cookies()`. | Static prerendered shells; isolate `useSearchParams()` (e.g., `?token=` in `reset-password` / `confirm-email`) in `<Suspense>`. |
| **`(app)/[companyId]/layout.tsx`** | Awaits `headers()`, `getAuthContext()`, and `auth.api.listOrganizations()` directly above `{children}`, blocking every workspace route shell. | Render shared `TopNav` shell skeleton immediately; wrap dynamic auth/org switcher/user menu inside `<Suspense>` so soft navigation between modules commits prefetched shells instantly. |
| **`[companyId]/page.tsx` (Overview)** | Already streams `AsyncOverviewKpis` and `AsyncOverviewRecentActivity` via `<Suspense>`! | Also move `getAuthContext()` inside a `<Suspense>` boundary for the personalized greeting/badge so the Launchpad grid renders instantaneously. |
| **`[companyId]/reports/*`** | Calls `requireTenantContext()` at top of `page.tsx` and uses `new Date()` in render. | Hoist `PageHeader` outside `<Suspense>`; isolate tenant context, `searchParams`, and GL/AR queries inside `<Suspense fallback={<ReportSkeleton />}>`. |
| **`loading.tsx` files** | Present across routes; ensure they match the exact outer shell spacing and surface tokens so soft navigation transitions never flash. | Align with `src/styles/layout.css` container widths. |

---

## 5. Implemented `next-intl` v4 (Option B) & `src/proxy.ts` Integration

- **Architecture:** Cookie-based **Option B** (`QUANTIX_LOCALE` supporting `en` and `fr`) preserves existing App Router URLs (`/`, `/sign-in`, `/[companyId]/...`) cleanly.
- **Explicit-Locale Fast Path:** [`src/i18n/request.ts`](../src/i18n/request.ts) checks `isValidLocale(explicitLocale)` before touching `cookies()`, keeping cached `"use cache"` helpers free of dynamic cookie reads.
- **Namespace Isolation:** [`RootIntlProvider`](../src/components/providers/RootIntlProvider.tsx) strips `workspace`, `reports`, `accounting`, and `settings` from the root `NextIntlClientProvider`, while `[companyId]/layout.tsx` injects them via [`ScopedIntlProvider`](../src/components/providers/ScopedIntlProvider.tsx).
- **Proxy (`src/proxy.ts`):** Injects `x-request-id` and negotiates the initial `QUANTIX_LOCALE` cookie from `Accept-Language` when absent.
- **Key Parity:** [`messages/en.json`](../messages/en.json), [`messages/fr.json`](../messages/fr.json), and [`src/types/global.d.ts`](../src/types/global.d.ts) enforce 1:1 key parity (verified by `src/i18n/config.test.ts`).

---

## 6. Automated `instant()` Verification (`@next/playwright`)

Always verify Cache Components against a **production build** (`EXPOSE_TESTING_API=1 pnpm build && EXPOSE_TESTING_API=1 pnpm start --port 3000`):
- Write Playwright tests using `instant(page, async () => { ... })` for `/` → `/sign-in`, and inside `[companyId]` workspace tabs (`Overview → Sales → Invoices`, `Overview → Operations → Stock Ledger`, `Overview → Accounting → Journal Entries`, `Overview → Reports → P&L`) at `1280×800` and `360×800`.
- Remember React 19 `<Activity mode="hidden">`: filter Playwright locators with `.filter({ visible: true }).first()` after soft navigations.
- Document build commands, fixtures, and intentional trade-offs in `instant-nav.rig.md`.
