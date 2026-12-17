"use client";

import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { STATUS_META, VISIBLE_STATUSES } from './status-meta';
import type { ProbeStatus } from '@/utils/domains';

export type SortMode = 'status' | 'name' | 'shuffle';

interface DomainFilterBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  sortMode: SortMode;
  onSortChange: (v: SortMode) => void;
  counts: Record<ProbeStatus, number>;
  activeFilters: Set<ProbeStatus>;
  onToggleFilter: (status: ProbeStatus) => void;
  onClearFilters: () => void;
  filteredCount: number;
  totalCount: number;
  /** Hide the chip row (used when no decorated rows exist yet). */
  showChips: boolean;
}

/**
 * Sticky bar above the domain list. Contains:
 *  - Status filter chips (multi-select, tap to toggle). Hidden until
 *    the decorated list is populated so we don't render empty chips.
 *  - Search input.
 *  - Sort dropdown (status / A–Z / shuffle).
 *
 * Sticky because the list can be very long; we want users to be able
 * to refine their filter without scrolling all the way back up.
 */
const DomainFilterBar: React.FC<DomainFilterBarProps> = ({
  search,
  onSearchChange,
  sortMode,
  onSortChange,
  counts,
  activeFilters,
  onToggleFilter,
  onClearFilters,
  filteredCount,
  totalCount,
  showChips,
}) => {
  return (
    <div className="sticky top-0 z-10 mb-2.5 bg-slate-950/85 backdrop-blur-md border border-slate-800 rounded-xl">
      {showChips && (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-slate-800/60 overflow-x-auto scrollbar-thin">
          {VISIBLE_STATUSES.filter((k) => counts[k] > 0).map((key) => {
            const meta = STATUS_META[key];
            const active = activeFilters.has(key);
            return (
              <button
                key={key}
                onClick={() => onToggleFilter(key)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-all whitespace-nowrap flex-shrink-0 ${
                  active
                    ? meta.color + ' ring-1 ring-offset-1 ring-offset-slate-900 ring-indigo-500/40'
                    : 'bg-slate-950/60 border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
                aria-pressed={active}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
                <span className="text-[10px] opacity-70 font-mono">{counts[key]}</span>
              </button>
            );
          })}
          {activeFilters.size > 0 && (
            <button
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-700 text-[10px] text-slate-400 hover:text-white whitespace-nowrap flex-shrink-0"
            >
              Clear
            </button>
          )}
          <span className="ml-auto text-[10px] text-slate-500 whitespace-nowrap flex-shrink-0">
            {filteredCount}/{totalCount}
          </span>
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-1.5 p-1.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari hostname…"
            className="pl-8 h-8 text-xs bg-slate-950 border-slate-800 text-slate-200"
          />
        </div>
        <Select value={sortMode} onValueChange={(v) => onSortChange(v as SortMode)}>
          <SelectTrigger className="h-8 text-xs bg-slate-950 border-slate-800 text-slate-200 w-auto px-2.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="status">Status</SelectItem>
            <SelectItem value="name">A–Z</SelectItem>
            <SelectItem value="shuffle">Acak</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default DomainFilterBar;