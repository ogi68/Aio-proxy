"use client";

import React, { useState, useEffect } from 'react';
import { Copy, Building2, Check, RefreshCw, Zap, Server, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import type { ProxyData, ProxyStatus } from '@/types/proxy';
import { getRandomDomain, fetchDomains } from '@/utils/domains';

interface ProxyCardProps {
  proxy: ProxyData;
  status?: ProxyStatus;
  selection?: any;
  copiedStates?: any;
  proxyDomain?: string;
  onProtocolClick: (proxyKey: string, protocolId: string) => void;
  onTlsOptionClick: (proxyKey: string, protocolId: string, useTls: boolean) => void;
  onCheckStatus: (proxy: ProxyData) => void;
  onShuffleDomain?: (proxyKey: string) => void;
}

const PROTOCOLS = [
  { id: 'vmess', name: 'VMess', color: 'from-purple-500 to-pink-500' },
  { id: 'vless', name: 'VLess', color: 'from-blue-500 to-cyan-500' },
  { id: 'trojan', name: 'Trojan', color: 'from-red-500 to-orange-500' },
  { id: 'ss', name: 'SS', color: 'from-emerald-500 to-teal-500' },
];

const COUNTRY_NAMES: Record<string, string> = {
  ID: 'Indonesia', SG: 'Singapore', US: 'United States', JP: 'Japan',
  KR: 'South Korea', DE: 'Germany', FR: 'France', CA: 'Canada',
  AU: 'Australia', NL: 'Netherlands', MY: 'Malaysia', TH: 'Thailand',
  VN: 'Vietnam', PH: 'Philippines', IN: 'India', CN: 'China',
  RU: 'Russia', BR: 'Brazil', MX: 'Mexico', GB: 'United Kingdom',
  HK: 'Hong Kong', TW: 'Taiwan', IT: 'Italy', ES: 'Spain',
  TR: 'Turkey', AE: 'UAE', SA: 'Saudi Arabia', EG: 'Egypt',
  AR: 'Argentina', CL: 'Chile', ZA: 'South Africa', IL: 'Israel',
  SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland',
  PL: 'Poland', CZ: 'Czech Republic', HU: 'Hungary', RO: 'Romania',
  AT: 'Austria', BE: 'Belgium', CH: 'Switzerland', PT: 'Portugal',
  IE: 'Ireland', GR: 'Greece', NZ: 'New Zealand', UA: 'Ukraine',
};

const ProxyCard: React.FC<ProxyCardProps> = ({
  proxy,
  status,
  selection,
  copiedStates,
  proxyDomain,
  onProtocolClick,
  onTlsOptionClick,
  onCheckStatus,
  onShuffleDomain,
}) => {
  const proxyKey = `${proxy.proxyIP}-${proxy.proxyPort}`;
  const [shuffling, setShuffling] = useState(false);

  // Trigger domain fetch on first render
  useEffect(() => {
    fetchDomains().catch(() => {});
  }, []);

  const handleShuffle = () => {
    if (!onShuffleDomain) return;
    setShuffling(true);
    onShuffleDomain(proxyKey);
    setTimeout(() => setShuffling(false), 300);
  };

  const getStatusInfo = () => {
    if (!status || status.status === 'checking') {
      return { label: 'Checking', color: 'text-amber-400', dot: 'bg-amber-400 animate-pulse' };
    }
    if (status.status === 'active') {
      return { label: 'Active', color: 'text-emerald-400', dot: 'bg-emerald-400' };
    }
    if (status.status === 'inactive') {
      return { label: 'Inactive', color: 'text-rose-400', dot: 'bg-rose-400' };
    }
    return { label: 'Error', color: 'text-rose-400', dot: 'bg-rose-400' };
  };

  const statusInfo = getStatusInfo();
  const isShowingTlsOptions = selection?.showOptions && selection?.selectedProtocol;
  const isChecking = status?.status === 'checking';
  const countryName = COUNTRY_NAMES[proxy.country.toUpperCase()] || proxy.country;
  const flagEmoji = getFlagEmoji(proxy.country);

  return (
    <div className="group relative bg-slate-900/40 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-0.5">
      {/* Status indicator */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full ${statusInfo.dot}`}></div>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${statusInfo.color}`}>
          {statusInfo.label}
        </span>
      </div>

      {/* Header */}
      <div className="mb-4 pr-20">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl leading-none" title={countryName}>{flagEmoji}</span>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {proxy.country}
          </span>
          <span className="text-[10px] text-slate-600 truncate">· {countryName}</span>
        </div>
        <div className="font-mono text-sm text-slate-200 break-all leading-tight">
          {proxy.proxyIP}
          <span className="text-slate-600">:</span>
          <span className="text-indigo-400">{proxy.proxyPort}</span>
        </div>
      </div>

      {/* Info grid */}
      <div className="space-y-2 mb-4 pb-4 border-b border-slate-800/60">
        <div className="flex items-center gap-2 text-xs">
          <Building2 className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
          <span className="text-slate-400 truncate" title={proxy.org}>{proxy.org}</span>
        </div>
        {status?.latency && (
          <div className="flex items-center gap-2 text-xs">
            <Zap className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
            <span className="text-slate-400">{status.latency}</span>
          </div>
        )}
        {proxyDomain && (
          <div className="flex items-center gap-2 text-xs">
            <Server className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
            <span className="text-slate-400 truncate font-mono text-[10px]">{proxyDomain}</span>
            {onShuffleDomain && (
              <button
                onClick={handleShuffle}
                className="text-slate-600 hover:text-indigo-400 transition-colors"
                title="Pick a different domain"
              >
                <RefreshCw className={`h-3 w-3 ${shuffling ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* TLS Options (when protocol selected) */}
      {isShowingTlsOptions ? (
        <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Choose port
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onTlsOptionClick(proxyKey, selection.selectedProtocol, true)}
              className="bg-slate-950 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 h-9 text-xs"
            >
              {copiedStates?.[`${proxyKey}-${selection.selectedProtocol}-tls`] ? (
                <span className="flex items-center"><Check className="h-3.5 w-3.5 mr-1" /> Copied</span>
              ) : 'TLS (443)'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onTlsOptionClick(proxyKey, selection.selectedProtocol, false)}
              className="bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800 h-9 text-xs"
            >
              {copiedStates?.[`${proxyKey}-${selection.selectedProtocol}-ntls`] ? (
                <span className="flex items-center"><Check className="h-3.5 w-3.5 mr-1" /> Copied</span>
              ) : 'Non-TLS (80)'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Protocol buttons */}
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Generate config
          </div>
          <div className="grid grid-cols-4 gap-1.5 mb-3">
            {PROTOCOLS.map(protocol => (
              <button
                key={protocol.id}
                onClick={() => onProtocolClick(proxyKey, protocol.id)}
                className={`relative h-9 rounded-lg bg-gradient-to-br ${protocol.color} opacity-80 hover:opacity-100 transition-all hover:scale-105 text-[10px] font-bold text-white shadow-sm`}
              >
                {protocol.name}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Re-check button (subtle, on hover) */}
      <button
        onClick={() => onCheckStatus(proxy)}
        disabled={isChecking}
        className="absolute bottom-3 right-3 p-1.5 rounded-md text-slate-600 hover:text-slate-300 hover:bg-slate-800/50 opacity-0 group-hover:opacity-100 disabled:opacity-50 transition-all"
        title="Re-check status"
      >
        {isChecking ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
};

function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  try {
    return String.fromCodePoint(...codePoints);
  } catch {
    return '🌍';
  }
}

export default ProxyCard;