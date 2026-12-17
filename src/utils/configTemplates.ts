import { ProxyInfo, ConfigFormat } from '../types/proxy';

function escapeYamlString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildProxyName(p: ProxyInfo): string {
  const parts: string[] = [];
  if (p.originalName && p.originalName.trim()) parts.push(p.originalName.trim());
  if (p.country) parts.push(p.country.toUpperCase());
  return parts.length > 0 ? parts.join(' | ') : p.name;
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function generateConfig(
  proxies: ProxyInfo[],
  format: ConfigFormat,
  version: string = '1.12.0'
): string {
  if (format === 'clash') return generateClashConfig(proxies);
  if (format === 'singbox') return generateSingboxConfig(proxies, version);
  if (format === 'v2ray') return generateV2rayConfig(proxies);
  if (format === 'surfboard') return generateSurfboardConfig(proxies);
  return "Format not yet fully implemented.";
}

// =============== CLASH (Mihomo / Clash Meta block-style YAML) ===============
function generateClashConfig(proxies: ProxyInfo[]): string {
  const proxyLines: string[] = [];

  for (const p of proxies) {
    const name = escapeYamlString(buildProxyName(p));
    const line = buildClashProxyLine(p, name);
    if (line) proxyLines.push(line);
  }

  const nameList = proxies
    .map(p => `      - "${buildProxyName(p)}"`)
    .join('\n');

  const secret = generateUUID();

  return `mode: rule
mixed-port: 7890
allow-lan: false
log-level: info
ipv6: false
secret: ${secret}
external-controller: 127.0.0.1:17650
dns:
  enable: true
  listen: 127.0.0.1:1053
  ipv6: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter:
  - '*.lan'
  - '*.local'
  - localhost.ptlogin2.qq.com
  - time.windows.com
  - time.nist.gov
  - ntp.aliyun.com
  - ntp1.aliyun.com
  - stun.*
  - '*.stun.*'
  - '*.msftconnecttest.com'
  - '*.msftncsi.com'
  - '*.srv.nintendo.net'
  - '*.stun.playstation.net'
  - xbox.*.microsoft.com
  - '*.xboxlive.com'
  - '*.battlenet.com.cn'
  - '*.battle.net'
  nameserver:
  - 1.1.1.1
  - 8.8.8.8
  fallback:
  - https://dns.google/dns-query
  - https://cloudflare-dns.com/dns-query
profile:
  store-selected: true
  store-fake-ip: false

proxies:
${proxyLines.join('\n\n')}

proxy-groups:
  - name: PROXY
    type: select
    proxies:
      - AUTO
      - FALLBACK
      - LOADBALANCE
      - DIRECT
${nameList}

  - name: AUTO
    type: url-test
    url: http://www.gstatic.com/generate_204
    interval: 300
    tolerance: 50
    proxies:
${nameList}

  - name: FALLBACK
    type: fallback
    url: http://www.gstatic.com/generate_204
    interval: 60
    timeout: 3000
    proxies:
${nameList}

  - name: LOADBALANCE
    type: load-balance
    strategy: round-robin
    url: http://www.gstatic.com/generate_204
    interval: 60
    proxies:
${nameList}

rules:
  - GEOIP,CN,DIRECT
  - MATCH,PROXY`;
}

function buildClashProxyLine(p: ProxyInfo, name: string): string {
  const lines: string[] = [];
  lines.push(`  - name: "${name}"`);
  lines.push(`    type: ${p.type}`);
  lines.push(`    server: ${p.server}`);
  lines.push(`    port: ${p.port}`);

  if (p.type === 'vmess') {
    lines.push(`    uuid: ${p.uuid}`);
    lines.push(`    alterId: ${p.alterId ?? 0}`);
    lines.push(`    cipher: ${p.cipher || 'zero'}`);
  } else if (p.type === 'vless') {
    lines.push(`    uuid: ${p.uuid}`);
  } else if (p.type === 'trojan') {
    lines.push(`    password: ${p.password}`);
  } else if (p.type === 'shadowsocks') {
    lines.push(`    cipher: ${p.cipher || 'chacha20-ietf-poly1305'}`);
    lines.push(`    password: ${p.password}`);
  }

  // udp: vmess/vless = false, trojan/ss = true
  const udp = (p.type === 'vmess' || p.type === 'vless') ? false : true;
  lines.push(`    udp: ${udp}`);
  lines.push(`    tls: ${p.tls ?? false}`);
  lines.push(`    skip-cert-verify: true`);

  if (p.tls) {
    if (p.type === 'vmess' || p.type === 'vless') {
      lines.push(`    servername: ${p.servername || p.server}`);
    } else if (p.type === 'trojan') {
      lines.push(`    sni: ${p.sni || p.servername || p.server}`);
    }
  }

  // VLESS Reality (xtls-rprx-vision)
  if (p.type === 'vless' && p.cipher && p.cipher.startsWith('xtls')) {
    lines.push(`    flow: xtls-rprx-vision`);
  }

  // Network
  const network = p.network || (p.type === 'vless' ? 'tcp' : 'ws');
  lines.push(`    network: ${network}`);

  // Transport
  if (network === 'ws') {
    const host = p.host || p.servername || p.server;
    const path = p.path || '/';

    if (p.type === 'shadowsocks') {
      // Clash Meta: SS+WS via v2ray-plugin
      lines.push(`    plugin: v2ray-plugin`);
      lines.push(`    plugin-opts:`);
      lines.push(`      mode: websocket`);
      lines.push(`      tls: ${p.tls ?? false}`);
      lines.push(`      host: ${host}`);
      lines.push(`      path: ${path}`);
    } else {
      lines.push(`    ws-opts:`);
      lines.push(`      path: ${path}`);
      lines.push(`      headers:`);
      lines.push(`        Host: ${host}`);
    }
  } else if (network === 'grpc') {
    lines.push(`    grpc-opts:`);
    lines.push(`      grpc-service-name: ${p.path || ''}`);
  } else if (network === 'http') {
    lines.push(`    http-opts:`);
    lines.push(`      method: GET`);
    lines.push(`      path:`);
    lines.push(`        - ${p.path || '/'}`);
    lines.push(`      headers:`);
    lines.push(`        Host:`);
    lines.push(`          - ${p.host || p.server}`);
  }

  return lines.join('\n');
}

// =============== SING-BOX ===============
function generateSingboxConfig(proxies: ProxyInfo[], version: string): string {
  const outbounds: any[] = [
    {
      type: "selector",
      tag: "proxy",
      outbounds: ["auto", "direct", ...proxies.map(p => p.name)]
    },
    { type: "urltest", tag: "auto", outbounds: proxies.map(p => p.name), url: "http://www.gstatic.com/generate_204", interval: "3m", tolerance: 50 }
  ];

  for (const p of proxies) {
    const ob = buildSingboxOutbound(p);
    if (ob) outbounds.push(ob);
  }

  outbounds.push({ type: "direct", tag: "direct" });

  const config: any = {
    log: { level: "info" },
    inbounds: [
      { type: "mixed", tag: "mixed-in", listen: "127.0.0.1", listen_port: 2080 },
      { type: "tun", tag: "tun-in", inet4_address: "172.19.0.1/30", auto_route: true, strict_route: true }
    ],
    outbounds,
    route: {
      rules: [
        { geoip: "private", outbound: "direct" }
      ],
      final: "proxy",
      auto_detect_interface: true
    }
  };

  return JSON.stringify(config, null, 2);
}

function buildSingboxOutbound(p: ProxyInfo): any | null {
  const common: any = {
    type: p.type === 'shadowsocks' ? 'shadowsocks' : p.type,
    tag: buildProxyName(p),
    server: p.server,
    server_port: p.port
  };

  if (p.type === 'vmess') {
    common.uuid = p.uuid;
    common.alter_id = p.alterId ?? 0;
    common.security = p.cipher && p.cipher !== '' ? p.cipher : 'auto';
  } else if (p.type === 'vless') {
    common.uuid = p.uuid;
    if (p.cipher && p.cipher.startsWith('xtls')) common.flow = p.cipher;
  } else if (p.type === 'trojan') {
    common.password = p.password;
  } else if (p.type === 'shadowsocks') {
    common.method = p.cipher || 'chacha20-ietf-poly1305';
    common.password = p.password;
  }

  if (p.tls) {
    common.tls = {
      enabled: true,
      server_name: p.servername || p.sni || p.server,
      insecure: true,
      ...(p.network === 'ws' ? { alpn: ['h2', 'http/1.1'] } : {})
    };
  }

  const network = p.network || (p.type === 'vless' ? 'tcp' : 'ws');
  if (network === 'ws') {
    common.transport = {
      type: "ws",
      path: p.path || '/',
      headers: p.host ? { Host: p.host } : undefined
    };
  } else if (network === 'grpc') {
    common.transport = { type: "grpc", service_name: p.path || '' };
  } else if (network === 'http') {
    common.transport = { type: "http", host: p.host ? [p.host] : [], path: p.path || '/' };
  }

  return common;
}

// =============== V2RAY / XRAY ===============
function generateV2rayConfig(proxies: ProxyInfo[]): string {
  const outbounds: any[] = [
    { protocol: "freedom", tag: "direct" }
  ];

  for (const p of proxies) {
    const ob = buildV2rayOutbound(p);
    if (ob) outbounds.push(ob);
  }

  outbounds.push({
    protocol: "vless",
    tag: "proxy",
    proxySettings: { tag: "proxy" }
  });

  const config = {
    log: { loglevel: "warning" },
    dns: { servers: ["1.1.1.1", "8.8.8.8"] },
    inbounds: [
      { port: 1080, protocol: "socks", settings: { auth: "noauth", udp: true }, tag: "socks-in" },
      { port: 8118, protocol: "http", tag: "http-in" }
    ],
    outbounds
  };

  return JSON.stringify(config, null, 2);
}

function buildV2rayOutbound(p: ProxyInfo): any | null {
  const tag = buildProxyName(p);
  const streamSettings = buildV2rayStreamSettings(p);

  if (p.type === 'vmess' || p.type === 'vless') {
    return {
      protocol: p.type,
      tag,
      settings: {
        vnext: [{
          address: p.server,
          port: p.port,
          users: [{
            id: p.uuid,
            alterId: p.type === 'vmess' ? (p.alterId ?? 0) : 0,
            security: p.type === 'vless' ? (p.cipher || 'none') : (p.cipher || 'auto'),
            ...(p.cipher && p.cipher.startsWith('xtls') ? { flow: p.cipher } : {})
          }]
        }]
      },
      streamSettings
    };
  }

  if (p.type === 'trojan') {
    return {
      protocol: "trojan",
      tag,
      settings: {
        servers: [{
          address: p.server,
          port: p.port,
          password: p.password
        }]
      },
      streamSettings
    };
  }

  if (p.type === 'shadowsocks') {
    return {
      protocol: "shadowsocks",
      tag,
      settings: {
        servers: [{
          address: p.server,
          port: p.port,
          method: p.cipher || 'chacha20-ietf-poly1305',
          password: p.password
        }]
      },
      streamSettings
    };
  }

  return null;
}

function buildV2rayStreamSettings(p: ProxyInfo): any {
  const network = p.network || (p.type === 'vless' ? 'tcp' : 'ws');
  const settings: any = { network };

  if (p.tls) {
    settings.security = "tls";
    settings.tlsSettings = {
      serverName: p.servername || p.sni || p.server,
      allowInsecure: true
    };
  }

  if (network === 'ws') {
    settings.wsSettings = {
      path: p.path || '/',
      headers: p.host ? { Host: p.host } : {}
    };
  } else if (network === 'grpc') {
    settings.grpcSettings = {
      serviceName: p.path || ''
    };
  } else if (network === 'http') {
    settings.httpSettings = {
      path: p.path || '/',
      host: p.host ? [p.host] : []
    };
  }

  return settings;
}

// =============== SURFBOARD ===============
function generateSurfboardConfig(proxies: ProxyInfo[]): string {
  const lines: string[] = [];
  const nameList: string[] = [];

  for (const p of proxies) {
    const name = buildProxyName(p);
    nameList.push(name);
    const line = buildSurfboardLine(p, name);
    if (line) lines.push(line);
  }

  return `[General]
dns-server = system, 1.1.1.1, 8.8.8.8

[Proxy]
${lines.join('\n')}

[Proxy Group]
Select = select, Auto, Fallback, LoadBalance, DIRECT${nameList.length > 0 ? ', ' + nameList.join(', ') : ''}
Auto = url-test, ${nameList.join(', ')}, url=http://www.gstatic.com/generate_204, interval=600, tolerance=50
Fallback = fallback, ${nameList.join(', ')}, url=http://www.gstatic.com/generate_204, interval=60
LoadBalance = load-balance, ${nameList.join(', ')}, url=http://www.gstatic.com/generate_204, interval=60

[Rule]
GEOIP,CN,DIRECT
FINAL,Select`;
}

function buildSurfboardLine(p: ProxyInfo, name: string): string | null {
  if (p.type === 'trojan') {
    const tls = p.tls ? ', tls=true' : '';
    return `${name} = trojan, ${p.server}, ${p.port}, password=${p.password}${tls}, sni=${p.sni || p.servername || p.server}, skip-cert-verify=true`;
  }
  if (p.type === 'vmess') {
    const tls = p.tls ? ', tls=true' : '';
    return `${name} = vmess, ${p.server}, ${p.port}, method=${p.cipher || 'chacha20-ietf-poly1305'}, password=${p.uuid}${tls}, ws=true, ws-path=${p.path || '/'}, sni=${p.servername || p.server}`;
  }
  if (p.type === 'vless') {
    return `${name} = vless, ${p.server}, ${p.port}, password=${p.uuid}, ws=true, ws-path=${p.path || '/'}`;
  }
  if (p.type === 'shadowsocks') {
    return `${name} = ss, ${p.server}, ${p.port}, method=${p.cipher || 'chacha20-ietf-poly1305'}, password=${p.password}`;
  }
  return null;
}