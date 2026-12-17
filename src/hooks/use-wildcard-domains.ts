import { useCallback, useEffect, useState } from 'react';
import { LIST_WILDCARD_URL, RETRY_POLICY } from '@/constants/config';

/**
 * Flat list of domain strings that support a wildcard subdomain in
 * the form `<anything>.<domain>`. Sourced from
 * `https://raw.githubusercontent.com/xuniversal/huntipcf/refs/heads/main/listwildcard.json`
 * with shape:
 *   { "listwildcard": ["ads.ruangguru.com", "zoom.us", ...] }
 *
 * `enabledWildcards` is the intersection of:
 *   1. The wildcard list above.
 *   2. `domains.json` (PRIMARY_DOMAINS_URL) — so we only show the
 *      badge for hosts the user can actually pick as a normal domain.
 *
 * `supportsWildcard(host)` answers "is this exact host in the
 * listwildcard.json?" regardless of whether it's also in domains.json.
 * That distinction matters for the per-popover quick-generate UI: the
 * user might want to wildcard a host that's NOT in domains.json but IS
 * in the wildcard list.
 */
export interface WildcardData {
  /** All wildcard hosts (raw from upstream). */
  all: string[];
  /** Intersection with domains.json — these are the clickable ones. */
  enabled: string[];
  isLoading: boolean;
  error: Error | null;
  /**
   * `true` iff the given host appears in the raw listwildcard.json.
   * `false` if the list hasn't loaded yet or the host is absent.
   * Always lowercase-compares.
   */
  supportsWildcard: (host: string) => boolean;
  /** Manual re-fetch (skips cache). */
  refresh: () => Promise<void>;
  /** ms epoch of the most recent successful fetch (0 = never). */
  fetchedAt: number;
}

let cachedAll: string[] | null = null;
let cachedAt = 0;
let inFlight: Promise<string[]> | null = null;

async function fetchRawList(): Promise<string[]> {
  if (cachedAll) return cachedAll;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    let lastErr: Error | null = null;
    for (let attempt = 0; attempt <= RETRY_POLICY.MAX_RETRIES; attempt++) {
      try {
        const res = await fetch(LIST_WILDCARD_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status} from ${LIST_WILDCARD_URL}`);
        const text = await res.text();
        const parsed = JSON.parse(text);
        if (parsed && Array.isArray(parsed.listwildcard)) {
          const list = parsed.listwildcard
            .filter((v: unknown): v is string => typeof v === 'string')
            .map((s: string) => s.trim().toLowerCase())
            .filter(Boolean);
          cachedAll = list;
          cachedAt = Date.now();
          return list;
        }
        throw new Error('Format JSON listwildcard tidak dikenali');
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error(String(err));
        if (attempt >= RETRY_POLICY.MAX_RETRIES) break;
        const delay = RETRY_POLICY.DELAYS_MS[attempt] ?? RETRY_POLICY.DELAYS_MS[RETRY_POLICY.DELAYS_MS.length - 1];
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastErr ?? new Error('Gagal memuat list wildcard');
  })();

  try {
    return await inFlight;
  } finally {
    inFlight = null;
  }
}

async function computeEnabled(all: string[]): Promise<string[]> {
  try {
    const { fetchDomains, getDomains } = await import('@/utils/domains');
    await fetchDomains();
    const set = getDomains();
    const domainSet = new Set(set.others.map((h) => h.toLowerCase()));
    return all.filter((h) => domainSet.has(h));
  } catch {
    return [];
  }
}

export function useWildcardDomains(): WildcardData {
  const [all, setAll] = useState<string[]>([]);
  const [enabled, setEnabled] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number>(0);

  const supportsWildcard = useCallback(
    (host: string) => {
      if (!host || all.length === 0) return false;
      const lc = host.toLowerCase();
      return all.includes(lc);
    },
    [all]
  );

  const refresh = useCallback(async () => {
    cachedAll = null;
    cachedAt = 0;
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchRawList();
      setAll(list);
      setFetchedAt(cachedAt);
      setEnabled(await computeEnabled(list));
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchRawList();
        if (cancelled) return;
        setAll(list);
        setFetchedAt(cachedAt);
        setIsLoading(false);
        setEnabled(await computeEnabled(list));
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { all, enabled, isLoading, error, supportsWildcard, refresh, fetchedAt };
}