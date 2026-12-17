import { useCallback, useEffect, useRef, useState } from 'react';
import { ACTIVE_PROXY_LIST_URL, RETRY_POLICY } from '@/constants/config';
import { useFetchWithRetry } from './use-fetch-with-retry';
import type { ProxyData } from '@/types/proxy';

interface UseProxyListResult {
  proxies: ProxyData[];
  loading: boolean;
  error: Error | null;
  /** Manual re-fetch (skips cache). */
  refresh: () => Promise<void>;
  /** True while a retry is in flight (NOT the first attempt). */
  isRetrying: boolean;
  /** ms timestamp of the most recent successful fetch (0 = never). */
  lastFetchedAt: number;
  /** Number of attempts used by the most recent cycle. */
  attempts: number;
}

// Module-level cache so DomainList and ProxyListing share the same
// in-memory snapshot instead of each doing its own fetch. Keyed by
// URL so we can later add more endpoints without cross-contamination.
let cachedProxies: ProxyData[] | null = null;
let cachedAt = 0;
let inFlight: Promise<ProxyData[]> | null = null;
const CACHE_TTL_MS = 60 * 1000; // 1 minute — proxy list flips often

function parseProxyList(text: string): ProxyData[] {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const [proxyIP, proxyPort, country, ...orgRest] = line.split(',');
      return { proxyIP, proxyPort, country, org: orgRest.join(',').trim() };
    });
}

/**
 * Shared fetcher for the active proxy IP:port:country:org list.
 *
 * Two pages (DomainList and ProxyListing) need this data, so the hook
 * deduplicates across them with a module-level cache + 60s TTL.
 *
 * Behavior:
 *  - If a fetch is already in flight (e.g. DomainList mounted while
 *    ProxyListing is mid-load), the new caller awaits the same promise
 *    instead of starting a second request.
 *  - On 4xx/5xx or network error, we retry with exponential backoff
 *    (1s, 2s, 4s). The 4th attempt's failure is rethrown.
 *  - On success we update both the module cache and React state.
 *
 * @param opts.refreshIntervalMs - if set, re-fetch on an interval. Off
 *   by default; pages that want auto-refresh wire it themselves.
 */
export function useProxyList(opts?: { refreshIntervalMs?: number }): UseProxyListResult {
  const [proxies, setProxies] = useState<ProxyData[]>(() => cachedProxies ?? []);
  const [loading, setLoading] = useState<boolean>(cachedProxies === null);
  const [error, setError] = useState<Error | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lastFetchedAt, setLastFetchedAt] = useState<number>(cachedAt);
  const cancelled = useRef(false);

  const fetchOnce = useCallback(async (): Promise<ProxyData[]> => {
    // Reuse in-flight promise if a previous caller is already loading.
    if (inFlight) return inFlight;

    inFlight = (async () => {
      let lastErr: Error | null = null;
      for (let attempt = 0; attempt <= RETRY_POLICY.MAX_RETRIES; attempt++) {
        setAttempts(attempt + 1);
        setIsRetrying(attempt > 0);
        try {
          const res = await fetch(ACTIVE_PROXY_LIST_URL, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          const parsed = parseProxyList(text);
          cachedProxies = parsed;
          cachedAt = Date.now();
          return parsed;
        } catch (err) {
          lastErr = err instanceof Error ? err : new Error(String(err));
          if (attempt >= RETRY_POLICY.MAX_RETRIES) break;
          const delay = RETRY_POLICY.DELAYS_MS[attempt] ?? RETRY_POLICY.DELAYS_MS[RETRY_POLICY.DELAYS_MS.length - 1];
          await new Promise((r) => setTimeout(r, delay));
        }
      }
      throw lastErr ?? new Error('Failed to fetch proxy list');
    })();

    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  }, []);

  const refresh = useCallback(async () => {
    if (cancelled.current) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchOnce();
      if (cancelled.current) return;
      setProxies(list);
      setLastFetchedAt(Date.now());
    } catch (err) {
      if (cancelled.current) return;
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      if (!cancelled.current) {
        setLoading(false);
        setIsRetrying(false);
      }
    }
  }, [fetchOnce]);

  useEffect(() => {
    cancelled.current = false;

    // Skip fetch if we have a fresh cache.
    const isFresh = cachedProxies !== null && Date.now() - cachedAt < CACHE_TTL_MS;
    if (!isFresh) {
      refresh();
    } else {
      setProxies(cachedProxies);
      setLastFetchedAt(cachedAt);
      setLoading(false);
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    if (opts?.refreshIntervalMs && opts.refreshIntervalMs > 0) {
      intervalId = setInterval(refresh, opts.refreshIntervalMs);
    }

    return () => {
      cancelled.current = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [refresh, opts?.refreshIntervalMs]);

  return { proxies, loading, error, refresh, isRetrying, lastFetchedAt, attempts };
}