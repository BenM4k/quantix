# UI SDK, Design System & Frontend Performance Guide

Frontend engineering standards for Quantix, preserving the **Quantix Orange & Navy/Slate** visual identity while aligning with [`docs/next-starter-kit/ui-sdk-and-design-system.md`](./next-starter-kit/ui-sdk-and-design-system.md).

---

## 1. Design System & Tailwind CSS v4 (CSS-First)

Quantix uses **Tailwind CSS v4** (`@tailwindcss/postcss`, `tw-animate-css`) with a **CSS-first** architecture (no `tailwind.config.js`).

### Brand Tokens (Preserved)
- **Primary Anchor:** Orange (`--primary-500: #e3502f` light / `--primary: #f97318` dark)
- **Neutrals:** Deep Navy/Slate (`#0f172a` → `#fafafc` light, `#0d1117` / `#161b24` dark)
- **Typography:** `Inter` (body), `Playfair Display` (display accents), `Geist Mono` (tabular numeric / financial figures)
- **Radii & Shadows:** 8px base (`--radius: 0.5rem`), 3-level soft shadows, semantic status tokens (`--sem-success`, `--sem-warning`, `--sem-error`, `--sem-info`).

### Modular CSS Layout (`src/styles/`) — Implemented (Phase 5A)
CSS tokens and utility layers live in `src/styles/{tokens,base,layout,controls,surfaces,motion}.css` imported by `src/app/globals.css` with `@import "@ui-sdk/core/layer.css";` declared **first** above `@import "tailwindcss";`:

```css
/* src/app/globals.css */
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "tw-animate-css";

@import "../styles/tokens.css";
@import "../styles/base.css";
@import "../styles/layout.css";
@import "../styles/controls.css";
@import "../styles/surfaces.css";
@import "../styles/motion.css";

@custom-variant dark (&:is(.dark *));
```

- **Performance Fix (Implemented):** Removed the 3 animated `filter: blur(100px)` `.ambient-orb` divs in `src/app/layout.tsx` and replaced them with lightweight radial gradients in `.ambient-bg` (`src/styles/layout.css`).
- **Tabular Numerals:** Enforce `tabular-nums` on all monetary amounts, invoice totals, quantities, and ledger balances in `base.css`.

---

## 2. Migration to `@ui-sdk/react` & WebMCP Agent Bridge — Implemented (Phase 5A)

Quantix's `src/components/ui/` primitives (`button`, `input`, `textarea`, `label`, `badge`, `separator`, `avatar`, `tooltip`, `dialog`, `alert-dialog`, `sheet`, `dropdown-menu`, `select`, `field`, `radio-group`) are implemented on **`@ui-sdk/core` + `@ui-sdk/react`** (`0.1.0-beta.25`), and `@base-ui/react` has been removed:

1. **Data-Attribute Styling:** Interactive/popup states use `@ui-sdk` attributes (`data-slot`, `data-open`, `data-checked`, `data-selected`, `data-side`).
2. **Enforced `@ui-sdk/react` Workarounds:**
   - **Async `AlertDialog` Confirmations:** Async mutations (e.g., `invoice-void-dialog.tsx`, `product-delete-dialog.tsx`, `customer-delete-dialog.tsx`) render `<Button type="button" onClick={...} disabled={isPending} data-agent-confirm="...">` and guard `onOpenChange`.
   - **`Select` + `<Activity>` Sync:** `src/components/ui/select.tsx` tracks `activityEpoch` via `useLayoutEffect` cleanup key so popovers stay synchronized across Next.js 16 `<Activity>` restores.
3. **WebMCP Agent Bridge:** `src/lib/ui-agent.ts` + `src/components/common/ui-agent-bridge.tsx` (lazy-loaded via `ClientShellAddons`) expose `snapshot`, `query`, and `act` tools via `document.modelContext.registerTool`.

---

## 3. Component Size Limit (≤ 150–200 Lines) & Decomposition Backlog

Every React component file must stay **≤ 150–200 lines**, split by responsibility into Server Component (`page.tsx`), interactive Client leaves, presentational parts, and co-located hooks.

### Oversized Files Status (Phase 5A & Phase 5B Complete — 0 `.tsx` Files > 200 Lines)
All previously oversized React files listed below were decomposed or removed across **Phase 5A** and **Phase 5B**, leaving **0** non-test `.tsx` files over 200 lines across `src/`:

