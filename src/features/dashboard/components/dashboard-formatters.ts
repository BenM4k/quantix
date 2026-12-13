export function fmt(amount: number | string, currency: string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(n || 0);
}

export function fmtShort(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    notation: "compact",
  }).format(amount);
}

export function fmtDate(date: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export const INVOICE_STATUS_STYLES: Record<
  string,
  { label: string; cls: string }
> = {
  paid: {
    label: "Paid",
    cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  sent: { label: "Sent", cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  unpaid: {
    label: "Unpaid",
    cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  partial: {
    label: "Partial",
    cls: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  draft: { label: "Draft", cls: "bg-muted text-muted-foreground" },
  void: { label: "Void", cls: "bg-rose-500/10 text-rose-500" },
};
