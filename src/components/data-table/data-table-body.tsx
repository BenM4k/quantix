"use client";

import { flexRender, type ColumnDef, type Table } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SortableColumn {
  key: string;
  label: string;
}

interface DataTableBodyProps<TData, TValue> {
  table: Table<TData>;
  columnsCount: number;
  sortableColumns: SortableColumn[];
  currentSort: string;
  onSort: (key: string) => void;
  isLoading: boolean;
  onRowClick?: (row: TData) => void;
}

function SortIcon({ currentSort, sortKey }: { currentSort: string; sortKey: string }) {
  if (currentSort === sortKey) return <ArrowUp className="h-3.5 w-3.5 text-indigo-400" />;
  if (currentSort === `-${sortKey}`) return <ArrowDown className="h-3.5 w-3.5 text-indigo-400" />;
  return <ArrowUpDown className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100" />;
}

export function buildDataTableColumns<TData, TValue>({
  columns,
  enableSelection,
  rowActions,
}: {
  columns: ColumnDef<TData, TValue>[];
  enableSelection: boolean;
  rowActions?: (row: TData) => React.ReactNode;
}): ColumnDef<TData, TValue>[] {
  const all: ColumnDef<TData, TValue>[] = [];
  if (enableSelection) {
    all.push({
      id: "__select__",
      header: ({ table: t }) => (
        <input
          type="checkbox"
          checked={t.getIsAllRowsSelected()}
          ref={(el) => {
            if (el) el.indeterminate = t.getIsSomeRowsSelected();
          }}
          onChange={t.getToggleAllRowsSelectedHandler()}
          className="h-4 w-4 cursor-pointer rounded-md border-white/20 bg-white/5 accent-indigo-600"
          aria-label="Select all rows"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          onClick={(e) => e.stopPropagation()}
          className="h-4 w-4 cursor-pointer rounded-md border-white/20 bg-white/5 accent-indigo-600"
          aria-label={`Select row ${row.index + 1}`}
        />
      ),
      size: 40,
      enableSorting: false,
    });
  }
  all.push(...columns);
  if (rowActions) {
    all.push({
      id: "__actions__",
      header: "",
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>{rowActions(row.original)}</div>
      ),
      size: 48,
      enableSorting: false,
    });
  }
  return all;
}

export function DataTableContent<TData, TValue>({
  table,
  columnsCount,
  sortableColumns,
  currentSort,
  onSort,
  isLoading,
  onRowClick,
}: DataTableBodyProps<TData, TValue>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const colDef = header.column.columnDef as ColumnDef<TData, TValue> & { sortKey?: string };
                const sortKey =
                  colDef.sortKey ??
                  sortableColumns.find(
                    (s) => s.label === (typeof colDef.header === "string" ? colDef.header : ""),
                  )?.key;

                return (
                  <th
                    key={header.id}
                    className={cn(
                      "px-4 py-3.5 whitespace-nowrap",
                      header.id === "__select__" && "w-10",
                      header.id === "__actions__" && "w-12 text-right",
                    )}
                  >
                    {header.isPlaceholder ? null : sortKey ? (
                      <button
                        type="button"
                        onClick={() => onSort(sortKey)}
                        className="group inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors hover:text-white"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <SortIcon currentSort={currentSort} sortKey={sortKey} />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-white/5">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                {Array.from({ length: columnsCount }).map((__, colIdx) => (
                  <td key={colIdx} className="px-4 py-4">
                    <div className="h-4 w-3/4 rounded-md bg-white/10" />
                  </td>
                ))}
              </tr>
            ))
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row.original)}
                data-selected={row.getIsSelected()}
                className={cn(
                  "transition-colors hover:bg-white/[0.06] data-[selected=true]:bg-indigo-600/20",
                  onRowClick && "cursor-pointer",
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      "px-4 py-3.5 font-medium text-zinc-200",
                      cell.column.id === "__select__" && "w-10",
                      cell.column.id === "__actions__" && "w-12 text-right",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columnsCount} className="px-4 py-12 text-center text-xs text-zinc-400">
                No records found in this workspace.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
