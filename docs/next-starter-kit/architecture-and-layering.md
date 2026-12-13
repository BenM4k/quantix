# Architecture & Layering Guide

Product-agnostic backend and full-stack patterns for Next.js 16 App Router applications: unidirectional three-tier layering, `Result` error boundaries, idempotency, durable background jobs, distributed rate limiting, and database access discipline.

---

## 1. Unidirectional Three-Tier Layering

Every server request flows strictly downward without skipping layers:

```text
Server Action ("use server") or API Route Handler (route.ts)
  │  • Parses and validates untrusted input via Zod (`src/lib/validations/`)
  │  • Authenticates session & checks role / ownership authorization
  │  • Enforces rate limiting on public or high-cost endpoints
  │  • Invalidates cache tags (`updateTag` / `revalidateTag`) after writes
  ▼
Service Layer (`src/services/`)
  │  • Pure business rules, state transitions, and workflow orchestration
  │  • Coordinates DAL calls, object storage, analytics, and background events
  │  • Never imports Drizzle (`db`) or writes SQL directly
  ▼
Data Access Layer (`src/dal/`)
     • The ONLY layer allowed to import Drizzle ORM (`db`, `schema`)
     • Encapsulates transactions, atomic upserts, and restricted projections
     • Always starts with `import "server-only"`
```

### Rules
- **Interchangeable Entry Points:** Server Actions and Route Handlers both delegate to `src/services/`. Use Server Actions for mutations invoked from your React UI and Route Handlers for webhooks, auth endpoints, or external consumers.
- **Boundary-Only Validation:** Zod schemas live in `src/lib/validations/` and are reused by client forms (`react-hook-form`) and server boundaries. Services trust validated inputs.
- **Restricted Projections:** Never leak sensitive fields (PII, tokens, internal audit fields) across role boundaries. Define explicit column projections in DAL queries instead of `select()` / `with: { user: true }`.
- **Server-Authoritative Computations:** Clients send identifiers and quantities only. Never trust client-supplied prices, fees, totals, permissions, or wall-clock timestamps.

---

## 2. The `Result<T, E>` (`ok` / `err`) Pattern

Standardize operational error handling across action, route, and service boundaries without throwing uncaught exceptions:

```ts
// src/lib/result.ts
export type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E = string>(error: E): Result<never, E> {
  return { ok: false, error };
}
```

### Conventions
- **Never throw across Server Action boundaries:** Catch unexpected exceptions inside a shared action wrapper (`withActionErrorHandling`) that logs/reports to Sentry and returns a sanitized, localized `err(...)`.
- **Single error convention:** Avoid mixing thrown custom error classes with `Result` returns across the same boundary.
- **Structured domain failures:** For flows requiring client recovery (e.g. stale version/price conflict, invalid slot, rate limit), return a typed failure union `Result<SuccessPayload, { code: string; details?: Record<string, unknown> }>` and map error codes to localized messages at the action boundary.
- **Explicit client handling:**
  ```ts
  const res = await submitMutationAction(payload);
  if (!res.ok) {
    setError(res.error);
    return;
  }
  router.push(`/items/${res.value.id}`);
  ```

---

## 3. Idempotency for Network-Resilient Mutations

Slow or intermittent mobile connections cause double taps and automatic retries. Protect critical writes at the database layer:

1. **Client-Minted UUID:** Mint an `idempotencyKey = crypto.randomUUID()` once per form/checkout session (`useState(() => crypto.randomUUID())`).
2. **Composite Unique Constraint:** Enforce `uniqueIndex` on `(actorId, idempotencyKey)` in the target table.
3. **Atomic Conflict Resolution:** Perform `insert(...).onConflictDoNothing({ target: [table.actorId, table.idempotencyKey] }).returning(...)` inside a transaction. If no row is returned, fetch and return the existing record cleanly (`wasDuplicate: true`) and skip duplicate side effects (emails, analytics, webhooks).
4. **Stable Actor Resolution on Retries:** When an unauthenticated or guest flow resolves an actor dynamically (e.g. matching an account by contact info), check for an existing record by `idempotencyKey` first (scoped to the same requester) before re-running actor resolution, so retries cannot switch actors and create a second record.
5. **Offline Mutation Queues:** For offline-capable views (Zustand + IndexedDB), attach a unique `clientMutationId` to every queued operation and verify deduplication server-side before applying state changes.

