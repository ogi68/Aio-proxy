"use client";

import React from 'react';
import {
  Loader2,
  RefreshCw,
  Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import DomainStatusBadge from './DomainStatusBadge';
import WildcardBadge from './WildcardBadge';
import QuickGeneratePopover from './QuickGeneratePopover';
import WildcardGeneratePopover from './WildcardGeneratePopover';
import { STATUS_META, type ProtocolId } from './status-meta';
import type { ProbeStatus } from '@/utils/domains';

interface DomainRowProps {
  host: string;
  status: ProbeStatus;
  /** Intersection of listwildcard.json ∩ domains.json. Drives the cyan badge. */
  showWildcardBadge: boolean;
  /** Raw lookup against listwildcard.json. Drives the wildcard-only action button. */
  inWildcardList: boolean;

  // Loading / state flags
  isReprobing: boolean;
  loadingProxies: boolean;
  proxyListRetrying: boolean;
  hasProxies: boolean;

  // Popover open flags (controlled by parent so it can render only one row at a time)
  generatingOpen: boolean;
  wildcardOpen: boolean;

  // Wildcard toggle state inside QuickGenerate (lifted)
  useWildcard: boolean;
  prefix: string;

  // Actions
  onReprobe: () => void;
  onShuffle: () => void;
  onRefreshProxies: () => void;
  onOpenGeneratingChange: (open: boolean) => void;
  onOpenWildcardChange: (open: boolean) => void;
  onUseWildcardChange: (v: boolean) => void;
  onPrefixChange: (v: string) => void;
  onGenerateProtocol: (p: ProtocolId, useTls: boolean) => void;
  onGenerateWildcardProtocol: (p: ProtocolId) => void;
  busy: boolean;
}

/**
 * One row in the domain list. Owns no state of its own except for
 * popover open/close propagation — everything else is driven from
 * `DomainList` so the parent can keep a single source of truth for
 * "which popover is open right now".
 *
 * Layout, left → right:
 *   [dot] [host code] [Wildcard badge] [Status badge] [actions]
 *
 * Actions are: re-probe, wildcard generate (if supported), quick
 * generate, copy hostname. They're wrapped in their own popovers so
 * each button is self-contained.
 */
const DomainRow: React.FC<DomainRowProps> = ({
  host,
  status,
  showWildcardBadge,
  inWildcardList,
  isReprobing,
  loadingProxies,
  proxyListRetrying,
  hasProxies,
  generatingOpen,
  wildcardOpen,
  useWildcard,
  prefix,
  onReprobe,
  onShuffle,
  onRefreshProxies,
  onOpenGeneratingChange,
  onOpenWildcardChange,
  onUseWildcardChange,
  onPrefixChange,
  onGenerateProtocol,
  onGenerateWildcardProtocol,
  busy,
}) => {
  const meta = STATUS_META[status];

  return (
    <li className="group flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 hover:bg-slate-900/60 transition-colors">
      <span className={`flex-shrink-0 w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden />

      <code className="flex-1 min-w-0 font-mono text-xs sm:text-sm text-slate-200 truncate">
        {host}
      </code>

      {showWildcardBadge && <WildcardBadge host={host} />}
      <DomainStatusBadge status={status} compact />

      <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
        {/* Per-row re-probe — only visible on hover */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onReprobe}
              disabled={isReprobing}
              className="h-7 w-7 text-slate-400 hover:text-emerald-400 hover:bg-slate-800"
              title="Re-probe this domain only"
              aria-label={`Re-probe ${host}`}
            >
              {isReprobing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="bg-slate-900 border-slate-800 text-slate-200">
            Re-probe this domain
          </TooltipContent>
        </Tooltip>

        {inWildcardList && (
          <WildcardGeneratePopover
            host={host}
            prefix={prefix}
            setPrefix={onPrefixChange}
            loadingProxies={loadingProxies}
            busy={busy}
            open={wildcardOpen}
            onOpenChange={onOpenWildcardChange}
            onGenerate={onGenerateWildcardProtocol}
          />
        )}

        <QuickGeneratePopover
          host={host}
          status={status}
          inWildcardList={inWildcardList}
          loadingProxies={loadingProxies}
          proxyListRetrying={proxyListRetrying}
          hasProxies={hasProxies}
          onRefreshProxies={onRefreshProxies}
          useWildcard={useWildcard}
          setUseWildcard={onUseWildcardChange}
          prefix={prefix}
          setPrefix={onPrefixChange}
          busy={busy}
          open={generatingOpen}
          onOpenChange={onOpenGeneratingChange}
          onGenerate={onGenerateProtocol}
        />

        <Button
          variant="ghost"
          size="icon"
          onClick={onShuffle}
          className="h-7 w-7 text-slate-400 hover:text-indigo-400 hover:bg-slate-800"
          title="Copy hostname to clipboard"
          aria-label={`Copy ${host}`}
        >
          <Copy className="h-3 w-3" />
        </Button>
      </div>
    </li>
  );
};

export default DomainRow;