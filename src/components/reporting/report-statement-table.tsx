import React from "react";
import { SectionCard } from "@/components/layout/section-card";

export interface ReportTableColumn {
  key: string;
  label: string;
  align?: "left" | "right";
}

interface ReportStatementTableProps {
  title: string;
  columns: ReportTableColumn[];
  rows: Array<Record<string, React.ReactNode>>;
  emptyMessage: string;
  footer?: React.ReactNode;
}

export function ReportStatementTable({
  title,
  columns,
  rows,
  emptyMessage,
  footer,
}: ReportStatementTableProps) {
  return (
    <SectionCard variant="solid" className="p-0 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between">
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
        <span className="text-xs text-muted-foreground">{rows.length} rows</span>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-xs text-muted-foreground">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/60 bg-muted/40 text-muted-foreground">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-5 py-2.5 font-semibold uppercase tracking-wider ${
                      col.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-muted/20 transition-colors">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-5 py-3 ${
                        col.align === "right"
                          ? "text-right font-mono tabular-nums"
                          : "text-left"
                      }`}
                    >
                      {row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {footer && (
        <div className="px-5 py-3 border-t border-border/70 bg-muted/30 flex items-center justify-between text-xs font-semibold">
          {footer}
        </div>
      )}
    </SectionCard>
  );
}