---

## 4. Database & Drizzle ORM Hygiene (PostgreSQL / Neon)

- **DAL Exclusivity:** Export a barrel (`src/dal/index.ts`) marked `import "server-only"`. Use Drizzle's relational query API for nested reads and the SQL query builder for writes, upserts, and restricted projections.
- **Interactive Transactions on Serverless PostgreSQL:**
  - Do **not** use the HTTP-only `neon()` driver if your app needs multi-statement atomic writes (`db.transaction()`).
  - Use `Pool` from `@neondatabase/serverless` paired with `drizzle-orm/neon-serverless` so interactive transactions work reliably across serverless functions.
- **Dual Connection Strings:**
  - `DATABASE_URL_POOLED` (PgBouncer / pooled endpoint) for application runtime queries.
  - `DATABASE_URL` (direct unpooled endpoint) for schema migrations (`drizzle-kit migrate`).
- **Migration Discipline:** Edit Drizzle TypeScript schema files → run `pnpm db:generate` (`drizzle-kit generate`) → apply via `pnpm db:migrate`. Never hand-edit already-applied SQL migrations.
- **PostGIS / Extensions:** If using PostgreSQL extensions such as PostGIS, set `extensionsFilters: ["postgis"]` in `drizzle.config.ts` so `drizzle-kit` does not introspect system tables (`spatial_ref_sys`). Always verify coordinate ordering (`(longitude, latitude)` = `(x, y)` in `ST_MakePoint`).
- **Integer Money & UTC Time:** Store monetary values as integer minor units (never floating-point `Number` arithmetic without explicit rounding). Store all timestamps in UTC using the server clock and format to display timezones at the UI/presentation layer.

---

## 5. Durable Background Processing (Inngest v4)

Keep HTTP requests and Server Actions fast by offloading slow, external, or time-delayed work to **Inngest** (`src/inngest/`, served at `src/app/api/inngest/route.ts`):

- **Zero Request-Path Blocking:** Never `await` transactional email APIs, SMS/push gateways, webhook deliveries, or heavy PDF/report generation inside user-facing Server Actions. Emit a typed Inngest event (`inngest.send(...)`) and return immediately.
- **Step Memoization:** Break multi-step workflows into discrete `step.run(...)`, `step.sleep(...)`, `step.sleepUntil(...)`, and `step.waitForEvent(...)` calls so retries resume cleanly without repeating completed side effects.
- **Scheduled Maintenance Crons:** Use Inngest cron triggers for retention cleanups, expired-session sweeps, and operational escalations instead of ad-hoc polling loops.
- **Webhook Verification:** For inbound third-party webhooks (`src/app/api/webhooks/*/route.ts`), verify HMAC signatures using constant-time comparison (`crypto.timingSafeEqual`), deduplicate by provider message ID (e.g. via Redis), and dispatch async work to Inngest.
- **Local Development:** Set `INNGEST_DEV=1` locally so functions execute against the local Inngest Dev Server without production signing keys.

---

## 6. Distributed Rate Limiting (Upstash Redis)

Never rely on process-local `Map` rate limiters in serverless deployments—cold starts and multi-instance scaling make them trivial to bypass.

- **Shared Sliding Window (`src/services/abuse/rate-limiter.ts`):** Use `@upstash/ratelimit` backed by `@upstash/redis` (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
- **Test Isolation:** Fall back to an in-memory store **only** when `NODE_ENV === "test"` (with a `clearRateLimitStore()` helper for `beforeEach`).
- **Fail-Open Strategy for Critical Paths:** If Redis is temporarily unreachable in production, log a structured error to Sentry and decide per endpoint whether to fail open (checkout/core operations) or fail closed (high-risk auth/OTP brute-force vectors).
- **Layered Keys:** On public unauthenticated endpoints (password reset, public lookups, contact/lead forms), combine an aggregate **per-IP** cap (NAT-tolerant) with a tighter **per-IP + target identifier** cap.
- **Async Contract:** All `rateLimit*` helpers return `Promise<RateLimitResult>` and must be awaited at the action/route boundary before touching the database.
