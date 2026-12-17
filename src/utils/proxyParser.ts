import { ProxyInfo } from '../types/proxy';

function decodeBase64(str: string): string {
  try {
    return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  } catch (e) {
    return '';
  }
}

// Improved UTF-8 and emoji decoding function
function decodeUTF8(str: string): string {
  try {
    // First try standard URI decoding
    let decoded = decodeURIComponent(escape(str));
    
    // Fix common flag emoji encoding patterns
    decoded = decoded
      .replace(/🇬¬🇬🇧/g, '🇬🇧')
      .replace(/🇬¬/g, '🇬')
      .replace(/🇺¬🇸/g, '🇺🇸')
      .replace(/🇮¬🇩/g, '🇮🇩')
      .replace(/🇸¬🇬/g, '🇸🇬')
      .replace(/🇯¬🇵/g, '🇯🇵')
      .replace(/🇰¬🇷/g, '🇰🇷')
      .replace(/🇩¬🇪/g, '🇩🇪')
      .replace(/🇫¬🇷/g, '🇫🇷')
      .replace(/🇨¬🇦/g, '🇨🇦')
      .replace(/🇦¬🇺/g, '🇦🇺')
      .replace(/🇳¬🇱/g, '🇳🇱')
      .replace(/🇲¬🇾/g, '🇲🇾')
      .replace(/🇹¬🇭/g, '🇹🇭')
      .replace(/🇻¬🇳/g, '🇻🇳')
      .replace(/🇵¬🇭/g, '🇵🇭')
      .replace(/🇮¬🇳/g, '🇮🇳')
      .replace(/🇨¬🇳/g, '🇨🇳')
      .replace(/🇷¬🇺/g, '🇷🇺')
      .replace(/🇧¬🇷/g, '🇧🇷')
      .replace(/🇲¬🇽/g, '🇲🇽')
      .replace(/🇦¬🇷/g, '🇦🇷')
      .replace(/🇨¬🇱/g, '🇨🇱')
      .replace(/🇿¬🇦/g, '🇿🇦')
      .replace(/🇪¬🇬/g, '🇪🇬')
      .replace(/🇹¬🇷/g, '🇹🇷')
      .replace(/🇦¬🇪/g, '🇦🇪')
      .replace(/🇸¬🇦/g, '🇸🇦')
      .replace(/🇮¬🇱/g, '🇮🇱')
      .replace(/🇮¬🇹/g, '🇮🇹')
      .replace(/🇪¬🇸/g, '🇪🇸')
      .replace(/🇵¬🇹/g, '🇵🇹')
      .replace(/🇨¬🇭/g, '🇨🇭')
      .replace(/🇦¬🇹/g, '🇦🇹')
      .replace(/🇧¬🇪/g, '🇧🇪')
      .replace(/🇸¬🇪/g, '🇸🇪')
      .replace(/🇳¬🇴/g, '🇳🇴')
      .replace(/🇩¬🇰/g, '🇩🇰')
      .replace(/🇫¬🇮/g, '🇫🇮')
      .replace(/🇵¬🇱/g, '🇵🇱')
      .replace(/🇨¬🇿/g, '🇨🇿')
      .replace(/🇭¬🇺/g, '🇭🇺')
      .replace(/🇷¬🇴/g, '🇷🇴')
      .replace(/🇧¬🇬/g, '🇧🇬')
      .replace(/🇭¬🇷/g, '🇭🇷')
      .replace(/🇸¬🇮/g, '🇸🇮')
      .replace(/🇸¬🇰/g, '🇸🇰')
      .replace(/🇱¬🇹/g, '🇱🇹')
      .replace(/🇱¬🇻/g, '🇱🇻')
      .replace(/🇪¬🇪/g, '🇪🇪')
      .replace(/🇺¬🇦/g, '🇺🇦')
      .replace(/🇧¬🇾/g, '🇧🇾')
      .replace(/🇲¬🇩/g, '🇲🇩')
      .replace(/🇷¬🇸/g, '🇷🇸')
      .replace(/🇧¬🇦/g, '🇧🇦')
      .replace(/🇲¬🇰/g, '🇲🇰')
      .replace(/🇦¬🇱/g, '🇦🇱')
      .replace(/🇲¬🇪/g, '🇲🇪')
      .replace(/🇽¬🇰/g, '🇽🇰')
      .replace(/🇭¬🇰/g, '🇭🇰')
      .replace(/🇹¬🇼/g, '🇹🇼');
    
    return decoded;
  } catch (e) {
    try {
      let fallback = str;
      const flagPatterns = [
        { pattern: /🇬¬🇬🇧/g, replacement: '🇬🇧' },
        { pattern: /🇺¬🇸/g, replacement: '🇺🇸' },
        { pattern: /🇮¬🇩/g, replacement: '🇮🇩' },
        { pattern: /🇸¬🇬/g, replacement: '🇸🇬' },
        { pattern: /🇯¬🇵/g, replacement: '🇯🇵' },
        { pattern: /🇰¬🇷/g, replacement: '🇰🇷' },
        { pattern: /🇩¬🇪/g, replacement: '🇩🇪' },
        { pattern: /🇫¬🇷/g, replacement: '🇫🇷' },
        { pattern: /🇨¬🇦/g, replacement: '🇨🇦' },
        { pattern: /🇦¬🇺/g, replacement: '🇦🇺' },
        { pattern: /🇳¬🇱/g, replacement: '🇳🇱' },
        { pattern: /🇲¬🇾/g, replacement: '🇲🇾' },
        { pattern: /🇹¬🇭/g, replacement: '🇹🇭' },
        { pattern: /🇻¬🇳/g, replacement: '🇻🇳' },
        { pattern: /🇵¬🇭/g, replacement: '🇵🇭' },
        { pattern: /🇮¬🇳/g, replacement: '🇮🇳' },
        { pattern: /🇨¬🇳/g, replacement: '🇨🇳' },
        { pattern: /🇷¬🇺/g, replacement: '🇷🇺' },
        { pattern: /🇭¬🇰/g, replacement: '🇭🇰' },
        { pattern: /🇹¬🇼/g, replacement: '🇹🇼' }
      ];
      
      flagPatterns.forEach(({ pattern, replacement }) => {
        fallback = fallback.replace(pattern, replacement);
      });
      
      return fallback;
    } catch (e2) {
      return str;
    }
  }
}