| File | Previous | Phase 5A / Phase 5B Result |
| :--- | :---: | :--- |
| `src/components/ui/sidebar.tsx` | 723 | Removed in Phase 5A (legacy unused nav; `TopNav` active) |
| `src/app/(app)/[companyId]/sales/invoices/invoices-client.tsx` | 673 | Decomposed in Phase 5A (≤ 185L/file: toolbar, detail, payment, void dialogs) |
| `src/app/(app)/[companyId]/inventory/products/products-client.tsx` | 641 | Decomposed in Phase 5A (≤ 190L/file: toolbar, detail, form, delete dialogs) |
| `src/app/(app)/[companyId]/sales/customers/customers-client.tsx` | 593 | Decomposed in Phase 5A (≤ 192L/file: toolbar, detail, form, delete dialogs) |
| `src/app/(app)/[companyId]/accounting/chart-of-accounts/chart-of-accounts-client.tsx` | 591 | Decomposed in Phase 5B (types, toolbar, detail panel, dynamic `Dialog`) |
| `src/components/navigation/top-nav.tsx` | 573 | Decomposed in Phase 5A (≤ 169L/file: config, org switcher, user menu, command palette) |
| `src/app/(app)/[companyId]/settings/users/users-client.tsx` | 552 | Decomposed in Phase 5B (types, toolbar, detail panel, dynamic invite `Dialog` + async remove `AlertDialog`) |
| `src/app/(app)/[companyId]/accounting/periods/periods-client.tsx` | 530 | Decomposed in Phase 5B (toolbar, detail panel, dynamic FY `Dialog` + async status `AlertDialog`) |
| `src/features/dashboard/components/DashboardShell.tsx` | 485 | Decomposed in Phase 5A (≤ 173L/file: formatters, KPI cards, recent invoices) |
| `src/app/(app)/[companyId]/accounting/journal-entries/journal-entries-client.tsx` | 479 | Decomposed in Phase 5B (toolbar, detail panel, dynamic async reverse `AlertDialog`) |
| `src/components/data-table/data-table.tsx` | 444 | Decomposed in Phase 5A (≤ 185L/file: toolbar, body, pagination) |
| `src/app/(app)/[companyId]/top-bar.tsx` | 420 | Removed in Phase 5A (superseded by `TopNav`) |
| `src/app/(app)/[companyId]/inventory/stock-ledger/stock-ledger-client.tsx` | 382 | Decomposed in Phase 5B (toolbar, detail panel, dynamic adjust-stock `Dialog`) |
| `src/app/(app)/[companyId]/sales/orders/orders-client.tsx` | 352 | Decomposed in Phase 5B (toolbar, detail panel, ≤ 200L client) |
| `src/app/(app)/[companyId]/sales/quotes/quotes-client.tsx` | 342 | Decomposed in Phase 5B (toolbar, detail panel, ≤ 200L client) |
| `operations/products/components/{product-data-table,product-detail-sheet}.tsx` | 335 / 324 | Decomposed in Phase 5B (`product-table-row.tsx`, `product-detail-sections.tsx`) |
| `src/components/layout/split-panel-shell.tsx` | 312 | Decomposed in Phase 5B (`split-panel-parts.tsx` + preserved re-exports) |
| `accounting/journal-entries/new/new-journal-entry-client.tsx` | 288 | Decomposed in Phase 5B (`journal-entry-lines-editor.tsx`) |
| `quotes/[id]`, `orders/[id]`, `quotes/new`, `orders/new`, `SignUpForm.tsx`, `profile-client.tsx`, module grids, reporting picker, email template, hero mockup, company settings | 205–287 | Decomposed in Phase 5B (shared `SalesLineItemsEditor` / `SalesTotalsSummary`, headers, schemas, helpers, subcomponents; all ≤ 200L) |

---

## 4. Core Web Vitals & Mobile-First Rules

- **On-Demand Modal Splitting:** Dynamically import dialogs/drawers (`next/dynamic(..., { ssr: false })`) inside Client Components and guard with `{isOpen && <Modal ... />}`.
- **LCP Images & Next `<Image>`:** Use Next.js `<Image priority sizes="..." />` for hero/branding visuals; ban raw `<img>` tags in UI.
- **No `setState` Synchronously in `useEffect`:** Derive values in render, reset form defaults on dynamic dialog mount, or subscribe via `useSyncExternalStore` rather than calling `setState` synchronously inside `useEffect`.
- **360px Mobile-First Baseline:** Minimum 44px × 44px touch targets on buttons/actions, `>= 16px` input font size on mobile (already set in `globals.css` base layer), and horizontal scroll wrappers on wide accounting/invoice tables.
- **React 19 Patterns:** Use `react-hook-form` + `zodResolver` (or React 19 `useActionState`), pass `ref` as a normal prop, and let React Compiler handle memoization.
