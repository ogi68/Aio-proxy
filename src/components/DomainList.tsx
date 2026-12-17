"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Globe,
  RefreshCw,
  Loader2,
  Server,
  Sparkles,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { showSuccess, showError } from '@/utils/toast';
import {
  subscribeToDomains,
  getDomains,
  type DomainSet,
} from '@/utils/domains';
import { useDomainStats } from '@/hooks/use-domain-stats';
import { useProxyList } from '@/hooks/use-proxy-list';
import { useWildcardDomains } from '@/hooks/use-wildcard-domains';

import DomainStatsBar from './domain/DomainStatsBar';
import DomainFilterBar, { type SortMode } from './domain/DomainFilterBar';
import DomainRow from './domain/DomainRow';
import WildcardListPanel from './domain/WildcardListPanel';
import { useQuickGenerate } from './domain/use-generate';
import { type ProtocolId, STATUS_META } from './domain/status-meta';
import type { ProbeStatus } from '@/utils/domains';

interface DecoratedDomain {
  host: string;
  status: ProbeStatus;
  supportsWildcard: boolean;
}

const EMPTY_COUNTS: Record<ProbeStatus, number> = {
  active: 0,
  limited: 0,
  blocked: 0,
  redirect: 0,
  timeout: 0,
  error: 0,
  inactive: 0,
  unknown: 0,
};

function classify(set: DomainSet, host: string): ProbeStatus {
  return set.hostStatus[host] ?? 'unknown';
}

type Tab = 'domains' | 'wildcard';

/**
 * Main Domain Directory page.
 *
 * Hosts two tabs:
 *  - "Domains" — the original filterable list with status badges,
 *    re-probe, and Quick Generate / Wildcard Generate popovers per
 *    row. (Deliberately narrow: see ./domain/* for sub-modules.)
 *  - "List Wildcard" — standalone panel for browsing the raw
 *    listwildcard.json host list with copy-to-clipboard.
 *
 * Responsibilities (deliberately narrow):
 *  - Tab state + which tab is active.
 *  - For the "Domains" tab: domain subscription, filter / search /
 *    sort, single-popover invariant, hook wiring.
 *  - For the "Wildcard" tab: just renders <WildcardListPanel />.
 *  - Header, footer, action buttons (refresh proxies / re-probe).
 */