function parseVMess(link: string): ProxyInfo | null {
  try {
    const vmessJson = JSON.parse(decodeBase64(link.split('://')[1]));
    const rawName = vmessJson.ps || 'vmess-proxy';
    const decodedName = decodeUTF8(rawName);
    
    return {
      type: 'vmess',
      name: decodedName,
      originalName: decodedName,
      server: vmessJson.add,
      port: parseInt(vmessJson.port) || 443,
      uuid: vmessJson.id || '',
      alterId: parseInt(vmessJson.aid) || 0,
      cipher: vmessJson.scy || '',
      tls: vmessJson.tls === 'tls',
      servername: vmessJson.sni || vmessJson.host || vmessJson.add,
      network: vmessJson.net || 'ws',
      path: vmessJson.path || '/',
      host: vmessJson.host || vmessJson.add
    };
  } catch (e) {
    return null;
  }
}

function parseVLESS(link: string): ProxyInfo | null {
  try {
    const [mainPart, namePart] = link.split('#');
    const rawName = namePart || 'vless-proxy';
    const name = decodeUTF8(rawName);
    
    const withoutProtocol = mainPart.split('://')[1];
    const [uuidAndServer, queryString] = withoutProtocol.split('?');
    const [uuid, serverAndPath] = uuidAndServer.split('@');
    
    const serverPortMatch = serverAndPath.match(/^([^:]+):(\d+)(.*)$/);
    if (!serverPortMatch) throw new Error('Invalid format');
    
    const server = serverPortMatch[1];
    const port = parseInt(serverPortMatch[2]);
    const pathPart = serverPortMatch[3] || '/';
    const params = new URLSearchParams(queryString || '');
    
    return {
      type: 'vless',
      name: name,
      originalName: name,
      server: server,
      port: port,
      uuid: uuid,
      cipher: params.get('encryption') || '',
      tls: params.get('security') === 'tls',
      servername: params.get('sni') || params.get('host') || server,
      network: params.get('type') || 'tcp',
      path: decodeURIComponent(params.get('path') || pathPart),
      host: params.get('host') || server
    };
  } catch (e) {
    return null;
  }
}

function parseTrojan(link: string): ProxyInfo | null {
  try {
    const trojanParts = link.split('://')[1].split('@');
    const password = trojanParts[0];
    const serverPort = trojanParts[1].split('#')[0].split(':');
    const params = new URLSearchParams(link.split('?')[1]);
    const rawName = link.split('#')[1] || 'trojan-proxy';
    const name = decodeUTF8(rawName);
    
    return {
      type: 'trojan',
      name: name,
      originalName: name,
      server: serverPort[0],
      port: parseInt(serverPort[1]),
      password: password,
      cipher: '',
      sni: params.get('sni') || serverPort[0],
      network: params.get('type') || 'tcp',
      path: params.get('path') || '/',
      host: params.get('host') || serverPort[0]
    };
  } catch (e) {
    return null;
  }
}

function parseShadowsocks(link: string): ProxyInfo | null {
  try {
    const ssParts = link.split('://')[1].split('@');
    const methodPass = decodeBase64(ssParts[0]).split(':');
    const serverPort = ssParts[1].split('#')[0].split(':');
    const rawName = link.split('#')[1] || 'ss-proxy';
    const name = decodeUTF8(rawName);
    
    return {
      type: 'shadowsocks',
      name: name,
      originalName: name,
      server: serverPort[0],
      port: parseInt(serverPort[1]),
      cipher: methodPass[0],
      password: methodPass[1]
    };
  } catch (e) {
    return null;
  }
}

export function parseProxyLink(link: string): ProxyInfo | null {
  if (link.startsWith('vmess://')) return parseVMess(link);
  if (link.startsWith('vless://')) return parseVLESS(link);
  if (link.startsWith('trojan://')) return parseTrojan(link);
  if (link.startsWith('ss://')) return parseShadowsocks(link);
  return null;
}

export function parseMultipleProxyLinks(input: string): ProxyInfo[] {
  const lines = input.split('\n').map(line => line.trim()).filter(line => line);
  const proxyInfos: ProxyInfo[] = [];
  
  for (const line of lines) {
    const proxyInfo = parseProxyLink(line);
    if (proxyInfo) proxyInfos.push(proxyInfo);
  }
  
  const nameCount: { [key: string]: number } = {};
  return proxyInfos.map(info => {
    const originalName = info.originalName || info.name;
    nameCount[originalName] = (nameCount[originalName] || 0) + 1;
    
    if (nameCount[originalName] > 1) {
      return {
        ...info,
        name: `${originalName} (${nameCount[originalName]})`
      };
    }
    return info;
  });
}