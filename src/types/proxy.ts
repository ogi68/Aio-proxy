export type ConfigFormat = 'clash' | 'singbox' | 'v2ray' | 'surfboard';

export interface ProxyInfo {
  type: 'vmess' | 'vless' | 'trojan' | 'shadowsocks';
  name: string;
  originalName?: string;
  server: string;
  port: number;
  uuid?: string;
  alterId?: number;
  cipher?: string;
  tls?: boolean;
  servername?: string;
  network?: string;
  path?: string;
  host?: string;
  password?: string;
  sni?: string;
}

export interface ConversionResult {
  success: boolean;
  config?: string;
  error?: string;
  proxyCount: number;
}

/**
 * The shape returned by useProxyList() and used across the listing
 * pages. Same as ProxyData in ProxyCard — kept here as the canonical
 * type so neither page has to re-declare it.
 */
export interface ProxyData {
  proxyIP: string;
  proxyPort: string;
  country: string;
  org: string;
}

export type ProxyStatus = 'checking' | 'active' | 'inactive' | 'error';

export interface ProxyStatusInfo {
  status: ProxyStatus;
  latency?: string;
}

export type ProxyStatusMap = Record<string, ProxyStatusInfo>;