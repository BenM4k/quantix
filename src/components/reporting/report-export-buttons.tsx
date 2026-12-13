"use client";

import { Download, FileText } from "lucide-react";

interface ReportExportButtonsProps {
  reportType: "p-and-l" | "balance-sheet" | "ar-aging" | "ap-aging" | "stock-valuation";
  query?: Record<string, string | undefined>;
}

export function ReportExportButtons({ reportType, query }: ReportExportButtonsProps) {
  const buildHref = (format: "csv" | "pdf") => {
    const params = new URLSearchParams({ format });
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v) params.set(k, v);
      }
    }
    return `/api/reports/${reportType}/export?${params.toString()}`;
  };

  return (
    <div className="flex items-center gap-2">
      <a
        href={buildHref("csv")}
        download
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Export CSV</span>
      </a>
      <a
        href={buildHref("pdf")}
        download
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>Export PDF</span>
      </a>
    </div>
  );
}
