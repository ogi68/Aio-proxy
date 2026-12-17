import { useEffect, useRef, useState } from 'react';
import { subscribeToDomains, type DomainSet } from '@/utils/domains';

export interface HistoryPoint {
  /** ms epoch when the sample was taken. */
  ts: number;
  active: number;
  total: number;
  limited: number;
}

const HISTORY_KEY = 'domain-active-history-v1';
const MAX_POINTS = 48; // 48 samples × 5min = 4 hours of history

/**
 * Lightweight in-memory + localStorage time series of the active-domain
 * count. Drives the mini sparkline in ProxyHeader.
 *
 * Why module-level (not useState-only):
 *  - Survives page navigation. When the user goes DomainList → Home →
 *    DomainList again, we want continuity, not a fresh start.
 *  - Multiple components can subscribe to the same history without
 *    each component having its own ref.
 */
let history: HistoryPoint[] = (() => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-MAX_POINTS) : [];
  } catch {
    return [];
  }
})();

function persistHistory() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    /* quota */
  }
}

type Listener = (snapshot: HistoryPoint[]) => void;
const listeners = new Set<Listener>();

function notify() {
  const snapshot = [...history];
  listeners.forEach((l) => {
    try {
      l(snapshot);
    } catch {
      /* ignore */
    }
  });
}

function record(set: DomainSet) {
  const point: HistoryPoint = {
    ts: Date.now(),
    active: set.active.length,
    total: set.others.length,
    limited: set.limited.length,
  };
  // Skip duplicate consecutive samples — refresh can fire many times
  // per minute and we don't need a flat sparkline.
  const last = history[history.length - 1];
  if (last && last.active === point.active && last.total === point.total) {
    return;
  }
  history = [...history, point].slice(-MAX_POINTS);
  persistHistory();
  notify();
}

let unsubscribeDomain: (() => void) | null = null;
let subscriberCount = 0;

function ensureSubscription() {
  if (unsubscribeDomain) return;
  unsubscribeDomain = subscribeToDomains(record);
}

function releaseSubscription() {
  subscriberCount--;
  if (subscriberCount <= 0 && unsubscribeDomain) {
    unsubscribeDomain();
    unsubscribeDomain = null;
    subscriberCount = 0;
  }
}

/**
 * Subscribe to the active-domain time series. Returns the current
 * snapshot on mount and re-renders the host component whenever a new
 * point is recorded.
 */
export function useDomainHistory(): HistoryPoint[] {
  const [snapshot, setSnapshot] = useState<HistoryPoint[]>(() => [...history]);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    subscriberCount++;
    ensureSubscription();

    const unsub = subscribeToListeners(setSnapshot);

    // Push an immediate sample if we don't have one yet for this session.
    if (history.length === 0) {
      // No-op: subscribeToDomains will fire record() on the first cache
      // update and that will populate the series.
    }

    return () => {
      mounted.current = false;
      unsub();
      releaseSubscription();
    };
  }, []);

  return snapshot;
}

function subscribeToListeners(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}