"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type Updater,
} from "@tanstack/react-table";
import {
  buildDataTableColumns,
  DataTableContent,
} from "@/components/data-table/data-table-body";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import {
  DataTableSelectionBar,
  DataTableToolbar,
} from "@/components/data-table/data-table-toolbar";

export type SortableColumn = {
  key: string;
  label: string;
};

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  total: number;
  pageSize?: number;
  onRowClick?: (row: TData) => void;
  searchPlaceholder?: string;
  isLoading?: boolean;
  filterComponent?: React.ReactNode;
  bulkActions?: (selectedRows: TData[]) => React.ReactNode;
  rowActions?: (row: TData) => React.ReactNode;
  enableSelection?: boolean;
  sortableColumns?: SortableColumn[];
  tableTitle?: string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  total,
  pageSize: initialPageSize = 20,
  onRowClick,
  searchPlaceholder = "Enter search keyword...",
  isLoading = false,
  filterComponent,
  bulkActions,
  rowActions,
  enableSelection = true,
  sortableColumns = [],
}: DataTableProps<TData, TValue>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentPage = Number(searchParams.get("page")) || 1;
  const pageSize = Number(searchParams.get("pageSize")) || initialPageSize;
  const currentSearch = searchParams.get("search") || "";
  const currentSort = searchParams.get("sort") || "";

  const [searchValue, setSearchValue] = React.useState(currentSearch);
  const [selectionEntry, setSelectionEntry] = React.useState<{
    dataRef: TData[];
    state: RowSelectionState;
  }>({ dataRef: data, state: {} });

  const rowSelection =
    selectionEntry.dataRef === data ? selectionEntry.state : {};

  const handleRowSelectionChange = (updater: Updater<RowSelectionState>) => {
    setSelectionEntry((prev) => {
      const base = prev.dataRef === data ? prev.state : {};
      const next = typeof updater === "function" ? updater(base) : updater;
      return { dataRef: data, state: next };
    });
  };

  const updateUrl = React.useCallback(
    (newParams: Record<string, string | number | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(newParams)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, String(value));
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [searchParams, pathname, router],
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== currentSearch) {
        updateUrl({ search: searchValue, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, currentSearch, updateUrl]);

  const totalPages = Math.ceil(total / pageSize) || 1;
  const allColumns = buildDataTableColumns({
    columns,
    enableSelection,
    rowActions,
  });

  const table = useReactTable({
    data,
    columns: allColumns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: totalPages,
    enableRowSelection: enableSelection,
    onRowSelectionChange: handleRowSelectionChange,
    state: { rowSelection },
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);

  const handleSort = (key: string) => {
    if (currentSort === key) updateUrl({ sort: `-${key}`, page: 1 });
    else if (currentSort === `-${key}`) updateUrl({ sort: null, page: 1 });
    else updateUrl({ sort: key, page: 1 });
  };

  return (
    <div className="w-full space-y-4">
      <DataTableToolbar
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder={searchPlaceholder}
        filterComponent={filterComponent}
      />
      <div className="overflow-hidden rounded-[32px] border border-zinc-800/80 bg-[#0E1017] p-5 text-white shadow-2xl lg:p-6 dark:bg-[#0A0B10]">
        {enableSelection && selectedRows.length > 0 && bulkActions && (
          <DataTableSelectionBar
            selectedCount={selectedRows.length}
            onSelectAll={() => table.toggleAllRowsSelected(true)}
            actions={bulkActions(selectedRows)}
          />
        )}
        <DataTableContent<TData, TValue>
          table={table}
          columnsCount={allColumns.length}
          sortableColumns={sortableColumns}
          currentSort={currentSort}
          onSort={handleSort}
          isLoading={isLoading}
          onRowClick={onRowClick}
        />
        <DataTablePagination
          currentPage={currentPage}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          isLoading={isLoading}
          onPageChange={(page) => updateUrl({ page })}
        />
      </div>
    </div>
  );
}
