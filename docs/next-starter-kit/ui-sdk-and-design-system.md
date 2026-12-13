# UI SDK, Design System & Frontend Performance Guide

Frontend engineering standards for **React 19.2+**, **`@ui-sdk/react`**, **Tailwind CSS v4 (CSS-first)**, **WebMCP agent readiness**, **`next-intl` bundle isolation**, and **Core Web Vitals** optimization.

---

## 1. Component Architecture & `@ui-sdk/react`

### 1.1 File Size & Decomposition (Primary Constraint)
- **Line cap:** Keep every React component file **≤ 150–200 lines**. Stop and decompose as soon as a component crosses that threshold.
- **Split by responsibility:**
  - Server Component (`page.tsx` / container): fetches and assembles data.
  - Client leaf (`*Form`, `*Controls`, `*Modal`): owns local interactivity and hooks.
  - Presentational children (`parts.tsx`, `review-details.tsx`, `review-lines.tsx`): pure rendering with minimal props.
  - Co-located hooks/helpers (`hooks.ts`, `validate-*.ts`): pure validation, formatting, and state orchestration.
- **Composition over configuration:** Pass small subcomponents as `children` or slots instead of building mega-components with 10+ boolean flags.

### 1.2 Mandatory `@ui-sdk/react` Primitives (Zero Radix)
- Build every interactive UI primitive in `src/components/ui/` on `@ui-sdk/core` and `@ui-sdk/react`:
  `Accordion`, `AlertDialog`, `Avatar`, `Button`, `Checkbox`, `Collapsible`, `Dialog`, `DropdownMenu`, `Field`, `Input`, `Label`, `Popover`, `Progress`, `RadioGroup`, `ScrollArea`, `Select`, `Separator`, `Sheet`, `Switch`, `Tabs`, `Textarea`, `Toggle`, `ToggleGroup`, `Tooltip`.
- **No hand-rolled overlays:** Never build custom modals, dropdowns, popovers, or tabs using raw `useState` and manual positioning math.
- **Data-attribute styling:** Style states using `@ui-sdk` data attributes (`data-slot`, `data-open`, `data-checked`, `data-selected`, `data-starting-style`, `data-ending-style`) paired with semantic Tailwind v4 tokens.

### 1.3 Critical `@ui-sdk/react` Implementation Details

1. **CSS Layer Ordering (`src/app/globals.css`):**
   Always declare `@layer ui-sdk;` **above** `@import "tailwindcss";` so Tailwind utility classes always override `@ui-sdk` base styles:
   ```css
   @layer ui-sdk;

   @import "tailwindcss";

   @import "../styles/tokens.css";
   @import "../styles/base.css";
   @import "../styles/layout.css";
   @import "../styles/controls.css";
   @import "../styles/surfaces.css";
   @import "../styles/motion.css";
   @import "tw-animate-css";
   ```

2. **`AlertDialogAction` & Async Confirmation Modals:**
   In `@ui-sdk/react/alert-dialog`, `AlertDialogAction` wraps `AlertDialogClose` and closes the dialog immediately on click. For async confirmations (where the modal must stay open with a spinner until a Server Action resolves), render a regular `<Button type="button" onClick={onConfirm} disabled={isSubmitting}>` inside `AlertDialogFooter` and guard `onOpenChange`:
   ```tsx
   <AlertDialog
     open={open}
     onOpenChange={(nextOpen) => {
       if (!nextOpen && !isSubmitting) onCancel();
     }}
   >
   ```

3. **`Select` + React 19 `<Activity>` Popover Top-Layer Sync:**
   Under Next.js 16 `cacheComponents: true`, soft navigation hides previous routes via `<Activity mode="hidden">` instead of unmounting them. Effect cleanups call `hidePopover()`, which can desync `@ui-sdk/core`'s internal popup state from the browser Popover API when the route becomes visible again. Track `<Activity>` hide/show cycles in your `Select` wrapper (`src/components/ui/select.tsx`) via a `useLayoutEffect` cleanup + `activityEpoch` React `key` (preserving uncontrolled `defaultValue`) so `<UiSelect>` cleanly remounts on restore.

4. **Agent-Ready UI (WebMCP Bridge):**
   Expose `@ui-sdk/react/agent` tools cleanly from a dynamically imported Client Component mounted in your client shell:
   ```ts
   // src/lib/ui-agent.ts
   "use client";
   import { agentTools, createAgent, registerTools } from "@ui-sdk/react/agent";

   let agentInstance: ReturnType<typeof createAgent> | null = null;

   export function getUiAgent() {
     if (!agentInstance) {
       agentInstance = createAgent({
         allow: (step) =>
           step.confirm
             ? typeof window !== "undefined" && window.confirm(step.confirm)
             : true,
       });
     }
     return agentInstance;
   }

   export function registerWebMcpTools(): () => void {
     return registerTools(getUiAgent(), { allow: () => true });
   }

   export { agentTools };
   ```
   Mark sensitive interactive controls with `data-agent-confirm="Confirm this action?"` so human confirmation is enforced before agent execution.

---

## 2. Tailwind CSS v4 (CSS-First Design System)

Skip `tailwind.config.js` entirely—keep tokens and primitives modular in CSS under `src/styles/`:

