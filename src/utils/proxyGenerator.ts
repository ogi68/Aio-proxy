import { getRandomDomain, fetchDomains } from './domains';
import { PROXY_UUID, ACTIVE_PROXY_LIST_URL } from '@/constants/config';

const proxyUrl = ACTIVE_PROXY_LIST_URL;

export type DomainMode = 'random' | 'off' | string;

export interface ProxyGeneratorParams {
  format: string;
  tls: string;
  country: string;
  limit: string;
  bug: string;
  wildcard: string;
  domain: DomainMode;
}

export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = (Math.random() * 16) | 0,
      v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  const offset = 0x1f1e6;
  const base = 0x41;
  const firstChar = countryCode.toUpperCase().charCodeAt(0) - base + offset;
  const secondChar = countryCode.toUpperCase().charCodeAt(1) - base + offset;
  return String.fromCodePoint(firstChar, secondChar);
}

export function resolveDomain(domain: DomainMode): string {
  if (domain === 'off') return '';
  if (domain && domain !== 'random') return domain;
  try {
    return getRandomDomain();
  } catch {
    return '';
  }
}

export async function generateProxyConfig(params: ProxyGeneratorParams): Promise<string> {
  await fetchDomains();
  const resolvedDomain = resolveDomain(params.domain);

  try {
    const response = await fetch(proxyUrl);
    const data = await response.text();
    const lines = data.split('\n').filter((line) => line.trim() !== '');

    const configurations: string[] = [];
    const countries = params.country ? params.country.split(',') : [];
    const limits = params.limit ? params.limit.split(',').map((limit) => parseInt(limit, 10)) : [];
    let counter = 1;

    if (countries.length === 0 || (countries.length === 1 && countries[0] === '')) {
      const generalLimit = limits[0] || 10;
      let processedCount = 0;

      for (const line of lines) {
        if (processedCount >= generalLimit) break;
        const [ip, port, countryCode, ...organizationArr] = line.split(',');
        const organization = organizationArr.join(',').trim();

        const config = generateSingleProxyConfig({
          ip,
          port,
          countryCode,
          organization,
          counter,
          params,
          domain: resolvedDomain,
        });

        if (config) {
          configurations.push(config);
          counter++;
          processedCount++;
        }
      }
    } else {
      countries.forEach((country, index) => {
        const limit = limits[index] || lines.length;
        let countryCount = 0;

        for (const line of lines) {
          const [ip, port, countryCode, ...organizationArr] = line.split(',');
          const organization = organizationArr.join(',').trim();
          if (country.trim().toLowerCase() !== countryCode.trim().toLowerCase()) continue;
          if (countryCount >= limit) break;

          const config = generateSingleProxyConfig({
            ip,
            port,
            countryCode,
            organization,
            counter,
            params,
            domain: resolvedDomain,
          });

          if (config) {
            configurations.push(config);
            counter++;
            countryCount++;
          }
        }
      });
    }

    return generateFinalConfig(configurations, params.format);
  } catch (error) {
    console.error('Error generating proxy config:', error);
    throw new Error('Gagal mengambil data proxy. Pastikan koneksi internet Anda stabil.');
  }
}

interface SingleConfigArgs {
  ip: string;
  port: string;
  countryCode: string;
  organization: string;
  counter: number;
  params: ProxyGeneratorParams;
  domain: string;
}

function generateSingleProxyConfig({
  ip,
  port,
  countryCode,
  organization,
  counter,
  params,
  domain,
}: SingleConfigArgs): string | null {
  // Use the shared UUID constant instead of generating a fresh one per
  // call — that way the same generator run produces consistent user
  // identifiers across all rows in the batch, which is also how the
  // domain quick-generate and proxy card flows already work.
  const uuid = PROXY_UUID;
  const portValue = params.tls === 'true' ? '443' : '80';
  const securityValue = params.tls === 'true' ? 'tls' : 'none';
  const bugHost = params.bug || 'seranggamu.coid';
  const flagEmoji = getFlagEmoji(countryCode);
  const proxyPath = `/${ip}-${port}`;

  const selectedDomain = domain || '';
  const sni = selectedDomain
    ? params.wildcard === 'true'
      ? `${bugHost}.${selectedDomain}`
      : selectedDomain
    : bugHost;
  const host = sni;

  switch (params.format) {
    case 'vless':
      return `vless://${uuid}@${bugHost}:${portValue}?encryption=none&security=${securityValue}&sni=${sni}&fp=randomized&type=ws&host=${host}&path=${encodeURIComponent(proxyPath)}#${counter}-${flagEmoji}${countryCode} ${organization}`;
    case 'trojan':
      return `trojan://${uuid}@${bugHost}:${portValue}?path=${encodeURIComponent(proxyPath)}&security=${securityValue}&encryption=none&host=${host}&fp=randomized&type=ws&sni=${sni}#${counter}-${flagEmoji}${countryCode} ${organization}`;
    case 'clash-vless':
      return `- name: "${flagEmoji}-${organization}-${countryCode.toUpperCase()}-${counter}"
  type: vless
  server: ${bugHost}
  port: ${portValue}
  uuid: ${uuid}
  cipher: none
  tls: ${params.tls === 'true'}
  skip-cert-verify: true
  servername: ${sni}
  network: ws
  ws-opts:
    path: ${proxyPath}
    headers:
      Host: ${host}`;
    case 'clash-trojan':
      return `- name: "${flagEmoji}-${organization}-${countryCode}-${counter}"
  type: trojan
  server: ${bugHost}
  port: ${portValue}
  uuid: ${uuid}
  password: ${uuid}
  tls: ${params.tls === 'true'}
  sni: ${sni}
  network: ws
  ws-opts:
    path: ${proxyPath}
    headers:
      Host: ${host}`;
    default:
      return null;
  }
}

