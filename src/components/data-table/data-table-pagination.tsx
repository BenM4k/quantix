"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

function getPageNumbers(currentPage: number, totalPages: number): (number | "...")[] {
  const delta = 2;
  const range: (number | "...")[] = [];
  const left = Math.max(2, currentPage - delta);
  const right = Math.min(totalPages - 1, currentPage + delta);

  range.push(1);
  if (left > 2) range.push("...");
  for (let i = left; i <= right; i++) range.push(i);
  if (right < totalPages - 1) range.push("...");
  if (totalPages > 1) range.push(totalPages);

  return range;
}

interface DataTablePaginationProps {
  currentPage: number;
  pageSize: number;
  total: number;
  totalPages: number;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export function DataTablePagination({
  currentPage,
  pageSize,
  total,
  totalPages,
  isLoading,
  onPageChange,
}: DataTablePaginationProps) {
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-zinc-400 sm:flex-row">
      <div>
        Showing{" "}
        <span className="font-bold text-white">
          {total > 0 ? (currentPage - 1) * pageSize + 1 : 0}
        </span>{" "}
        –{" "}
        <span className="font-bold text-white">
          {Math.min(currentPage * pageSize, total)}
        </span>{" "}
        of <span className="font-bold text-white">{total}</span> results
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1 || isLoading}
          className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-200 transition-all hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="First page"
        >
          <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1 || isLoading}
          className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-200 transition-all hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {pageNumbers.map((page, idx) =>
          page === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-1 text-zinc-500">
              …
            </span>
          ) : (
            <button
              type="button"
              key={page}
              onClick={() => onPageChange(page)}
              disabled={isLoading}
              aria-label={`Page ${page}`}
              aria-current={currentPage === page ? "page" : undefined}
              className={cn(
                "h-7 min-w-7 rounded-full px-2 text-xs font-bold transition-all",
                currentPage === page
                  ? "bg-[#5046E5] text-white shadow-md shadow-indigo-600/30"
                  : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/15",
              )}
            >
              {page}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages || isLoading}
          className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-200 transition-all hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages || isLoading}
          className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-200 transition-all hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Last page"
        >
          <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
