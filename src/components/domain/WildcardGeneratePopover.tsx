"use client";

import React from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { PROTOCOLS, type ProtocolId } from './status-meta';

interface WildcardGeneratePopoverProps {
  host: string;
  prefix: string;
  setPrefix: (v: string) => void;
  loadingProxies: boolean;
  busy: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (protocol: ProtocolId) => void;
}

/**
 * Dedicated popover for hosts that are in listwildcard.json. Always
 * generates with `<prefix>.<host>` as the SNI and TLS 443 — those are
 * the only settings that make sense for a wildcard fronted by
 * Cloudflare.
 *
 * Kept separate from QuickGeneratePopover because the configuration
 * shape is fundamentally different (no port choice, no plain-SNI mode)
 * — squeezing it into the same component would make both harder to
 * read.
 */
const WildcardGeneratePopover: React.FC<WildcardGeneratePopoverProps> = ({
  host,
  prefix,
  setPrefix,
  loadingProxies,
  busy,
  open,
  onOpenChange,
  onGenerate,
}) => {
  const effectiveSni = `${prefix.trim() || 'support'}.${host}`;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
          title="Generate config with wildcard subdomain"
          aria-label={`Generate wildcard config for ${host}`}
          disabled={loadingProxies}
        >
          <Wand2 className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-3 bg-slate-900 border-slate-800"
        align="end"
        sideOffset={4}
      >
        <p className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider mb-1 flex items-center gap-1">
          <Sparkles className="h-3 w-3" /> Wildcard Generate
        </p>
        <p className="text-[10px] text-slate-400 mb-3 leading-snug">
          Tambahkan subdomain ke domain yang didukung. SNI jadi terlihat
          lebih natural ke Cloudflare.
        </p>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Subdomain
            </label>
            <Input
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="support"
              className="h-8 text-xs bg-slate-950 border-slate-800 text-slate-200 mt-1 font-mono"
            />
          </div>
          <div className="p-2 bg-slate-950 rounded-md border border-slate-800">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
              Hasil SNI:
            </p>
            <code className="text-[11px] text-cyan-300 font-mono break-all">{effectiveSni}</code>
          </div>
        </div>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 mt-3">
          Protocol
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PROTOCOLS.map((protocol) => (
            <button
              key={protocol.id}
              onClick={() => onGenerate(protocol.id)}
              disabled={busy}
              className={`relative h-9 rounded-lg bg-gradient-to-br ${protocol.color} opacity-80 hover:opacity-100 transition-all hover:scale-105 text-[10px] font-bold text-white shadow-sm flex items-center justify-center gap-1`}
            >
              {protocol.name}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-slate-600 mt-2 text-center">
          Tap protokol → copy TLS 443 ke clipboard
        </p>
      </PopoverContent>
    </Popover>
  );
};

export default WildcardGeneratePopover;