# Quantix Codebase Audit & Phased Implementation Plan

> **Audit Baseline:** Next.js `16.5.1` (Turbopack) · React `19.3.1` · Drizzle ORM `1.0.0-rc.6` · Better Auth `1.7.30` · Inngest `4.27.0`  
> **Source of Truth:** [`docs/next-starter-kit/`](./next-starter-kit/README.md), [`mvp_focused_plan.md`](../mvp_focused_plan.md) (v3 MVP), and [`erp-implementation-plan.md`](../erp-implementation-plan.md) (v2 Full ERP).

---

## 1. Executive Summary

Quantix already has a **substantial core foundation** in place: a 34-table Drizzle schema (`auth`, `company`, `accounting`, `inventory`, `sales`, `audit`, `future`), Better Auth (`organization` + `admin` plugins), onboarding, Chart of Accounts, fiscal year/period management, immutable double-entry journal entries + reversals, insert-only stock ledger with weighted-average costing, and the full Quote → Sales Order → Invoice → Payment pipeline.

However, the audit uncovered **critical P0 bugs and security gaps** (notably: GL account code mismatch blocking invoice/payment postings for newly onboarded companies, silent transaction commits on `Err` inside `withTenantTransaction`, broken `staff` RBAC in `canX()`, unverified `[companyId]` URL parameters in layouts/actions, incomplete RLS policies, and void stock restoration at sell price instead of COGS), plus **missing MVP deliverables** (all 4 financial/inventory reports are `$0.00` stubs, fake PDF Inngest job, no SaaS billing, zero automated tests) and **starter-kit architectural gaps** (`cacheComponents`, `@ui-sdk/react`, `next-intl`, Upstash rate limiting, Sentry PII scrubbing, and 20+ oversized UI components).

---

## 2. What Is Already Implemented

| Area | Implemented Components & Files |
| :--- | :--- |
| **Database Schemas** | `src/services/drizzle/schemas/` (`auth`, `company`, `accounting`, `inventory`, `sales`, `audit`, `future`, `tables.enums.ts`, `tables.relations.ts`, `shared.schema.ts`, `rls.sql`). |
| **Auth & Onboarding** | Better Auth email/password + email verification + password reset + `organization` + `admin` plugins (`src/services/better-auth/auth.ts`), `(auth)/*` pages, `/accept-invitation`, `/profile`, `/onboarding`, `onboardCompanyService` (seeds `company_profile`, default CoA, current fiscal year & 12 monthly periods). |
| **Platform Settings** | Company fiscal settings (`settings/company/`), team users & invitations (`settings/users/`), warehouse settings (`settings/warehouse/`), numbering sequences (`dal/numbering-sequence/mutations.ts`). |
| **Accounting Core** | Chart of Accounts CRUD + default CoA seeder (`dal/ledger-account/mutations.ts`), Fiscal Year generator + period close/reopen (`services/accounting/period.service.ts`), Double-entry Journal Entry core + reversals (`services/accounting/journal-entry.service.ts`), UI under `[companyId]/accounting/`. |
| **Inventory Core** | Product master CRUD (`services/inventory/product.service.ts`), Insert-only `stock_ledger_entry` + `product_stock_summary` cache + weighted-average costing + `rebuildFromLedger()` (`services/inventory/stock-ledger.service.ts`), UI under `[companyId]/operations/` & legacy redirects under `inventory/`. |
| **Sales & Invoicing** | Customer master (`services/sales/customer.service.ts`), Quotes (`quote.service.ts`), Sales Orders (`sales-order.service.ts`), Invoices with 5-line GL posting (`invoice.service.ts`), Payments (`payment.service.ts`), UI under `[companyId]/sales/`. |
| **Async, Email & Storage** | Inngest v4 endpoint (`src/app/api/inngest/route.ts`) + `generateInvoicePdf` scaffold (`src/inngest/functions/generate-invoice-pdf.ts`), Resend client + invitation HTML template (`src/services/resend/`), Cloudflare R2 + Local storage provider (`src/services/storage/`). |
| **Shell & Landing** | Marketing landing page (`src/app/page.tsx`, `src/features/landing/`), Dashboard (`(dashboard)/dashboard/`), Company Overview (`(app)/[companyId]/page.tsx`) with `<Suspense>` KPIs/recent activity, Orange/Navy Tailwind v4 theme + dark mode (`globals.css`). |

