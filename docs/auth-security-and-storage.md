# Auth, Security, Object Storage & Operations Guide

Quantix security and infrastructure standards adapted from [`docs/next-starter-kit/auth-security-and-storage.md`](./next-starter-kit/auth-security-and-storage.md).

---

## 1. Authentication & Tenant Context (Better Auth)

### 1.1 Three-File Separation
Never import server auth or Drizzle modules into Client Components:
- `src/services/better-auth/auth.ts` (`import "server-only"`): Better Auth instance with Drizzle adapter, `emailAndPassword` (`requireEmailVerification: true`), `emailVerification` (`autoSignInAfterVerification: true`), `databaseHooks.session.create.before` (auto-attaches the user's default organization when creating any session), `organization` plugin (`ac`, roles, `sendInvitationEmail`), `admin` plugin, `passkey` plugin (`@better-auth/passkey`), and `nextCookies()`.
- `src/services/better-auth/auth-origins.ts` (`import "server-only"`): Centralized origin and WebAuthn `rpID` resolution (`resolveAuthOrigins`) — strips leading `www.`, includes apex + `www.` + Vercel preview URLs (`VERCEL_URL`, `VERCEL_BRANCH_URL`) + `BETTER_AUTH_TRUSTED_ORIGINS` in `trustedOrigins`, and omits `passkey.origin` outside production while allowing localhost wildcards in non-production `trustedOrigins`.
- `src/services/better-auth/auth-client.ts` (`"use client"`): Client SDK (`organizationClient()`, `adminClient()`, `passkeyClient()`) resolving `baseURL` dynamically via `window.location.origin` in browsers.
- `src/services/better-auth/session.ts` (`import "server-only"`): `getSession()` and `requireSession()`.
- Route handler: `src/app/api/auth/[...all]/route.ts` (wraps `POST` with Upstash distributed rate limiting for sign-in, sign-up, password reset, and passkey routes).

### 1.2 Multi-Org, Passkeys & Deferred OAuth
- **Passkeys (`@better-auth/passkey`):** Enabled with `passkey` Drizzle schema (`src/services/drizzle/schemas/auth.schema.ts`), sign-in UI (`src/features/auth/components/PasskeySignInButton.tsx`), and passkey management (`src/app/profile/passkeys-section.tsx`).
- **Organization limit:** Configurable via `QUANTIX_MAX_ORGANIZATIONS` (default `5` in `auth.ts`).
- **Social OAuth:** Currently skipped/deferred (email/password + passkeys active).

### 1.3 Session-Scoped `/app/...` Routing, Onboarding & Multi-Org Context
- **Session-Scoped Workspace Routes:** All authenticated ERP modules and the executive quick-view (`/app/dashboard`) live under `src/app/app/` (`/app`, `/app/dashboard`, `/app/operations/*`, `/app/sales/*`, `/app/purchasing/*`, `/app/accounting/*`, `/app/reports/*`, `/app/settings/*`) sharing one unified `TopNav` shell (`src/app/app/layout.tsx`) with zero `[companyId]` URL parameters.
- **Session & Fallback Resolution:** `src/dal/auth/queries.ts` resolves memberships (`getDefaultOrganizationIdForUser`, `getUserOrganizations`, `getUserMembershipForOrganization`) and updates `session.activeOrganizationId` directly in PostgreSQL (`setSessionActiveOrganization`). Both `requireTenantContext()` and `getAuthContext()` recover a user's default organization when `activeOrganizationId` is missing or stale instead of falsely bouncing existing members to `/onboarding`.
- **Onboarding & Additional Organizations:** `/onboarding` redirects existing company members to `/app/dashboard` unless `?new=1` is passed (used by `/profile` and `TopNavOrgSwitcher` when creating an additional organization).
- **IDOR Defense in Server Actions:** Server Actions continue to validate client-supplied `companyId` against `ctx.value.organizationId` (`requireTenantContext()`) to prevent stale-tab cross-tenant mutations when an organization is switched in another tab.

---

## 2. Unified RBAC Matrix

### Critical Audit Fix: Reconcile `canX()` with `better-auth/permissions.ts`
`src/lib/permissions/index.ts` (`canX`) currently grants `staff` blanket permission to everything except `member`, `settings`, and `delete`/`void` — allowing `staff` to create/post manual journal entries (`journal_entry:create`) and close periods (`period:close`).

Replace the ad-hoc `if/else` in `src/lib/permissions/index.ts` with a direct lookup against `ac` / role statements in `src/services/better-auth/permissions.ts` (and unify resource names like `journal` vs `journal_entry`, `period` close/reopen, `payment:record`, `company:manage`).

| Capability | `owner` | `admin` | `accountant` | `staff` |
| :--- | :---: | :---: | :---: | :---: |
| Create/view customers, quotes, orders, invoices | ✅ | ✅ | ✅ | ✅ (create/view) |
| Void/delete invoices | ✅ | ✅ | ✅ (void only) | ❌ |
| Record invoice payments | ✅ | ✅ | ✅ | ❌ |
| Manage vendors / create & receive POs | ✅ | ✅ | ✅ (no receive/delete) | ✅ (PO create/receive; vendor view) |
| Post/void vendor bills & record AP payments | ✅ | ✅ | ✅ | ❌ (view only) |
| Adjust stock / view stock ledger | ✅ | ✅ | ✅ (view only) | ✅ |
| Create/post/reverse manual journal entries | ✅ | ✅ | ✅ | ❌ |
| Manage CoA & close/reopen fiscal periods | ✅ | ✅ | ✅ | ❌ |
| View financial & inventory reports | ✅ | ✅ | ✅ | ✅ (or restrict P&L/BS) |
| Manage company settings & warehouses | ✅ | ✅ | ❌ (view only) | ❌ |
| Invite/remove/update members | ✅ | ✅ | ❌ | ❌ |
| Delete company / transfer ownership | ✅ | ❌ | ❌ | ❌ |

---

## 3. Security Hardening, Rate Limiting & Observability

- **HTTP Security Headers (`next.config.ts`):** Baseline `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, `X-DNS-Prefetch-Control`, and `Permissions-Policy` applied to `/:path*`.
- **Fail-Fast Secrets:** Throws at startup in production runtime if `BETTER_AUTH_SECRET` is unset (`auth.ts`). `.env.example` documents all runtime environment variables (never read/commit `.env`).
- **Distributed Rate Limiting (`src/services/abuse/rate-limiter.ts`):** Uses `@upstash/ratelimit` + `@upstash/redis` sliding windows in production (`NODE_ENV === "test"` uses an isolated in-memory store with `clearRateLimitStore()`), failing closed on auth brute-force endpoints and failing open on exports/uploads, with layered per-IP and per-(IP+identifier) caps on auth routes/actions, report exports, and storage upload presigning.
- **Audit Trail (`audit_log`) & Structured Logger (`src/lib/logger/`):** Populates `audit_log` on sensitive mutations (journal postings/reversals, period close/reopen, invoice void/credit notes, payments) with `before`/`after` JSONB and `correlationId`. Never logs passwords, tokens, keys, or session cookies.
- **Sentry v11+ PII Scrubbing, Structured Logs, Session Replay & Releases:** Imports `withSentryConfig` from `@sentry/nextjs/config` in `next.config.ts` (`widenClientFileUpload: true`, `sourcemaps.delete: true`, release tracking, and CI uploads via `.github/workflows/ci.yml`). Scrubs sensitive PII (`email`, `phone`, `taxId`, `token`, `cookie`, `password`, user fields except `user.id`) via `src/lib/sentry-privacy.ts` (`sanitizeSentryEvent`, `sanitizeSentrySpan`, and `sanitizeSentryLog`) across `beforeSend`, `beforeSendSpan`, and `beforeSendLog` in `sentry.server.config.ts`, `sentry.edge.config.ts`, and `src/instrumentation-client.ts`. Client Session Replay runs with `maskAllText: true`, `blockAllMedia: true`, and `maskAllInputs: true` (`0.1` normal / `1.0` on error in production), while `src/lib/logger/` forwards redacted structured logs via `Sentry.logger` when enabled. Server Actions can use `withActionErrorHandling` (`src/lib/action-error-handler.ts`) for sanitized `INTERNAL_ERROR` results and safe scope tagging.

---

## 4. Direct-to-Object-Storage Uploads (R2 / S3)

`src/services/storage/` provides `R2StorageProvider` and `LocalStorageProvider`. Harden `src/services/storage/storage.actions.ts` before production:

1. **Tenant Context & Folder Scoping:** Call `requireTenantContext()` (not just `getSession()`) and prefix every object key with `${organizationId}/...`, rejecting `..` path traversal and arbitrary folder strings.
2. **MIME & Size Allowlist:** Restrict `contentType` to allowed image/document types (`image/webp`, `image/png`, `image/jpeg`, `application/pdf`) and enforce max content-length in presigned conditions.
3. **Private Bucket & Presigned GET URLs:** Keep R2 buckets private (`publicUrl` should not expose sensitive invoice PDFs publicly). Mint short-lived presigned GET URLs (e.g., 15 minutes) only after verifying `organizationId` ownership.
4. **Ownership Check on Delete:** Verify `keyOrUrl` belongs to `${organizationId}/` before deleting.
5. **Client-Side Image Compression:** Compress product/warehouse images on-device (`<= 1280px`, WebP `< 300 KB`, EXIF stripped) before requesting presigned PUT URLs.

---

## 5. Production Deployment & Recovery Checklist

- **Required Env Matrix:** `DATABASE_URL` (unpooled migrations) + `DATABASE_URL_POOLED` (runtime if serverless), `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `INNGEST_EVENT_KEY` + `INNGEST_SIGNING_KEY`, `CLOUDFLARE_R2_*`, `UPSTASH_REDIS_REST_*`, `SENTRY_*`, billing keys (`STRIPE_*` / `FRESHPAY_*`).
- **Database Backups / PITR:** Verify automated daily backups and point-in-time recovery before public launch; test recovery restore against a staging branch before migrating production.
- **Health Checks:** Monitor `/` and `/api/auth/get-session` every 60s.
