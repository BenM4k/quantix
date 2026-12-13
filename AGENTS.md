# Quantix

> Multi-tenant ERP SaaS for small businesses and solo operators — **Sales in. Statements out.**

You are building **Quantix**, turning everyday sales and inventory activity (`Quote → Sales Order → Invoice → Payment → Stock Movement → Journal Entry`) into trustworthy double-entry financial statements.

[`docs/next-starter-kit/`](./docs/next-starter-kit/) and [`docs/`](./docs/) are the authoritative architectural and engineering source of truth for this repository, superseding older notes in `.agents/rules/` where they conflict (e.g., Radix/shadcn primitives are transitioning to `@ui-sdk/react`, and Cache Components + `proxy.ts` govern Next.js 16.5+ routing/caching).

## Mandatory Guardrails

- **Never** read `.env` or `.env.local` files.
- **Never** ask to change `.claude/config.toml`.
- Before writing Next.js 16.5+ code or config, read the relevant documentation in `node_modules/next/dist/docs/` and heed deprecation notices.
- Before modifying database schemas, auth boundaries, or financial workflows, read the corresponding guide in [`docs/`](./docs/).

---

## 1. Core Stack

- **Framework:** Next.js `16.5+` (App Router, TypeScript `strict: true`, Turbopack, `reactCompiler: true`; target `cacheComponents: true` & `partialPrefetching: true`)
- **UI Runtime & Styling:** React `19.3+`, Tailwind CSS `v4` (CSS-first), target `@ui-sdk/core` & `@ui-sdk/react` (currently transitioning from `@base-ui/react` / shadcn primitives)
- **Validation & State:** Zod `v4`, `react-hook-form`, target Zustand `v5`
- **Auth & Data:** Better Auth (`organization` + `admin` plugins; target passkeys), Drizzle ORM (`1.0.0-rc.*`), PostgreSQL (`pg` / Neon `Pool` serverless driver) with Row-Level Security (`withTenantTransaction`)
- **Async, Storage & Edge:** Inngest `v4`, Resend, Cloudflare R2 / S3 presigned uploads (`@aws-sdk/client-s3`), target Upstash Redis (`@upstash/ratelimit`), target `@sentry/nextjs` `v11+`
- **i18n & Testing:** Target `next-intl` `v4`, Vitest `5`, React Testing Library, Playwright (`@next/playwright`)

Do not add competing libraries (e.g., Radix UI alongside `@ui-sdk/react`, BullMQ alongside Inngest, or ad-hoc fetch/error wrappers) without explicit approval.

---

## 2. Locked-In Quantix Domain Invariants

These domain and security invariants govern all business logic in Quantix and must never be violated:

1. **Strict Multi-Tenant Isolation (Defense in Depth):**
   - Every tenant-scoped table carries `organization_id` with tenant-scoped indexes, composite tenant foreign keys, and PostgreSQL RLS policies (`app.organization_id` via `withTenantTransaction`).
   - Never trust a client-supplied `organizationId` or unverified URL `[companyId]`. Every Server Action and layout/page must derive and verify tenant context from the authenticated session + active organization membership (`requireTenantContext()` / verified `[companyId]` guard).
2. **Single-Source-of-Truth RBAC:**
   - Role permissions are defined solely in `src/services/better-auth/permissions.ts` (`owner`, `admin`, `accountant`, `staff`, `platformAdmin`) and enforced deny-by-default at the Service layer (not UI-only).
   - `staff` must **never** post/reverse journal entries, close/reopen fiscal periods, void invoices, or mutate company/user settings.
3. **Atomic Transactions with True Rollback:**
   - Multi-step financial mutations (invoice creation, voiding, payment recording, stock adjustments, onboarding) execute inside a single `withTenantTransaction(companyId, ...)` call.
   - Any operational failure (`Err`) inside `withTenantTransaction` MUST roll back the PostgreSQL transaction so partial invoices, stock movements, or journal entries are never committed.
4. **Immutable Double-Entry Accounting & Fiscal Period Locking:**
   - Posted `journal_entry` rows are immutable. Corrections and invoice voids create offsetting reversing entries linked via `reversal_of_entry_id`.
   - Every journal entry must balance (`sum(debit) === sum(credit)`), reference only active accounts owned by the company, and post into an `open` `fiscal_period` matching `entryDate`.
5. **Insert-Only Stock Ledger & Weighted Average Costing:**
   - `stock_ledger_entry` is append-only (never updated or deleted). `product_stock_summary` is a transactional cache row locked via `SELECT ... FOR UPDATE` (`lockProductStockSummary`) before checking or mutating quantities.
   - Stock-out movements (`sale`, `adjustment_out`) deduct at current weighted-average cost; invoice voids/reversals (`sale_reversal`) must restore at the historical COGS unit cost, never sell price.
