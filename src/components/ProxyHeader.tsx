"use client";

import React from 'react';
import { Server, MessageCircle, Loader2, RefreshCw, CheckCircle2, AlertTriangle, XCircle, Globe } from 'lucide-react';
import { useDomainStats } from '@/hooks/use-domain-stats';
import { useDomainHistory } from '@/hooks/use-domain-history';
import MiniSparkline from './MiniSparkline';

interface ProxyHeaderProps {
  totalProxies: number;
  currentPage: number;
  totalPages: number;
}

interface StatPillProps {
  icon: React.ReactNode;
  count: number;
  label: string;
  tone: string;
  dot: string;
}

const StatPill: React.FC<StatPillProps> = ({ icon, count, label, tone, dot }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold tracking-wide ${tone}`}
    title={`${count} ${label}`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    {count} {label}
  </span>
);

const ProxyHeader: React.FC<ProxyHeaderProps> = ({ totalProxies, currentPage, totalPages }) => {
  const domains = useDomainStats();
  const history = useDomainHistory();

  const lastCheckedLabel = domains.lastChecked
    ? `Terakhir dicek ${new Date(domains.lastChecked).toLocaleTimeString()}`
    : 'Belum pernah dicek';

  return (
    <div className="bg-slate-900/50 border-b border-slate-800 p-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 items-center gap-6">
        <div className="flex items-center justify-center md:justify-start gap-4">
          <a
            href="https://t.me/UnifiedRobot"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-all text-sm font-medium"
          >
            <MessageCircle className="h-4 w-4" /> Telegram
          </a>
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-bold flex items-center gap-3 justify-center">
            <Server className="h-8 w-8 text-indigo-500" /> Daftar Proxy
          </h1>
          <p className="text-slate-400 text-sm mt-1">Total: {totalProxies} Proxy Ditemukan</p>

          <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap" title={lastCheckedLabel}>
            {!domains.isReady || domains.total === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-500">
                <Loader2 className="h-3 w-3 animate-spin" />
                Memeriksa domain…
              </span>
            ) : (
              <>
                <StatPill
                  icon={<CheckCircle2 className="h-3 w-3" />}
                  count={domains.active}
                  label="domain aktif"
                  tone="bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                  dot={domains.active > 0 ? 'bg-emerald-500' : 'bg-emerald-500/40'}
                />
                {domains.limited > 0 && (
                  <StatPill
                    icon={<AlertTriangle className="h-3 w-3" />}
                    count={domains.limited}
                    label="limited"
                    tone="bg-amber-500/10 border-amber-500/25 text-amber-400"
                    dot="bg-amber-500"
                  />
                )}
                {domains.bad > 0 && (
                  <StatPill
                    icon={<XCircle className="h-3 w-3" />}
                    count={domains.bad}
                    label="dead"
                    tone="bg-rose-500/10 border-rose-500/25 text-rose-400"
                    dot="bg-rose-500"
                  />
                )}
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-600">
                  <Globe className="h-3 w-3" />
                  dari {domains.total}
                </span>
                <button
                  type="button"
                  onClick={() => domains.refresh()}
                  disabled={domains.isRefreshing}
                  className="inline-flex items-center justify-center h-5 w-5 rounded-md text-slate-500 hover:text-indigo-400 hover:bg-slate-800/60 disabled:opacity-50 transition-colors"
                  title="Re-probe semua domain sekarang"
                  aria-label="Refresh domain status"
                >
                  <RefreshCw className={`h-3 w-3 ${domains.isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </>
            )}
          </div>

          {/* Mini sparkline (#12) — only shown when we have at least 2
              data points, otherwise the "..." placeholder takes its
              place. Sits below the pills so it doesn't crowd the
              always-visible row. */}
          {domains.isReady && history.length >= 2 && (
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[9px] text-slate-500">
              <span>Trend ({(history.length * 5).toString()}m):</span>
              <MiniSparkline data={history} />
              <span className="text-slate-600">
                {history[history.length - 1]?.active ?? 0}/{history[history.length - 1]?.total ?? 0}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center md:justify-end gap-2">
          <span className="text-sm text-slate-400 bg-slate-950/50 border border-slate-800 px-3 py-1.5 rounded-lg">
            Halaman: <span className="font-bold text-indigo-400">{currentPage + 1}</span> / {totalPages || 1}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProxyHeader;