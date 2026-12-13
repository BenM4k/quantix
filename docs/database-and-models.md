# Database & Data Models Guide

Quantix uses **PostgreSQL** with **Drizzle ORM (`1.0.0-rc.6`)** and `pg` (`Pool` in `src/services/drizzle/index.ts`), enforcing tenant isolation via application-layer scoping, composite indexes, and PostgreSQL Row-Level Security (`src/services/drizzle/schemas/rls.sql`).

---

## 1. Schema Inventory (42 Tables across 8 Files)

All schemas live in `src/services/drizzle/schemas/` and export through `index.ts` and `tables.relations.ts`.

| Domain File | Tables | Purpose |
| :--- | :--- | :--- |
| `auth.schema.ts` | `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`, `passkey` | Better Auth core identity, sessions (`activeOrganizationId`), orgs, roles, invitations, passkeys. |
| `company.schema.ts` | `company_profile`, `company_feature`, `fiscal_year`, `fiscal_period`, `numbering_sequence`, `tax_rate` | Tenant settings, feature flags, fiscal years/periods, document numbering, flat tax rates. |
| `accounting.schema.ts` | `ledger_account`, `journal_entry`, `journal_entry_line`, `bank_account` | Chart of Accounts, immutable double-entry headers/lines, bank-to-GL mapping. |
| `inventory.schema.ts` | `warehouse`, `product`, `stock_ledger_entry`, `product_stock_summary`, `stock_adjustment` | Warehouses, SKU catalog, insert-only stock ledger, locked stock cache, adjustment headers. |
| `sales.schema.ts` | `customer`, `quote`, `quote_line`, `sales_order`, `sales_order_line`, `invoice`, `invoice_line`, `payment`, `credit_note` | Customer master, Quote-to-Order-to-Invoice documents, payments, credit notes. |
| `purchasing.schema.ts` | `vendor`, `purchase_order`, `purchase_order_line`, `goods_receipt`, `goods_receipt_line`, `vendor_bill`, `vendor_bill_line`, `vendor_payment` | Vendor master, Purchase Orders, Goods Receipts (GRN), 3-way matched Vendor Bills, AP payments. |
| `audit.schema.ts` | `audit_log` | Append-only JSONB `before`/`after` audit trail with `correlation_id`. |
| `future.schema.ts` | `department`, `attachment` | Reserved v2 tables (hierarchical departments, polymorphic file attachments). |

> **Note:** With the addition of the 8 Purchasing & AP tables in `purchasing.schema.ts` (Phase 6A) and `passkey` in `auth.schema.ts`, total schema tables across the 8 files equal **43 tables**; all tenant-scoped tables carry `ENABLE` + `FORCE ROW LEVEL SECURITY` in `rls.sql`.

---

## 2. Column Types, Precision & Conventions

Defined in `src/services/drizzle/schemas/shared.schema.ts`:
- **Primary keys:** `uuidPk()` (`uuid("id").defaultRandom().primaryKey()`). Better Auth tables use `text("id").primaryKey()`.
- **Tenant column:** `organizationColumn()` (`text("organization_id").notNull()`).
- **Money & quantities:** `NUMERIC(19, 4)` (`money()`, `quantity()`).
  - *Important:* PostgreSQL `NUMERIC` is returned by `pg` as a `string`. Always perform financial math with explicit fixed-precision helpers (rounding to 2 or 4 decimal places) rather than raw IEEE-754 floats when comparing debits vs credits or computing weighted averages.
- **Timestamps:** `timestamp(..., { withTimezone: true, mode: "date" })` stored in UTC using DB/server clock.
- **Naming:** `snake_case` in PostgreSQL columns/indexes/constraints; `camelCase` in Drizzle TypeScript properties.

---

## 3. Row-Level Security (RLS) & Constraints

### 3.1 RLS Policy Architecture (`rls.sql`)
`withTenantTransaction` (`src/lib/tenant-context.ts`) runs:
```sql
SELECT set_config('app.organization_id', $1, true);
```
and RLS policies compare `organization_id = current_organization_id()`.

### 3.2 Critical RLS & Constraint Gaps Identified in Audit
1. **Tables Missing from `rls.sql`:** `quote`, `quote_line`, `sales_order`, `sales_order_line`, and `product_stock_summary` currently have **no** `ENABLE ROW LEVEL SECURITY` or tenant policies in `rls.sql`.
2. **Missing `WITH CHECK` & `FORCE ROW LEVEL SECURITY`:**
   - Current policies only specify `USING (...)` (not explicit `WITH CHECK (...)`) and omit `ALTER TABLE ... FORCE ROW LEVEL SECURITY` (or non-owner DB role enforcement), meaning table-owner connections bypass RLS entirely.
3. **Unapplied SQL Constraints (`tables.contraints.ts`):**
   - `journalDebitCreditConstraint`, `stockMovementConstraint`, `stockCostConstraint`, `invoiceAmountConstraint`, `paymentAmountConstraint`, `fiscalPeriodConstraint`, and `fiscalYearConstraint` are defined in TypeScript in `tables.contraints.ts` (note typo in filename) but are **not** included in SQL migrations.
   - Composite tenant foreign keys (`(organization_id, <fk_id>)`) preventing cross-tenant references are commented out.

All of the above are scheduled to be applied cleanly via a dedicated SQL migration in Phase 0.

---

## 4. DAL Discipline & Migrations

- **DAL Exclusivity:** Every query and mutation lives in `src/dal/<domain>/{queries,mutations}.ts`, starts with `import "server-only"`, and takes `tx: Tx` as its first parameter.
- **No Raw `db` in Services/Pages:** Never import `db` in `src/app/` or `src/services/`.
- **Drizzle `uuid` Null Gotcha (RC):** Drizzle `1.0.0-rc.*` can serialize `null` on optional `uuid` columns improperly unless omitted (`undefined`). Keep passing `undefined` for omitted nullable UUIDs (as already documented in `stock-ledger.service.ts`).
- **Migration Workflow:**
  1. Edit TypeScript schemas under `src/services/drizzle/schemas/`.
  2. Run `pnpm db:generate` to emit migration SQL into `src/services/drizzle/migrations/`.
  3. For custom SQL (RLS, `CHECK` constraints, composite FKs), generate a custom migration (`npx drizzle-kit generate --custom`) so `drizzle-kit migrate` tracks it deterministically.
  4. Apply with `pnpm db:migrate`. Never edit already-applied migration files.
- **Driver Note for Serverless:** If deploying to Neon serverless functions rather than a persistent Node server, switch `src/services/drizzle/index.ts` from `pg` to `@neondatabase/serverless` `Pool` + `drizzle-orm/neon-serverless` (supporting `db.transaction()`) and separate `DATABASE_URL_POOLED` (runtime) from `DATABASE_URL` (migrations).
