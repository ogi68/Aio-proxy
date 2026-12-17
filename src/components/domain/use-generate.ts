import { useCallback, useState } from 'react';
import { showSuccess, showError } from '@/utils/toast';
import { buildProxyUrl, buildSni, type ProxyEndpoint } from './proxy-url';
import type { ProbeStatus } from '@/utils/domains';

/**
 * Status-aware toast message for the Quick Generate flow. The text
 * reflects how likely the generated config is to actually work — a
 * `blocked` host is essentially guaranteed to fail, so we tell the
 * user instead of silently handing them a useless link.
 */
function buildSuccessMessage(
  protocol: string,
  status: ProbeStatus,
  country: string,
  effectiveSni: string,
  originalHost: string
): string {
  const base: Record<ProbeStatus, string> = {
    active: `✅ ${protocol.toUpperCase()} via ${country} disalin!`,
    limited: `⚠️ Domain limited (Cloudflare rate-limit) — config dibuat via ${country}, kemungkinan gagal.`,
    blocked: `🛑 Domain blocked (access denied) — config via ${country}, hampir pasti gagal.`,
    redirect: `↪️ Domain redirect — config via ${country} dibuat, SNI mungkin gak match.`,
    timeout: `⏱️ Domain timeout — config via ${country} dibuat, coba lagi nanti.`,
    error: `❌ Domain error (5xx) — config via ${country} dibuat, server bermasalah.`,
    inactive: `❌ Domain inactive (4xx) — config via ${country} dibuat, origin menolak.`,
    unknown: `❓ Status domain belum jelas — config via ${country} dibuat, hasil tidak dijamin.`,
  };
  const suffix = effectiveSni !== originalHost ? ` (SNI: ${effectiveSni})` : '';
  return base[status] + suffix;
}

interface UseQuickGenerateArgs {
  /** Hook to a random proxy from (any source the caller chooses). */
  pickRandomProxy: () => ProxyEndpoint | null;
  /** When non-empty, user has wildcards enabled and SNI gets prefixed. */
  useWildcard: boolean;
  prefix: string;
}

interface UseQuickGenerateResult {
  busy: boolean;
  /** Used by the popover's port step. */
  generate: (host: string, status: ProbeStatus, protocol: string, useTls: boolean) => Promise<void>;
  /** Used by the dedicated wildcard popover. TLS-only by design. */
  generateWildcard: (host: string, protocol: string, prefix: string) => Promise<void>;
}

/**
 * Encapsulates the "pick random proxy → build link → copy → toast"
 * pipeline that's used by both the Quick Generate popover (with
 * optional wildcard prefix) and the dedicated Wildcard popover (TLS
 * only). Extracted as a hook so neither popover component has to
 * duplicate the busy flag, the "empty proxy list" guard, or the
 * toast-message logic.
 */
export function useQuickGenerate({
  pickRandomProxy,
  useWildcard,
  prefix,
}: UseQuickGenerateArgs): UseQuickGenerateResult {
  const [busy, setBusy] = useState(false);

  const generate = useCallback(
    async (host: string, status: ProbeStatus, protocol: string, useTls: boolean) => {
      const proxy = pickRandomProxy();
      if (!proxy) {
        showError('Daftar proxy belum dimuat. Tunggu sebentar atau refresh halaman.');
        return;
      }

      setBusy(true);
      try {
        const sni = buildSni(host, useWildcard, prefix);
        const url = buildProxyUrl(proxy, sni, protocol, useTls ? 443 : 80);
        await navigator.clipboard.writeText(url);
        showSuccess(buildSuccessMessage(protocol, status, proxy.country, sni, host));
      } catch {
        showError('Gagal generate / menyalin config.');
      } finally {
        setBusy(false);
      }
    },
    [pickRandomProxy, useWildcard, prefix]
  );

  const generateWildcard = useCallback(
    async (host: string, protocol: string, wcPrefix: string) => {
      const proxy = pickRandomProxy();
      if (!proxy) {
        showError('Daftar proxy belum dimuat. Tunggu sebentar atau refresh halaman.');
        return;
      }

      setBusy(true);
      try {
        const fullHost = `${wcPrefix.trim() || 'support'}.${host}`;
        const url = buildProxyUrl(proxy, fullHost, protocol, 443);
        await navigator.clipboard.writeText(url);
        showSuccess(`✅ ${protocol.toUpperCase()} via ${fullHost} (wildcard) disalin!`);
      } catch {
        showError('Gagal generate / menyalin config wildcard.');
      } finally {
        setBusy(false);
      }
    },
    [pickRandomProxy]
  );

  return { busy, generate, generateWildcard };
}