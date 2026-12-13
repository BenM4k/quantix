# Next.js 16 + React 19 Starter Architecture Kit

A reusable, product-agnostic engineering documentation pack distilled from production patterns for **Next.js 16.3+ (App Router + Turbopack)**, **React 19.2+ (React Compiler)**, **Cache Components (`"use cache"` + `partialPrefetching`)**, **`@ui-sdk/react` (WebMCP / Agent-Ready UI)**, **Tailwind CSS v4 (CSS-first)**, **Better Auth**, **Drizzle ORM**, **Inngest v4**, **next-intl**, **Vitest 5**, and **Playwright (`@next/playwright`)**.

Copy this folder into any new repository as `docs/` (and copy `AGENTS.md` to the project root) to bootstrap consistent architecture, performance, caching, UI, security, and testing standards from day one.

---

## Recommended Core Stack

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.3+` (App Router, Turbopack) | `reactCompiler: true`, `cacheComponents: true`, `partialPrefetching: true` |
| **UI Runtime** | React `19.2+` | Server Components by default, Actions, `<Activity>`, `use()`, `useOptimistic` |
| **UI Primitives** | `@ui-sdk/core` + `@ui-sdk/react` | Zero Radix; Popover API + WebMCP agent-ready controls (`src/components/ui/`) |
| **Styling** | Tailwind CSS `v4` (`@tailwindcss/postcss`) + `tw-animate-css` | CSS-first tokens (`@layer ui-sdk;` above `@import "tailwindcss";`) |
| **Validation & Forms** | Zod `v4` + `react-hook-form` + `@hookform/resolvers` | Shared schemas across client forms and Server Actions |
| **Client State** | Zustand `v5` | UI/local-only state (optional IndexedDB persistence for offline workflows) |
| **Auth** | `better-auth` (+ optional `@better-auth/passkey`) | Strict server/client/DAL separation, RBAC, origin/RP ID resolver |
| **Database Layer** | Drizzle ORM + PostgreSQL (e.g. Neon `Pool` driver) | Strict DAL isolation (`src/dal/` only); interactive transaction support |
| **Background Jobs** | Inngest `v4` | Durable async workflows, delayed steps, crons, zero request-path blocking |
| **Rate Limiting** | `@upstash/ratelimit` + `@upstash/redis` | Sliding-window shared storage (in-memory only under `NODE_ENV === "test"`) |
| **Object Storage** | S3-compatible / Cloudflare R2 (`@aws-sdk/client-s3`) | Direct client uploads via presigned PUT URLs + client-side WebP compression |
| **i18n** | `next-intl` `v4` | Typed `IntlMessages`, `next/root-params` or cookie fast path, namespace stripping |
| **Observability** | `@sentry/nextjs` `v11+` | `@sentry/nextjs/config` import + PII scrubbing in `beforeSend`/`beforeSendSpan` |
| **Testing** | Vitest `v5`, React Testing Library, `@next/playwright` | `server-only` alias, `next/cache` test setup, `__UI_SDK_STRICT__`, `instant()` E2E |

---

## Document Index

| Document | Contents |
| :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | Drop-in root instructions & coding agent rules (component sizing, Server/Client split, React 19, Next.js 16, layering, quality gates). |
| [`architecture-and-layering.md`](./architecture-and-layering.md) | Three-tier Action/Route → Service → DAL flow, `Result<T, E>` (`ok`/`err`), idempotency, Inngest v4 jobs, distributed rate limiting, Drizzle/Neon connection rules. |
| [`cache-components-and-instant-nav.md`](./cache-components-and-instant-nav.md) | `cacheComponents: true` & `partialPrefetching: true`, `next-intl` with `next/root-params` vs cookie fast path, `cacheLife` (`stale >= 300s`), `updateTag` vs `revalidateTag`, `<Suspense>` hoisting, `@next/playwright` `instant()` rig. |
| [`ui-sdk-and-design-system.md`](./ui-sdk-and-design-system.md) | `@ui-sdk/react` component standards, `<Activity>` `Select` workaround, WebMCP agent bridge, Tailwind v4 CSS-first tokens, Core Web Vitals (translation isolation, dynamic modal splitting, LCP `<Image>`, zero forced reflows). |
| [`auth-security-and-storage.md`](./auth-security-and-storage.md) | Better Auth boundaries, Passkey/WebAuthn origin & `rpID` resolution, RBAC & route guards, security headers, Sentry PII scrubbing, direct-to-R2/S3 presigned uploads & client image compression, deployment & PITR checklist. |
| [`testing-and-troubleshooting.md`](./testing-and-troubleshooting.md) | Vitest 5 (`server-only`, `next/cache`, `@ui-sdk` jsdom), Playwright `instant()` production testing, quality gates, and 20+ real-world framework gotchas. |

---

## Quick-Start Checklist for a New Project

1. Copy [`AGENTS.md`](./AGENTS.md) to your new repository root and fill in the `Project Overview` section.
2. Copy the remaining guides into your new project's `docs/` folder.
3. Configure `next.config.ts` with `reactCompiler: true`, `cacheComponents: true`, `partialPrefetching: true`, named `cacheLife` profiles (`stale >= 300`), security headers, and `experimental.exposeTestingApiInProductionBuild` gated behind `EXPOSE_TESTING_API === "1"`.
4. Set up `src/app/globals.css` with `@layer ui-sdk;` **above** `@import "tailwindcss";` and semantic token files in `src/styles/`.
5. Scaffold `src/lib/result.ts`, `src/lib/cache-tags.ts`, `src/lib/cached-data.ts`, `src/dal/`, `src/services/`, and `src/actions/`.
6. Wire Vitest (`src/test/next-cache-setup.ts`, `src/test/ui-sdk-setup.ts`, `empty-server-only.js`) and Playwright (`@next/playwright`).
