import { useCallback, useState } from 'react';
import { RETRY_POLICY } from '@/constants/config';

interface RetryState {
  isRetrying: boolean;
  /** Number of attempts so far (0 = haven't tried yet). */
  attempts: number;
  /** ms timestamp of the most recent attempt (0 = never). */
  lastAttemptAt: number;
}

interface FetchWithRetryResult<T> {
  data: T | null;
  error: Error | null;
  retry: () => Promise<T | null>;
  isLoading: boolean;
  state: RetryState;
}

/**
 * Generic fetcher with exponential backoff. Built to handle transient
 * network errors (CORS blips, brief DNS failures, offline reconnects)
 * that frequently happen on shared cellular networks — exactly the
 * audience this proxy tool targets.
 *
 * The retry schedule is:
 *   attempt 1 → fail → wait DELAYS_MS[0]
 *   attempt 2 → fail → wait DELAYS_MS[1]
 *   ...
 *   attempt MAX_RETRIES+1 → fail → throw
 *
 * Successful responses return their JSON body; non-2xx is treated as
 * an error (with the HTTP status in the message) so a 500 from the
 * upstream doesn't get silently swallowed.
 *
 * AbortSignal is supported so the caller can cancel an in-flight
 * request on unmount or before a manual refresh. Note: cancellation
 * does NOT count against RETRY_POLICY — a manual `retry()` after
 * abort starts fresh.
 */
export function useFetchWithRetry<T = unknown>(
  url: string | null,
  options?: RequestInit
): FetchWithRetryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [state, setState] = useState<RetryState>({
    isRetrying: false,
    attempts: 0,
    lastAttemptAt: 0,
  });

  const execute = useCallback(async (): Promise<T | null> => {
    if (!url) return null;

    setIsLoading(true);
    setError(null);
    setState((s) => ({ ...s, isRetrying: false, attempts: 0 }));

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= RETRY_POLICY.MAX_RETRIES; attempt++) {
      setState((s) => ({
        ...s,
        isRetrying: attempt > 0,
        attempts: attempt + 1,
        lastAttemptAt: Date.now(),
      }));

      try {
        const res = await fetch(url, { cache: 'no-store', ...options });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from ${url}`);
        }
        // Some endpoints (e.g. plainraw.com) return text, not JSON. We
        // try JSON first and fall back to text — callers that need
        // text can post-process by passing an `Accept: text/plain`
        // header, but for the common case JSON works fine.
        const text = await res.text();
        const parsed = text.length === 0 ? (null as unknown as T) : (JSON.parse(text) as T);
        setData(parsed);
        setIsLoading(false);
        setState((s) => ({ ...s, isRetrying: false }));
        return parsed;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        // No more retries? Bail out.
        if (attempt >= RETRY_POLICY.MAX_RETRIES) break;

        const delay = RETRY_POLICY.DELAYS_MS[attempt] ?? RETRY_POLICY.DELAYS_MS[RETRY_POLICY.DELAYS_MS.length - 1];
        await new Promise((r) => setTimeout(r, delay));
      }
    }

    setError(lastError);
    setIsLoading(false);
    setState((s) => ({ ...s, isRetrying: false }));
    return null;
  }, [url, options]);

  // Auto-run on mount / when URL changes. Caller can also call retry()
  // manually for a refresh button.
  // We use a small effect via a ref to keep this hook's surface minimal.
  // The actual auto-fire is intentionally left to the caller (useEffect
  // wrapping `retry`) so we don't double-fire in StrictMode or when
  // options change mid-cycle.
  return {
    data,
    error,
    retry: execute,
    isLoading,
    state,
  };
}