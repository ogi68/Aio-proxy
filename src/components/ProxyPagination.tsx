"use client";

import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface ProxyPaginationProps {
  page: number;
  totalPages: number;
  searchParams: URLSearchParams;
}

const ProxyPagination: React.FC<ProxyPaginationProps> = ({ page, totalPages, searchParams }) => {
  if (totalPages <= 1) return null;

  const buildHref = (targetPage: number) => {
    const params = new URLSearchParams(searchParams);
    const qs = params.toString();
    if (targetPage <= 0) return `/${qs ? `?${qs}` : ''}`;
    return `/page/${targetPage + 1}${qs ? `?${qs}` : ''}`;
  };

  const getVisiblePages = (): (number | 'ellipsis')[] => {
    const delta = 1;
    const range: (number | 'ellipsis')[] = [];
    const left = Math.max(0, page - delta);
    const right = Math.min(totalPages - 1, page + delta);

    if (left > 0) {
      range.push(0);
      if (left > 1) range.push('ellipsis');
    }

    for (let i = left; i <= right; i++) {
      range.push(i);
    }

    if (right < totalPages - 1) {
      if (right < totalPages - 2) range.push('ellipsis');
      range.push(totalPages - 1);
    }

    return range;
  };

  const visiblePages = getVisiblePages();
  const isFirst = page === 0;
  const isLast = page >= totalPages - 1;

  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 mt-12" aria-label="Pagination">
      <Button
        variant="outline"
        size="icon"
        asChild
        disabled={isFirst}
        className="bg-slate-900/50 border-slate-800 hover:bg-slate-800 disabled:opacity-40 h-10 w-10 rounded-xl"
      >
        <Link to={buildHref(0)} aria-label="First page">
          <ChevronsLeft className="h-4 w-4" />
        </Link>
      </Button>

      <Button
        variant="outline"
        size="icon"
        asChild
        disabled={isFirst}
        className="bg-slate-900/50 border-slate-800 hover:bg-slate-800 disabled:opacity-40 h-10 w-10 rounded-xl"
      >
        <Link to={buildHref(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </Link>
      </Button>

      {visiblePages.map((p, idx) => {
        if (p === 'ellipsis') {
          return (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-slate-500 select-none"
            >
              …
            </span>
          );
        }
        const isActive = p === page;
        return (
          <Button
            key={p}
            variant={isActive ? 'default' : 'outline'}
            asChild
            className={
              isActive
                ? 'h-10 w-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800 h-10 w-10 rounded-xl text-slate-300'
            }
          >
            <Link to={buildHref(p)} aria-current={isActive ? 'page' : undefined}>
              {p + 1}
            </Link>
          </Button>
        );
      })}

      <Button
        variant="outline"
        size="icon"
        asChild
        disabled={isLast}
        className="bg-slate-900/50 border-slate-800 hover:bg-slate-800 disabled:opacity-40 h-10 w-10 rounded-xl"
      >
        <Link to={buildHref(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </Link>
      </Button>

      <Button
        variant="outline"
        size="icon"
        asChild
        disabled={isLast}
        className="bg-slate-900/50 border-slate-800 hover:bg-slate-800 disabled:opacity-40 h-10 w-10 rounded-xl"
      >
        <Link to={buildHref(totalPages - 1)} aria-label="Last page">
          <ChevronsRight className="h-4 w-4" />
        </Link>
      </Button>
    </nav>
  );
};

export default ProxyPagination;