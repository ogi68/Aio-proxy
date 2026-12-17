import {
  PROBE_CONFIG,
  PRIMARY_DOMAINS_URL,
  OTHER_DOMAINS_URL,
  DOMAIN_PROBE_URL,
} from '@/constants/config';

const DOMAINS_URL = PRIMARY_DOMAINS_URL;
const OTHER_DOMAINS_URL_LOCAL = OTHER_DOMAINS_URL;
const DOMAIN_INFO_URL = DOMAIN_PROBE_URL;
const PROBE_TIMEOUT_MS = PROBE_CONFIG.TIMEOUT_MS;
const ACTIVE_TTL_MS = PROBE_CONFIG.CACHE_TTL_MS;
const CONCURRENCY = PROBE_CONFIG.CONCURRENCY;
const ENDPOINT_DOWN_THRESHOLD = PROBE_CONFIG.MAX_NETWORK_ERRORS;

const PROBE_CACHE_KEY = 'domain-probe-cache-v1';

export type DomainCategory = 'vmess' | 'others';

export type ProbeStatus =
  | 'active'
  | 'limited'
  | 'blocked'
  | 'redirect'
  | 'timeout'
  | 'inactive'
  | 'error'
  | 'unknown';

export interface DomainSet {
  vmess: string[];
  others: string[];
  /**
   * Subset of `others` that responded with status="active" on last
   * health check. Kept as a derived list for fast `getRandomDomain()`
   * calls; the authoritative per-host classifier is `hostStatus`.
   */
  active: string[];
  /**
   * Subset of `others` that responded with status="limited" (Cloudflare
   * rate-limited, 1015/1021/1027). Surface in UI as a warning state.
   */
  limited: string[];
  /**
   * Per-host probe status. Authoritative source for any per-row UI
   * that needs to know exactly why a host is "not active" (blocked vs
   * redirect vs timeout, etc.). Populated alongside `active`/`limited`
   * so callers don't need to maintain a second map. Hosts that haven't
   * been probed yet are absent from this map.
   */
  hostStatus: Record<string, ProbeStatus>;
}

export interface DomainInfo {
  domain: string;
  status: ProbeStatus;
  httpStatus: number;
  isCloudflare?: boolean;
  responseTime?: string;
  error?: string;
  diagnosis?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical' | 'unknown';
  solution?: string;
  redirectTo?: string;
  retryAfter?: string;
  serverInfo?: { server?: string; poweredBy?: string | null; contentType?: string };
  securityHeaders?: { securityLevel?: string | null; ssl?: string | null };
}

interface PersistedProbe {
  /** ms epoch when this entry was last probed. */
  checkedAt: number;
  status: ProbeStatus;
}

let cachedDomains: DomainSet | null = null;
let inFlight: Promise<DomainSet> | null = null;

let activeCheckedAt = 0;
let activeCheckPromise: Promise<{ active: string[]; limited: string[]; hostStatus: Record<string, ProbeStatus> }> | null = null;

// ---------------------------------------------------------------------------
// localStorage persistence (#5)
// ---------------------------------------------------------------------------

function loadProbeCache(): Record<string, PersistedProbe> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROBE_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, PersistedProbe>) : {};
  } catch {
    return {};
  }
}

function saveProbeCache(cache: Record<string, PersistedProbe>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROBE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* quota errors are non-fatal — we'll just re-probe next time */
  }
}

/**
 * Module-level probe cache. Persisted to localStorage so the probe
 * results survive page refreshes — the user doesn't pay the full
 * probe latency just because they tab-switched away for 10s.
 */
let probeCache: Record<string, PersistedProbe> = loadProbeCache();

function persistProbeCache() {
  saveProbeCache(probeCache);
}

function isProbeDisabled(): boolean {
  if (typeof window === 'undefined') return false;
  // @ts-ignore - allow runtime override
  if (window.__SKIP_BROWSER_DOMAIN_PROBE__ === true) return true;
  try {
    return window.localStorage?.getItem('skip-domain-probe') === '1';
  } catch {
    return false;
  }
}

