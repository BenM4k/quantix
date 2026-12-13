# Quantix Product Specification

> **Product:** Quantix (`Quantix CD`) — Multi-tenant ERP SaaS for small businesses and solo operators.  
> **Tagline:** *Sales in. Statements out.*

This specification consolidates [`mvp_focused_plan.md`](../mvp_focused_plan.md) (v3 Lean SaaS MVP) and [`erp-implementation-plan.md`](../erp-implementation-plan.md) (v2 Full Scope Roadmap) into a single product source of truth.

---

## 1. Product Vision & Core Loop

Target users are solo operators and small businesses who need trustworthy bookkeeping and inventory control without hiring a full-time accountant.

Every core business action automatically drives inventory and double-entry accounting:

```text
Quote (optional) → Sales Order (optional) → Invoice → Payment
                                              │          │
                                              ▼          ▼
                                    Stock Ledger    Journal Entry (GL)
                                    (Weighted Avg)       │
                                                         ▼
                                            Financial Statements (P&L, Balance Sheet, AR Aging, Valuation)
```

---

## 2. Actors & Roles (MVP Flat RBAC)

Authorization uses flat, organization-scoped roles managed through Better Auth (`organization` plugin) and defined in `src/services/better-auth/permissions.ts`:

| Role | Scope & Responsibilities | Explicit Restrictions |
| :--- | :--- | :--- |
| **`owner`** | Full access within the organization, including company deletion and ownership transfer. | None inside own org. |
| **`admin`** | Full operational, accounting, inventory, settings, and member management access. | Cannot delete company or transfer ownership. |
| **`accountant`** | Create/update/void invoices, create/post/reverse journal entries, manage customers, view all reports/products/stock/settings. | Cannot invite/remove/update members or mutate company/warehouse settings. |
| **`staff`** | Day-to-day sales and warehouse operations: view products/invoices/journals/reports, create customers/quotes/orders/invoices, adjust stock. | **Cannot** void/delete invoices, post/reverse manual journal entries, close/reopen periods, or change settings/members. |
| **`platformAdmin`** | SaaS operator role via Better Auth `admin` plugin for platform support/administration. | Audited platform-level actions only. |

---

## 3. MVP v3 Scope (Current Target Release)

### Included in MVP v3
1. **Platform & Tenant Core:**
   - Organization-per-company tenant model (`organization` + `company_profile` + `company_feature`).
   - Company settings: base currency, date format, fiscal year start month/day (locked once accounting activity exists).
   - Monthly fiscal periods generated per fiscal year, with period close/reopen locking.
   - Configurable numbering sequences (`INV-`, `JE-`, `QT-`, `SO-`, `SKU-`) and flat tax rates.
   - Member invitation flow (`/accept-invitation`), profile management (`/profile`), and user management.
2. **Accounting Core:**
   - Seeded default Chart of Accounts (`asset`, `liability`, `equity`, `revenue`, `expense`, plus bank/cash flags).
   - Immutable double-entry Journal Entry engine (`sum(debit) === sum(credit)`, active account validation, open fiscal period validation).
   - Manual Journal Entry UI (serves as MVP substitute for Purchasing/AP expenses, owner equity, adjustments) + Reversing Entries.
3. **Inventory Core:**
   - Product master (SKU, name, UOM, sell price, cost price, default tax rate, reorder threshold).
   - Single default warehouse per company (`isDefault: true`).
   - Insert-only `stock_ledger_entry` with transactional `product_stock_summary` cache and **weighted-average costing**.
   - Manual stock adjustments (with required reason codes).
4. **Sales & Invoicing:**
   - Customer master (contact info, tax ID, payment terms).
   - Full pipeline: Quotes → Sales Orders → Invoices (and direct Invoice creation).
   - Atomic Invoice posting: deducts stock, records COGS at weighted-average cost, and posts balanced GL entries.
   - Payment recording against invoices (posts `Dr Cash/Bank / Cr AR`, updates status `unpaid` → `partial` → `paid`).
   - Invoice voiding (reverses journal entry and restores stock).
   - Async invoice PDF generation and email delivery via Inngest v4 + R2 storage.
5. **Fixed Financial & Inventory Reports:**
   - Profit & Loss (date-range GL aggregation).
   - Balance Sheet (point-in-time Assets, Liabilities, Equity).
   - Accounts Receivable Aging (0–30, 31–60, 61–90, 90+ days).
   - Stock Valuation (on-hand qty × weighted-average cost).
   - CSV and PDF export for all 4 reports.
6. **SaaS Monetization & Hardening:**
   - Subscription billing (Stripe or FreshPay — pending decision below).
   - Rate limiting, tenant isolation verification, permission tests, transaction rollback tests.

### Explicitly Cut from MVP v3 (Deferred to v1.1 / v2)
- Departments, hierarchical org charts, and dimensional cost centers (DB stubs exist in `future.schema.ts`).
- Generic multi-step approval workflow engine.
- HR & Payroll modules.
- Fixed assets & depreciation schedules; budgeting vs actuals.
- Multi-currency FX gain/loss accounting (single base currency per company for MVP).
- Custom ad-hoc report builder (ship the 4 fixed reports first).
- Document versioning and attribute-scoped RBAC (e.g., approval amount caps).
- Purchasing / Accounts Payable (vendor bills, POs, 3-way match) — **first post-MVP v1.1 priority** once Sales is validated.

---

## 4. Open Product Decisions to Lock Down

Before completing Phase 2–4 implementation, confirm these product choices:

1. **Billing Provider (`Stripe` vs `FreshPay`):** `mvp_focused_plan.md` specifies Stripe for SaaS subscriptions, while an empty `src/services/fresh-pay/` directory exists in the repo. Confirm primary billing provider (or dual-provider abstraction).
2. **Multi-Company Limit (`organizationLimit`):** `src/services/better-auth/auth.ts` currently hardcodes `organizationLimit: 1`, whereas `mvp_focused_plan.md` mentions supporting "the sole dev with 2 businesses" cheaply and `TopNav` includes a workspace switcher. Decide whether Free/Pro tiers gate organization count instead of hardcoding `1`.
3. **Quotes & Sales Orders in MVP UX:** Quotes and Sales Orders are already implemented alongside Invoices. Confirm whether all three remain active in MVP or if Quotes/Orders can be toggled via `company_feature` flags for simpler solo-dev workspaces.
4. **Money Representation (`NUMERIC(19,4)` vs Integer Minor Units):** Quantix's schema uses PostgreSQL `NUMERIC(19,4)` (`shared.schema.ts`). Lock in decimal-safe arithmetic (e.g., integer-cent or fixed-precision decimal helper in services) so JS `Number` rounding never breaks double-entry balance checks.
5. **Fiscal Period Granularity:** Currently hardcoded to 12 monthly periods per fiscal year (`onboarding.service.ts` / `period.service.ts`). Confirm monthly-only for MVP.
