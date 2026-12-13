# Architecture & Layering Guide

Quantix backend and full-stack patterns adapted from [`docs/next-starter-kit/architecture-and-layering.md`](./next-starter-kit/architecture-and-layering.md).

---

## 1. Unidirectional Three-Tier Layering

Every request flows strictly downward without skipping layers:

```text
Next.js Page / Server Action ("use server") / Route Handler (route.ts)
  │  • Parses and validates untrusted input via Zod (`src/lib/schemas/` / `src/lib/validation/`)
  │  • Authenticates session & verifies tenant membership (`requireTenantContext()` / `getAuthContext()`)
  │  • Enforces distributed rate limiting on public/high-cost endpoints
  │  • Invalidates cache tags (`updateTag` / `revalidateTag`) after mutations
  ▼
Service Layer (`src/services/`)
  │  • Pure business rules, RBAC enforcement (`canX`), state transitions, transaction ownership
  │  • Owns `withTenantTransaction(companyId, ...)` boundaries
  │  • Coordinates DAL calls, object storage, and Inngest events
  │  • NEVER imports Drizzle (`db`, `tx` queries) or writes SQL directly
  ▼
Data Access Layer (`src/dal/`)
     • The ONLY layer allowed to import Drizzle ORM (`db`, `schema`)
     • Accepts `tx: Tx` as first argument; never opens its own `db.transaction()`
     • Encapsulates `SELECT ... FOR UPDATE` locks, atomic upserts, and restricted projections
     • Always starts with `import "server-only"`
```

### Current Layering Violations to Clean Up
During our codebase audit, the following direct Drizzle usages outside `src/dal/` were identified and scheduled for Phase 0 cleanup:
- `src/app/(dashboard)/dashboard/page.tsx` queries `db.query.organization` and `db.query.companyProfile` directly.
- `src/services/onboarding.service.ts` inserts `fiscalYear` and `fiscalPeriod` directly instead of calling DAL mutations.
- `src/services/accounting/period.service.ts` queries/inserts `companyProfile`, `fiscalYear`, and `fiscalPeriod` directly.
- `src/services/user/user.service.ts` references `invitation` schema directly.
- Several `actions.ts` files (`sales/quotes/actions.ts`, `sales/orders/actions.ts`, `sales/invoices/actions.ts`, `accounting/periods/actions.ts`, `settings/company/actions.ts`) pass client-supplied `companyId` instead of `ctx.value.organizationId` and omit Zod `safeParse`.

---

## 2. The `Result<T, E>` (`Ok` / `Err`) Pattern

Quantix standardizes operational results in `src/lib/server-utils.ts` (target alias/location `src/lib/result.ts` with `import "server-only"` enabled):

```ts
export type Ok<T> = { ok: true; value: T };
export type Err<E> = { ok: false; error: E };
export type Result<T, E> = Ok<T> | Err<E>;
```

### Rules
- **Single Result Shape Across Boundaries:** Every Server Action and Service must return `Ok(value) | Err({ code, message })`. Do not mix `{ ok: true, data }` / `{ ok: false, error: string }` ad-hoc shapes with `Ok`/`Err`.
- **Never Throw Operational Errors:** Use `tryCatch` (`src/lib/server-utils.ts`) to bridge throwing DAL/DB exceptions into `Err(...)`.
- **Enable `import "server-only"`:** Uncomment `import "server-only"` in `src/lib/server-utils.ts` (or split client-safe error helpers from server-only `Result` helpers) so internal error causes never leak into client bundles.

---

## 3. Tenant Transactions & Rollback-on-`Err` Mandate

`src/lib/tenant-context.ts` wraps every tenant operation in `withTenantTransaction(organizationId, fn)`:

1. Validates `organizationId` is non-empty.
2. Opens `db.transaction(async (tx) => { ... })`.
3. Executes `SELECT set_config('app.organization_id', ${organizationId}, true)` (`SET LOCAL` semantics scoped to that transaction).
4. Executes `fn(tx)`.

### CRITICAL Invariant: Returning `Err(...)` MUST Roll Back
Drizzle ORM **only rolls back `db.transaction()` if an exception is thrown** (or `tx.rollback()` is called). Returning `Err(...)` normally from `fn(tx)` **commits** any SQL statements executed earlier in the callback!

All services returning `Result` inside `withTenantTransaction` must use a rollback-aware wrapper (e.g., `withTenantResultTransaction`) that throws an internal sentinel when `fn(tx)` returns `Err(...)`, rolling back the PostgreSQL transaction and returning that `Err(...)` cleanly to the caller.

---

## 4. Idempotency for Network-Resilient Mutations

Critical financial mutations (creating invoices, recording payments, posting manual journal entries, recording stock adjustments) must be idempotent against double-clicks and retries:

1. Client forms mint `idempotencyKey = crypto.randomUUID()` once per submission session (`useState(() => crypto.randomUUID())`).
2. Target tables (`invoice`, `payment`, `journal_entry`, `stock_adjustment`) carry `idempotencyKey` with a composite `uniqueIndex` on `(organizationId, idempotencyKey)`.
3. Inside `withTenantTransaction`, check/insert atomically (`onConflictDoNothing` or pre-lock lookup) and return the existing record (`wasDuplicate: true`) without re-running stock deductions, GL postings, or Inngest events.

---

## 5. Durable Background Processing (Inngest v4)

Quantix uses **Inngest v4** (`src/lib/inngest.ts`, `src/inngest/`, served via `src/app/api/inngest/route.ts`).

- **Retire `src/services/bullmq/`:** The empty `src/services/bullmq/` directory is deprecated in favor of Inngest v4 and should be removed.
- **Zero Request-Path Blocking:** Never `await` Resend emails, PDF rendering, or report exports inside Server Actions or Better Auth hooks. Emit `inngest.send(...)` **after** `withTenantTransaction` commits.
- **Target Quantix Inngest Functions:**
  - `invoice/pdf.generate`: Render invoice PDF, upload to private R2 (`invoices/{orgId}/{invoiceId}.pdf`), persist storage key on `invoice.pdfUrl`.
  - `invoice/email.send`: Wait for or generate PDF, send invoice email via Resend, update `invoice.sentAt`.
  - `auth/email.send`: Offload verification, password reset, and organization invitation emails.
  - `storage/cleanup.cron`: Scheduled cleanup for orphaned/expired temporary uploads and retention policies.

---

## 6. Distributed Rate Limiting (Upstash Redis)

Protect public and expensive routes (`(auth)/*`, `/api/auth/[...all]`, `/accept-invitation`, PDF/export actions, webhooks) using `@upstash/ratelimit` + `@upstash/redis` in `src/services/abuse/rate-limiter.ts`:

- Use sliding-window limits backed by `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- Allow an in-memory fallback **only** when `NODE_ENV === "test"`.
- Fail **closed** on auth/OTP/password-reset brute-force paths; fail **open** (with Sentry alert) on non-critical read paths if Redis is temporarily degraded.
- Combine per-IP and per-(IP + email/identifier) keys on auth endpoints.