// --- React subscription bridge ---------------------------------------------

type DomainListener = (domains: DomainSet) => void;
const listeners = new Set<DomainListener>();

function notifyDomainsChanged() {
  if (!cachedDomains) return;
  const snapshot = cachedDomains;
  listeners.forEach((l) => {
    try {
      l(snapshot);
    } catch {
      /* swallow */
    }
  });
}

function setDomains(next: DomainSet) {
  cachedDomains = next;
  notifyDomainsChanged();
}

export function subscribeToDomains(callback: DomainListener): () => void {
  listeners.add(callback);
  if (cachedDomains) {
    try {
      callback(cachedDomains);
    } catch {
      /* ignore */
    }
  }
  return () => {
    listeners.delete(callback);
  };
}

// ---------------------------------------------------------------------------

function isValidDomain(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function extractDomains(text: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(isValidDomain);
  }

  if (Array.isArray(data)) {
    return data.filter(isValidDomain).map((d) => d.trim());
  }
  if (data && typeof data === 'object') {
    const obj = data as { domains?: unknown; vmess?: unknown; others?: unknown };
    if (Array.isArray(obj.domains)) {
      return obj.domains.filter(isValidDomain).map((d: string) => d.trim());
    }
    const vmess = Array.isArray(obj.vmess) ? obj.vmess.filter(isValidDomain) : [];
    const others = Array.isArray(obj.others) ? obj.others.filter(isValidDomain) : [];
    return [...vmess, ...others].map((d) => d.trim());
  }
  return [];
}

async function fetchOneDomainSource(url: string): Promise<string[]> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      console.warn(`[domains] ${url} returned HTTP ${response.status}`);
      return [];
    }
    const text = await response.text();
    const list = extractDomains(text);
    console.log(`[domains] ${url} → ${list.length} entries`);
    return list;
  } catch (err) {
    console.warn(`[domains] ${url} fetch failed:`, err);
    return [];
  }
}