---

## 3. Audit Findings: Bugs, Security Gaps & Missing Deliverables

### 3.1 Critical Bugs & Security/Correctness Gaps (P0)

1. **Default CoA GL Code Mismatch + Missing `bank_account` Seed (Breaks Every New Tenant's Invoicing & Payments):**
   - `DEFAULT_CHART_OF_ACCOUNTS` (`src/dal/ledger-account/mutations.ts`) seeds `1010` (Cash), `1020` (AR), `1030` (Inventory), `2020` (Tax Payable), `4010` (Sales Revenue), `5020` (COGS).
   - `src/services/sales/invoice.service.ts` queries `1100`, `4000`, `2200`, `5000`, `1300`, and `src/services/sales/payment.service.ts` queries `1100` + `getPrimaryBankAccount()` (`bank_account` table, which `onboarding.service.ts` never seeds).
   - **Impact:** Every newly onboarded company fails to create invoices or record payments out of the box.

2. **Silent Transaction Commit on `Err(...)` Inside `withTenantTransaction`:**
   - `createInvoiceService`, `voidInvoiceService` (`src/services/sales/invoice.service.ts`), `recordPaymentService` (`src/services/sales/payment.service.ts`), and `period.service.ts` return `Err(...)` inside `withTenantTransaction`.
   - Drizzle's `db.transaction()` only rolls back on thrown exceptions or `tx.rollback()`. Returning `Err(...)` commits earlier writes (e.g., `invoice` + `stock_ledger_entry` committed even if `createJournalEntryCore` returns `Err` for a closed period).

3. **Broken RBAC in `canX()` (`src/lib/permissions/index.ts`):**
   - `canX()` grants `staff` permission to everything except `member`, `settings`, and `delete`/`void`—allowing `staff` to create/post journal entries (`journal_entry:create`) and close/reopen fiscal periods (`period:close`).
   - Meanwhile, the authoritative role definitions in `src/services/better-auth/permissions.ts` are unused by `canX()`.

4. **Cross-Tenant URL `[companyId]` IDOR & Broken `/login` Redirect:**
   - `src/lib/auth-context.ts` redirects unauthenticated requests to `/login` (404 — real route is `/sign-in`).
   - `src/app/(app)/[companyId]/layout.tsx` never verifies `params.companyId === company.id`.
   - `src/app/(app)/[companyId]/reports/*/page.tsx` and several Server Actions (`sales/quotes/actions.ts`, `sales/orders/actions.ts`, `sales/invoices/actions.ts`, `accounting/periods/actions.ts`, `settings/company/actions.ts`) pass client/URL `companyId` directly to services/transactions instead of `ctx.value.organizationId`, and those sales/company actions omit Zod `safeParse` and return non-standard `{ ok, data/error }` objects instead of `Ok`/`Err`.

5. **Void Stock Restoration Uses Sell Price Instead of COGS & Unused Stock Lock:**
   - `voidInvoiceService` (`src/services/sales/invoice.service.ts`) restores stock via `recordMovementCore` with `unitCost: Number(l.unitPrice)` (customer sell price) instead of the original COGS cost from `stock_ledger_entry`.
   - `createInvoiceService` imports `lockProductStockSummary` unused and performs an unlocked pre-check before `recordMovementCore` locks rows.

6. **Incomplete RLS & Unapplied SQL Constraints:**
   - `src/services/drizzle/schemas/rls.sql` omits `quote`, `quote_line`, `sales_order`, `sales_order_line`, and `product_stock_summary`, lacks `WITH CHECK`, and lacks `ALTER TABLE ... FORCE ROW LEVEL SECURITY` (or non-owner app role).
   - `src/services/drizzle/schemas/tables.contraints.ts` defines `CHECK` constraints that are not applied in migrations, and its composite tenant FKs are commented out.

7. **Storage Actions Security Gaps (`src/services/storage/storage.actions.ts`):**
   - Only checks `getSession()` (no `requireTenantContext()`), accepts arbitrary `folder` strings (no tenant prefix or path-traversal check), lacks MIME/size allowlists, omits ownership validation on `deleteStorageFileAction`, and lacks short-lived presigned GET URLs for private objects.

8. **Onboarding, Layering & Lint Issues:**
   - `onboarding.service.ts` does not seed a default `"Main Warehouse"` or default `bank_account` row, and queries/inserts `fiscalYear`/`fiscalPeriod` directly instead of via DAL.
   - `src/app/(dashboard)/dashboard/page.tsx` and `period.service.ts` query Drizzle directly outside `src/dal/`.
   - `src/lib/server-utils.ts` has `// import "server-only";` commented out.
   - `pnpm lint` currently fails with **18 errors and 113 warnings** (including `react-hooks/set-state-in-effect` in `src/hooks/use-mobile.ts` and `no-explicit-any` in `src/services/accounting/journal-entry.service.ts`).

---

### 3.2 Missing or Stubbed MVP v3 Features

| Feature | Current State | Gap |
| :--- | :--- | :--- |
| **Financial & Inventory Reports** | `reports/p-and-l`, `balance-sheet`, `ar-aging`, `stock-valuation` render hardcoded `$0.00` cards | Missing DAL aggregations, Report Services, tables, reconciliation checks, and CSV/PDF export. |
| **Real Invoice PDF & Email Delivery** | `generate-invoice-pdf.ts` writes `https://storage.quantix.internal/invoices/...` placeholder | Missing PDF renderer + private R2 upload + `invoice/email.send` job; auth/invitation emails still run synchronously in `auth.ts`. |
| **SaaS Billing & Subscriptions** | Not implemented (`src/services/fresh-pay/` is empty) | Missing provider choice (Stripe vs FreshPay), checkout/portal, webhooks, plan/feature enforcement. |
| **Credit Notes** | `credit_note` table exists in `sales.schema.ts` | Missing service, GL reversal + partial restock logic, and UI. |
| **Audit Log & Logger** | `audit_log` table exists; `console.error` used ad-hoc | Missing `src/dal/audit/` writer, `src/lib/logger/`, and audit trail viewer. |
| **OAuth & Multi-Org Policy** | Email/password only; `organizationLimit: 1` | Missing OAuth provider (e.g., Google/GitHub) and plan-aligned org limit. |
| **Idempotency Keys** | Not present on `invoice`, `payment`, `journal_entry`, `stock_adjustment` | Missing schema columns, unique indexes, and client UUID keys. |
| **Dead / Duplicate Code** | Empty `src/services/bullmq/` & `src/services/fresh-pay/`; unused `sidebar.tsx` / `app-sidebar.tsx` / `top-bar.tsx` vs `top-nav.tsx`; `package.json` name `"claude-erp"`; missing `.env.example` | Needs cleanup to match codebase reality. |

---

### 3.3 Missing Starter-Kit Engineering Standards

| Starter-Kit Standard | Current State | Target Gap |
| :--- | :--- | :--- |
| **Testing (`Vitest 5` + `RTL` + `@next/playwright`)** | **0 test files** | Add `vitest.config.ts`, `empty-server-only.js`, `next-cache-setup.ts`, `ui-sdk-setup.ts`, mandatory ERP suites, `instant()` E2E, CI workflow. |
| **Next.js 16.5 `cacheComponents` & `partialPrefetching`** | Only `reactCompiler: true` in `next.config.ts`; `/` awaits `getSession()`; `[companyId]/layout.tsx` awaits `headers()`/`auth` | Enable `cacheComponents: true` + `partialPrefetching: true`, `CACHE_TAGS`, `"use cache"` fetchers, `updateTag`/`revalidateTag`, `src/proxy.ts`, `<Suspense>` hoisting. |
| **Rate Limiting & Error Tracking** | None | `@upstash/ratelimit` + `@upstash/redis`, `@sentry/nextjs` v11+ with PII scrubbing (`beforeSend` + `beforeSendSpan`). |
| **HTTP Security Headers** | None in `next.config.ts` | Add `X-Frame-Options`, `CSP`/`HSTS`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. |
| **UI SDK (`@ui-sdk/react`) & Modular CSS** | `@base-ui/react` + `shadcn`; 408-line `globals.css`; `.ambient-orb` heavy blur | Migrate `src/components/ui/` to `@ui-sdk/core` & `@ui-sdk/react` + WebMCP bridge; split `globals.css` into `src/styles/*` with `@layer ui-sdk;`. |
| **Component Size (≤ 150–200 lines)** | 20+ files between 244 and 723 lines (e.g., `invoices-client.tsx` 673L, `products-client.tsx` 641L, `customers-client.tsx` 593L, `chart-of-accounts-client.tsx` 591L) | Decompose into small single-purpose files + dynamically split modals (`next/dynamic`). |
| **i18n (`next-intl` v4)** | Hardcoded English strings | Add `next-intl` v4 with `ScopedIntlProvider` namespace isolation and typed `IntlMessages`. |
| **Deferred Major Package Bumps** | Held back safely during initial upgrade | Plan dedicated migrations for `typescript` `7.x`, `eslint` `10.x`, `@tanstack/react-table` `9.x`, `@hookform/resolvers` `7.x`, `framer-motion` `15.x`, `@types/node` `26.x`. |

---

## 4. Phased Implementation Plan

Execute in strict dependency order so correctness, security, and tests protect every subsequent feature.

### Phase 0 — Baseline Stabilization & P0 Security/Correctness Hotfixes *(Completed — Migrations & RLS Applied)*
1. **[x] Fix `withTenantTransaction` rollback-on-`Err`:** Added `TransactionRollbackSentinel` inside [`src/lib/tenant-context.ts`](../src/lib/tenant-context.ts) so any `Err(...)` returned inside a transaction cleanly rolls back PostgreSQL writes. Fixed `reversalOfEntryId` persistence in [`src/dal/journal-entry/mutations.ts`](../src/dal/journal-entry/mutations.ts).
2. **[x] Fix Default CoA GL Codes & Onboarding Seeds:** Exported `SYSTEM_GL_CODES` & `seedDefaultBankAccount` in [`src/dal/ledger-account/mutations.ts`](../src/dal/ledger-account/mutations.ts), added `getLedgerAccountByCodes` for `1020/4010/2020/5020/1030` (+ legacy fallbacks) in `invoice.service.ts` & `payment.service.ts`, and seeded `"Main Warehouse"` + default Cash `bank_account` in `onboarding.service.ts`.
3. **[x] Unify RBAC (`canX`):** Defined `ROLE_PERMISSIONS` in [`src/services/better-auth/permissions.ts`](../src/services/better-auth/permissions.ts) and updated [`src/lib/permissions/index.ts`](../src/lib/permissions/index.ts) so `staff` cannot post/reverse JEs, close periods, or void invoices.
4. **[x] Enforce Tenant Guards & Fix Actions:** Updated `/login` → `/sign-in` and added `expectedCompanyId` verification in [`src/lib/auth-context.ts`](../src/lib/auth-context.ts); wired `getAuthContext(companyId)` in `[companyId]/layout.tsx` and `reports/*/page.tsx`; enforced `ctx.value.organizationId` + Zod `safeParse` in `sales/invoices`, `sales/quotes`, `sales/orders`, `settings/company`, `accounting/periods`, and `accounting/journal-entries` actions; added `import "server-only"` + `BETTER_AUTH_SECRET` check in `auth.ts`.
5. **[x] Fix Void Cost & Stock Locking:** Locked sorted product stock rows via `lockProductStockSummary` in `createInvoiceService`; restored voided invoice stock at historical COGS cost (`getInvoiceSaleMovements`) instead of `unitPrice`.
6. **[x/-] Complete RLS & SQL Constraints:** Updated [`src/services/drizzle/schemas/rls.sql`](../src/services/drizzle/schemas/rls.sql) with all 27 tenant tables, `WITH CHECK`, and `FORCE ROW LEVEL SECURITY` (note: applying `rls.sql` + `tables.contraints.ts` via Drizzle SQL migration to live DB still pending DB push/migrate).
7. **[x] Harden Storage Actions:** Updated `src/services/storage/` with `requireTenantContext()`, `${organizationId}/` folder prefixing, MIME/size/filename validation, ownership checks on delete, and private `getPresignedDownloadUrlAction`.
8. **[x] Clean Layering & Lint Errors:** Moved Drizzle queries out of `dashboard/page.tsx`, `onboarding.service.ts`, and `period.service.ts` into `src/dal/`; enabled `import "server-only"` in `src/lib/server-utils.ts`; resolved all **18 ESLint errors** (`pnpm lint` now passes with 0 errors); removed empty `src/services/bullmq/`; created `.env.example`; renamed `package.json` `"name"` to `"quantix"`.

### Phase 1 — Test Harness & Quality Gates *(Completed)*
1. **[x] Vitest 5 & RTL Harness:** Installed `vitest@5.1.2`, `@testing-library/react@16.3.3`, `@testing-library/dom@10.4.2`, and `jsdom@31.3.0`; configured [`vitest.config.ts`](../vitest.config.ts), [`empty-server-only.js`](../empty-server-only.js), [`src/test/next-cache-setup.ts`](../src/test/next-cache-setup.ts), [`src/test/ui-sdk-setup.ts`](../src/test/ui-sdk-setup.ts), and `test` / `test:watch` / `typecheck` scripts in `package.json`.
2. **[x] Mandatory P0 Regression Suites:**
   - Transaction rollback-on-`Err` & `SET LOCAL` scoping: [`src/lib/tenant-context.test.ts`](../src/lib/tenant-context.test.ts)
   - RBAC deny-by-default matrix: [`src/lib/permissions/permissions.test.ts`](../src/lib/permissions/permissions.test.ts)
   - Invoice atomicity, rollback, 5-line GL posting & void COGS restoration: [`src/services/sales/invoice.service.test.ts`](../src/services/sales/invoice.service.test.ts)
   - Double-entry GL, closed period & reversal checks: [`src/services/accounting/journal-entry.service.test.ts`](../src/services/accounting/journal-entry.service.test.ts)
   - Weighted-average stock costing & stock-out validation: [`src/services/inventory/stock-ledger.service.test.ts`](../src/services/inventory/stock-ledger.service.test.ts)
   - Cross-tenant IDOR & storage isolation: [`src/app/(app)/[companyId]/sales/invoices/actions.test.ts`](../src/app/(app)/[companyId]/sales/invoices/actions.test.ts), [`src/services/storage/storage.actions.test.ts`](../src/services/storage/storage.actions.test.ts)
   - jsdom + React Testing Library smoke test: [`src/components/ThemeToggle.test.tsx`](../src/components/ThemeToggle.test.tsx)
3. **[x] CI Workflow:** Added [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) running `pnpm tsc --noEmit`, `pnpm lint`, and `pnpm test`.

### Phase 2 — Complete MVP Reporting, Idempotency & Async Document Pipeline *(Completed)*
1. **[x] Reports Engine:** Implemented [`src/dal/reports/queries.ts`](../src/dal/reports/queries.ts), [`src/services/reports/reports.service.ts`](../src/services/reports/reports.service.ts), CSV/PDF export helpers ([`export-csv.ts`](../src/lib/reporting/export-csv.ts), [`export-pdf.ts`](../src/lib/reporting/export-pdf.ts)), authenticated [`/api/reports/[reportType]/export`](../src/app/api/reports/[reportType]/export/route.ts) endpoint, modular UI components (`report-export-buttons.tsx`, `report-statement-table.tsx`), and real GL/inventory-backed views across all 4 report pages (`p-and-l`, `balance-sheet`, `ar-aging`, `stock-valuation`).
2. **[x] Real Inngest v4 Document & Email Pipeline:**
   - Replaced placeholder PDF URL in [`generate-invoice-pdf.ts`](../src/inngest/functions/generate-invoice-pdf.ts) with real `pdf-lib` rendering ([`invoice-pdf.ts`](../src/lib/reporting/invoice-pdf.ts)) and private storage buffer upload (`uploadBuffer` to `${companyId}/invoices/${invoiceId}.pdf`).
   - Added [`send-invoice-email.ts`](../src/inngest/functions/send-invoice-email.ts) (`invoice/email.send`), [`invoice-email-template.tsx`](../src/services/resend/invoice-email-template.tsx), and `sendInvoiceEmailAction` in `sales/invoices/actions.ts`.
   - Added [`send-transactional-email.ts`](../src/inngest/functions/send-transactional-email.ts) (`auth/email.send`) and offloaded Better Auth verification, password-reset, and invitation emails in [`auth.ts`](../src/services/better-auth/auth.ts) (with Resend fallback).
3. **[x] Credit Notes, Idempotency & Audit Trail:**
   - Implemented Credit Notes DAL ([`src/dal/credit-notes/`](../src/dal/credit-notes/queries.ts)), [`credit-note.service.ts`](../src/services/sales/credit-note.service.ts) (proportional revenue/tax/AR reversal + optional COGS restock), and `createCreditNoteAction`.
   - Added `idempotency_key` columns + unique constraints across `invoice`, `payment`, `journal_entry`, and `stock_adjustment` (migration `20261213115754_idempotency_and_audit_text_user`) and wired idempotency checks into invoice, payment, and journal services.
   - Added structured redacting logger ([`src/lib/logger/index.ts`](../src/lib/logger/index.ts)) and [`src/dal/audit/`](../src/dal/audit/mutations.ts) audit writes across invoice, payment, credit note, journal entry, and period mutations.

### Phase 3 — Auth Hardening (Passkeys + Origins), Rate Limiting, Sentry v11 & Security Headers *(Completed; SaaS Billing Deferred)*
1. **[x] Passkeys (`@better-auth/passkey`) & Centralized Auth Origins:** Created [`src/services/better-auth/auth-origins.ts`](../src/services/better-auth/auth-origins.ts) (`resolveAuthOrigins` stripping `www.` for `rpID`, apex + `www.` + Vercel preview URLs, omitting `passkey.origin` outside production), added the `passkey` table in [`auth.schema.ts`](../src/services/drizzle/schemas/auth.schema.ts) (migration `20261213121549_add_passkey_table` applied), configured `passkey()` and configurable `QUANTIX_MAX_ORGANIZATIONS` in [`auth.ts`](../src/services/better-auth/auth.ts) + `passkeyClient()` in [`auth-client.ts`](../src/services/better-auth/auth-client.ts), added [`PasskeySignInButton.tsx`](../src/features/auth/components/PasskeySignInButton.tsx) (replacing unwired social placeholders in `SignInForm.tsx`), and added [`passkeys-section.tsx`](../src/app/profile/passkeys-section.tsx) to user profile management.
2. **[x] Distributed Rate Limiting (`@upstash/ratelimit` + `@upstash/redis`):** Implemented [`src/services/abuse/rate-limiter.ts`](../src/services/abuse/rate-limiter.ts) with sliding windows, `NODE_ENV === "test"` in-memory store (`clearRateLimitStore()`), fail-closed auth limits / fail-open export limits, and layered per-IP + per-(IP+identifier) keys wired into [`/api/auth/[...all]/route.ts`](../src/app/api/auth/[...all]/route.ts), [`auth.actions.ts`](../src/app/api/auth/[...all]/actions/auth.actions.ts), [`/api/reports/[reportType]/export/route.ts`](../src/app/api/reports/[reportType]/export/route.ts), and [`storage.actions.ts`](../src/services/storage/storage.actions.ts).
3. **[x] Sentry v11+ PII Scrubbing, Security Headers & Action Error Wrapper:** Created [`src/lib/sentry-privacy.ts`](../src/lib/sentry-privacy.ts) (`sanitizeSentryEvent`, `sanitizeSentrySpan`), registered in `beforeSend` and `beforeSendSpan` across [`sentry.server.config.ts`](../sentry.server.config.ts), [`sentry.edge.config.ts`](../sentry.edge.config.ts), [`src/instrumentation.ts`](../src/instrumentation.ts), [`src/instrumentation-client.ts`](../src/instrumentation-client.ts), and [`src/app/global-error.tsx`](../src/app/global-error.tsx); added [`src/lib/action-error-handler.ts`](../src/lib/action-error-handler.ts) (`withActionErrorHandling`); added baseline security headers and `withSentryConfig` from `@sentry/nextjs/config` in [`next.config.ts`](../next.config.ts); updated [`.env.example`](../.env.example).
4. **[ ] SaaS Billing (Deferred by User):** Subscription plans, checkout, billing portal, webhooks, and billing tier enforcement (`src/services/fresh-pay/` / Stripe) remain deferred to a later milestone.

### Phase 4 — Next.js 16.5 Cache Components, Instant Nav & `next-intl` *(Completed)*
1. **[x] Cache Components & Partial Prefetching (`next.config.ts`):** Enabled `cacheComponents: true`, `partialPrefetching: true`, `images.formats`, semantic `cacheLife` profiles (`stale >= 300s`), and `experimental.exposeTestingApiInProductionBuild` in [`next.config.ts`](../next.config.ts) wrapped with `createNextIntlPlugin` + `withSentryConfig`.
2. **[x] `CACHE_TAGS`, `"use cache"` & Revalidation:** Added [`src/lib/cache-tags.ts`](../src/lib/cache-tags.ts) and [`src/lib/static-year.ts`](../src/lib/static-year.ts); enabled `"use cache"` + inline `cacheLife("catalog")` + `cacheTag(...)` on [`dashboard.service.ts`](../src/services/dashboard/dashboard.service.ts) and [`module-kpis.service.ts`](../src/services/module-kpis/module-kpis.service.ts); wired `updateTag` across module Server Actions and `revalidateTag(..., "max")` in [`generate-invoice-pdf.ts`](../src/inngest/functions/generate-invoice-pdf.ts).
3. **[x] Static Shell Hoisting & `<Suspense>` Boundaries:** Hoisted landing, auth forms (removing top-level `useSearchParams()` suspension via [`safe-callback.ts`](../src/features/auth/utils/safe-callback.ts) and [`AuthRedirectGuard.tsx`](../src/features/auth/components/AuthRedirectGuard.tsx)), standalone routes (`/accept-invitation`, `/profile`, `/dashboard`, `/onboarding`), workspace `[companyId]/layout.tsx`, all 5 module sub-layouts (sharing [`module-header-skeleton.tsx`](../src/components/layout/module-header-skeleton.tsx)), `[companyId]/page.tsx`, reports, and order/quote pages.
4. **[x] Cookie-Based `next-intl` v4 (`en` + `fr`) & `src/proxy.ts`:** Implemented Option B i18n in [`src/i18n/config.ts`](../src/i18n/config.ts) & [`src/i18n/request.ts`](../src/i18n/request.ts), [`messages/en.json`](../messages/en.json), [`messages/fr.json`](../messages/fr.json), [`src/types/global.d.ts`](../src/types/global.d.ts), [`RootIntlProvider.tsx`](../src/components/providers/RootIntlProvider.tsx), [`ScopedIntlProvider.tsx`](../src/components/providers/ScopedIntlProvider.tsx), [`LocaleSwitcher.tsx`](../src/components/LocaleSwitcher.tsx), [`locale.actions.ts`](../src/actions/locale.actions.ts), and [`src/proxy.ts`](../src/proxy.ts).
5. **[x] `@next/playwright` `instant()` Verification:** Installed `@next/playwright@16.5.1` + `@playwright/test`, added [`playwright.config.ts`](../playwright.config.ts), [`e2e/instant-nav.spec.ts`](../e2e/instant-nav.spec.ts), and [`instant-nav.rig.md`](../instant-nav.rig.md); added Better Auth `1.7.30` missing columns (`session.impersonated_by`, `invitation.created_at`) in [`auth.schema.ts`](../src/services/drizzle/schemas/auth.schema.ts) (migration `auth_schema_impersonated_by_and_invitation_created_at` applied).

### Phase 5A — `@ui-sdk/react` Foundation & Core Decomposition (Complete)
1. **[x] Modular Stylesheet & Blur Removal:** Split [`src/app/globals.css`](../src/app/globals.css) into `src/styles/{tokens,base,layout,controls,surfaces,motion}.css` with `@import "@ui-sdk/core/layer.css";` first above `@import "tailwindcss";` and replaced `.ambient-orb` blur layers in [`src/app/layout.tsx`](../src/app/layout.tsx) with radial gradients in `.ambient-bg`.
2. **[x] Dead Nav Cleanup & `@ui-sdk/react` Migration:** Installed `@ui-sdk/core@0.1.0-beta.25` & `@ui-sdk/react@0.1.0-beta.25`, removed unused `sidebar.tsx`, `app-sidebar.tsx`, `top-bar.tsx`, and `use-mobile.ts`, migrated `src/components/ui/{button,input,textarea,label,badge,separator,avatar,tooltip,dialog,alert-dialog,sheet,dropdown-menu,select,field}.tsx`, and removed `@base-ui/react`.
3. **[x] WebMCP Bridge & Core Decomposition:** Added `UiAgentBridge` + `ClientShellAddons` in [`src/app/layout.tsx`](../src/app/layout.tsx) and decomposed `top-nav.tsx`, `data-table.tsx`, `DashboardShell.tsx`, `invoices-client.tsx`, `products-client.tsx`, and `customers-client.tsx` into ≤ 200-line modules with `next/dynamic(..., { ssr: false })` dialogs and async `AlertDialog` confirmations.

### Phase 5B — Remaining Oversized Components & Major Upgrades *(Complete)*
1. **[x] Full Component Decomposition:** Decomposed all 24 remaining >200-line `.tsx` files across Accounting, Settings, Stock Ledger, Sales Quotes/Orders, Operations Products, Split Panel Shell, Reporting Picker, Auth Sign-Up, Profile, and Landing Mockup (`0` `.tsx` files > 200 lines across `src/`, excluding `*.test.tsx`), adopted `@ui-sdk/react` `Dialog` / async `AlertDialog` (`data-agent-confirm`) + `next/dynamic(..., { ssr: false })` on overlays, and extracted shared `SalesLineItemsEditor` / `SalesTotalsSummary`.
2. **[x] Major Dependency Evaluation:** Upgraded `framer-motion` (`13.1.1` → `15.0.2`) and `eslint` (`9.39.4` → `10.17.0`); deferred `typescript` 7 (`eslint-config-next@16.5.1` peer requires `<6.1.0`) and `@tanstack/react-table` 9 (breaking API rewrite).

### Phase 6A — v1.1 Purchasing & Accounts Payable *(Complete)*
1. **[x] Schema, RLS & Migrations:** Added 8 tenant-scoped tables in [`purchasing.schema.ts`](../src/services/drizzle/schemas/purchasing.schema.ts) (`vendor`, `purchase_order`, `purchase_order_line`, `goods_receipt`, `goods_receipt_line`, `vendor_bill`, `vendor_bill_line`, `vendor_payment`), extended `journal_source_type` and `stock_movement_type` enums, added Drizzle relations, appended `ENABLE` + `FORCE ROW LEVEL SECURITY` policies in [`rls.sql`](../src/services/drizzle/schemas/rls.sql), and generated migrations `20261213165258_purchasing_and_accounts_payable` + `20261213165316_purchasing_rls_and_constraints` *(pending `pnpm db:migrate` against target DB)*.
2. **[x] RBAC, GRNI GL Hook & Stock Costing:** Added `vendor`, `purchaseOrder`, `vendorBill`, and `vendorPayment` permissions in [`permissions.ts`](../src/services/better-auth/permissions.ts) (enforcing `staff` denial on vendor bills/payments), added `GRNI ("2015")` + `ensureGrniAccount` in [`ledger-account/mutations.ts`](../src/dal/ledger-account/mutations.ts), widened [`stock-ledger.service.ts`](../src/services/inventory/stock-ledger.service.ts) (`purchase` / `purchase_reversal`) and [`journal-entry.service.ts`](../src/services/accounting/journal-entry.service.ts), and added `CACHE_TAGS` for Purchasing.
3. **[x] Purchasing DAL, Services, Module KPIs & AP Aging:** Built [`src/dal/purchasing/`](../src/dal/purchasing/vendors.ts), [`src/services/purchasing/`](../src/services/purchasing/vendor-bill.service.ts) (atomic PO creation, GRN stock+GL accrual, 3-way matched vendor bills + variance posting, bill voiding, vendor payments), cached `fetchPurchasingKpis`, and `getApAgingService` with CSV/PDF export in [`/api/reports/[reportType]/export`](../src/app/api/reports/[reportType]/export/route.ts).
4. **[x] Purchasing UI & AP Aging Route:** Added Purchasing navigation in [`top-nav-config.ts`](../src/components/navigation/top-nav-config.ts), PPR `<Suspense>` pages across [`src/app/(app)/[companyId]/purchasing/`](../src/app/(app)/[companyId]/purchasing/page.tsx) (`vendors`, `purchase-orders`, `bills`) with `@ui-sdk/react` `Dialog` / async `AlertDialog` overlays (all `.tsx` ≤ 200 lines), and [`reports/ap-aging/page.tsx`](../src/app/(app)/[companyId]/reports/ap-aging/page.tsx).

### Phase 6B — v2 Scale Features & Next Milestone
1. **[ ] Next Up (Phase 3 Remaining / Deferred by User):** SaaS subscription billing (`src/services/fresh-pay/` / Stripe checkout, portal, webhooks, and organization limits).
2. **[ ] v2 Scale Features:** Multi-warehouse transfers, Multi-currency FX gain/loss, Departments & Cost Centers (activating `future.schema.ts`), Generic Multi-Step Approval Engine, Fixed Assets, HR & Payroll.
