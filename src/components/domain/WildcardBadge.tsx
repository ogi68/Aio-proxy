"use client";

import React from 'react';
import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface WildcardBadgeProps {
  host: string;
}

/**
 * Small cyan "Wildcard" indicator shown next to hosts that are present
 * in BOTH listwildcard.json and domains.json. Carries a tooltip
 * explaining how the wildcard flow works.
 *
 * Hosts that are only in listwildcard.json (no intersection with
 * domains.json) don't get this badge — they're still useful via the
 * per-row action menu, but the badge is reserved for "definitely
 * supported AND definitely selectable" entries.
 */
const WildcardBadge: React.FC<WildcardBadgeProps> = ({ host }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Badge
        variant="outline"
        className="inline-flex items-center gap-1 bg-cyan-500/10 border-cyan-500/30 text-cyan-300 text-[10px] py-0"
      >
        <Sparkles className="h-2.5 w-2.5" />
        Wildcard
      </Badge>
    </TooltipTrigger>
    <TooltipContent side="left" className="bg-slate-900 border-slate-800 text-slate-200 max-w-xs">
      <p className="font-semibold mb-1 text-cyan-300">Wildcard supported</p>
      <p className="text-xs text-slate-400">
        Domain ini menerima subdomain apa saja. Klik tombol
        <span className="text-cyan-300"> ✨ </span>
        untuk generate config pakai{' '}
        <code className="bg-slate-950 border border-cyan-500/30 px-1 rounded">
          {'<prefix>.' + host}
        </code>
        .
      </p>
    </TooltipContent>
  </Tooltip>
);

export default WildcardBadge;