6. **Server-Authoritative Financial Math & Idempotency:**
   - Clients send identifiers and quantities only; the server resolves prices, tax rates, subtotals, totals, COGS, and UTC timestamps (`server clock`).
   - Monetary and quantity columns use `NUMERIC(19, 4)` (`shared.schema.ts`) and must avoid unrounded floating-point drift.
   - Critical financial mutations (invoices, payments, journal entries, stock adjustments) accept a client-minted UUID `idempotencyKey` enforced by a database unique constraint.
7. **Zero Sync Slow Work in Request Paths:**
   - Invoice PDF generation, invoice/invitation emails, and scheduled cleanups/exports run asynchronously via Inngest v4 (`src/inngest/`), never blocking Server Actions.
8. **Direct-to-Object-Storage Private Uploads:**
   - Files upload directly from the browser to private Cloudflare R2 / S3 storage via tenant-scoped, MIME/size-validated presigned PUT URLs and are read via short-lived presigned GET URLs after ownership verification.

---

## 3. Directory Layout

```text
src/
  app/          # Next.js App Router: (auth)/, (dashboard)/, (app)/[companyId]/, api/, profile/, accept-invitation/
  components/   # Shared React components (<= 150-200 lines): ui/, layout/, navigation/, data-table/, reporting/
  features/     # Feature-scoped UI modules (landing/, auth/, dashboard/, onboarding/)
  actions/      # Top-level Server Actions ("use server") — or route-colocated actions.ts following the same contract
  services/     # Pure domain logic & orchestration (accounting/, sales/, inventory/, company/, warehouse/, user/, better-auth/, storage/, resend/)
  dal/          # Data Access Layer (THE ONLY layer importing Drizzle / db — always starts with `import "server-only"`)
  inngest/      # Durable background jobs, delayed workflows, scheduled crons (`src/app/api/inngest/route.ts`)
  i18n/         # Target next-intl request config & locale routing
  lib/          # Result (`ok`/`err` in result.ts / server-utils.ts), tenant-context, permissions, Zod schemas, cache-tags, formatters
  styles/       # Target Tailwind v4 CSS-first tokens, base, layout, controls, surfaces, motion
  test/         # Target Vitest setup (next-cache-setup.ts, ui-sdk-setup.ts)
```

---

## 4. Architecture & Layering Rules

- **Strict three-tier flow:** `Route / Server Action` → `Service (src/services/)` → `DAL (src/dal/)`. Never skip layers (pages/actions/services must not issue raw Drizzle queries directly).
- **DAL isolation:** Only `src/dal/` imports Drizzle or executes SQL queries (`db` / `tx`). Use relational queries for nested reads and query builder for writes, upserts, locks, and restricted projections.
- **Boundary checks:** Validate all untrusted inputs with Zod (`safeParse`) and verify authentication + tenant membership at the Action or Route Handler boundary before invoking services.
- **No thrown operational errors across boundaries:** Return `Ok(value)` / `Err(error)` (`Result<T, E>`). Catch unexpected DB/infrastructure exceptions via `tryCatch` or a shared action wrapper.
- **Server-only guard:** Every module touching DB, credentials, auth secrets, or server utilities must start with `import "server-only"`.
- **Server authority:** Never trust client-computed prices, totals, permissions, organization IDs, or timestamps.

---

## 5. Component & React 19 / Next.js 16.5 Rules

- **File size limit (primary constraint):** Keep every component file **≤ 150–200 lines**. If a component grows past that, decompose it immediately into co-located parts (`ComponentName/{index.tsx,parts.tsx,hooks.ts}`).
- **Server Components by default:** Only add `"use client"` to the smallest interactive leaf. Fetch data on the server and pass it down.
- **`@ui-sdk/react` primitives (target standard):** Do not hand-roll modals, dropdowns, dialogs, tabs, popovers, or switches. Target `src/components/ui/` built on `@ui-sdk/react` (no Radix UI).
- **React 19 practices:**
  - Prefer Actions (`useActionState`, `useFormStatus`), `use()`, `useOptimistic`, `useEffectEvent`, and `<Activity>`.
  - `ref` is a normal prop — do not wrap new components in `forwardRef`.
  - Let the React Compiler (`reactCompiler: true`) handle memoization; avoid manual `useMemo`/`useCallback` unless profiling shows a need.
  - Never call `setState` synchronously inside `useEffect` (derive loading/fallback states in render or subscribe safely).
