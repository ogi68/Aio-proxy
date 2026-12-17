"use client";

import React from 'react';
import { Loader2 } from 'lucide-react';
import { ProxyInfo } from '../types/proxy';

interface StatsPanelProps {
  proxyCount: number;
  proxies: ProxyInfo[];
  isProcessing?: boolean;
}

const TYPE_META: Record<string, { color: string; dot: string }> = {
  vmess: { color: 'bg-purple-500/10 border-purple-500/25 text-purple-400', dot: 'bg-purple-500' },
  vless: { color: 'bg-blue-500/10 border-blue-500/25 text-blue-400', dot: 'bg-blue-500' },
  trojan: { color: 'bg-rose-500/10 border-rose-500/25 text-rose-400', dot: 'bg-rose-500' },
  shadowsocks: { color: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400', dot: 'bg-emerald-500' },
};

const StatsPanel = ({ proxyCount, proxies, isProcessing = false }: StatsPanelProps) => {
  const types = proxies.reduce((acc, p) => {
    acc[p.type] = (acc[p.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (isProcessing) {
    return (
      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Memproses...</span>
      </div>
    );
  }

  if (proxyCount === 0) {
    return (
      <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
        <span>Belum ada link proxy</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border bg-indigo-500/10 border-indigo-500/25 text-indigo-400 font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
        Total: {proxyCount}
      </span>
      {Object.entries(types).map(([type, count]) => {
        const meta = TYPE_META[type] || { color: 'bg-slate-500/10 border-slate-500/25 text-slate-400', dot: 'bg-slate-500' };
        return (
          <span
            key={type}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-semibold ${meta.color}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            {type}: {count}
          </span>
        );
      })}
    </div>
  );
};

export default StatsPanel;