# Project Engineering Standards (Template `AGENTS.md`)

> Replace this header with your product name and a one-line description.
> Keep product-specific business rules in `docs/product-spec.md` and keep this file focused on architectural invariants and engineering standards.

---

## 1. Core Stack

- **Framework:** Next.js 16.3+ (App Router, TypeScript `strict: true`, Turbopack)
- **UI:** React 19.2+ (React Compiler enabled), Tailwind CSS v4 (CSS-first), `@ui-sdk/core` & `@ui-sdk/react`
- **Validation & State:** Zod v4, `react-hook-form`, Zustand
- **Auth & Data:** Better Auth, Drizzle ORM, PostgreSQL (pooled serverless driver supporting interactive transactions)
- **Async & Edge:** Inngest v4, Upstash Redis (`@upstash/ratelimit`), S3/R2 presigned uploads
- **i18n & Testing:** `next-intl` v4, Vitest 5, React Testing Library, Playwright (`@next/playwright`)

Do not add competing libraries (e.g. Radix UI alongside `@ui-sdk/react`, or ad-hoc error/fetch wrappers) without explicit approval.

---

## 2. Directory Layout

```text
src/
  app/          # Thin Next.js App Router layouts, pages (Server Components), API routes
  components/   # React components (<= 150-200 lines): ui/ (@ui-sdk/react), common/, <feature>/
  actions/      # Server Actions ("use server"): Zod validation + auth check -> calls services
  services/     # Pure domain logic & orchestration (never imports Drizzle directly)
  dal/          # Data Access Layer (THE ONLY layer importing Drizzle / db)
  inngest/      # Durable background jobs, delayed workflows, scheduled crons
  i18n/         # next-intl request config & locale routing
  lib/          # Result (ok/err), cache tags, "use cache" fetchers, Zod schemas, formatters
  styles/       # Tailwind v4 CSS-first tokens, base, layout, controls, surfaces, motion
  test/         # Shared Vitest setup (next-cache-setup.ts, ui-sdk-setup.ts)
```

---

## 3. Architecture & Layering Rules

- **Strict three-tier flow:** `Route / Server Action` → `Service (src/services/)` → `DAL (src/dal/)`. Never skip layers.
- **DAL isolation:** Only `src/dal/` imports Drizzle or executes queries. Use relational queries for nested reads and query builder for writes/upserts.
- **Boundary checks:** Validate inputs with Zod and verify authentication/authorization at the Action or Route Handler boundary before invoking services.
- **No thrown operational errors across boundaries:** Return `{ ok: true, value } | { ok: false, error }` (`src/lib/result.ts`).
- **Server-only guard:** Modules touching DB, credentials, or server secrets start with `import "server-only"`.
- **No sync slow work in request paths:** Offload emails, webhooks, timers, and external calls to Inngest.
- **Server authority:** Never trust client-computed prices, totals, permissions, or timestamps. Use the server clock (store UTC, format in target timezone).
- **Idempotency:** Critical mutations accept a client-minted UUID `idempotencyKey` enforced by a database unique constraint.

---

## 4. Component & React 19 / Next.js 16 Rules

- **File size limit (primary constraint):** Keep every component file **≤ 150–200 lines**. If a component grows past that, decompose it immediately into co-located parts (`feature/ComponentName/{index.tsx,parts.tsx,hooks.ts}`).
- **Server Components by default:** Only add `"use client"` to the smallest interactive leaf. Fetch data on the server and pass it down.
- **`@ui-sdk/react` primitives only:** Never hand-roll modals, dropdowns, dialogs, tabs, popovers, or switches. Build all primitives in `src/components/ui/` on `@ui-sdk/react`.
- **React 19 practices:**
  - Prefer Actions (`useActionState`, `useFormStatus`), `use()`, `useOptimistic`, `useEffectEvent`, and `<Activity>`.
  - `ref` is a normal prop — do not wrap in `forwardRef`.
  - Let the React Compiler handle memoization; avoid manual `useMemo`/`useCallback` unless profiled.
  - Never call `setState` synchronously inside `useEffect` (derive loading/fallback states in render).
- **Next.js 16 practices:**
  - Use `proxy.ts`, not `middleware.ts`.
  - `params` and `searchParams` are async — always `await params` / `await searchParams`.
  - Use `"use cache"` + explicit `cacheLife("<profile>")` + `cacheTag(...)` directly inside cacheable functions; keep `stale >= 300s` for App Shell inclusion under `partialPrefetching: true`.
  - Use `updateTag(tag)` in Server Actions for read-your-own-writes and `revalidateTag(tag, "max")` for background/SWR invalidation.
  - Isolate request-time reads (`cookies()`, `headers()`, `params`, `searchParams`, `connection()`) tightly inside `<Suspense>` so static shells prerender cleanly.
  - No `Date.now()`, `Math.random()`, or `crypto.randomUUID()` during Server Component render outside cached/request-scoped boundaries.

---

## 5. Core Web Vitals & Performance Mandate

- **Translation bundle isolation:** Strip bulky admin/internal namespaces from the root `NextIntlClientProvider` and inject them via nested route-level `ScopedIntlProvider` wrappers.
- **On-demand overlay splitting:** Dynamically import non-immediate modals, sheets, and drawers with `next/dynamic(..., { ssr: false })` inside a Client Component and guard mounting with state (`{isOpen && <DynamicModal ... />}`).
- **LCP images:** Above-the-fold hero/card images use Next.js `<Image priority sizes="..." />`. No raw `<img>` tags in app UI.
- **Heavy library deferral:** Never statically import heavy client libraries (maps, charts, onboarding tours) in SSR paths.
- **No forced reflows:** Never measure layout (`getBoundingClientRect`, `offsetWidth`) inside arbitrary `setTimeout` callbacks; use `requestIdleCallback`.
- **Mobile-first baseline:** Support 360px viewports, ≥ 44px touch targets, and ≥ 16px (`text-base`) inputs on mobile to prevent iOS focus zoom.

---

## 6. Code Style & Verification Gates

- **Naming:** PascalCase for components/types; camelCase for functions/vars; kebab-case for filenames. Named exports everywhere except Next.js routing files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`).
- **Type safety:** `strict: true`, no untyped `any`, explicit return types on service and DAL functions.
- **Localization:** Never hardcode user-facing copy or error strings; maintain strict key parity across all `messages/*.json` files via typed `IntlMessages`.
- **Before finishing any task:**
  1. Add or update unit/component tests.
  2. Run `pnpm tsc --noEmit`.
  3. Run `pnpm lint`.
  4. Run `pnpm vitest run` (and `@next/playwright` `instant()` tests when changing route shells/caching).
  5. Update `docs/` in the same turn for structural changes.

---

## 7. Reference Docs

- [`docs/architecture-and-layering.md`](./architecture-and-layering.md)
- [`docs/cache-components-and-instant-nav.md`](./cache-components-and-instant-nav.md)
- [`docs/ui-sdk-and-design-system.md`](./ui-sdk-and-design-system.md)
- [`docs/auth-security-and-storage.md`](./auth-security-and-storage.md)
- [`docs/testing-and-troubleshooting.md`](./testing-and-troubleshooting.md)
