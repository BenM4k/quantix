# Auth, Security, Object Storage & Production Operations Guide

Product-agnostic security architecture for **Better Auth** (sessions, RBAC, passkeys), HTTP hardening, **Sentry v11** PII scrubbing, **direct-to-S3/R2 presigned uploads** with client-side compression, and **Vercel + Neon** production operations.

---

## 1. Authentication & Authorization (Better Auth)

### 1.1 Strict Three-File Separation
Never import server auth or database modules into Client Components:
- `src/services/auth/auth.ts` (`import "server-only"`): Better Auth server instance, Drizzle adapter, plugins (admin/RBAC, passkey, etc.), session hooks, and secret validation.
- `src/services/auth/auth-client.ts` (`"use client"`): Client hooks (`useSession`, `signIn`, `signOut`, passkey client).
- `src/dal/auth.dal.ts` (`import "server-only"`): Drizzle queries for user lookup, account status, consent records, and credential provisioning.
- Route handler at `src/app/api/auth/[...all]/route.ts`.

### 1.2 Session, RBAC & Route Guards (`src/services/auth/guards.ts`)
- **Action boundary:** Every protected Server Action verifies the session first (`getCurrentUser({ fresh: true })`) and returns `err("Unauthorized")` if absent, then verifies role and resource ownership.
- **Server-side route guards:** Protected route layouts and dynamic leaves check auth on the server and redirect via `next/navigation`'s `redirect()` (or `notFound()` to avoid leaking resource existence across tenants)—never rely on client-side redirect effects.
- **Cache Components compatibility:** Wrap layout/page auth guards inside tight `<Suspense>` leaves so static layout chrome still prerenders cleanly.
- **Blocked/Banned Accounts:** Check `status === "blocked"` and `banned === true` in sign-in hooks and session hooks (invalidate sessions immediately when an admin blocks a user).
- **Direct User Provisioning Trap:** If an admin workflow inserts a row into `user` directly (e.g. onboarding/inviting staff), always insert the matching `account` row (`providerId: "credential"`, password hashed via `better-auth/crypto`) inside the same DB transaction so the user can actually sign in. Optionally flag `mustChangePassword: true` and enforce a layout-level redirect gate to `/change-password`.

### 1.3 Passkey / WebAuthn Origin & `rpID` Resolution
When enabling `@better-auth/passkey`, centralize origin/RP ID logic in `src/services/auth/auth-origins.ts` to prevent `403 INVALID_ORIGIN` or `FAILED_TO_VERIFY_REGISTRATION` errors:
- Strip any leading `www.` from `rpID` (e.g. `example.com` works across both `example.com` and `www.example.com`).
- Include both apex and `www.` sibling origins plus Vercel preview origins (`VERCEL_ENV=preview`, `VERCEL_BRANCH_URL`, `VERCEL_URL`) in `trustedOrigins` and production `passkey.origin`.
- Allow `http://localhost:*` and `http://127.0.0.1:*` in `trustedOrigins` outside production, and **omit** `passkey.origin` outside production (since `@simplewebauthn/server` matches exact strings, not wildcards) so `@better-auth/passkey` validates against the request `Origin` already checked by Better Auth's origin middleware.

---

## 2. Security Hardening & Privacy Controls

### 2.1 Mandatory HTTP Security Headers (`next.config.ts`)
Apply baseline security headers to `/:path*`:
```ts
const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self)" },
];
```

### 2.2 Production Secret & Runtime Safeguards
- **Fail-fast auth secret:** Throw immediately on startup in production if `BETTER_AUTH_SECRET` is unset (generate with `openssl rand -hex 32`).
- **No `NEXT_PUBLIC_` on secrets:** Only public identifiers/URLs may use the `NEXT_PUBLIC_` prefix. Keep `.env.example` updated whenever adding an env var.
- **Production seed guard:** Refuse to run DB seed scripts against production unless an explicit opt-in flag (e.g. `ALLOW_PRODUCTION_SEED=true`) is provided.
- **No in-memory production stores:** Disable in-memory email/rate-limit/session fallbacks outside `NODE_ENV === "test"` / local dev.
- **HTML Sanitization:** If rendering untrusted HTML via `dangerouslySetInnerHTML`, sanitize via an allowlist (`p, b, strong, i, em, ul, ol, li, br`) and strip event handlers, scripts, iframes, forms, and inline styles.
- **Public Lookup Privacy:** Any unauthenticated lookup endpoint (e.g. checking if an identifier exists) must be per-IP rate-limited, return the absolute minimum display data (never internal user IDs, emails, or addresses), exclude blocked/merged records, and always re-resolve authoritative ownership on the server during submission.

