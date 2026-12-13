# Quantix Architecture & Product Documentation

> **Quantix** — Multi-tenant ERP SaaS for small businesses and solo operators: **Sales in. Statements out.**

This `docs/` directory adapts the engineering standards from [`docs/next-starter-kit/`](./next-starter-kit/README.md) (our upstream architectural source of truth) directly to Quantix's domain, schemas, services, and roadmap.

---

## Core Stack: Current State vs. Starter-Kit Target

| Layer | Current in Quantix | Target per Starter Kit |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, Turbopack, `reactCompiler: true`) | Next.js `16.5+` with `cacheComponents: true`, `partialPrefetching: true`, `src/proxy.ts` |
| **UI Runtime** | React `19.3.1` | React `19.3+` (Server Components default, `<Activity>`, Actions, `use()`) |
| **UI Primitives** | `@base-ui/react` `1.9.0` + `shadcn` `4.24.1` (`src/components/ui/`) | `@ui-sdk/core` + `@ui-sdk/react` (WebMCP agent-ready controls) |
| **Styling** | Tailwind CSS `4.3.5` (monolithic `src/app/globals.css`) | CSS-first modular `src/styles/*` with `@layer ui-sdk;` above `@import "tailwindcss";` |
| **Validation & Forms** | Zod `4.6.7` + `react-hook-form` `7.93.0` | Shared Zod v4 schemas across client forms & Server Actions |
| **Client State** | Local React state / URL params | Add Zustand `v5` only for cross-leaf client workflows if needed |
| **Auth** | `better-auth` `1.7.30` (`organization` + `admin` plugins) | Add OAuth provider, optional `@better-auth/passkey`, strict `[companyId]` route guards |
| **Database Layer** | Drizzle ORM `1.0.0-rc.6` + `pg` `8.23.1` + RLS (`withTenantTransaction`) | Strict `src/dal/` isolation, rollback-on-`Err` transaction wrapper, complete RLS + constraints |
| **Background Jobs** | Inngest `4.27.0` (`src/app/api/inngest/route.ts`) + empty `src/services/bullmq/` | Inngest `v4` only (remove empty `bullmq/`; real PDF + email + cleanup jobs) |
| **Email & Storage** | Resend `6.44.0` + R2/Local storage (`@aws-sdk/client-s3`) | Inngest-offloaded emails + tenant-scoped private R2 presigned PUT/GET + client compression |
| **Rate Limiting & Ops** | None yet | `@upstash/ratelimit` + `@upstash/redis`, `@sentry/nextjs` `v11+` with PII scrubbing |
| **i18n** | English-only hardcoded UI | `next-intl` `v4` with namespace stripping (`ScopedIntlProvider`) |
| **Testing** | None yet | Vitest `5` + React Testing Library + Playwright (`@next/playwright` `instant()`) |

---

## Document Index

| Document | Contents |
| :--- | :--- |
| [`AGENTS.md`](../AGENTS.md) | Root engineering invariants, locked-in Quantix domain rules, directory layout, and verification gates. |
| [`product-spec.md`](./product-spec.md) | Quantix MVP v3 scope, v2 full ERP roadmap, user roles, core loop, and open product decisions. |
| [`audit-and-implementation-plan.md`](./audit-and-implementation-plan.md) | Complete codebase audit (implemented features, P0 security/correctness bugs, missing items) and phased plan. |
| [`architecture-and-layering.md`](./architecture-and-layering.md) | `Action → Service → DAL` flow, `Result`, transaction rollback-on-`Err`, idempotency, Inngest v4, Upstash rate limiting. |
| [`database-and-models.md`](./database-and-models.md) | 33 Drizzle tables across 7 schema modules, `NUMERIC(19,4)`, RLS policies, constraints, migrations. |
| [`accounting-inventory-and-sales.md`](./accounting-inventory-and-sales.md) | Chart of Accounts, double-entry GL, fiscal periods, weighted-avg stock ledger, Quote-to-Cash, reporting engine. |
| [`auth-security-and-storage.md`](./auth-security-and-storage.md) | Better Auth boundaries, unified RBAC matrix, tenant route guards, headers, Sentry PII scrubbing, R2 uploads. |
| [`cache-components-and-instant-nav.md`](./cache-components-and-instant-nav.md) | `cacheComponents`, `partialPrefetching`, `CACHE_TAGS`, `<Suspense>` shell hoisting, `next-intl`, `instant()` E2E. |
| [`ui-sdk-and-design-system.md`](./ui-sdk-and-design-system.md) | Quantix Orange/Navy tokens, `src/styles/*`, `@ui-sdk/react` migration, component decomposition, Web Vitals. |
| [`testing-and-troubleshooting.md`](./testing-and-troubleshooting.md) | Vitest 5 setup, `@next/playwright` `instant()`, mandatory ERP regression suites, curated gotchas. |
| [`next-starter-kit/`](./next-starter-kit/README.md) | Upstream product-agnostic starter-kit reference template. |

---

## Developer Quick-Start

1. **Prerequisites:** Node.js `v26.3+` (or `>=20`), `pnpm` `12.9+`, PostgreSQL database (`DATABASE_URL`).
2. **Install & Typecheck:**
   ```bash
   pnpm install
   pnpm tsc --noEmit
   ```
3. **Database Migrations:**
   ```bash
   pnpm db:generate   # Generate SQL migrations from src/services/drizzle/schemas/
   pnpm db:migrate    # Apply migrations to DATABASE_URL
   ```
4. **Local Development:**
   ```bash
   pnpm dev           # Next.js 16.5 Turbopack dev server
   ```
   For local Inngest background functions, set `INNGEST_DEV=1` and run the Inngest Dev Server alongside `pnpm dev`.
