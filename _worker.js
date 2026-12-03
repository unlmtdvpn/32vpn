// ==================== ЛОКАЦИИ ====================
export const LOCATIONS = [
  {
    remarks: "🇦🇹 Австрия", prefix: "at", priority: true,
    nodes: [
      {
        protocol: "vless",
        settings: { vnext: [{ address: "at1.example.com", port: 443, users: [{ id: "REPLACE-UUID", encryption: "none", flow: "" }] }] },
        streamSettings: {
          network: "xhttp", security: "reality",
          realitySettings: { serverName: "at1.example.com", publicKey: "REPLACE_PUBKEY", shortId: "REPLACE_SHORTID", fingerprint: "firefox" },
          xhttpSettings: { mode: "auto", path: "/" }
        }
      }
    ]
  },
  {
    remarks: "🇫🇮 Финляндия", prefix: "fi",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "5249cex.fi22.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "5249cex.fi22.h1clayd.shop", publicKey: "drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU", shortId: "c17d0b74515aa2f0", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/7d8f175d0ff9" } } },
      { protocol: "hysteria", settings: { address: "fi22.h1cloud.cfd", port: 25275, version: 2 }, streamSettings: { network: "hysteria", hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" }, security: "tls", tlsSettings: { serverName: "5249cex.fi22.h1clayd.shop", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b" } } }
    ]
  },
  {
    remarks: "🇳🇱 Нидерланды", prefix: "nl",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "b3a336x.nl4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "b3a336x.nl4.h1clayd.click", publicKey: "wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw", shortId: "812078ae7a98e6c3", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/73a604831147" } } },
      { protocol: "hysteria", settings: { address: "nl4.h1cloud.club", port: 25094, version: 2 }, streamSettings: { network: "hysteria", hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" }, security: "tls", tlsSettings: { serverName: "defc63t.nl4.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f" } } }
    ]
  },
  {
    remarks: "🇷🇺 YouTube без рекламы", prefix: "yt",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "0a5f20x.msk4.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "0a5f20x.msk4.h1clayd.shop", publicKey: "mQ2pTx_8V8PVbAuomSl5b8KpdWUv3l1qVDLZYvc6Vik", shortId: "046cd3192cdecee0", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/991657c4a6c5" } } },
      { protocol: "hysteria", settings: { address: "msk4.h1cloud.asia", port: 25316, version: 2 }, streamSettings: { network: "hysteria", hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" }, security: "tls", tlsSettings: { serverName: "a4d17dt.msk4.h1clayd.shop", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "329b42575f1f3896396b1a2894bcbe775cee77caff55def479a513f4f2749c2c" } } }
    ]
  },
  {
    remarks: "🇩🇪 Германия", prefix: "de",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "e1efc1x.de21.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "e1efc1x.de21.h1clayd.click", publicKey: "7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc", shortId: "8335dd4034be5e1b", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/57a72367c7ef" } } },
      { protocol: "hysteria", settings: { address: "de21.h1cloud.biz", port: 25537, version: 2 }, streamSettings: { network: "hysteria", hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" }, security: "tls", tlsSettings: { serverName: "5f9abbt.de21.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d" } } }
    ]
  },
  {
    remarks: "🇵🇱 Польша", prefix: "pl",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "7cda73x.pl14.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "7cda73x.pl14.h1clayd.shop", publicKey: "eh9acFkkfYy01WbQ9MS2ngudKJBFLUADJ9ROz8kqjTA", shortId: "f5be5d6f5080b2ac", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/a56a303affaf" } } }
    ]
  },
  {
    remarks: "🇪🇸 Испания", prefix: "es",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "7c5fbcx.es4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "7c5fbcx.es4.h1clayd.click", publicKey: "Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w", shortId: "38c2f6bfa90702d5", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/2c010424dfa0" } } },
      { protocol: "hysteria", settings: { address: "es4b.h1cloud.club", port: 25639, version: 2 }, streamSettings: { network: "hysteria", hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" }, security: "tls", tlsSettings: { serverName: "e900bbt.es4.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e" } } }
    ]
  }
];

