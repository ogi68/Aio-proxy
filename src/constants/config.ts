/**
 * Centralized constants for the proxy toolchain.
 *
 * Keep magic numbers / strings out of components and hooks. Every value
 * here is referenced from at least one other file; if a constant is
 * only used in one place we still keep it here for discoverability.
 */

/** UUID used as the "user id" in generated VLESS/Trojan/SS configs. */
export const PROXY_UUID = '3b01a777-55e7-49f6-8637-d94ee69607c6';

/** Upstream list of active proxy IP:port:country:org tuples (one per line). */
export const ACTIVE_PROXY_LIST_URL =
  'https://raw.githubusercontent.com/xuniversal/huntipcf/refs/heads/main/scan/active.txt';

/** Primary domain list (JSON, shape: { domains: [...] } or array). */
export const PRIMARY_DOMAINS_URL =
  'https://raw.githubusercontent.com/xuniversal/huntipcf/refs/heads/main/domains.json';

/** Secondary "other domains" list (raw newline list). */
export const OTHER_DOMAINS_URL = 'https://plainraw.com/raw/other-domains';

/** Per-domain health probe endpoint. */
export const DOMAIN_PROBE_URL = 'https://domain-info.unifiedrobot.qzz.io/?domain=';

/**
 * Curated list of domains that support wildcard subdomains. Served
 * as a JSON object whose values are arrays of supported wildcard
 * patterns. Each pattern is meant to be a *prefix* you stick your own
 * subdomain onto (e.g. "zoom.us" → "support.zoom.us.aio.example.com").
 *
 * The list is loaded by the ListWildcard page only — it's not used
 * for any cross-referencing with the main domain list.
 */
export const LIST_WILDCARD_URL =
  'https://raw.githubusercontent.com/xuniversal/huntipcf/refs/heads/main/listwildcard.json';

/**
 * Domain probe + cache tuning. All values are millisecond-based.
 *
 * - PROBE_TIMEOUT_MS: hard cap on a single probe request. Anything
 *   longer is aborted and treated as 'timeout'.
 * - CACHE_TTL_MS: how long the per-domain probe result stays "fresh"
 *   before we re-probe. 5 minutes is a sensible default; the upstream
 *   status of free Cloudflare-fronted hosts can flip in seconds, but
 *   5min keeps the network load manageable for users with long lists.
 * - PROBE_CONCURRENCY: parallel probes per refresh cycle. Cloudflare's
 *   rate-limit window is generous, but we cap at 5 to be polite.
 * - MAX_CONSECUTIVE_NETWORK_ERRORS: threshold at which we assume the
 *   probe endpoint is unreachable from this environment (CORS, offline,
 *   DNS, etc.) and abort the rest of the cycle. See the inline comment
 *   in refreshActiveCache() for why a high threshold is fine here.
 */
export const PROBE_CONFIG = {
  TIMEOUT_MS: 8000,
  CACHE_TTL_MS: 5 * 60 * 1000,
  CONCURRENCY: 5,
  MAX_NETWORK_ERRORS: 5,
} as const;

/**
 * Exponential-backoff retry policy for one-off network fetches that
 * don't go through the probe pipeline (proxy list, domain list, etc.).
 *
 * Retries are spaced at RETRY_DELAYS_MS[i] after the i-th failure.
 * We give up after MAX_RETRIES attempts; the final error is rethrown
 * to the caller.
 *
 * Example with MAX_RETRIES=3 and delays=[1000, 2000, 4000]:
 *   attempt 1 → fail → wait 1s
 *   attempt 2 → fail → wait 2s
 *   attempt 3 → fail → wait 4s
 *   attempt 4 → fail → throw
 */
export const RETRY_POLICY = {
  MAX_RETRIES: 3,
  DELAYS_MS: [1000, 2000, 4000] as const,
} as const;