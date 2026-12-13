# Accounting, Inventory & Sales Domain Engine

This guide documents Quantix's core ERP workflows, double-entry postings, weighted-average stock costing, reporting calculations, and known domain bugs discovered during audit.

---

## 1. Accounting Core

### 1.1 Default Chart of Accounts (CoA)
Seeded automatically during company onboarding via `seedDefaultChartOfAccounts` (`src/dal/ledger-account/mutations.ts`):

| Code | Account Name | Type | Normal Balance | Bank Flag |
| :--- | :--- | :--- | :--- | :--- |
| `1010` | Cash | `asset` | `debit` | `true` |
| `1020` | Accounts Receivable | `asset` | `debit` | `false` |
| `1030` | Inventory | `asset` | `debit` | `false` |
| `2010` | Accounts Payable | `liability` | `credit` | `false` |
| `2015` | Accrued Purchases (GRNI) | `liability` | `credit` | `false` |
| `2020` | Tax Payable | `liability` | `credit` | `false` |
| `3010` | Owner's Equity | `equity` | `credit` | `false` |
| `4010` | Sales Revenue | `revenue` | `credit` | `false` |
| `5010` | General Expense | `expense` | `debit` | `false` |
| `5020` | Cost of Goods Sold | `expense` | `debit` | `false` |

> **P0 Audit Alert — GL Code Mismatch & Unseeded `bank_account`:**  
> Currently `invoice.service.ts` looks up codes `"1100"`, `"4000"`, `"2200"`, `"5000"`, `"1300"` and `payment.service.ts` looks up `"1100"` plus `getPrimaryBankAccount()` (`bank_account` row), while `DEFAULT_CHART_OF_ACCOUNTS` seeds `"1020"`, `"4010"`, `"2020"`, `"5020"`, `"1030"`, `"1010"` and onboarding does **not** create a `bank_account` row linked to `"1010"`. Aligning these codes (or storing role/system account keys) and seeding the default Cash `bank_account` row during onboarding is a Phase 0 blocker.

### 1.2 Immutable Double-Entry Journal Engine (`journal-entry.service.ts`)
`createJournalEntryCore(tx, companyId, params, userId)` enforces:
1. **Balanced lines:** `abs(sum(debit) - sum(credit)) <= 0.0001`.
2. **Single-sided lines:** Each line has either `debit > 0` or `credit > 0`, never both and never zero/zero.
3. **Open period check:** `getOpenPeriodForDate(tx, companyId, entryDate)` must return a `fiscal_period` with `status === "open"`.
4. **Account validation:** Every `ledgerAccountId` must exist in `companyId` and have `isActive === true`.
5. **Sequential numbering:** `JE-0001`, `JE-0002`, ... via `getNextSequenceNumber`.

Posted entries are immutable. Reversals (`reverseJournalEntryCore` / `reverseJournalEntryService`) swap debits and credits, link `reversalOfEntryId`, and reject duplicate reversals.

### 1.3 Fiscal Year & Period Locking (`period.service.ts`)
- Companies configure `fiscalYearStartMonth` and `fiscalYearStartDay` in `company_profile` (locked once journal entries exist).
- `generateFiscalYearService` generates a `fiscal_year` plus 12 monthly `fiscal_period` rows.
- Closing a period (`status = "closed"`) blocks new journal entries, invoices, voids, and payments dated in that period.

---

## 2. Inventory Core

### 2.1 Single Default Warehouse
- MVP assumes one default `warehouse` (`isDefault: true`) per company.
- **Onboarding Gap:** `onboarding.service.ts` should seed `"Main Warehouse"` (`isDefault: true`) at company creation instead of waiting for the first stock movement fallback.

### 2.2 Insert-Only Stock Ledger & Weighted Average Costing (`stock-ledger.service.ts`)
`stock_ledger_entry` is the immutable source of truth. `product_stock_summary` holds the locked balance cache `(quantityOnHand, averageCost, lastSequenceNumber)` updated atomically via `SELECT ... FOR UPDATE` (`lockProductStockSummary`):

- **Stock-In (`initial`, `adjustment_in`, `sale_reversal`):**
  - Requires non-negative `unitCost`.
  - Updates weighted average cost:
    $$\text{newAvgCost} = \frac{(\text{currentQty} \times \text{currentAvgCost}) + (\text{inQty} \times \text{inUnitCost})}{\text{currentQty} + \text{inQty}}$$
- **Stock-Out (`sale`, `adjustment_out`):**
  - Rejects if `reqQty > currentQty` (`INSUFFICIENT_STOCK`).
  - Records `unitCost = currentAvgCost`; `averageCost` stays unchanged.
- **Cache Rebuild:** `rebuildFromLedger()` replays all `stock_ledger_entry` rows in `sequenceNumber` order to verify/repair `product_stock_summary`.

> **P0 Audit Alert — Void Cost & Lock Bugs:**  
> 1. `createInvoiceService` imports `lockProductStockSummary` unused and performs an unlocked pre-check via `getProductStockSummary` before `recordMovementCore` locks rows.  
> 2. `voidInvoiceService` passes `Number(l.unitPrice)` (customer sell price) instead of the original COGS unit cost recorded on the invoice's `stock_ledger_entry` (`sourceType = 'invoice'`, `sourceId = invoiceId`) — distorting weighted-average inventory valuation on void.

