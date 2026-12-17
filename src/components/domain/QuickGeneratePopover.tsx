"use client";

import React, { useState, useEffect } from 'react';
import {
  Zap,
  ChevronLeft,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PROTOCOLS, STATUS_HINTS, STATUS_META, type ProtocolId } from './status-meta';
import type { ProbeStatus } from '@/utils/domains';

interface QuickGeneratePopoverProps {
  host: string;
  status: ProbeStatus;
  /** True when this host is in the raw listwildcard.json. */
  inWildcardList: boolean;
  loadingProxies: boolean;
  proxyListRetrying: boolean;
  hasProxies: boolean;
  onRefreshProxies: () => void;
  /** Wildcard toggle state, lifted to parent so it survives popover close/reopen. */
  useWildcard: boolean;
  setUseWildcard: (v: boolean) => void;
  prefix: string;
  setPrefix: (v: string) => void;
  /**
   * Optional controlled protocol state. When `undefined` the popover
   * keeps its selection in local state (the common case). When the
   * parent supplies a value, the popover acts as a controlled
   * component — useful if the parent wants to drive the flow.
   */
  selectedProtocol?: ProtocolId | null;
  setSelectedProtocol?: (p: ProtocolId | null) => void;
  busy: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The action invoked when the user picks a port. */
  onGenerate: (protocol: ProtocolId, useTls: boolean) => void;
}

/**
 * Two-step popover for generating a proxy config from the selected
 * host:
 *   1. Pick protocol (VMess / VLess / Trojan / SS) — with an
 *      opt-in Wildcard toggle on top that prepends `<prefix>.<host>`
 *      to the SNI when the upstream listwildcard.json says the host
 *      supports it.
 *   2. Pick port (TLS 443 / Non-TLS 80).
 *
 * Both steps live in the same popover (no nested menus) so the user
 * can always see what they're about to generate. The selected protocol
 * is local state by default so each popover instance has its own
 * independent flow — the previous implementation passed a no-op setter
 * from the parent which made protocol buttons unclickable.
 */