const DomainList: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('domains');

  // ── "Domains" tab state ───────────────────────────────────────
  const [domains, setDomains] = useState<DomainSet | null>(() => {
    try {
      return getDomains();
    } catch {
      return null;
    }
  });
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('status');
  const stats = useDomainStats();
  const wildcard = useWildcardDomains();

  const [activeFilters, setActiveFilters] = useState<Set<ProbeStatus>>(new Set());

  const {
    proxies: proxyList,
    loading: loadingProxies,
    error: proxyListError,
    isRetrying: proxyListRetrying,
    refresh: refreshProxyList,
  } = useProxyList();

  // Wildcard toggle state lives at the page level (not per-popover)
  // so it survives popover close/reopen within the same session.
  const [genUseWildcard, setGenUseWildcard] = useState(false);
  const [genPrefix, setGenPrefix] = useState('support');
  const [wildcardPrefix, setWildcardPrefix] = useState('support');

  // Track which row's popover is open. Single-popover invariant: only
  // one of these is non-null at a time.
  const [openRow, setOpenRow] = useState<{ host: string; kind: 'gen' | 'wc' } | null>(null);

  // Re-probe in-flight host (per-row spinner).
  const [reprobingHost, setReprobingHost] = useState<string | null>(null);

  // Pick a random proxy from the shared cache. Memoized so the
  // popovers don't trigger use-generate re-creation on every render.
  const proxyListRef = useRef(proxyList);
  proxyListRef.current = proxyList;

  const pickRandomProxy = useCallback(() => {
    const list = proxyListRef.current;
    if (!list || list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
  }, []);

  const { busy: genBusy, generate, generateWildcard } = useQuickGenerate({
    pickRandomProxy,
    useWildcard: genUseWildcard,
    prefix: genPrefix,
  });

  // ── Domain-set subscription ─────────────────────────────────────
  useEffect(() => {
    const unsub = subscribeToDomains((set) => setDomains(set));
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    if (proxyListError) showError('Gagal memuat daftar proxy untuk Quick Generate.');
  }, [proxyListError]);

  // ── Decorated list: domain + status + wildcard flag ─────────────
  const wildcardEnabledSet = useMemo(
    () => new Set(wildcard.enabled.map((h) => h.toLowerCase())),
    [wildcard.enabled]
  );

  const decorated = useMemo<DecoratedDomain[]>(() => {
    if (!domains) return [];
    const seen = new Set<string>();
    const list: DecoratedDomain[] = [];
    for (const host of domains.others) {
      if (!host || seen.has(host)) continue;
      seen.add(host);
      list.push({
        host,
        status: classify(domains, host),
        supportsWildcard: wildcardEnabledSet.has(host.toLowerCase()),
      });
    }
    return list;
  }, [domains, wildcardEnabledSet]);

  // ── Counts per status (for stats bar + filter chips) ───────────
  const counts = useMemo(() => {
    const c: Record<ProbeStatus, number> = { ...EMPTY_COUNTS };
    for (const d of decorated) c[d.status]++;
    return c;
  }, [decorated]);

  // ── Filter (chips + search) ─────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let arr = decorated;
    if (activeFilters.size > 0) {
      arr = arr.filter((d) => activeFilters.has(d.status));
    }
    if (q) {
      arr = arr.filter((d) => d.host.toLowerCase().includes(q));
    }
    return arr;
  }, [decorated, search, activeFilters]);

  // ── Sort ────────────────────────────────────────────────────────
  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (sortMode === 'shuffle') {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    if (sortMode === 'name') {
      arr.sort((a, b) => a.host.localeCompare(b.host));
      return arr;
    }
    arr.sort((a, b) => {
      const sa = STATUS_META[a.status].order;
      const sb = STATUS_META[b.status].order;
      if (sa !== sb) return sa - sb;
      return a.host.localeCompare(b.host);
    });
    return arr;
  }, [filtered, sortMode]);

  // ── Handlers ────────────────────────────────────────────────────
  const handleShuffle = useCallback((host: string) => {
    showSuccess(`Picked: ${host}`);
    navigator.clipboard.writeText(host).catch(() => {});
  }, []);

  const handleReprobe = useCallback(async (host: string) => {
    setReprobingHost(host);
    try {
      const { probeHost } = await import('@/utils/domains');
      const status = await probeHost(host);
      const label = STATUS_META[status].label;
      showSuccess(`${host} → ${label}`);
    } catch {
      showError('Gagal re-probe host.');
    } finally {
      setReprobingHost(null);
    }
  }, []);

  const toggleFilter = useCallback((status: ProbeStatus) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => setActiveFilters(new Set()), []);

  const setOpenGen = useCallback((host: string, open: boolean) => {
    setOpenRow(open ? { host, kind: 'gen' } : null);
    if (open) setGenPrefix('support');
  }, []);

  const setOpenWc = useCallback((host: string, open: boolean) => {
    setOpenRow(open ? { host, kind: 'wc' } : null);
  }, []);

  const handleGenerateProtocol = useCallback(
    async (host: string, protocol: ProtocolId, useTls: boolean) => {
      const target = decorated.find((d) => d.host === host);
      if (!target) return;
      await generate(host, target.status, protocol, useTls);
      setOpenRow(null);
    },
    [decorated, generate]
  );

  const handleGenerateWildcardProtocol = useCallback(
    async (host: string, protocol: ProtocolId) => {
      await generateWildcard(host, protocol, wildcardPrefix);
      setOpenRow(null);
    },
    [generateWildcard, wildcardPrefix]
  );

  // ── Render ──────────────────────────────────────────────────────
  const totalDomains = decorated.length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      <div className="max-w-7xl mx-auto p-3 sm:p-4 w-full flex flex-col flex-1 min-h-0">
        {/* ── Header: back + title + tabs + actions ──────────── */}
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-900 flex-shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2 truncate">
              <Globe className="h-5 w-5 text-indigo-400 flex-shrink-0" />
              <span className="truncate">Domain Directory</span>
            </h1>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => stats.refresh()}
              disabled={stats.isRefreshing}
              className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white h-8 px-2.5 text-xs"
              title="Re-probe semua domain"
            >
              {stats.isRefreshing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline ml-1.5">Re-probe</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshProxyList()}
              disabled={loadingProxies}
              className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white h-8 px-2.5 text-xs"
              title={proxyListRetrying ? 'Retrying with backoff…' : 'Re-fetch proxy list'}
            >
              {loadingProxies ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Server className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline ml-1.5">Proxies</span>
            </Button>
          </div>
        </div>

        {/* ── Tabs ───────────────────────────────────────────── */}
        <div className="mb-3 flex items-center gap-1 p-1 bg-slate-900/50 border border-slate-800 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('domains')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'domains'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Domains
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                activeTab === 'domains'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {totalDomains}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('wildcard')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'wildcard'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            List Wildcard
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                activeTab === 'wildcard'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {wildcard.all.length}
            </span>
          </button>
        </div>

        {/* ── Tab content ────────────────────────────────────── */}
        {activeTab === 'domains' ? (
          <>
            {/* ── Stats pills bar ──────────────────────────── */}
            <DomainStatsBar counts={counts} wildcardAllCount={wildcard.all.length} />

            {/* ── Sticky filter bar ────────────────────────── */}
            <DomainFilterBar
              search={search}
              onSearchChange={setSearch}
              sortMode={sortMode}
              onSortChange={setSortMode}
              counts={counts}
              activeFilters={activeFilters}
              onToggleFilter={toggleFilter}
              onClearFilters={clearFilters}
              filteredCount={filtered.length}
              totalCount={totalDomains}
              showChips={totalDomains > 0}
            />

            {/* ── Domain list ──────────────────────────────── */}
            <div className="flex-1 min-h-0 bg-slate-900/40 border border-slate-800 rounded-xl backdrop-blur-sm overflow-hidden flex flex-col">
              {sorted.length === 0 ? (
                <div className="p-8 text-center">
                  <Search className="h-10 w-10 text-slate-800 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">
                    {totalDomains === 0
                      ? 'Domain list belum dimuat. Coba refresh halaman.'
                      : 'Tidak ada domain yang cocok dengan filter.'}
                  </p>
                </div>
              ) : (
                <ScrollArea className="flex-1 min-h-0">
                  <ul className="divide-y divide-slate-800/60">
                    {sorted.map((d) => (
                      <DomainRow
                        key={d.host}
                        host={d.host}
                        status={d.status}
                        showWildcardBadge={d.supportsWildcard}
                        inWildcardList={wildcard.supportsWildcard(d.host)}
                        isReprobing={reprobingHost === d.host}
                        loadingProxies={loadingProxies}
                        proxyListRetrying={proxyListRetrying}
                        hasProxies={proxyList.length > 0}
                        generatingOpen={openRow?.host === d.host && openRow.kind === 'gen'}
                        wildcardOpen={openRow?.host === d.host && openRow.kind === 'wc'}
                        useWildcard={genUseWildcard}
                        prefix={genPrefix}
                        onReprobe={() => handleReprobe(d.host)}
                        onShuffle={() => handleShuffle(d.host)}
                        onRefreshProxies={() => refreshProxyList()}
                        onOpenGeneratingChange={(open) => setOpenGen(d.host, open)}
                        onOpenWildcardChange={(open) => setOpenWc(d.host, open)}
                        onUseWildcardChange={setGenUseWildcard}
                        onPrefixChange={setGenPrefix}
                        onGenerateProtocol={(protocol, useTls) =>
                          handleGenerateProtocol(d.host, protocol, useTls)
                        }
                        onGenerateWildcardProtocol={(protocol) =>
                          handleGenerateWildcardProtocol(d.host, protocol)
                        }
                        busy={genBusy}
                      />
                    ))}
                  </ul>
                </ScrollArea>
              )}
            </div>

            {/* ── Footer (Domains) ─────────────────────────── */}
            <div className="mt-2 pt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <RefreshCw className="h-3 w-3" />
                <span>Cache 5m · localStorage</span>
              </div>
              <span className="text-slate-600">{totalDomains} domain</span>
            </div>
          </>
        ) : (
          <WildcardListPanel />
        )}
      </div>
    </div>
  );
};

export default DomainList;