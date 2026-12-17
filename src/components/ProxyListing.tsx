"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Loader2, Server, EyeOff } from 'lucide-react';
import { Button } from "@/components/ui/button";

import ProxyHeader from './ProxyHeader';
import ProxyFilter, { type SortKey } from './ProxyFilter';
import ProxyCard from './ProxyCard';
import ProxyPagination from './ProxyPagination';
import { fetchDomains, getRandomDomain } from '@/utils/domains';
import { useProxyList } from '@/hooks/use-proxy-list';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useKeyboardShortcut } from '@/hooks/use-keyboard-shortcuts';
import type { FilterPreset } from '@/hooks/use-filter-presets';
import type { ProxyData, ProxyStatusMap, ProxyStatus } from '@/types/proxy';
import { PROXY_UUID } from '@/constants/config';

const ProxyListing: React.FC = () => {
  const { page: pageParam } = useParams<{ page: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [proxyStatus, setProxyStatus] = useState<ProxyStatusMap>({});
  const [protocolSelections, setProtocolSelections] = useState<any>({});
  const [copiedStates, setCopiedStates] = useState<any>({});

  const [proxyDomains, setProxyDomains] = useState<Record<string, string>>({});

  const [sortKey, setSortKey] = useState<SortKey>(
    (searchParams.get('sort') as SortKey) || 'status'
  );

  const page = Math.max(0, (parseInt(pageParam || '1') || 1) - 1);
  const PROXY_PER_PAGE = 12;

  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [selectedCountries, setSelectedCountries] = useState<string[]>(
    searchParams.get('countries')?.split(',').filter(Boolean) || []
  );
  const [ipRange, setIpRange] = useState(searchParams.get('ipRange') || '');
  const [hideInactive, setHideInactive] = useState(
    searchParams.get('hideInactive') !== 'false'
  );

  const debouncedSearch = useDebouncedValue(searchText, 250);

  // Shared hook (#2) — same in-memory cache as DomainList.
  const {
    proxies,
    loading,
    refresh: fetchProxies,
    lastFetchedAt: lastUpdated,
  } = useProxyList();

  useEffect(() => {
    fetchDomains().catch(() => {});
  }, []);

  // Pre-assign a domain per proxy whenever the proxy list changes.
  useEffect(() => {
    if (proxies.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        await fetchDomains();
        if (cancelled) return;
        setProxyDomains((prev) => {
          const next = { ...prev };
          for (const p of proxies) {
            const key = `${p.proxyIP}-${p.proxyPort}`;
            if (!next[key]) next[key] = getRandomDomain();
          }
          return next;
        });
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [proxies]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (selectedCountries.length > 0) params.set('countries', selectedCountries.join(','));
    if (ipRange) params.set('ipRange', ipRange);
    if (!hideInactive) params.set('hideInactive', 'false');
    if (sortKey !== 'status') params.set('sort', sortKey);
    setSearchParams(params, { replace: true });
  }, [debouncedSearch, selectedCountries, ipRange, hideInactive, sortKey]);

  const uniqueCountries = useMemo(() => {
    return [...new Set(proxies.map((p) => p.country.toUpperCase()))].sort();
  }, [proxies]);

  const popularCountries = useMemo(() => {
    const counts: Record<string, number> = {};
    proxies.forEach((p) => {
      const c = p.country.toUpperCase();
      counts[c] = (counts[c] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([c]) => c);
  }, [proxies]);

  const filteredProxies = useMemo(() => {
    return proxies.filter((proxy) => {
      const matchesText =
        !debouncedSearch ||
        [proxy.proxyIP, proxy.proxyPort, proxy.country, proxy.org].some((field) =>
          field.toLowerCase().includes(debouncedSearch.toLowerCase())
        );
      const matchesCountry =
        selectedCountries.length === 0 || selectedCountries.includes(proxy.country.toUpperCase());
      let matchesIP = true;
      if (ipRange) {
        const pattern = ipRange.replace(/\./g, '\\.').replace(/\*/g, '.*');
        const regex = new RegExp(`^${pattern}$`);
        matchesIP = regex.test(proxy.proxyIP);
      }
      return matchesText && matchesCountry && matchesIP;
    });
  }, [proxies, debouncedSearch, selectedCountries, ipRange]);

  const sortedProxies = useMemo(() => {
    const arr = [...filteredProxies];
    const statusScore = (p: ProxyData) => {
      const s = proxyStatus[`${p.proxyIP}-${p.proxyPort}`]?.status;
      if (s === 'active') return 0;
      if (!s || s === 'checking') return 1;
      if (s === 'inactive') return 2;
      return 3;
    };
    const parseLatency = (p: ProxyData) => {
      const lat = proxyStatus[`${p.proxyIP}-${p.proxyPort}`]?.latency;
      if (!lat) return Number.MAX_SAFE_INTEGER;
      const n = parseInt(lat);
      return isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
    };

    switch (sortKey) {
      case 'latency':
        arr.sort((a, b) => parseLatency(a) - parseLatency(b));
        break;
      case 'country':
        arr.sort((a, b) => a.country.localeCompare(b.country));
        break;
      case 'status':
        arr.sort((a, b) => statusScore(a) - statusScore(b));
        break;
      case 'ip':
      default:
        arr.sort((a, b) => {
          const aN = a.proxyIP.split('.').map(Number);
          const bN = b.proxyIP.split('.').map(Number);
          for (let i = 0; i < 4; i++) {
            if ((aN[i] || 0) !== (bN[i] || 0)) return (aN[i] || 0) - (bN[i] || 0);
          }
          return 0;
        });
    }
    return arr;
  }, [filteredProxies, sortKey, proxyStatus]);

  const totalPages = Math.ceil(sortedProxies.length / PROXY_PER_PAGE);
  const startIndex = page * PROXY_PER_PAGE;
  const currentPageProxies = sortedProxies.slice(startIndex, startIndex + PROXY_PER_PAGE);

  const displayedProxies = useMemo(() => {
    if (!hideInactive) return currentPageProxies;
    return currentPageProxies.filter((proxy) => {
      const key = `${proxy.proxyIP}-${proxy.proxyPort}`;
      const status = proxyStatus[key]?.status;
      return !status || status === 'checking' || status === 'active';
    });
  }, [currentPageProxies, hideInactive, proxyStatus]);

  const hiddenOnPageCount = useMemo(() => {
    if (!hideInactive) return 0;
    return currentPageProxies.length - displayedProxies.length;
  }, [currentPageProxies, displayedProxies, hideInactive]);

  const toggleCountry = (country: string) => {
    setSelectedCountries((prev) =>
      prev.includes(country) ? prev.filter((c) => c !== country) : [...prev, country]
    );
  };

  const handleProtocolClick = (proxyKey: string, protocolId: string) => {
    setProtocolSelections((prev: any) => ({
      ...prev,
      [proxyKey]: { selectedProtocol: protocolId, showOptions: true },
    }));
  };

  const handleTlsOptionClick = async (proxyKey: string, protocolId: string, useTls: boolean) => {
    const proxy = sortedProxies.find((p) => `${p.proxyIP}-${p.proxyPort}` === proxyKey);
    if (!proxy) return;
    const port = useTls ? 443 : 80;
    const url = generateProxyUrl(proxy, protocolId, port);
    const buttonKey = `${proxyKey}-${protocolId}-${useTls ? 'tls' : 'ntls'}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedStates((prev: any) => ({ ...prev, [buttonKey]: true }));
      setTimeout(() => {
        setProtocolSelections((prev: any) => ({
          ...prev,
          [proxyKey]: { selectedProtocol: null, showOptions: false },
        }));
      }, 1500);
      setTimeout(() => setCopiedStates((prev: any) => ({ ...prev, [buttonKey]: false })), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const generateProxyUrl = (proxy: ProxyData, protocol: string, port: number): string => {
    const proxyKey = `${proxy.proxyIP}-${proxy.proxyPort}`;
    const hostName = proxyDomains[proxyKey] || getRandomDomain();
    const proxyPath = `/${proxy.proxyIP}-${proxy.proxyPort}`;
    if (protocol === 'vmess') {
      const vmessConfig = {
        v: "2", ps: `${proxy.country} ${proxy.org}`, add: hostName, port: port.toString(),
        id: PROXY_UUID, aid: "0", scy: "zero", net: "ws", type: "none", host: hostName,
        path: proxyPath,
        tls: port === 443 ? "tls" : "", sni: port === 443 ? hostName : ""
      };
      return `vmess://${btoa(JSON.stringify(vmessConfig))}`;
    } else {
      const uri = new URL(`${protocol}://${hostName}`);
      uri.port = port.toString();
      uri.username = protocol === 'ss' ? btoa(`none:${PROXY_UUID}`) : PROXY_UUID;
      uri.searchParams.set('encryption', 'none');
      uri.searchParams.set('type', 'ws');
      uri.searchParams.set('host', hostName);
      uri.searchParams.set('path', proxyPath);
      uri.searchParams.set('security', port === 443 ? 'tls' : 'none');
      if (!(port === 80 && protocol === 'vless')) uri.searchParams.set('sni', hostName);
      uri.hash = `${proxy.country} ${proxy.org}`;
      return uri.toString();
    }
  };

  const handleShuffleDomain = (proxyKey: string) => {
    setProxyDomains((prev) => ({ ...prev, [proxyKey]: getRandomDomain() }));
  };

  const checkProxyStatus = async (proxy: ProxyData) => {
    const key = `${proxy.proxyIP}-${proxy.proxyPort}`;
    setProxyStatus((prev) => ({ ...prev, [key]: { status: 'checking' } }));
    try {
      const response = await fetch(`https://ipcheck.void.biz.id/result?ip=${proxy.proxyIP}&port=${proxy.proxyPort}`);
      const data = await response.json();
      setProxyStatus((prev) => ({
        ...prev,
        [key]: { status: data.proxy_ip === 'Aktif' ? 'active' : 'inactive', latency: data.latency },
      }));
    } catch (err) {
      setProxyStatus((prev) => ({ ...prev, [key]: { status: 'error' } }));
    }
  };

  useEffect(() => {
    if (currentPageProxies.length > 0) {
      currentPageProxies.forEach((proxy) => {
        const key = `${proxy.proxyIP}-${proxy.proxyPort}`;
        if (!proxyStatus[key] || proxyStatus[key].status === 'error') {
          checkProxyStatus(proxy);
        }
      });
    }
  }, [currentPageProxies]);

  useKeyboardShortcut('s', () => {
    document.getElementById('proxy-search-input')?.focus();
  });
  useKeyboardShortcut('h', () => {
    setHideInactive((v) => !v);
  });
  useKeyboardShortcut('r', () => {
    fetchProxies();
  });

  const handleResetAll = () => {
    setSearchText('');
    setSelectedCountries([]);
    setIpRange('');
  };

  const handleLoadPreset = (preset: FilterPreset) => {
    setSearchText(preset.searchText);
    setSelectedCountries(preset.selectedCountries);
    setIpRange(preset.ipRange);
    setHideInactive(preset.hideInactive);
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="flex items-center gap-3 text-indigo-400">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="text-xl font-medium">Loading proxy data...</span>
      </div>
    </div>
  );

  const allFilteredEmpty = sortedProxies.length === 0;
  const pageHiddenEmpty = !allFilteredEmpty && displayedProxies.length === 0 && hideInactive;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <ProxyHeader
        totalProxies={sortedProxies.length}
        currentPage={page}
        totalPages={totalPages}
        proxies={proxies}
        proxyStatus={proxyStatus}
        lastUpdated={lastUpdated}
        onRefresh={fetchProxies}
        popularCountries={popularCountries}
        selectedCountries={selectedCountries}
        onToggleCountry={toggleCountry}
      />

      <div className="max-w-7xl mx-auto p-6">
        <ProxyFilter
          searchText={searchText}
          setSearchText={setSearchText}
          selectedCountries={selectedCountries}
          toggleCountry={toggleCountry}
          clearCountries={() => setSelectedCountries([])}
          uniqueCountries={uniqueCountries}
          ipRange={ipRange}
          setIpRange={setIpRange}
          hideInactive={hideInactive}
          setHideInactive={setHideInactive}
          onResetAll={handleResetAll}
          sortKey={sortKey}
          setSortKey={setSortKey}
          onLoadPreset={handleLoadPreset}
        />

        {hideInactive && hiddenOnPageCount > 0 && displayedProxies.length > 0 && (
          <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/5 border border-rose-500/20 text-rose-300 text-sm">
            <EyeOff className="h-4 w-4" />
            <span>
              {hiddenOnPageCount} more hidden on this page.{' '}
              <span className="text-slate-500 ml-1">(press 'h' to show all)</span>
            </span>
          </div>
        )}

        {hideInactive && pageHiddenEmpty && (
          <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/5 border border-rose-500/20 text-rose-300 text-sm">
            <EyeOff className="h-4 w-4" />
            <span>Hide-dead filter is active — all proxies on this page are dead.</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayedProxies.map((proxy) => {
            const proxyKey = `${proxy.proxyIP}-${proxy.proxyPort}`;
            return (
              <ProxyCard
                key={proxyKey}
                proxy={proxy}
                status={proxyStatus[proxyKey]}
                selection={protocolSelections[proxyKey]}
                copiedStates={copiedStates}
                proxyDomain={proxyDomains[proxyKey]}
                onProtocolClick={handleProtocolClick}
                onTlsOptionClick={handleTlsOptionClick}
                onCheckStatus={checkProxyStatus}
                onShuffleDomain={handleShuffleDomain}
              />
            );
          })}
        </div>

        {allFilteredEmpty && !loading && (
          <div className="text-center py-20 bg-slate-900/20 rounded-3xl border border-dashed border-slate-800">
            <Server className="h-16 w-16 text-slate-800 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No proxies match your filters.</p>
            <Button variant="link" className="text-indigo-400" onClick={handleResetAll}>
              Clear filters
            </Button>
          </div>
        )}

        {pageHiddenEmpty && !loading && (
          <div className="text-center py-20 bg-rose-500/5 rounded-3xl border border-dashed border-rose-500/20">
            <EyeOff className="h-16 w-16 text-rose-900 mx-auto mb-4" />
            <p className="text-rose-300 text-lg font-medium">All proxies on this page are dead</p>
            <p className="text-slate-500 text-sm mt-1 mb-4">
              Page {page + 1} of {totalPages} • {currentPageProxies.length} hidden
            </p>
            <Button
              variant="outline"
              className="border-rose-500/30 text-rose-300 hover:bg-rose-500/10"
              onClick={() => setHideInactive(false)}
            >
              Show all
            </Button>
          </div>
        )}

        <ProxyPagination page={page} totalPages={totalPages} searchParams={searchParams} />
      </div>
    </div>
  );
};

export default ProxyListing;