---

## 3. Sales & Invoicing Loop

### 3.1 Quotes → Sales Orders → Invoices
- **Quotes (`quote.service.ts`):** Draft/sent quotes have no stock or GL impact; accepted quotes convert to `sales_order` (`status: "converted"`).
- **Sales Orders (`sales-order.service.ts`):** Draft/confirmed orders have no stock or GL impact; confirmed orders convert to `invoice`.
- **Invoices (`invoice.service.ts`):** Inside a single `withTenantTransaction`:
  1. Validates customer, open fiscal period for `issueDate`, and product availability.
  2. Server-side computes line subtotals, tax (`tax_rate`), and totals.
  3. Generates `INV-XXXX` sequence number and inserts `invoice` + `invoice_line` rows.
  4. Deducts stock via `recordMovementCore(..., movementType: "sale")` and sums actual COGS.
  5. Posts 5-line Journal Entry:
     - `Dr Accounts Receivable` (`total`)
     - `Cr Sales Revenue` (`subtotal`)
     - `Cr Tax Payable` (`taxTotal`)
     - `Dr Cost of Goods Sold` (`totalCogs`)
     - `Cr Inventory` (`totalCogs`)
  6. Marks source `sales_order` as `"converted"`.
  7. After transaction commit, triggers `invoice/pdf.generate` via Inngest.

### 3.2 Payments (`payment.service.ts`) & Voiding / Credit Notes
- **Payments:** Inside `withTenantTransaction`, posts `Dr Cash/Bank / Cr Accounts Receivable` (`amount`), inserts `payment`, sums total payments, and updates `invoice.status` to `partial` or `paid`.
- **Credit Notes:** `credit_note` schema exists in `sales.schema.ts`, but `credit-note.service.ts` and UI are not yet implemented.

---

## 4. Reporting Engine (Currently Stubbed)

All four MVP report routes under `src/app/(app)/[companyId]/reports/` currently render hardcoded `$0.00` placeholders:
- `p-and-l/page.tsx`: Must aggregate `revenue` (`credit - debit`) and `expense` (`debit - credit`) ledger lines between `startDate` and `endDate` (excluding voided entries).
- `balance-sheet/page.tsx`: Must aggregate cumulative `asset`, `liability`, and `equity` (plus current-period net income retained earnings) as of `asOfDate`, verifying `Assets === Liabilities + Equity`.
- `ar-aging/page.tsx`: Must compute unpaid balances (`invoice.total - sum(payments)`) grouped into `Current (0–30)`, `31–60`, `61–90`, and `90+` days overdue based on `dueDate` vs `asOfDate`.
- `stock-valuation/page.tsx`: Must list `product_stock_summary` rows joined with `product` (`quantityOnHand × averageCost`) and total inventory asset value (reconciling with GL Inventory account `1030`).
- All 4 reports require **CSV** and **PDF** export.

---

## 5. Purchasing & Accounts Payable Loop (Phase 6A — v1.1 Complete)

`Vendors → Purchase Orders → Goods Receipts (GRN) → Vendor Bills (3-Way Match) → Vendor Payments → AP Aging`

1. **Purchase Orders (`purchase-order.service.ts`):** `PO-XXXX` sequence, `draft → sent → partially_received → received` (or `cancelled` before receipts). No stock or GL impact until Goods Receipt.
2. **Goods Receipts (`receiveGoodsService`):** Inside `withTenantTransaction`, records `"purchase"` stock movements via `recordMovementCore` (updating weighted-average cost) and posts `Dr Inventory (1030) / Cr Accrued Purchases GRNI (2015)` (`ensureGrniAccount` auto-seeds `2015` if missing for existing tenants).
3. **Vendor Bills & 3-Way Match (`vendor-bill.service.ts`):**
   - `BILL-XXXX` sequence inside an open fiscal period (`billDate`).
   - **PO-matched lines:** Validates `qty <= poLine.quantityReceived - poLine.quantityBilled` (`THREE_WAY_MATCH_FAILED` otherwise), clears `2015 GRNI` at `qty * poLine.unitCost`, posts any purchase price variance to `5020 COGS`, and increments `poLine.quantityBilled`.
   - **Direct stock/expense lines:** Debits `1030 Inventory` (+ `recordMovementCore` `"purchase"`) or expense GL (`5010` / custom `expenseAccountId`), debits `2020 Tax Payable`, and credits `2010 Accounts Payable`.
   - **Voiding (`voidVendorBillService`):** Rejects bills with payments, reverses GL via `reverseJournalEntryCore`, reverses direct stock (`"purchase_reversal"`), and restores PO unbilled quantities.
4. **Vendor Payments & AP Aging (`vendor-payment.service.ts`, `getApAgingService`):** Posts `Dr 2010 Accounts Payable / Cr Cash-Bank`, updates bill status (`partial` / `paid`), and reports open obligations across `0–30`, `31–60`, `61–90`, and `90+` day buckets (`/reports/ap-aging` + CSV/PDF export).
