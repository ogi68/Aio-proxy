"use client";

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { STATUS_META, STATUS_TIPS, type StatusMetaEntry } from './status-meta';
import type { ProbeStatus } from '@/utils/domains';

interface DomainStatusBadgeProps {
  status: ProbeStatus;
  meta?: StatusMetaEntry;
  /** When true, hide on small screens (saves horizontal space in list rows). */
  compact?: boolean;
}

/**
 * Pill badge showing the probe status of a single domain.
 *
 * Wrapped in a Tooltip so hovering reveals the full description +
 * status-specific advice (e.g. "rate-limit, coba lagi setelah
 * Retry-After"). Hidden on `md` and below when `compact` is set —
 * the dot to the left of the host still communicates status on mobile.
 */
const DomainStatusBadge: React.FC<DomainStatusBadgeProps> = ({ status, meta, compact }) => {
  const entry = meta ?? STATUS_META[status];
  const Icon = entry.icon;
  const tip = STATUS_TIPS[status];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          className={`${compact ? 'hidden md:inline-flex' : 'inline-flex'} items-center gap-1 ${entry.badge} text-[10px] py-0 cursor-help`}
        >
          <Icon className="h-3.5 w-3.5" />
          {entry.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="left" className="bg-slate-900 border-slate-800 text-slate-200 max-w-xs">
        <p className="font-semibold mb-1">{entry.label}</p>
        <p className="text-xs text-slate-400">{entry.description}</p>
        {tip && (
          <p className="text-[10px] text-slate-400/80 mt-1.5 pt-1.5 border-t border-slate-800">
            {tip}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
};

export default DomainStatusBadge;