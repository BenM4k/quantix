# Instant Navigation Test Rig (`@next/playwright`)

Verification rig for Quantix **Next.js 16.5+ Cache Components (`cacheComponents: true`)** and **Partial Prefetching (`partialPrefetching: true`)**.

---

## 1. Build & Run Instructions

Always verify instant navigation against a **production build** (never `next dev`). `EXPOSE_TESTING_API=1` enables Next.js's `experimental.exposeTestingApiInProductionBuild` cookie protocol (`next-instant-navigation-testing=1`) locally and in CI only.

```bash
EXPOSE_TESTING_API=1 pnpm build
EXPOSE_TESTING_API=1 pnpm start --port 3000
PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000 pnpm test:e2e
```

---

## 2. Viewports

`playwright.config.ts` executes every test across two viewport configurations:
- `desktop`: `1280×800`
- `mobile`: `390×844`

---

## 3. Covered Routes & Assertions (`e2e/instant-nav.spec.ts`)

1. **Hard load `/`:** Verifies `[data-testid="root-shell-fallback"]` commits inside `instant()` (expected Option B cookie-locale boundary at `RootIntlProvider`) and the hero `<h1>` ("Sales in.") renders immediately once `instant()` resolves.
2. **Soft navigation `/` → `/sign-in`:** Verifies "Welcome back" and "Sign in with Passkey" commit immediately from the prefetched shell.
3. **Soft navigation `/sign-in` → `/sign-up`:** Verifies `/sign-up` heading commits immediately.
4. **Soft navigation `/sign-in` → `/forgot-password`:** Verifies "Forgot Password" heading commits immediately.
5. **Proxy & HTTP Hardening Smoke Check:** Verifies `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, and `x-request-id` (injected by `src/proxy.ts`).

---

## 4. Known Architecture Trade-offs

- **Option B Cookie-Based `next-intl`:** Root `NextIntlClientProvider` (`RootIntlProvider`) is wrapped in `<Suspense>` in `src/app/layout.tsx` because `src/i18n/request.ts` reads the `QUANTIX_LOCALE` cookie when an explicit locale is omitted. Soft navigations keep `RootIntlProvider` mounted and commit every route's prefetched App Shell immediately, while hard loads wait briefly on the cookie read at the root boundary. Heavy workspace namespaces (`workspace`, `reports`, `accounting`, `settings`) are omitted from the root bundle and injected inside `[companyId]/layout.tsx` via `ScopedIntlProvider`.
- **React 19 `<Activity mode="hidden">`:** Next.js 16 preserves visited routes offscreen (`display: none`). All Playwright assertions in `e2e/instant-nav.spec.ts` use `.filter({ visible: true }).first()`.