export async function fetchDomains(force = false): Promise<DomainSet> {
  if (!force && cachedDomains) return cachedDomains;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const [primary, secondary] = await Promise.all([
        fetchOneDomainSource(DOMAINS_URL),
        fetchOneDomainSource(OTHER_DOMAINS_URL_LOCAL),
      ]);

      const seen = new Set<string>();
      const merged: string[] = [];
      for (const host of [...primary, ...secondary]) {
        const lc = host.toLowerCase();
        if (seen.has(lc)) continue;
        seen.add(lc);
        merged.push(host);
      }

      if (merged.length === 0) {
        throw new Error('Domain list is empty (no valid entries from any source)');
      }

      // Build a starting hostStatus from whatever the localStorage cache
      // knows — this way the UI can render fine-grained status badges
      // (blocked/redirect/timeout) immediately on load, without waiting
      // for a fresh probe cycle.
      const hostStatus: Record<string, ProbeStatus> = {};
      for (const host of merged) {
        const cached = probeCache[host.toLowerCase()];
        if (cached) hostStatus[host] = cached.status;
      }

      const activeFromCache = merged.filter((h) => hostStatus[h] === 'active');
      const limitedFromCache = merged.filter((h) => hostStatus[h] === 'limited');

      setDomains({
        vmess: [],
        others: merged,
        active: activeFromCache,
        limited: limitedFromCache,
        hostStatus,
      });
      console.log(
        `[domains] Loaded ${merged.length} unique domains (primary=${primary.length}, secondary=${secondary.length}, ` +
          `pre-cached: ${activeFromCache.length} active, ${limitedFromCache.length} limited)`
      );

      if (!isProbeDisabled()) {
        refreshActiveCache().catch((err) => {
          console.warn('[domains] active check failed:', err);
        });
      }

      return cachedDomains!;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

async function probeDomain(
  domain: string,
  signal?: AbortSignal
): Promise<ProbeStatus | 'network-error'> {
  try {
    const res = await fetch(`${DOMAIN_INFO_URL}${encodeURIComponent(domain)}`, {
      cache: 'no-store',
      signal,
    });

    const text = await res.text();
    let info: Partial<DomainInfo>;
    try {
      info = JSON.parse(text) as Partial<DomainInfo>;
    } catch {
      return 'unknown';
    }

    if (info?.status && KNOWN_STATUSES.has(info.status)) {
      return info.status;
    }

    const code = info?.httpStatus ?? res.status;
    if (code >= 200 && code < 300) return 'active';
    if (code >= 300 && code < 400) return 'redirect';
    if (code === 408) return 'timeout';
    if (code === 429) return 'limited';
    if (code >= 500) return 'error';
    return 'inactive';
  } catch (err) {
    return 'network-error';
  }
}

const KNOWN_STATUSES = new Set<ProbeStatus>([
  'active',
  'limited',
  'blocked',
  'redirect',
  'timeout',
  'inactive',
  'error',
  'unknown',
]);

/**
 * Per-host probe status map (#4). This is the authoritative source for
 * fine-grained status display (blocked vs redirect vs timeout vs error)
 * — both `active` and `limited` are derived from this map for fast
 * sampling in getRandomDomain().
 */
async function refreshActiveCache(): Promise<{
  active: string[];
  limited: string[];
  hostStatus: Record<string, ProbeStatus>;
}> {
  if (activeCheckPromise) return activeCheckPromise;

  activeCheckPromise = (async () => {
    const set = cachedDomains;
    if (!set || set.others.length === 0) {
      activeCheckedAt = Date.now();
      return { active: [], limited: [], hostStatus: set?.hostStatus ?? {} };
    }

    const candidates = set.others;
    const now = Date.now();
    const buckets: (ProbeStatus | 'network-error')[] = new Array(candidates.length).fill('inactive');

    // Decide which candidates need a fresh probe. Anything probed
    // within ACTIVE_TTL_MS is reused from localStorage; everything
    // else is re-probed. This makes refresh-after-tab-switch nearly
    // instant for hosts we already know about.
    const needProbe = new Set<number>();
    for (let i = 0; i < candidates.length; i++) {
      const lc = candidates[i].toLowerCase();
      const cached = probeCache[lc];
      if (!cached || now - cached.checkedAt > ACTIVE_TTL_MS) {
        needProbe.add(i);
      } else {
        buckets[i] = cached.status;
      }
    }

    let cursor = 0;
    let consecutiveNetworkErrors = 0;
    let endpointDown = false;
    const transientFailures: string[] = [];

    async function worker() {
      while (cursor < candidates.length) {
        if (endpointDown) {
          buckets[cursor] = 'inactive';
          cursor++;
          continue;
        }

        const idx = cursor++;
        if (!needProbe.has(idx)) {
          // Already populated from localStorage cache.
          continue;
        }

        const domain = candidates[idx];

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

        let result: ProbeStatus | 'network-error';
        try {
          result = await probeDomain(domain, controller.signal);
        } finally {
          clearTimeout(timer);
        }

        buckets[idx] = result;

        // Persist to localStorage regardless of outcome (so a network
        // error that turns out to be transient still gets re-checked
        // on next refresh — the timestamp will be fresh and we'll try
        // again). Only persist real probe statuses, not 'network-error'.
        if (result !== 'network-error') {
          probeCache[domain.toLowerCase()] = { checkedAt: Date.now(), status: result };
        }

        if (result === 'network-error') {
          transientFailures.push(domain);
          consecutiveNetworkErrors++;
          if (consecutiveNetworkErrors >= ENDPOINT_DOWN_THRESHOLD) {
            endpointDown = true;
            console.warn(
              `[domains] Probe endpoint appears unreachable after ${consecutiveNetworkErrors} ` +
                `consecutive network errors. Aborting remaining probes; using full domain list as fallback.`
            );
          }
        } else {
          consecutiveNetworkErrors = 0;
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, candidates.length) }, worker)
    );

    persistProbeCache();

    // Build per-host status map. Hosts whose probe we skipped because
    // of endpoint-down are marked 'unknown' (we don't have a fresh
    // result and the old one is gone, so be honest about it).
    const hostStatus: Record<string, ProbeStatus> = {};
    for (let i = 0; i < candidates.length; i++) {
      const raw = buckets[i];
      const status: ProbeStatus = raw === 'network-error' ? 'unknown' : raw;
      hostStatus[candidates[i]] = status;
    }

    const active = candidates.filter((h) => hostStatus[h] === 'active');
    const limited = candidates.filter((h) => hostStatus[h] === 'limited');

    activeCheckedAt = Date.now();

    if (cachedDomains) {
      setDomains({ ...cachedDomains, active, limited, hostStatus });
    }

    if (!endpointDown && transientFailures.length > 0) {
      const sample = transientFailures.slice(0, 5).join(', ');
      const more = transientFailures.length > 5 ? `, +${transientFailures.length - 5} more` : '';
      console.warn(
        `[domains] ${transientFailures.length} probe(s) failed with network errors: ${sample}${more}`
      );
    }

    const otherUnusable = candidates.length - active.length - limited.length;
    console.log(
      `[domains] ${active.length}/${candidates.length} active, ${limited.length} limited, ` +
        `${otherUnusable} other (blocked/redirect/timeout/error/inactive/unknown)`
    );
    return { active, limited, hostStatus };
  })();

  try {
    return await activeCheckPromise;
  } finally {
    activeCheckPromise = null;
  }
}