### 2.3 Sentry v11+ Setup & PII Scrubbing
- **Import path:** In `@sentry/nextjs` v11+, always import `withSentryConfig` from `@sentry/nextjs/config` (not `@sentry/nextjs`).
- **PII Scrubbing (`src/lib/sentry-privacy.ts`):** Register a shared sanitizer in **both** `beforeSend` and `beforeSendSpan` across client, server, edge, and action error-handler configs to strip sensitive fields (`phone`, `phoneNumber`, `contactPhone`, `mobile`, tokens, passwords) from `user`, `tags`, `extra`, `breadcrumbs`, `request`, `contexts`, exception messages, and tracing span attributes.
- **Action Instrumentation:** Wrap Server Actions with a shared error handler that enriches Sentry scope with `user_role` and `user_id` only, catches unexpected exceptions, and returns a localized `Result` (`err(...)`).

---

## 3. Direct-to-Object-Storage Uploads (S3 / Cloudflare R2)

Never stream binary file uploads through Next.js Server Actions or Route Handlers—it exhausts serverless memory and hits platform payload limits.

```text
Client Browser / Mobile Device
  │
  ├─ 1. Compress & resize image on-device (Canvas/ImageBitmap -> <= 1280px, WebP < 300 KB, strip EXIF)
  ├─ 2. Request short-lived presigned PUT URL from Server Action (auth + ownership + MIME/size check)
  ├─ 3. PUT binary blob DIRECTLY to private R2 / S3 bucket (5-min expiry)
  └─ 4. Confirm upload via Server Action -> persist storageKey metadata row
```

### Rules
- **Private Bucket by Default:** Serve private user/operational files via short-lived presigned GET URLs (e.g. 15 min) minted only after server-side ownership checks.
- **Defer URL Signing in Cached Routes:** When rendering a detail page with private images, defer presigned GET URL generation into a tight `<Suspense>` leaf so the rest of the page renders immediately.
- **Client-Side Image Compression (`src/lib/image-compression.ts`):** Resize longest edge to `1280px`, re-encode as `image/webp` (JPEG fallback) stepping quality down from `0.75` toward `0.3` to meet a best-effort `300 KB` ceiling while stripping EXIF metadata.
- **Retention Cleanup:** Run a scheduled Inngest cron job to prune expired objects from the bucket and delete stale metadata rows.

---

## 4. Production Deployment & Recovery Checklist

- **Environment Matrix:**
  - `DATABASE_URL` (direct unpooled — migrations) + `DATABASE_URL_POOLED` (PgBouncer — runtime)
  - `BETTER_AUTH_SECRET` + `BETTER_AUTH_URL`
  - `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
  - `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` (or S3 equivalents)
  - `SENTRY_DSN` / `SENTRY_ORG` / `SENTRY_PROJECT`
  - `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY`
- **Point-In-Time Restore (PITR) on Neon:**
  1. Identify the UTC timestamp immediately preceding an incident.
  2. Create a recovery branch (`neon branches create --project-id <id> --name recovery-<ts> --parent main --timestamp <utc>`).
  3. Inspect integrity with Drizzle Studio against the recovery branch before switching `DATABASE_URL` and `DATABASE_URL_POOLED` in hosting env settings and redeploying.
- **Uptime & Health Monitoring:** Configure synthetic 60-second checks against `/` (edge/static shell health) and `/api/auth/get-session` (runtime + DB connectivity).
