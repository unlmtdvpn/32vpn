// ==================== ЛОКАЦИИ ====================
export const LOCATIONS = [
  {
    remarks: "🇦🇹 Австрия",
    prefix: "at",
    priority: true,
    nodes: [
      {
        protocol: "vless",
        settings: {
          vnext: [{
            address: "at1.example.com",   // ← ЗАМЕНИ
            port: 443,                     // ← ЗАМЕНИ
            users: [{ id: "REPLACE-UUID", encryption: "none", flow: "" }] // ← ЗАМЕНИ
          }]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "at1.example.com",
            publicKey: "REPLACE_PUBKEY",
            shortId: "REPLACE_SHORTID",
            fingerprint: "firefox"
          },
          xhttpSettings: { mode: "auto", path: "/" }
        }
      }
    ]
  },
  // ==== остальные локации как у тебя ====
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

// ==================== СБОРКА ====================
const BASE = {
  meta: { serverDescription: "wlvpn" },
  log: { loglevel: "warning" },
  dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
  inbounds: [
    { tag: "socks-in", port: 10808, listen: "127.0.0.1", protocol: "socks", settings: { auth: "noauth", udp: true }, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] } },
    { tag: "http-in", port: 10809, listen: "127.0.0.1", protocol: "http", settings: {}, sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] } }
  ],
  tail: [
    { tag: "direct", protocol: "freedom", settings: {} },
    { tag: "block", protocol: "blackhole", settings: {} }
  ]
};

// Один конфиг на локацию: клиент сам мерит пинг через leastPing
function buildLocation(loc) {
  const sel = loc.prefix + "-";
  const balancerTag = "balancer-" + loc.prefix;
  const outbounds = loc.nodes.map((n, i) => ({ ...n, tag: sel + (i + 1) }));

  // один нод — прямой outbound, без балансира
  if (outbounds.length === 1) {
    return {
      remarks: loc.remarks,
      ...BASE,
      routing: {
        domainStrategy: "AsIs",
        rules: [
          { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
          { type: "field", network: "tcp,udp", outboundTag: outbounds[0].tag }
        ]
      },
      outbounds: [...outbounds, ...BASE.tail]
    };
  }

  // несколько нод — клиентский leastPing
  return {
    remarks: loc.remarks,
    ...BASE,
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
    outbounds: [...outbounds, ...BASE.tail]
  };
}

// «Авто»: приоритет AT через два балансира + fallbackTag
export function buildAuto() {
  const allOutbounds = [];
  LOCATIONS.forEach((l) => l.nodes.forEach((n, i) => allOutbounds.push({ ...n, tag: l.prefix + "-" + (i + 1) })));

  const atSelectors = LOCATIONS.filter((l) => l.priority).map((l) => l.prefix + "-");
  const otherSelectors = LOCATIONS.filter((l) => !l.priority).map((l) => l.prefix + "-");

  const balancers = [];
  if (atSelectors.length) {
    balancers.push({
      tag: "balancer-at",
      selector: atSelectors,
      fallbackTag: "balancer-rest",
      strategy: { type: "leastPing" }
    });
  }
  balancers.push({
    tag: "balancer-rest",
    selector: otherSelectors,
    strategy: { type: "leastPing" }
  });

  return {
    remarks: "🔁 Авто — Австрия приоритет, иначе самый быстрый",
    ...BASE,
    log: { loglevel: "none" },
    burstObservatory: {
      pingConfig: {
        connectivity: "",
        destination: "https://www.gstatic.com/generate_204",
        interval: "1m",
        sampling: 1,
        timeout: "5s"
      },
      subjectSelector: [...atSelectors, ...otherSelectors]
    },
    outbounds: [...allOutbounds, ...BASE.tail],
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

const WHITELIST_1 = { /* твой готовый конфиг «Белый список #1» — оставь как был */ };

// ==================== РЕЕСТР КОНФИГОВ ====================
export const CONFIGS = {
  auto: buildAuto(),
  ...Object.fromEntries(LOCATIONS.map((l) => [l.prefix, buildLocation(l)])),
  whitelist: WHITELIST_1,
};

// ==================== ВОРКЕР: только раздаёт конфиги ====================
function json(data, status = 200, cache = 3600) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${cache}`
    }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/' || path === '/configs') {
      return json({
        configs: Object.keys(CONFIGS),
        hint: 'GET /config/<name> — готовый JSON для Xray',
        balance: 'пинг меряет клиент (observatory + leastPing)'
      });
    }

    if (path.startsWith('/config/')) {
      const name = path.slice('/config/'.length);
      const cfg = CONFIGS[name];
      if (!cfg) return json({ error: 'not found', available: Object.keys(CONFIGS) }, 404, 60);
      return json(cfg);
    }

    return json({ error: 'use /configs or /config/<name>' }, 404, 60);
  }
};