function generateFinalConfig(configurations: string[], format: string): string {
  if (configurations.length === 0) {
    return 'Tidak ada konfigurasi proxy yang dihasilkan. Silakan periksa parameter Anda.';
  }

  if (format === 'clash-vless' || format === 'clash-trojan') {
    const proxyGroupProxies = configurations
      .map((config) => {
        const match = config.match(/name: "(.+?)"/);
        return match ? `  - ${match[1]}` : `  - Proxy`;
      })
      .join('\n');

    return `# Generated by AIO Proxy Generator
port: 7890
socks-port: 7891
allow-lan: false
mode: Rule
log-level: info
dns:
  enable: true
  ipv6: true
  respect-rules: true
  enhanced-mode: fake-ip
  nameserver:
    - https://dns.google/dns-query
    - https://dns.adguard.com/dns-query
  proxy-server-nameserver:
    - https://dns.google/dns-query
    - https://dns.adguard.com/dns-query
       
proxies:
${configurations.join('\n\n')}

proxy-groups:
- name: SPEEDTEST ⚡
  type: select
  disable-udp: false
  url: http://www.gstatic.com/generate_204
  interval: 10
  proxies:
  - DIRECT
  - FALLBACK ⚡
  - AUTO SELECT ⚡
  - LOADBALANCE ⚡
${proxyGroupProxies}
        
- name: TCP-UMUM 🌏
  type: select
  disable-udp: false
  proxies:
  - DIRECT
  - FALLBACK ⚡
  - AUTO SELECT ⚡
  - LOADBALANCE ⚡
${proxyGroupProxies}
        
- name: UDP-GAME 🎮
  type: select
  disable-udp: false
  proxies:
  - DIRECT
  - FALLBACK ⚡
  - AUTO SELECT ⚡
  - LOADBALANCE ⚡
${proxyGroupProxies}
               
- name: NSFW ❌
  type: select
  disable-udp: false
  proxies:
  - REJECT
  - DIRECT
  - FALLBACK ⚡
  - AUTO SELECT ⚡
  - LOADBALANCE ⚡
${proxyGroupProxies}
        
- name: IKLAN 🛡
  type: select
  disable-udp: false
  proxies:
  - REJECT
  - DIRECT
  - FALLBACK ⚡
  - AUTO SELECT ⚡
  - LOADBALANCE ⚡
${proxyGroupProxies}

- name: AUTO SELECT ⚡
  type: url-test
  url: https://www.gstatic.com/generate_204
  interval: 300
  lazy: false  
  hidden: true
  proxies:
${proxyGroupProxies}

- name: FALLBACK ⚡
  type: fallback
  strategy: round-robin
  disable-udp: false
  url: http://www.gstatic.com/generate_204
  interval: 10
  hidden: true
  proxies:
${proxyGroupProxies}

- name: LOADBALANCE ⚡
  type: load-balance
  strategy: round-robin
  disable-udp: false
  hidden: true
  proxies:
${proxyGroupProxies}

rules:
- GEOSITE,category-ads-all,IKLAN 🛡
- GEOSITE,category-porn,NSFW ❌
- GEOSITE,speedtest,SPEEDTEST ⚡
- NETWORK,TCP,TCP-UMUM 🌏
- NETWORK,UDP,UDP-GAME 🎮`;
  } else {
    return configurations.join('\n');
  }
}