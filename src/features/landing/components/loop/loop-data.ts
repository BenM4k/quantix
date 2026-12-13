export type LoopTone = "default" | "success" | "muted" | "primary";

export interface LoopCanvasData {
  heading: string;
  meta: string;
  status: { label: string; tone: LoopTone };
  columns?: [string, string, string];
  rows: Array<{ label: string; value: string; extra?: string; tone?: LoopTone }>;
  footer: { label: string; value: string };
}

export interface LoopStep {
  id: string;
  index: string;
  title: string;
  description: string;
  canvas: LoopCanvasData;
}

export const LOOP_STEPS: LoopStep[] = [
  {
    id: "quote",
    index: "01",
    title: "Quote",
    description: "Create and send professional quotes in seconds.",
    canvas: {
      heading: "Quote Q-0318",
      meta: "Acme Retail Ltd. · valid 14 days",
      status: { label: "Sent", tone: "primary" },
      columns: ["Item", "Qty", "Amount"],
      rows: [
        { label: "Keyboard", value: "3", extra: "$240.00" },
        { label: "Wireless Headphones", value: "8", extra: "$800.00" },
        { label: "Monitor 24\"", value: "1", extra: "$200.00" },
      ],
      footer: { label: "Quote total", value: "$1,240.00" },
    },
  },
  {
    id: "invoice",
    index: "02",
    title: "Invoice",
    description: "Convert to an invoice in one click.",
    canvas: {
      heading: "Invoice INV-1042",
      meta: "Converted from Q-0318 · net 30",
      status: { label: "Issued", tone: "primary" },
      rows: [
        { label: "Subtotal", value: "$1,240.00" },
        { label: "Tax (0%)", value: "$0.00", tone: "muted" },
        { label: "PDF & email dispatch", value: "Queued automatically", tone: "muted" },
      ],
      footer: { label: "Amount due", value: "$1,240.00" },
    },
  },
  {
    id: "payment",
    index: "03",
    title: "Payment",
    description: "Record payments — books reconcile automatically.",
    canvas: {
      heading: "Payment received",
      meta: "Bank transfer · INV-1042",
      status: { label: "Paid", tone: "success" },
      rows: [
        { label: "Amount received", value: "$1,240.00", tone: "success" },
        { label: "Applied to", value: "INV-1042" },
        { label: "Remaining balance", value: "$0.00", tone: "muted" },
      ],
      footer: { label: "Receivables", value: "Reconciled" },
    },
  },
  {
    id: "stock",
    index: "04",
    title: "Stock",
    description: "Inventory updates in real time.",
    canvas: {
      heading: "Stock movements",
      meta: "Main warehouse · weighted average cost",
      status: { label: "Live", tone: "success" },
      columns: ["Product", "Before", "After"],
      rows: [
        { label: "Keyboard", value: "58", extra: "55" },
        { label: "Wireless Headphones", value: "32", extra: "24" },
        { label: "Monitor 24\"", value: "15", extra: "14" },
      ],
      footer: { label: "COGS recorded", value: "$642.00" },
    },
  },
  {
    id: "journal",
    index: "05",
    title: "Journal",
    description: "Double-entry entries happen behind the scenes.",
    canvas: {
      heading: "Journal entry JE-2207",
      meta: "Posted automatically · August 2025",
      status: { label: "Balanced", tone: "success" },
      columns: ["Account", "Debit", "Credit"],
      rows: [
        { label: "Cash", value: "1,240.00", extra: "—" },
        { label: "Accounts receivable", value: "—", extra: "1,240.00" },
        { label: "Cost of goods sold", value: "642.00", extra: "—" },
        { label: "Inventory", value: "—", extra: "642.00" },
      ],
      footer: { label: "Debits = Credits", value: "$1,882.00" },
    },
  },
  {
    id: "reports",
    index: "06",
    title: "Reports",
    description: "P&L and balance sheet, always accurate.",
    canvas: {
      heading: "Profit & loss",
      meta: "August 2025 · updated on every sale",
      status: { label: "Up to date", tone: "success" },
      rows: [
        { label: "Revenue", value: "$24,280.00" },
        { label: "Cost of goods sold", value: "($14,630.00)", tone: "muted" },
        { label: "Gross profit", value: "$9,650.00" },
        { label: "Operating expenses", value: "($3,120.00)", tone: "muted" },
      ],
      footer: { label: "Net profit", value: "$6,530.00" },
    },
  },
];