/**
 * Re-probe a single host. Returns the new status (or 'unknown' on
 * failure). Updates the in-memory cache and notifies subscribers so
 * the UI updates without a full refresh.
 */
export async function probeHost(host: string): Promise<ProbeStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const result = await probeDomain(host, controller.signal);
    const status: ProbeStatus = result === 'network-error' ? 'unknown' : result;
    probeCache[host.toLowerCase()] = { checkedAt: Date.now(), status };
    persistProbeCache();

    if (cachedDomains) {
      const nextHostStatus = { ...cachedDomains.hostStatus, [host]: status };
      const active = Object.keys(nextHostStatus).filter((h) => nextHostStatus[h] === 'active');
      const limited = Object.keys(nextHostStatus).filter((h) => nextHostStatus[h] === 'limited');
      setDomains({ ...cachedDomains, hostStatus: nextHostStatus, active, limited });
    }
    return status;
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureActiveDomains(force = false): Promise<string[]> {
  const set = cachedDomains;
  if (!set) return [];

  const stale = Date.now() - activeCheckedAt > ACTIVE_TTL_MS;
  if (force || stale || set.active.length === 0) {
    const { active } = await refreshActiveCache();
    return active;
  }
  return set.active;
}

export function getActiveCheckedAt(): number {
  return activeCheckedAt;
}

export function getDomains(): DomainSet {
  if (!cachedDomains) {
    throw new Error('No domains loaded. Call fetchDomains() first and ensure it succeeds.');
  }
  return cachedDomains;
}

export function getDomainList(category: DomainCategory = 'others'): string[] {
  const set = getDomains();

  if (set.active.length > 0) return set.active;

  const list = set[category];
  if (!list || list.length === 0) {
    const fallback = category === 'vmess' ? set.others : set.vmess;
    if (!fallback || fallback.length === 0) {
      throw new Error(`No domains available in category "${category}" (and no fallback)`);
    }
    return fallback;
  }
  return list;
}

export function getRandomDomain(category: DomainCategory = 'others'): string {
  if (cachedDomains) {
    const stale = Date.now() - activeCheckedAt > ACTIVE_TTL_MS;
    if (stale && !activeCheckPromise) {
      refreshActiveCache().catch(() => {});
    }
  }

  const list = getDomainList(category);
  return list[Math.floor(Math.random() * list.length)];
}

export function clearDomainsCache(): void {
  cachedDomains = null;
  activeCheckedAt = 0;
  activeCheckPromise = null;
  probeCache = {};
  persistProbeCache();
  listeners.clear();
}