// ==================== БАЗА (только валидные поля, без tail) ====================
const INBOUNDS = [
  { tag: "socks-in", port: 10808, listen: "127.0.0.1", protocol: "socks", settings: { auth: "noauth", udp: true }, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] } },
  { tag: "http-in", port: 10809, listen: "127.0.0.1", protocol: "http", settings: {}, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] } }
];

const DNS = { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" };
const TAIL = [
  { tag: "direct", protocol: "freedom", settings: {} },
  { tag: "block", protocol: "blackhole", settings: {} }
];

function common(remarks) {
  return {
    remarks,
    meta: { serverDescription: "wlvpn" },
    log: { loglevel: "warning" },
    dns: DNS,
    inbounds: INBOUNDS
  };
}

// ==================== СБОРКА ЛОКАЦИИ ====================
function buildLocation(loc) {
  const sel = loc.prefix + "-";
  const balancerTag = "balancer-" + loc.prefix;
  const outbounds = loc.nodes.map((n, i) => ({ ...n, tag: sel + (i + 1) }));

  if (outbounds.length === 1) {
    return {
      ...common(loc.remarks),
      routing: {
        domainStrategy: "AsIs",
        rules: [
          { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
          { type: "field", network: "tcp,udp", outboundTag: outbounds[0].tag }
        ]
      },
      outbounds: [...outbounds, ...TAIL]
    };
  }

  return {
    ...common(loc.remarks),
    observatory: {
      subjectSelector: [sel],
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [{ tag: balancerTag, selector: [sel], strategy: { type: "leastPing" } }],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag }
      ]
    },
    outbounds: [...outbounds, ...TAIL]
  };
}

// ==================== АВТО ====================
export function buildAuto() {
  const allOutbounds = [];
  LOCATIONS.forEach((l) => l.nodes.forEach((n, i) => allOutbounds.push({ ...n, tag: l.prefix + "-" + (i + 1) })));

  const atSelectors = LOCATIONS.filter((l) => l.priority).map((l) => l.prefix + "-");
  const otherSelectors = LOCATIONS.filter((l) => !l.priority).map((l) => l.prefix + "-");

  const balancers = [];
  if (atSelectors.length) {
    balancers.push({ tag: "balancer-at", selector: atSelectors, fallbackTag: "balancer-rest", strategy: { type: "leastPing" } });
  }
  balancers.push({ tag: "balancer-rest", selector: otherSelectors, strategy: { type: "leastPing" } });

  return {
    ...common("🔁 Авто — Австрия приоритет, иначе самый быстрый"),
    log: { loglevel: "none" },
    burstObservatory: {
      pingConfig: { connectivity: "", destination: "https://www.gstatic.com/generate_204", interval: "1m", sampling: 1, timeout: "5s" },
      subjectSelector: [...atSelectors, ...otherSelectors]
    },
    outbounds: [...allOutbounds, ...TAIL],
    routing: {
      domainMatcher: "hybrid",
      domainStrategy: "IPIfNonMatch",
      balancers,
      rules: [
        { type: "field", network: "udp", port: "443", outboundTag: "block" },
        { type: "field", domain: ["geosite:private", "geosite:category-ru"], outboundTag: "direct" },
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: balancers[0].tag }
      ]
    }
  };
}

