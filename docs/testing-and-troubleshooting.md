# Testing Infrastructure & Troubleshooting Playbook

Testing setup, quality gates, mandatory ERP regression suites, and curated stack gotchas for Quantix, adapted from [`docs/next-starter-kit/testing-and-troubleshooting.md`](./next-starter-kit/testing-and-troubleshooting.md).

---

## 1. Vitest 5 Configuration (Phase 1 Target)

Currently Quantix has **zero test files** (`src/**/*.{test,spec}.{ts,tsx}`). Establish Vitest 5 as Phase 1 before implementing financial reporting or billing features:

- **`vitest.config.ts`:**
  - `environment: "node"` by default for fast DAL/Service/Action unit & integration tests.
  - `setupFiles: ["./src/test/next-cache-setup.ts"]`.
  - Alias `"server-only"` → `./empty-server-only.js` (`export {};`) and `"@"` → `./src`.
  - Exclude `node_modules/**` and `e2e/**`.
- **`src/test/next-cache-setup.ts`:** Mock `next/cache` (`cacheLife`, `cacheTag`, `revalidateTag`, `updateTag`, `revalidatePath`) so `"use cache"` functions run cleanly in unit tests.
- **`src/test/ui-sdk-setup.ts`:** Configure `@testing-library/react` cleanup, `__UI_SDK_STRICT__ = true`, Popover API stubs (`showPopover`, `hidePopover`), `ResizeObserver`, and `[popover] { display: block !important }` for `@vitest-environment jsdom` `.tsx` tests.

---

## 2. Mandatory Quantix Test Suites

Every feature PR must include tests covering its layer. The following suites are mandatory release gates for Quantix MVP:

1. **Transaction Rollback Integrity (Invoice & Payment Services):**
   - Simulate failure mid-flow in `createInvoiceService` (e.g., stock deduction succeeds, journal entry posting fails due to closed fiscal period or missing GL account).
   - Assert **zero** `invoice`, `invoice_line`, `stock_ledger_entry`, or `journal_entry` rows remain committed and `product_stock_summary` is unchanged.
2. **RBAC Deny-by-Default Enforcement (`canX` + Services):**
   - Verify `staff` is rejected (`FORBIDDEN`) on `journal_entry:create`, `journal_entry:reverse`, `period:close`, `invoice:void`, `company:manage`, and `member:invite`.
   - Verify `accountant` cannot mutate company settings or members.
   - Verify `admin` cannot delete the company or transfer ownership (`owner`-only).
3. **Cross-Tenant Isolation & IDOR Protection:**
   - Verify Server Actions ignore or reject mismatched `companyId` arguments when the session belongs to Organization A and an ID from Organization B is targeted.
   - Verify PostgreSQL RLS (`withTenantTransaction`) isolates queries across organizations when executed as the non-owner app role.
4. **Double-Entry Accounting & Fiscal Period Rules:**
   - Reject unbalanced journal entries (`debit !== credit`), dual-sided or zero lines, inactive/foreign GL accounts, and dates inside `closed` or missing fiscal periods.
   - Verify `reverseJournalEntryService` swaps debits/credits cleanly and rejects double-reversals.
5. **Weighted-Average Stock Costing & Void Restoration:**
   - Verify `initial` + `adjustment_in` + `sale` + `sale_reversal` sequence updates `product_stock_summary.averageCost` accurately, rejects `INSUFFICIENT_STOCK`, and restores voided invoice items at COGS unit cost (not sell price).
6. **Financial Report Accuracy:**
   - Verify P&L, Balance Sheet (`Assets === Liabilities + Equity`), AR Aging buckets, and Stock Valuation reconciliation against seeded GL + Invoice fixtures.
7. **Instant Navigation E2E (`@next/playwright`):**
   - Run `instant()` checks on production builds (`EXPOSE_TESTING_API=1 pnpm build && EXPOSE_TESTING_API=1 pnpm start --port 3000`) for `/` and `/[companyId]/*` at desktop (`1280×800`) and mobile (`360×800`) viewports.

---

## 3. Pre-Commit Quality Gates

Run before completing any task:

```bash
pnpm tsc --noEmit    # Strict TypeScript check
pnpm lint            # ESLint + React Compiler / React Hooks rules
pnpm vitest run      # Unit, service, action, and component tests (once wired)
```

When modifying layouts, `<Suspense>` boundaries, `"use cache"` functions, or `next.config.ts`:

```bash
EXPOSE_TESTING_API=1 pnpm build
EXPOSE_TESTING_API=1 pnpm start --port 3000
PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000 pnpm playwright test
```

---

## 4. Curated Quantix & Stack Gotchas

1. **Drizzle `db.transaction()` Silent Commit on `Err`:** Returning `Err(...)` inside `db.transaction()` does **not** roll back SQL statements—only throwing (or `tx.rollback()`) rolls back. Always use a rollback-on-`Err` transaction helper for multi-step financial mutations.
2. **Drizzle `1.0.0-rc.*` Nullable `uuid` Columns:** Passing `null` for optional `uuid` fields can serialize as `""` and fail PostgreSQL UUID parsing; pass `undefined` so Postgres uses `NULL` (already noted in `stock-ledger.service.ts`).
3. **Drizzle `1.0.0-rc.*` Version Pinning:** Keep `drizzle-orm` and `drizzle-kit` on `1.0.0-rc.*` (currently `1.0.0-rc.6`). Do not downgrade to `0.45.x` / `0.31.x`, which breaks the relational `relations` config in `src/services/drizzle/index.ts`.
4. **PostgreSQL RLS Table Owner Bypass:** RLS policies in `rls.sql` are bypassed if the DB connection uses the table owner role unless `ALTER TABLE ... FORCE ROW LEVEL SECURITY` is set or a dedicated non-owner app role is used.
5. **Async `params` & `searchParams` (Next.js 16.5+):** Always `await params` and `await searchParams` in pages, layouts, and route handlers.
6. **Synchronous `setState` inside `useEffect`:** Fails React 19 ESLint (`react-hooks/set-state-in-effect`). Replace patterns like `src/hooks/use-mobile.ts` with `useSyncExternalStore` or async subscriptions.
7. **`next/dynamic(..., { ssr: false })` in Server Components:** Forbidden in `layout.tsx` / `page.tsx`; wrap dynamic modals/addons inside a `"use client"` leaf.
8. **Better Auth Signed Cookies in Integration Tests:** Don't insert raw `session` rows manually; call `auth.api.signInEmail({ body, asResponse: true })` and forward `Set-Cookie`.
9. **React Server Conditions vs `next/navigation` in Vitest:** Never run Vitest globally with `--conditions=react-server`; alias `"server-only"` to `empty-server-only.js` instead.
10. **Vitest `.mockReset()` vs `vi.clearAllMocks()`:** Use `.mockReset()` in `beforeEach` so unconsumed `mockResolvedValueOnce` queues never leak across tests.
11. **No `Promise.all` on a Single Drizzle `tx`:** `withTenantTransaction` pins a single `pg.Client` connection for the duration of the transaction. Never run `Promise.all` over multiple queries on the same `tx` inside `withTenantTransaction`; serialize queries with sequential `await` so `pg` does not emit `Calling client.query() when the client is already executing a query is deprecated` (breaking in `pg@9.0`).
