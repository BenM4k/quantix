export type CapabilityKind = "pnl" | "stock" | "entities" | "onboarding";

export interface CapabilityItem {
  id: string;
  index: string;
  title: string;
  metric: string;
  summary: string;
  kind: CapabilityKind;
}

export const CAPABILITIES: CapabilityItem[] = [
  {
    id: "double-entry",
    index: "01",
    title: "Double-entry by default",
    metric: "DR = CR · 100%",
    summary:
      "Every sale writes the journal entry. Every payment closes the ledger. P&L and balance sheet stay one click away.",
    kind: "pnl",
  },
  {
    id: "stock-cogs",
    index: "02",
    title: "Real-time stock & COGS",
    metric: "WAC · LIVE",
    summary:
      "Insert-only stock ledger with weighted-average costing updates quantities and inventory valuation on every invoice.",
    kind: "stock",
  },
  {
    id: "multi-company",
    index: "03",
    title: "Multi-company, one login",
    metric: "1 LOGIN · ∞ ENTITIES",
    summary:
      "Separate charts of accounts, warehouses, and financial reports per entity. Switch workspaces without re-authenticating.",
    kind: "entities",
  },
  {
    id: "eight-minutes",
    index: "04",
    title: "First invoice in 8 minutes",
    metric: "< 8 MIN · SELF-SERVE",
    summary:
      "No ERP consultants or weeks of onboarding. Create your company, add a product and customer, and send your first invoice.",
    kind: "onboarding",
  },
];

export const PNL_SNAPSHOT = [
  { label: "Revenue", value: "$24,280.00" },
  { label: "Cost of goods sold", value: "($14,630.00)" },
  { label: "Operating expenses", value: "($3,120.00)" },
  { label: "Net profit", value: "$6,530.00", accent: true },
];

export const STOCK_SNAPSHOT = [
  { name: "Mouse", qty: 101, pct: 100, value: "$808" },
  { name: "Keyboard", qty: 58, pct: 57, value: "$4,640" },
  { name: "Headphones", qty: 32, pct: 32, value: "$3,200" },
  { name: "Monitor 24\"", qty: 15, pct: 15, value: "$3,300" },
];

export const ENTITY_SNAPSHOT = [
  { name: "Acme Co.", role: "Active workspace · USD", active: true },
  { name: "Acme Retail Ltd.", role: "Retail · USD", active: false },
  { name: "Acme Services Inc.", role: "Services · EUR", active: false },
];

export const ONBOARDING_STEPS = [
  { step: "01", title: "Account", time: "90 sec", pct: 22 },
  { step: "02", title: "Company", time: "2 min", pct: 48 },
  { step: "03", title: "Catalog & customer", time: "3 min", pct: 82 },
  { step: "04", title: "First invoice", time: "90 sec", pct: 100 },
];
