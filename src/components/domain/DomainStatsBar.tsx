"use client";

import React from 'react';
import { Sparkles } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { STATUS_META, VISIBLE_STATUSES } from './status-meta';
import type { ProbeStatus } from '@/utils/domains';

interface DomainStatsBarProps {
  counts: Record<ProbeStatus, number>;
  /** Total upstream list size (from listwildcard.json). */
  wildcardAllCount: number;
}

/**
 * Always-visible row of health pills: one per status, plus an extra
 * "Wildcard" pill when the listwildcard.json cache has loaded.
 *
 * Tapping a pill doesn't filter (that's the sticky filter bar's job) —
 * hovering reveals the long description. Filters are intentionally
 * separate so users can mix-and-match status pills with the search
 * input.
 */
const DomainStatsBar: React.FC<DomainStatsBarProps> = ({ counts, wildcardAllCount }) => {
  return (
    <div className="mb-2.5 flex flex-wrap items-center gap-1.5 px-2.5 py-2 bg-slate-900/40 border border-slate-800 rounded-xl">
      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mr-1 hidden sm:inline">
        Health:
      </span>
      {VISIBLE_STATUSES.map((key) => {
        const meta = STATUS_META[key];
        const count = counts[key];
        const hasCount = count > 0;
        return (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <div
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-bold transition-colors ${
                  hasCount ? meta.color : 'bg-slate-950/60 border-slate-800 text-slate-600'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${hasCount ? meta.dot : 'bg-slate-700'}`} />
                <span>{meta.label}</span>
                <span className={`font-mono ${hasCount ? '' : 'opacity-60'}`}>{count}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-slate-900 border-slate-800 text-slate-200 max-w-xs">
              <p className="font-semibold mb-1">{meta.label}</p>
              <p className="text-xs text-slate-400">{meta.description}</p>
            </TooltipContent>
          </Tooltip>
        );
      })}
      {wildcardAllCount > 0 && (
        <span
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border bg-cyan-500/10 border-cyan-500/30 text-cyan-300 text-[10px] font-bold ml-1"
          title={`listwildcard.json · ${wildcardAllCount} host`}
        >
          <Sparkles className="h-2.5 w-2.5" />
          <span>Wildcard</span>
          <span className="font-mono">{wildcardAllCount}</span>
        </span>
      )}
    </div>
  );
};

export default DomainStatsBar;