const QuickGeneratePopover: React.FC<QuickGeneratePopoverProps> = ({
  host,
  status,
  inWildcardList,
  loadingProxies,
  proxyListRetrying,
  hasProxies,
  onRefreshProxies,
  useWildcard,
  setUseWildcard,
  prefix,
  setPrefix,
  selectedProtocol: controlledSelected,
  setSelectedProtocol: controlledSet,
  busy,
  open,
  onOpenChange,
  onGenerate,
}) => {
  // Local protocol selection — initialized to `null` and only flips
  // when the user actually picks one. Resets on popover close.
  const [localSelected, setLocalSelected] = useState<ProtocolId | null>(null);

  const isControlled = controlledSelected !== undefined && controlledSet !== undefined;
  const selectedProtocol = isControlled ? controlledSelected : localSelected;
  const setSelectedProtocol = (next: ProtocolId | null) => {
    if (isControlled) {
      controlledSet(next);
    } else {
      setLocalSelected(next);
    }
  };

  // Reset to step 1 every time the popover opens, so the user always
  // sees the protocol picker first (and not a stale "TLS/Non-TLS"
  // step from a previous open).
  useEffect(() => {
    if (open) setSelectedProtocol(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const statusHint = status !== 'active' ? STATUS_HINTS[status] : null;
  const effectiveSni = useWildcard ? `${prefix.trim() || 'support'}.${host}` : host;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-slate-400 hover:text-indigo-400 hover:bg-slate-800"
          title="Quick generate proxy config using this domain"
          aria-label={`Generate proxy for ${host}`}
          disabled={loadingProxies}
        >
          <Zap className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-64 p-3 bg-slate-900 border-slate-800"
        align="end"
        sideOffset={4}
      >
        {loadingProxies ? (
          <div className="flex items-center gap-2 text-xs text-slate-400 py-3 justify-center">
            <span className="h-3.5 w-3.5 inline-block rounded-full border-2 border-slate-600 border-t-indigo-400 animate-spin" />
            <span>Memuat daftar proxy{proxyListRetrying ? ' (retry)…' : '…'}</span>
          </div>
        ) : !hasProxies ? (
          <div className="text-xs text-rose-400 py-2 text-center">
            Daftar proxy kosong.{' '}
            <button onClick={onRefreshProxies} className="underline">
              Refresh
            </button>
          </div>
        ) : selectedProtocol === null ? (
          <>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Quick Generate
            </p>
            <p className="text-[10px] text-slate-600 mb-3 font-mono truncate" title={host}>
              via {host}
            </p>

            {/* Wildcard toggle (pre-protocol). Auto-enable hint lives
                in the helper text — we don't force-on because the
                user might want a plain SNI even when the host
                supports wildcard. */}
            <div
              className={`mb-3 p-2.5 rounded-md border transition-colors ${
                useWildcard
                  ? 'bg-cyan-500/5 border-cyan-500/30'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Sparkles
                      className={`h-3 w-3 ${useWildcard ? 'text-cyan-400' : 'text-slate-500'}`}
                    />
                    Wildcard
                    {inWildcardList ? (
                      <span className="text-[9px] font-mono text-cyan-400/80">· supported</span>
                    ) : (
                      <span className="text-[9px] font-mono text-slate-500">· not in list</span>
                    )}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {inWildcardList
                      ? 'Aktifkan untuk generate pakai subdomain'
                      : 'Tambahkan subdomain sebelum domain'}
                  </p>
                </div>
                <Switch
                  checked={useWildcard}
                  onCheckedChange={setUseWildcard}
                  className="data-[state=checked]:bg-cyan-500 flex-shrink-0"
                  aria-label="Toggle wildcard SNI"
                />
              </div>
              {useWildcard && (
                <div className="mt-2 space-y-1.5">
                  <Input
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    placeholder="support"
                    className="h-7 text-xs bg-slate-950 border-slate-800 text-slate-200 font-mono"
                  />
                  <div className="p-1.5 bg-slate-950 rounded border border-slate-800">
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                      SNI:
                    </p>
                    <code className="text-[11px] text-cyan-300 font-mono break-all">{effectiveSni}</code>
                  </div>
                </div>
              )}
            </div>

            {statusHint && (
              <div
                className={`mb-3 p-2 rounded-md text-[10px] leading-snug ${
                  status === 'limited'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                    : status === 'blocked'
                      ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                      : status === 'redirect'
                        ? 'bg-orange-500/10 text-orange-300 border border-orange-500/20'
                        : 'bg-slate-800/60 text-slate-400 border border-slate-700/50'
                }`}
              >
                {statusHint}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {PROTOCOLS.map((protocol) => (
                <button
                  key={protocol.id}
                  type="button"
                  onClick={() => setSelectedProtocol(protocol.id)}
                  className={`relative h-9 rounded-lg bg-gradient-to-br ${protocol.color} opacity-80 hover:opacity-100 transition-all hover:scale-105 text-[10px] font-bold text-white shadow-sm`}
                >
                  {protocol.name}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-600 mt-3 text-center">
              Random proxy + this domain
            </p>
          </>
        ) : (
          <>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Choose port
            </p>
            <button
              type="button"
              onClick={() => setSelectedProtocol(null)}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 mb-3 flex items-center gap-1 transition-colors"
            >
              <ChevronLeft className="h-3 w-3" />
              back to protocols
            </button>
            {useWildcard && (
              <p className="text-[10px] text-cyan-300 font-mono mb-2 break-all">
                SNI: {effectiveSni}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  onGenerate(selectedProtocol, true);
                  setSelectedProtocol(null);
                }}
                className="bg-slate-950 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 h-9 text-xs"
              >
                TLS (443)
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  onGenerate(selectedProtocol, false);
                  setSelectedProtocol(null);
                }}
                className="bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800 h-9 text-xs"
              >
                Non-TLS (80)
              </Button>
            </div>
            <span className="sr-only">{STATUS_META[status].label}</span>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default QuickGeneratePopover;