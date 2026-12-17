import { useEffect, useState, useCallback, useRef } from 'react';
import {
  fetchDomains,
  subscribeToDomains,
  ensureActiveDomains,
  type DomainSet,
  type ProbeStatus,
} from '@/utils/domains';

export interface DomainStats {
  total: number;
  active: number;
  limited: number;
  blocked: number;
  redirect: number;
  timeout: number;
  error: number;
  inactive: number;
  unknown: number;
  /**
   * Sum of all "not active, not limited" statuses. Kept for backward
   * compat with components that just want a "dead count" badge.
   * Computed on every cache update; cheaper than deriving in JSX.
   */
  bad: number;
  isReady: boolean;
  lastChecked: number;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
}

const EMPTY_STATS: Omit<DomainStats, 'refresh' | 'lastChecked' | 'isRefreshing'> = {
  total: 0,
  active: 0,
  limited: 0,
  blocked: 0,
  redirect: 0,
  timeout: 0,
  error: 0,
  inactive: 0,
  unknown: 0,
  bad: 0,
  isReady: false,
};

function computeCounts(set: DomainSet) {
  const total = set.others.length;
  const counts: Record<ProbeStatus, number> = {
    active: 0,
    limited: 0,
    blocked: 0,
    redirect: 0,
    timeout: 0,
    error: 0,
    inactive: 0,
    unknown: 0,
  };

  for (const host of set.others) {
    const status = set.hostStatus[host] ?? 'unknown';
    counts[status]++;
  }

  return {
    total,
    active: counts.active,
    limited: counts.limited,
    blocked: counts.blocked,
    redirect: counts.redirect,
    timeout: counts.timeout,
    error: counts.error,
    inactive: counts.inactive,
    unknown: counts.unknown,
    bad: counts.blocked + counts.redirect + counts.timeout + counts.error + counts.inactive + counts.unknown,
  };
}

export function useDomainStats(): DomainStats {
  const [stats, setStats] = useState<
    Omit<DomainStats, 'refresh' | 'lastChecked' | 'isRefreshing'>
  >(EMPTY_STATS);
  const [lastChecked, setLastChecked] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    fetchDomains().catch(() => {
      if (mountedRef.current) setStats((s) => ({ ...s, isReady: true }));
    });

    const unsubscribe = subscribeToDomains((set) => {
      if (!mountedRef.current) return;
      setStats({ ...computeCounts(set), isReady: true });
    });

    return () => {
      mountedRef.current = false;
      unsubscribe();
    };
  }, []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const active = await ensureActiveDomains(true);
      if (!mountedRef.current) return;
      setLastChecked(Date.now());
      setStats((prev) => ({ ...prev, active: active.length, isReady: true }));
    } catch {
      /* swallow */
    } finally {
      if (mountedRef.current) setIsRefreshing(false);
    }
  }, []);

  return { ...stats, lastChecked, isRefreshing, refresh };
}

export type { ProbeStatus };