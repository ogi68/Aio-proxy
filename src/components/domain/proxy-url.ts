import { PROXY_UUID } from '@/constants/config';

export interface ProxyEndpoint {
  proxyIP: string;
  proxyPort: string;
  country: string;
  org: string;
}

/**
 * Build a `vmess://` / `vless://` / `trojan://` / `ss://` link for a
 * random proxy + the chosen bug/SNI host. Used by both Quick Generate
 * (any host) and the dedicated Wildcard popover (prefixed host).
 *
 * The path encodes which specific proxy to route to on the upstream
 * reverse-proxy: `/<ip>-<port>` (e.g. `/103.151.226-443`). This lets
 * the user share a config URL that uniquely identifies the backend
 * without exposing it in the Host header / SNI (which can be a
 * Cloudflare-fronted domain).
 *
 * @param host - the SNI / Host header value. Can be a plain domain
 *   (`zoom.us`) or a prefixed one (`support.zoom.us`). NEVER the
 *   random proxy IP — that's encoded only in the path.
 */
export function buildProxyUrl(
  proxy: ProxyEndpoint,
  host: string,
  protocol: string,
  port: number
): string {
  const proxyPath = `/${proxy.proxyIP}-${proxy.proxyPort}`;

  if (protocol === 'vmess') {
    const vmessConfig = {
      v: '2',
      ps: `${proxy.country} ${proxy.org}`,
      add: host,
      port: port.toString(),
      id: PROXY_UUID,
      aid: '0',
      scy: 'zero',
      net: 'ws',
      type: 'none',
      host,
      path: proxyPath,
      tls: port === 443 ? 'tls' : '',
      sni: port === 443 ? host : '',
    };
    return `vmess://${btoa(JSON.stringify(vmessConfig))}`;
  }

  const uri = new URL(`${protocol}://${host}`);
  uri.port = port.toString();
  uri.username = protocol === 'ss' ? btoa(`none:${PROXY_UUID}`) : PROXY_UUID;
  uri.searchParams.set('encryption', 'none');
  uri.searchParams.set('type', 'ws');
  uri.searchParams.set('host', host);
  uri.searchParams.set('path', proxyPath);
  uri.searchParams.set('security', port === 443 ? 'tls' : 'none');
  if (!(port === 80 && protocol === 'vless')) uri.searchParams.set('sni', host);
  uri.hash = `${proxy.country} ${proxy.org}`;
  return uri.toString();
}

/**
 * Build the SNI string from a host + optional wildcard prefix. Empty
 * prefix is treated as "off" so callers don't need to special-case it.
 */
export function buildSni(host: string, useWildcard: boolean, prefix: string): string {
  if (!useWildcard) return host;
  const trimmed = prefix.trim();
  if (!trimmed) return host;
  return `${trimmed}.${host}`;
}