// ==================== WHITELIST ====================
const WHITELIST_1 = {
  remarks: "🇷🇺 Белый список #1",
  meta: { serverDescription: "wlvpn" },
  log: { loglevel: "warning" },
  burstObservatory: { pingConfig: { connectivity: "", destination: "https://www.gstatic.com/generate_204", interval: "5m", sampling: 1, timeout: "5s" }, subjectSelector: ["whitelist-"] },
  inbounds: [
    { tag: "socks-in", port: 10808, listen: "127.0.0.1", protocol: "socks", settings: { auth: "noauth", udp: true }, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: false } },
    { tag: "http-in", port: 10809, listen: "127.0.0.1", protocol: "http", settings: { allowTransparent: false }, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: false } },
    { tag: "in-t5res", port: 10829, listen: "127.0.0.1", protocol: "dokodemo-door", settings: { followRedirect: true, network: "tcp,udp" }, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: true } }
  ],
  dns: {
    hosts: { "ads.x5.ru": "91.206.100.25", "ligastavok.ru": "178.248.232.191", "sub-edge-05-1g.whitenw.net": "185.86.145.223", "sub-edge-08-1g.xrent.cloud": "87.242.94.254" },
    servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP"
  },
  routing: {
    domainMatcher: "hybrid", domainStrategy: "IPIfNonMatch",
    balancers: [{ tag: "balancer-whitelist", selector: ["whitelist-"], fallbackTag: "to-t5res", strategy: { type: "leastLoad", settings: { baselines: ["400ms", "1s"], expected: 3, maxRTT: "2s", tolerance: 0.3 } } }],
    rules: [
      { type: "field", network: "udp", port: "443", outboundTag: "block" },
      { type: "field", domain: ["geosite:private", "geosite:category-ru"], outboundTag: "direct" },
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", balancerTag: "balancer-whitelist" }
    ]
  },
  outbounds: [
    { tag: "whitelist-1", protocol: "vless", settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "whitelist-2", protocol: "vless", settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "whitelist-3", protocol: "vless", settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "whitelist-4", protocol: "vless", settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] }, network: "xhttp", security: "reality", realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "whitelist-5", protocol: "vless", settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] }, network: "xhttp", security: "reality", realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "whitelist-6", protocol: "vless", settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
    { tag: "direct", protocol: "freedom", settings: {} },
    { tag: "block", protocol: "blackhole", settings: {} },
    { tag: "to-t5res", protocol: "loopback", settings: { inboundTag: "in-t5res" } }
  ]
};

// ==================== ГЛАВНЫЙ МАССИВ (как твой SERVERS) ====================
export const SERVERS = [
  buildAuto(),                              // 0: auto
  ...LOCATIONS.map((l) => buildLocation(l)),// 1..N: по локациям
  WHITELIST_1                               // последний: whitelist
];

// индексы/имена для /config/<name>
const NAMES = ["auto", ...LOCATIONS.map((l) => l.prefix), "whitelist"];
export const CONFIGS = Object.fromEntries(NAMES.map((n, i) => [n, SERVERS[i]]));

// ==================== ВОРКЕР ====================
function json(data, status = 200, cache = 3600) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${cache}` }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // корень — подсказка
    if (path === '/') {
      return json({
        count: SERVERS.length,
        names: NAMES,
        endpoints: {
          'GET /configs':        'массив полных конфигов (как SERVERS)',
          'GET /configs/names':  'только имена: ["auto","at","fi",...]',
          'GET /config/<name>':  'один конфиг по имени',
          'GET /sub':            'base64 от JSON-массива (формат подписки)'
        }
      });
    }

    // === ГЛАВНОЕ: массив полных конфигов ===
    if (path === '/configs' || path === '/json' || path === '/all') {
      return json(SERVERS);
    }

    // только имена
    if (path === '/configs/names' || path === '/names' || path === '/list') {
      return json(NAMES);
    }

    // один конфиг
    if (path.startsWith('/config/')) {
      const name = path.slice('/config/'.length);
      const cfg = CONFIGS[name];
      if (!cfg) return json({ error: 'not found', available: NAMES }, 404, 60);
      return json(cfg);
    }

    // base64-подписка (некоторые клиенты хотят именно это)
    if (path === '/sub' || path === '/base64') {
      const raw = JSON.stringify(SERVERS);
      // base64 в Workers: btoa не дружит с UTF-8, кодируем через TextEncoder
      const bytes = new TextEncoder().encode(raw);
      let bin = '';
      for (const b of bytes) bin += String.fromCharCode(b);
      const b64 = btoa(bin);
      return new Response(b64, {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }
      });
    }

    return json({ error: 'not found', hint: 'try /' }, 404, 60);
  }
};