| File | Responsibility |
| :--- | :--- |
| `tokens.css` | Raw palettes, `:root` / `.dark` semantic roles (`background`, `foreground`, `card`, `popover`, `primary`, `muted`, `accent`, `border`, `ring`, `heading`, `surface`, `success/warning/destructive`), fluid type scale, radii, shadows, custom `xs` (`360px`) breakpoint, class-based `dark:` variant. |
| `base.css` | Typography defaults, heading scale/balance, accessible focus rings, tabular numerals (`font-variant-numeric: tabular-nums`), `prefers-reduced-motion`. |
| `layout.css` | Page containers (`container-page`, `container-narrow`), spacing stacks/clusters, responsive auto-grids, touch-target helpers. |
| `controls.css` | Token-driven button & link primitives (`btn` + variant setting `--btn-*` custom properties so class order never matters). |
| `surfaces.css` | Card, panel, floating surface, glass, and radial-gradient glow utilities (avoid expensive `filter: blur()` on large decorative elements). |
| `motion.css` | Micro-interaction helpers (`.hover-lift`, `.press`, `.img-zoom`), wrapped in `@media (hover: hover)` and respecting `prefers-reduced-motion`. |

### Styling Rules
- Always reference **semantic** tokens (`bg-card`, `text-heading`, `text-muted-foreground`, `border-border`) in components; keep raw color palettes for illustrations/charts only.
- Wrap hover animations in `@media (hover: hover)` so touch screens never suffer from sticky hover states.
- Use `role="status"` (polite) instead of `role="alert"` (assertive) for inline non-blocking status feedback inside `aria-live="polite"` regions.

---

## 3. React 19 & Server/Client Boundaries

- **Server Components by default:** Layouts and route `page.tsx` files stay Server Components. Push `"use client"` down to the smallest interactive leaf.
- **Forms:** Use `react-hook-form` + `@hookform/resolvers/zod` with shared schemas in `src/lib/validations/` (or React 19 `useActionState`/`useFormStatus` for simple forms). Catch empty/invalid submissions client-side before sending network requests.
- **No synchronous `setState` in `useEffect`:** Derive loading/idle states during render (e.g. `const isLoading = shouldFetch && settled?.key !== requestKey`) and call `setState` only inside async `.then()`/`.catch()` callbacks or timer callbacks with cancellation cleanup.
- **React Compiler:** With `reactCompiler: true`, omit manual `useMemo`/`useCallback` unless profiling demonstrates a need.
- **`ref` as a prop:** Never wrap new components in `forwardRef`.

---

## 4. Core Web Vitals & Mobile-First Performance Playbook

### 4.1 Translation Bundle Isolation (`next-intl`)
Avoid shipping bulky portal/admin translation namespaces to public routes:
1. Define `ROOT_STRIPPED_CLIENT_NAMESPACES = ["admin", "internalPortal", ...]` in `src/lib/i18n/scoped-intl-provider.tsx`.
2. Strip those namespaces in root `NextIntlClientProvider` (`buildRootClientMessages(messages)`), cutting initial public JSON payloads by >50–75%.
3. Re-attach only the required namespace in dedicated route layouts via a `<ScopedIntlProvider namespaces={["admin"]}>` wrapped inside `<Suspense>`.
4. Maintain compile-time type safety via `IntlMessages` in `src/types/global.d.ts` and enforce strict key parity across all `messages/*.json` files in tests.

### 4.2 Client-Only Shell Addons
Next.js forbids `next/dynamic(..., { ssr: false })` directly inside Server Components (`layout.tsx`). Isolate global non-critical client widgets (Toaster, theme/language switchers, bottom nav, WebMCP `UiAgentBridge`) inside one `"use client"` leaf (`src/components/common/client-shell-addons.tsx`) where each widget is loaded with `dynamic(..., { ssr: false })`.

### 4.3 On-Demand Dynamic Overlay Splitting
Never statically import modals, sheets, drawers, or dialogs that start closed:
```tsx
const ConfirmModal = dynamic(
  () => import("./confirm-modal").then((m) => m.ConfirmModal),
  { ssr: false }
);

// Inside JSX — mount ONLY when open so bundle & hydration cost is zero while closed
{isOpen && <ConfirmModal open={isOpen} onClose={() => setIsOpen(false)} />}
```

### 4.4 LCP Image Discovery
- Above-the-fold hero and top-card images MUST use Next.js `<Image priority sizes="..." />` so Next.js emits `<link rel="preload" as="image">` in `<head>`.
- Configure `images.formats: ["image/avif", "image/webp"]` and realistic `deviceSizes` in `next.config.ts`.
- Ban raw `<img>` tags in app UI (permit only in OG image generators and HTML email templates).

### 4.5 Heavy Third-Party Library Isolation
- Defer heavy WebGL/map/chart/tour libraries (e.g. MapLibre GL, Chart.js, Driver.js) behind a `"use client"` dynamic import (`{ ssr: false }`) and trigger loading only when the view/tab is active.
- For **MapLibre GL v6 under Next.js 16 Turbopack**, copy `maplibre-gl-worker.mjs` to `public/` in a `prebuild` script and call the named export `setWorkerUrl("/maplibre-gl-worker.mjs")` from `"maplibre-gl"`.

### 4.6 Zero Forced Reflows & Mobile-First Baseline
- Never read geometric DOM properties (`getBoundingClientRect`, `offsetWidth`) inside arbitrary `setTimeout` callbacks; use `requestIdleCallback` (with fallback).
- Design from **360px** upward: minimum **44px × 44px** interactive touch targets and **≥ 16px (`text-base`)** font size on form inputs below `sm` so mobile Safari/iOS never auto-zooms on focus.
- Target **< 200 KB** gzipped initial JS+HTML transfer on public entry routes for fast loads over 3G.
