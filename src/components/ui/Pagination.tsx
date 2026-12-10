"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  total: number;
  limit: number;
  activePage: number;
  onPageChange?: (page: number) => void;
}

export interface OrderProjectPaginationStats {
  pageSize: number;
  totalPages: number;
  totalCount: number;
  totalProjectsCount: number;
  pageProjectSize: number;
}

function readFiniteNumber(obj: Record<string, unknown> | undefined, key: string): number | undefined {
  const val = obj?.[key];
  return typeof val === "number" && Number.isFinite(val) ? val : undefined;
}

/** Extracts order-level pagination metadata and nested project counts from list API responses. */
export function extractOrderProjectPagination(
  data: Record<string, unknown> | null | undefined,
  defaultPageSize: number = 5
): OrderProjectPaginationStats {
  const items = Array.isArray(data?.items) ? (data.items as Array<Record<string, unknown>>) : [];
  const pag =
    data?.pagination && typeof data.pagination === "object"
      ? (data.pagination as Record<string, unknown>)
      : undefined;

  const fallbackProjectCount = items.reduce((sum, order) => {
    if (Array.isArray(order?.projects)) return sum + order.projects.length;
    if (Array.isArray(order?.tasks)) return sum + order.tasks.length;
    return sum;
  }, 0);

  return {
    pageSize: readFiniteNumber(pag, "page_size") ?? readFiniteNumber(data ?? undefined, "page_size") ?? defaultPageSize,
    totalPages: readFiniteNumber(pag, "total_pages") ?? readFiniteNumber(data ?? undefined, "total_pages") ?? 1,
    totalCount: readFiniteNumber(pag, "total_count") ?? readFiniteNumber(data ?? undefined, "total") ?? items.length,
    totalProjectsCount:
      readFiniteNumber(pag, "total_projects_count") ??
      readFiniteNumber(data ?? undefined, "total_projects_count") ??
      fallbackProjectCount,
    pageProjectSize:
      readFiniteNumber(pag, "page_project_size") ??
      readFiniteNumber(data ?? undefined, "page_project_size") ??
      fallbackProjectCount,
  };
}

interface PaginationSummaryProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  countUnit?: string;
  secondaryLabel?: string;
  secondaryCount?: number;
  pageSizeLabel?: string;
  pageSizeCount?: number;
  className?: string;
}

/** Renders the bottom-left pagination summary and optional nested item totals/page sizes. */
export function PaginationSummary({
  currentPage,
  totalPages,
  totalCount,
  countUnit = "orders",
  secondaryLabel,
  secondaryCount,
  pageSizeLabel,
  pageSizeCount,
  className = "",
}: PaginationSummaryProps) {
  return (
    <div className={`${className} flex flex-wrap items-center gap-x-3 gap-y-1.5`}>
      <span>
        Showing page <strong className="text-slate-900">{currentPage}</strong> of{" "}
        <strong className="text-slate-900">{totalPages}</strong> ({totalCount} {countUnit})
      </span>
      {(secondaryLabel || pageSizeLabel) && (
        <span className="inline-flex flex-wrap items-center gap-2 text-[11px] font-bold">
          {secondaryLabel && secondaryCount !== undefined && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              {secondaryLabel}: <strong className="font-black text-indigo-900">{secondaryCount}</strong>
            </span>
          )}
          {pageSizeLabel && pageSizeCount !== undefined && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              {pageSizeLabel}: <strong className="font-black text-slate-900">{pageSizeCount}</strong>
            </span>
          )}
        </span>
      )}
    </div>
  );
}

export default function Pagination({ total, limit, activePage, onPageChange }: PaginationProps) {
  const totalPages = Math.ceil(total / limit);

  // Helper to generate pagination items
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);
      
      // Calculate start and end range around active page
      let start = Math.max(2, activePage - 1);
      let end = Math.min(totalPages - 1, activePage + 1);
      
      // Adjust start/end to ensure we show a window of at least 3 pages if possible
      if (activePage <= 3) {
        end = 4;
      } else if (activePage >= totalPages - 2) {
        start = totalPages - 3;
      }
      
      // Left ellipsis
      if (start > 2) {
        pages.push("...");
      }
      
      // Page numbers in range
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      
      // Right ellipsis
      if (end < totalPages - 1) {
        pages.push("...");
      }
      
      // Always show last page
      pages.push(totalPages);
    }
    
    return pages;
  };

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onPageChange?.(activePage - 1)}
        disabled={activePage === 1}
        className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
      >
        <ChevronLeft size={16} />
      </button>

      {getPageNumbers().map((pageNum, i) => {
        if (pageNum === "...") {
          return (
            <span key={`ellipsis-${i}`} className="w-8 h-8 inline-flex items-center justify-center text-slate-400 text-sm select-none">
              ...
            </span>
          );
        }

        return (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange?.(pageNum as number)}
            className={`h-8 w-8 inline-flex items-center justify-center rounded-md text-sm font-semibold cursor-pointer transition-all ${
              activePage === pageNum
                ? "bg-slate-900 text-white font-bold"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {pageNum}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onPageChange?.(activePage + 1)}
        disabled={activePage === totalPages}
        className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}