- **Next.js 16.5 practices:**
  - Use `src/proxy.ts`, not `middleware.ts`.
  - `params` and `searchParams` are async — always `await params` / `await searchParams`.
  - Target `cacheComponents: true` + `partialPrefetching: true`: use `"use cache"` + explicit `cacheLife("<profile>")` + `cacheTag(...)` directly inside cacheable functions (`stale >= 300s` for App Shell inclusion).
  - Use `updateTag(tag)` in Server Actions for read-your-own-writes and `revalidateTag(tag, "max")` for background/SWR invalidation.
  - Isolate request-time reads (`cookies()`, `headers()`, `params`, `searchParams`, `connection()`) tightly inside `<Suspense>` so static shells prerender cleanly.
  - No `Date.now()`, `Math.random()`, or `crypto.randomUUID()` during Server Component render outside cached/request-scoped boundaries.

---

## 6. Core Web Vitals & Performance Mandate

- **Translation bundle isolation:** When `next-intl` is active, strip bulky portal/report namespaces from the root `NextIntlClientProvider` and inject them via nested route-level `ScopedIntlProvider` wrappers.
- **On-demand overlay splitting:** Dynamically import non-immediate modals, sheets, and drawers with `next/dynamic(..., { ssr: false })` inside a Client Component and guard mounting with state (`{isOpen && <DynamicModal ... />}`).
- **LCP images:** Above-the-fold hero and card images use Next.js `<Image priority sizes="..." />`. No raw `<img>` tags in app UI.
- **Heavy library deferral:** Never statically import heavy client libraries (charts, PDF viewers, tours) in SSR paths.
- **No forced reflows:** Never measure layout (`getBoundingClientRect`, `offsetWidth`) inside arbitrary `setTimeout` callbacks; use `requestIdleCallback`. Avoid large decorative `filter: blur(...)` layers that hurt mobile paint performance.
- **Mobile-first baseline:** Support 360px viewports, ≥ 44px touch targets, and ≥ 16px (`text-base`) inputs on mobile to prevent iOS focus zoom.

---

## 7. Code Style & Verification Gates

- **Naming:** PascalCase for components/types; camelCase for functions/vars; kebab-case for filenames. Named exports everywhere except Next.js routing files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`).
- **Type safety:** `strict: true`, no untyped `any`, explicit return types on service and DAL functions.
- **Before finishing any task:**
  1. Add or update unit/integration/component tests.
  2. Run `pnpm tsc --noEmit`.
  3. Run `pnpm lint`.
  4. Run `pnpm vitest run` (and `@next/playwright` `instant()` tests when changing route shells/caching, once wired).
  5. Update [`docs/`](./docs/) in the same turn for structural or domain changes.

---

## 8. Subsystem Documentation Index

| Topic | Document | Contents |
| :--- | :--- | :--- |
| **Docs Home** | [`docs/README.md`](./docs/README.md) | Stack comparison (current vs starter-kit target), index, quick-start. |
| **Product Specification** | [`docs/product-spec.md`](./docs/product-spec.md) | Quantix MVP v3 scope, v2 full ERP roadmap, roles, open product decisions. |
| **Audit & Implementation Plan** | [`docs/audit-and-implementation-plan.md`](./docs/audit-and-implementation-plan.md) | Full codebase audit (implemented, P0 bugs, gaps) and phased roadmap. |
| **Architecture & Layering** | [`docs/architecture-and-layering.md`](./docs/architecture-and-layering.md) | Three-tier flow, `Result`, transaction rollback, idempotency, Inngest v4, Upstash rate limiting. |
| **Database & Models** | [`docs/database-and-models.md`](./docs/database-and-models.md) | 33 Drizzle tables, `NUMERIC(19,4)`, RLS policies, constraints, migrations. |
| **Accounting, Inventory & Sales** | [`docs/accounting-inventory-and-sales.md`](./docs/accounting-inventory-and-sales.md) | CoA, double-entry GL, fiscal periods, weighted-avg stock ledger, Q2I2P loop, reports. |
| **Auth, Security & Storage** | [`docs/auth-security-and-storage.md`](./docs/auth-security-and-storage.md) | Better Auth boundaries, RBAC matrix, tenant guards, headers, Sentry PII scrubbing, R2 uploads. |
| **Cache Components & Instant Nav** | [`docs/cache-components-and-instant-nav.md`](./docs/cache-components-and-instant-nav.md) | `cacheComponents`, `partialPrefetching`, `CACHE_TAGS`, `<Suspense>` hoisting, `next-intl`, `instant()`. |
| **UI SDK & Design System** | [`docs/ui-sdk-and-design-system.md`](./docs/ui-sdk-and-design-system.md) | Quantix orange/navy tokens, `src/styles/*`, `@ui-sdk/react` migration, component splitting, Web Vitals. |
| **Testing & Troubleshooting** | [`docs/testing-and-troubleshooting.md`](./docs/testing-and-troubleshooting.md) | Vitest 5, RTL, Playwright `instant()`, mandatory ERP tests, quality gates, curated gotchas. |
| **Upstream Starter Kit** | [`docs/next-starter-kit/README.md`](./docs/next-starter-kit/README.md) | Product-agnostic starter-kit reference template (source of truth for platform standards). |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
