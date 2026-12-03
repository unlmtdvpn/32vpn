// ============================================================
// КОНФИГУРАЦИИ СЕРВЕРОВ WLVPN (Xray / JSON подписки)
// ============================================================

const BASE_INBOUNDS = [
  {
    tag: "socks-in", port: 10808, listen: "127.0.0.1", protocol: "socks",
    settings: { auth: "noauth", udp: true },
    sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] }
  },
  {
    tag: "http-in", port: 10809, listen: "127.0.0.1", protocol: "http",
    settings: {},
    sniffing: { enabled: true, destOverride: ["http", "tls", "quic"] }
  }
];

const BASE_INBOUNDS_WL = [
  {
    tag: "socks-in", port: 10808, listen: "127.0.0.1", protocol: "socks",
    settings: { auth: "noauth", udp: true },
    sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: false }
  },
  {
    tag: "http-in", port: 10809, listen: "127.0.0.1", protocol: "http",
    settings: { allowTransparent: false },
    sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: false }
  },
  {
    tag: "in-t5res", port: 10829, listen: "127.0.0.1", protocol: "dokodemo-door",
    settings: { followRedirect: true, network: "tcp,udp" },
    sniffing: { enabled: true, destOverride: ["http", "tls", "quic"], routeOnly: true }
  }
];

const deepClone = (obj) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(obj); } catch (_) {}
  }
  return JSON.parse(JSON.stringify(obj));
};

const makeBaseInbounds  = () => deepClone(BASE_INBOUNDS);
const makeWlInbounds    = () => deepClone(BASE_INBOUNDS_WL);
const makeDirectOutbound = () => ({ tag: "direct", protocol: "freedom", settings: {} });
const makeBlockOutbound  = () => ({ tag: "block", protocol: "blackhole", settings: {} });
const makeToT5res        = () => ({ tag: "to-t5res", protocol: "loopback", settings: { inboundTag: "in-t5res" } });
const rename = (ob, newTag) => ({ ...deepClone(ob), tag: newTag });

const OUTBOUNDS_FI = [
  {
    tag: "fi-1", protocol: "vless",
    settings: { vnext: [{ address: "5249cex.fi22.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "5249cex.fi22.h1clayd.shop", publicKey: "drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU", shortId: "c17d0b74515aa2f0", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/7d8f175d0ff9" }
    }
  },
  {
    tag: "fi-2", protocol: "hysteria",
    settings: { address: "fi22.h1cloud.cfd", port: 25275, version: 2 },
    streamSettings: {
      network: "hysteria",
      hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" },
      security: "tls",
      tlsSettings: { serverName: "5249cex.fi22.h1clayd.shop", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b" }
    }
  }
];

const OUTBOUNDS_NL = [
  {
    tag: "nl-1", protocol: "vless",
    settings: { vnext: [{ address: "b3a336x.nl4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "b3a336x.nl4.h1clayd.click", publicKey: "wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw", shortId: "812078ae7a98e6c3", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/73a604831147" }
    }
  },
  {
    tag: "nl-2", protocol: "hysteria",
    settings: { address: "nl4.h1cloud.club", port: 25094, version: 2 },
    streamSettings: {
      network: "hysteria",
      hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" },
      security: "tls",
      tlsSettings: { serverName: "defc63t.nl4.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f" }
    }
  }
];

const OUTBOUNDS_YT = [
  {
    tag: "yt-1", protocol: "vless",
    settings: { vnext: [{ address: "0a5f20x.msk4.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "0a5f20x.msk4.h1clayd.shop", publicKey: "mQ2pTx_8V8PVbAuomSl5b8KpdWUv3l1qVDLZYvc6Vik", shortId: "046cd3192cdecee0", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/991657c4a6c5" }
    }
  },
  {
    tag: "yt-2", protocol: "hysteria",
    settings: { address: "msk4.h1cloud.asia", port: 25316, version: 2 },
    streamSettings: {
      network: "hysteria",
      hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" },
      security: "tls",
      tlsSettings: { serverName: "a4d17dt.msk4.h1clayd.shop", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "329b42575f1f3896396b1a2894bcbe775cee77caff55def479a513f4f2749c2c" }
    }
  }
];

const OUTBOUNDS_DE = [
  {
    tag: "de-1", protocol: "vless",
    settings: { vnext: [{ address: "e1efc1x.de21.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "e1efc1x.de21.h1clayd.click", publicKey: "7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc", shortId: "8335dd4034be5e1b", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/57a72367c7ef" }
    }
  },
  {
    tag: "de-2", protocol: "hysteria",
    settings: { address: "de21.h1cloud.biz", port: 25537, version: 2 },
    streamSettings: {
      network: "hysteria",
      hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" },
      security: "tls",
      tlsSettings: { serverName: "5f9abbt.de21.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d" }
    }
  }
];

const OUTBOUNDS_PL = [
  {
    tag: "pl-1", protocol: "vless",
    settings: { vnext: [{ address: "7cda73x.pl14.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "7cda73x.pl14.h1clayd.shop", publicKey: "eh9acFkkfYy01WbQ9MS2ngudKJBFLUADJ9ROz8kqjTA", shortId: "f5be5d6f5080b2ac", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/a56a303affaf" }
    }
  }
];

const OUTBOUNDS_ES = [
  {
    tag: "es-1", protocol: "vless",
    settings: { vnext: [{ address: "7c5fbcx.es4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { serverName: "7c5fbcx.es4.h1clayd.click", publicKey: "Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w", shortId: "38c2f6bfa90702d5", fingerprint: "firefox" },
      xhttpSettings: { mode: "auto", path: "/2c010424dfa0" }
    }
  },
  {
    tag: "es-2", protocol: "hysteria",
    settings: { address: "es4b.h1cloud.club", port: 25639, version: 2 },
    streamSettings: {
      network: "hysteria",
      hysteriaSettings: { version: 2, auth: "4aada363-d023-4477-8639-6cdb77c0cad2" },
      security: "tls",
      tlsSettings: { serverName: "e900bbt.es4.h1clayd.click", enableSessionResumption: false, fingerprint: "firefox", alpn: ["h3"], pinnedPeerCertSha256: "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e" }
    }
  }
];

const OUTBOUNDS_WL = [
  {
    tag: "whitelist-1", protocol: "vless",
    settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  },
  {
    tag: "whitelist-2", protocol: "vless",
    settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" },
      sockopt: { domainStrategy: "UseIP" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  },
  {
    tag: "whitelist-3", protocol: "vless",
    settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" },
      sockopt: { domainStrategy: "UseIP" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  },
  {
    tag: "whitelist-4", protocol: "vless",
    settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] },
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" },
      sockopt: { domainStrategy: "UseIP" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  },
  {
    tag: "whitelist-5", protocol: "vless",
    settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] },
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" },
      sockopt: { domainStrategy: "UseIP" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  },
  {
    tag: "whitelist-6", protocol: "vless",
    settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] },
    streamSettings: {
      network: "xhttp", security: "reality",
      realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" },
      xhttpSettings: { host: "", mode: "auto", path: "/" }
    }
  }
];

const OUTBOUND_WL_RES_1 = {
  tag: "wl-res-1", protocol: "vless",
  settings: {
    vnext: [{
      address: "87.228.32.195", port: 8443,
      users: [{ id: "5aecea31-5891-40ab-9014-39becd480137", encryption: "none", level: 8, flow: "xtls-rprx-vision" }]
    }]
  },
  streamSettings: {
    network: "tcp", security: "reality",
    realitySettings: {
      show: false, fingerprint: "firefox", serverName: "www.rutube.ru",
      shortId: "6de5bbcd91609d2f", spiderX: "/",
      password: "1ybyzbrhLRTR6tVC9w3IrNSuAPQG7KUJpzfUztUnYTc",
      publicKey: "1ybyzbrhLRTR6tVC9w3IrNSuAPQG7KUJpzfUztUnYTc"
    }
  }
};

const SERVER_GERQIX = {
  remarks: "Белый список #2 (резерв)",
  meta: { serverDescription: "wlvpn" },
  log: {
    loglevel: "error"
  },
  inbounds: [
    {
      tag: "in-bkfujz",
      port: 10808,
      listen: "127.0.0.1",
      protocol: "mixed",
      settings: {
        auth: "noauth",
        udp: true
      },
      sniffing: {
        enabled: true,
        destOverride: [
          "http",
          "tls",
          "quic"
        ],
        routeOnly: true
      }
    },
    {
      tag: "tun-in",
      protocol: "tun",
      settings: {
        name: "wwan99",
        mtu: 8500,
        gateway: [
          "198.18.0.1/16"
        ],
        dns: [
          "1.1.1.1",
          "8.8.8.8"
        ]
      },
      sniffing: {
        enabled: true,
        destOverride: [
          "http",
          "tls",
          "quic"
        ],
        routeOnly: true
      }
    }
  ],
  outbounds: [
    {
      tag: "proxy",
      protocol: "vless",
      settings: {
        vnext: [
          {
            address: "formroom.gerqix.online",
            port: 443,
            users: [
              {
                id: "b2a8917d-0771-4b21-9a89-38bd57065c02",
                encryption: "none",
                level: 8
              }
            ]
          }
        ]
      },
      streamSettings: {
        network: "xhttp",
        security: "tls",
        tlsSettings: {
          serverName: "formroom.gerqix.online",
          fingerprint: "firefox",
          alpn: [
            "h2",
            "http/1.1"
          ]
        },
        xhttpSettings: {
          path: "/content/updates/",
          host: "formroom.gerqix.online",
          mode: "packet-up",
          extra: {
            seqKey: "part",
            headers: {
              Accept: "*/*",
              Origin: "https://formroom.gerqix.online",
              Referer: "https://formroom.gerqix.online/",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
              "Cache-Control": "no-cache",
              "Sec-Fetch-Dest": "empty",
              "Sec-Fetch-Mode": "cors",
              "Sec-Fetch-Site": "same-origin",
              "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7"
            },
            xPaddingKey: "x_padding",
            seqPlacement: "query",
            sessionIDKey: "sid",
            uplinkDataKey: "x_data",
            xPaddingBytes: "128-256",
            sessionIDTable: "Base62",
            xPaddingHeader: "X-Padding",
            sessionIDLength: "24-32",
            uplinkChunkSize: "2048-2048",
            uplinkHTTPMethod: "GET",
            xPaddingObfsMode: true,
            xPaddingPlacement: "cookie",
            scMaxBufferedPosts: 100,
            scMaxEachPostBytes: "1536-1536",
            sessionIDPlacement: "query",
            uplinkDataPlacement: "cookie",
            scMinPostsIntervalMs: "60-75",
            scStreamUpServerSecs: "75-210",
            SessionIDKey: "sid",
            SessionIDPlacement: "query"
          }
        }
      }
    },
    {
      tag: "direct",
      protocol: "freedom",
      settings: {
        ipsBlocked: []
      },
      streamSettings: {
        sockopt: {
          domainStrategy: "ForceIP"
        }
      }
    },
    {
      tag: "block",
      protocol: "blackhole",
      settings: {}
    },
    {
      tag: "dns-out",
      protocol: "dns"
    },
    {
      tag: "incy-private-dns-block",
      protocol: "blackhole"
    }
  ],
  routing: {
    domainStrategy: "AsIs",
    rules: [
      {
        type: "field",
        inboundTag: [
          "in-bkfujz",
          "tun-in"
        ],
        network: "tcp,udp",
        port: "853",
        outboundTag: "incy-private-dns-block"
      },
      {
        inboundTag: [
          "domestic_dns"
        ],
        outboundTag: "direct",
        type: "field"
      },
      {
        inboundTag: [
          "wg_bootstrap_dns"
        ],
        outboundTag: "direct",
        type: "field"
      },
      {
        inboundTag: [
          "dns"
        ],
        outboundTag: "proxy",
        type: "field"
      },
      {
        port: "53",
        outboundTag: "dns-out",
        type: "field"
      }
    ]
  },
  dns: {
    queryStrategy: "UseIP",
    tag: "dns",
    servers: [
      "1.1.1.1",
      "8.8.8.8"
    ]
  },
  policy: {
    levels: {
      "8": {
        connIdle: 300,
        downlinkOnly: 4,
        handshake: 3,
        uplinkOnly: 2,
        bufferSize: 3,
        statsUserDownlink: false,
        statsUserUplink: false,
        statsUserOnline: false
      }
    },
    system: {
      "statsInboundDownlink": true,
      "statsInboundUplink": true,
      "statsOutboundDownlink": true,
      "statsOutboundUplink": true
    }
  },
  stats: {}
};

const AUTO_CONFIG = {
  remarks: "🔁 Авто - самый быстрый",
  meta: { serverDescription: "wlvpn" },
  log: { loglevel: "none" },
  burstObservatory: {
    pingConfig: {
      connectivity: "",
      destination: "https://www.gstatic.com/generate_204",
      interval: "5m", sampling: 1, timeout: "5s"
    },
    subjectSelector: ["whitelist-", "wl-res-1", "t1lte", "t5res", "fi-", "nl-", "yt-", "de-", "pl-", "es-"]
  },
  dns: {
    hosts: {
      "ads.x5.ru": "91.206.100.25",
      "ligastavok.ru": "178.248.232.191",
      "sub-edge-05-1g.whitenw.net": "185.86.145.223",
      "sub-edge-08-1g.xrent.cloud": "87.242.94.254"
    },
    queryStrategy: "UseIP",
    servers: ["1.1.1.1", "1.0.0.1"]
  },
  inbounds: [
    { listen: "127.0.0.1", port: 10808, protocol: "socks", settings: { auth: "noauth", udp: true }, sniffing: { destOverride: ["http", "tls", "quic"], enabled: true, routeOnly: false }, tag: "socks" },
    { listen: "127.0.0.1", port: 10809, protocol: "http", settings: { allowTransparent: false }, sniffing: { destOverride: ["http", "tls", "quic"], enabled: true, routeOnly: false }, tag: "http" },
    { listen: "127.0.0.1", port: 10829, protocol: "dokodemo-door", settings: { followRedirect: true, network: "tcp,udp" }, sniffing: { destOverride: ["http", "tls", "quic"], enabled: true, routeOnly: true }, tag: "in-t5res" }
  ],
  outbounds: [
    rename(OUTBOUNDS_WL[0], "t1lte"),
    rename(OUTBOUNDS_WL[1], "t1lte-2"),
    rename(OUTBOUNDS_WL[3], "t1lte-3"),
    rename(OUTBOUNDS_WL[4], "t1lte-4"),
    rename(OUTBOUNDS_WL[0], "t5res"),
    rename(OUTBOUNDS_WL[0], "pingbr"),
    ...deepClone(OUTBOUNDS_FI),
    ...deepClone(OUTBOUNDS_NL),
    ...deepClone(OUTBOUNDS_YT),
    ...deepClone(OUTBOUNDS_DE),
    ...deepClone(OUTBOUNDS_PL),
    ...deepClone(OUTBOUNDS_ES),
    ...deepClone(OUTBOUNDS_WL),
    deepClone(OUTBOUND_WL_RES_1),
    { tag: "direct", protocol: "freedom", streamSettings: { sockopt: { domainStrategy: "ForceIPv4", happyEyeballs: { tryDelayMs: 250 } } } },
    { tag: "block", protocol: "blackhole" },
    makeToT5res()
  ],
  routing: {
    balancers: [
      {
        tag: "b-wl",
        selector: ["whitelist-", "wl-res-1"],
        fallbackTag: "b-fallback",
        strategy: { type: "leastPing" }
      },
      {
        tag: "b-fallback",
        selector: ["t1lte", "t5res", "fi-", "nl-", "yt-", "de-", "pl-", "es-"],
        fallbackTag: "pingbr",
        strategy: { type: "leastLoad", settings: { baselines: ["400ms", "1s"], expected: 3, maxRTT: "2s", tolerance: 0.3 } }
      }
    ],
    domainMatcher: "hybrid",
    domainStrategy: "IPIfNonMatch",
    rules: [
      { type: "field", inboundTag: ["in-t5res"], balancerTag: "b-fallback" },
      { type: "field", network: "udp", port: "443", outboundTag: "block" },
      { type: "field", domain: ["geosite:private", "geosite:category-ru"], outboundTag: "direct" },
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", balancerTag: "b-wl" }
    ]
  }
};

function cloneWithPrefix(sourceConfig, remarks, prefix) {
  const cfg = deepClone(sourceConfig);
  cfg.remarks = remarks;
  cfg.meta = {
    ...(cfg.meta && typeof cfg.meta === "object" ? cfg.meta : {}),
    serverDescription: "wlvpn"
  };

  const reservedTags = new Set(["direct", "block", "to-t5res"]);
  const tagMap = new Map();

  if (Array.isArray(cfg.outbounds)) {
    for (const ob of cfg.outbounds) {
      if (!ob || typeof ob.tag !== "string") continue;
      if (reservedTags.has(ob.tag)) continue;
      const nextTag = `${prefix}${ob.tag}`;
      tagMap.set(ob.tag, nextTag);
      ob.tag = nextTag;
    }
  }

  const mapTag = (val) => {
    if (typeof val !== "string") return val;
    if (reservedTags.has(val)) return val;
    return tagMap.get(val) || `${prefix}${val}`;
  };

  const mapSelector = (sel) => {
    if (!Array.isArray(sel)) return sel;
    return sel.map((item) => {
      if (typeof item !== "string") return item;
      if (tagMap.has(item)) return tagMap.get(item);
      if (item.endsWith("-")) return `${prefix}${item}`;
      return `${prefix}${item}`;
    });
  };

  if (cfg.observatory && Array.isArray(cfg.observatory.subjectSelector)) {
    cfg.observatory.subjectSelector = mapSelector(cfg.observatory.subjectSelector);
  }

  if (cfg.burstObservatory && Array.isArray(cfg.burstObservatory.subjectSelector)) {
    cfg.burstObservatory.subjectSelector = mapSelector(cfg.burstObservatory.subjectSelector);
  }

  if (cfg.routing) {
    if (Array.isArray(cfg.routing.balancers)) {
      for (const bal of cfg.routing.balancers) {
        if (!bal || typeof bal !== "object") continue;
        if (typeof bal.tag === "string") bal.tag = `${prefix}${bal.tag}`;
        if (Array.isArray(bal.selector)) bal.selector = mapSelector(bal.selector);
        if (typeof bal.fallbackTag === "string" && bal.fallbackTag) {
          bal.fallbackTag = reservedTags.has(bal.fallbackTag) ? bal.fallbackTag : `${prefix}${bal.fallbackTag}`;
        }
      }
    }

    if (Array.isArray(cfg.routing.rules)) {
      for (const rule of cfg.routing.rules) {
        if (!rule || typeof rule !== "object") continue;
        if (typeof rule.outboundTag === "string" && rule.outboundTag) {
          rule.outboundTag = mapTag(rule.outboundTag);
        }
        if (typeof rule.balancerTag === "string" && rule.balancerTag) {
          rule.balancerTag = `${prefix}${rule.balancerTag}`;
        }
      }
    }
  }

  return cfg;
}

function buildCountryAutoServer(remarks, prefix, outboundGroups) {
  const outbounds = [];
  const selectors = [];

  for (const group of outboundGroups) {
    for (const ob of group || []) {
      const cloned = deepClone(ob);
      const nextTag = `${prefix}${cloned.tag}`;
      cloned.tag = nextTag;
      outbounds.push(cloned);
      selectors.push(nextTag);
    }
  }

  outbounds.push(makeDirectOutbound(), makeBlockOutbound());

  const balancerTag = `balancer-${prefix.replace(/-+$/, "")}-auto`;

  return {
    remarks,
    meta: { serverDescription: "wlvpn" },
    log: { loglevel: "warning" },
    dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: selectors,
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [
        {
          tag: balancerTag,
          selector: selectors,
          strategy: { type: "leastPing" }
        }
      ],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag }
      ]
    },
    outbounds
  };
}

const SERVER_FI = {
  remarks: "🇫🇮 Финляндия", meta: { serverDescription: "wlvpn" }, log: { loglevel: "warning" },
  dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
  inbounds: makeBaseInbounds(),
  observatory: { subjectSelector: ["fi-"], probeURL: "https://www.gstatic.com/generate_204", probeInterval: "1m", enableConcurrency: true },
  routing: {
    domainStrategy: "AsIs",
    balancers: [{ tag: "balancer-fi", selector: ["fi-"], strategy: { type: "leastPing" } }],
    rules: [
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", balancerTag: "balancer-fi" }
    ]
  },
  outbounds: [...deepClone(OUTBOUNDS_FI), makeDirectOutbound(), makeBlockOutbound()]
};

const SERVER_NL = {
  remarks: "🇳🇱 Нидерланды", meta: { serverDescription: "wlvpn" }, log: { loglevel: "warning" },
  dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
  inbounds: makeBaseInbounds(),
  observatory: { subjectSelector: ["nl-"], probeURL: "https://www.gstatic.com/generate_204", probeInterval: "1m", enableConcurrency: true },
  routing: {
    domainStrategy: "AsIs",
    balancers: [{ tag: "balancer-nl", selector: ["nl-"], strategy: { type: "leastPing" } }],
    rules: [
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", balancerTag: "balancer-nl" }
    ]
  },
  outbounds: [...deepClone(OUTBOUNDS_NL), makeDirectOutbound(), makeBlockOutbound()]
};

const SERVER_YT = cloneWithPrefix(AUTO_CONFIG, "🇷🇺 LTE,YouTube, Gemini", "yt-auto-");

const SERVER_DE = cloneWithPrefix(SERVER_NL, "🇩🇪 Германия", "de-");

const SERVER_PL = {
  remarks: "🇵🇱 Польша", meta: { serverDescription: "wlvpn" }, log: { loglevel: "warning" },
  dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
  inbounds: makeBaseInbounds(),
  routing: {
    domainStrategy: "AsIs",
    rules: [
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", outboundTag: "pl-1" }
    ]
  },
  outbounds: [...deepClone(OUTBOUNDS_PL), makeDirectOutbound(), makeBlockOutbound()]
};

const SERVER_ES = buildCountryAutoServer("🇪🇸 Испания", "es-", [
  OUTBOUNDS_FI,
  OUTBOUNDS_NL,
  OUTBOUNDS_YT,
  OUTBOUNDS_DE,
  OUTBOUNDS_PL,
  OUTBOUNDS_ES
]);

const SERVER_WL = {
  remarks: "Белый список #1", meta: { serverDescription: "wlvpn" }, log: { loglevel: "warning" },
  burstObservatory: {
    pingConfig: {
      connectivity: "",
      destination: "https://www.gstatic.com/generate_204",
      interval: "5m", sampling: 1, timeout: "5s"
    },
    subjectSelector: ["whitelist-", "gerqix-wl"]
  },
  inbounds: makeWlInbounds(),
  dns: {
    hosts: {
      "ads.x5.ru": "91.206.100.25",
      "ligastavok.ru": "178.248.232.191",
      "sub-edge-05-1g.whitenw.net": "185.86.145.223",
      "sub-edge-08-1g.xrent.cloud": "87.242.94.254",
      "formroom.gerqix.online": "formroom.gerqix.online"
    },
    servers: ["1.1.1.1", "1.0.0.1"],
    queryStrategy: "UseIP"
  },
  routing: {
    domainMatcher: "hybrid",
    domainStrategy: "IPIfNonMatch",
    balancers: [{
      tag: "balancer-whitelist",
      selector: ["whitelist-", "gerqix-wl"],
      fallbackTag: "to-t5res",
      strategy: { type: "leastLoad", settings: { baselines: ["400ms", "1s"], expected: 3, maxRTT: "2s", tolerance: 0.3 } }
    }],
    rules: [
      { type: "field", network: "udp", port: "443", outboundTag: "block" },
      { type: "field", domain: ["geosite:private", "geosite:category-ru"], outboundTag: "direct" },
      { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
      { type: "field", network: "tcp,udp", balancerTag: "balancer-whitelist" }
    ]
  },
  outbounds: [
    ...deepClone(OUTBOUNDS_WL),
    {
      ...deepClone(SERVER_GERQIX.outbounds[0]),
      tag: "gerqix-wl-1"
    },
    makeDirectOutbound(),
    makeBlockOutbound(),
    makeToT5res()
  ]
};

const RAW_SERVERS = [SERVER_FI, SERVER_NL, SERVER_YT, SERVER_DE, SERVER_PL, SERVER_ES, SERVER_WL, SERVER_GERQIX];

export const SERVERS = [deepClone(AUTO_CONFIG), ...RAW_SERVERS];

export function getServers() {
  try {
    if (!Array.isArray(SERVERS)) return [];
    return SERVERS.map((cfg) => {
      if (!cfg || typeof cfg !== "object") return null;
      const cloned = deepClone(cfg);

      cloned.remarks = cloned.remarks || "WLVPN";
      cloned.log = cloned.log || { loglevel: "warning" };
      cloned.dns = cloned.dns || { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" };
      cloned.inbounds = Array.isArray(cloned.inbounds) && cloned.inbounds.length ? cloned.inbounds : makeBaseInbounds();
      cloned.outbounds = Array.isArray(cloned.outbounds) && cloned.outbounds.length ? cloned.outbounds : [];

      cloned.routing = cloned.routing || {
        domainStrategy: "AsIs",
        rules: [
          { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
          { type: "field", network: "tcp,udp", outboundTag: cloned.outbounds[0]?.tag || "direct" }
        ]
      };

      const tags = new Set(cloned.outbounds.map((o) => o?.tag));
      if (!tags.has("direct")) cloned.outbounds.push(makeDirectOutbound());
      if (!tags.has("block")) cloned.outbounds.push(makeBlockOutbound());

      cloned.meta = {
        ...(cloned.meta && typeof cloned.meta === "object" ? cloned.meta : {}),
        serverDescription: "wlvpn"
      };

      return cloned;
    }).filter(Boolean);
  } catch (_) {
    return [];
  }
}

export function getFullServerConfigs(options = {}) {
  const list = getServers();
  const remarkFilter = String(options?.remark || "").trim().toLowerCase();
  const tagFilter = String(options?.tag || "").trim().toLowerCase();

  return list.filter((cfg) => {
    if (remarkFilter && !String(cfg.remarks || "").toLowerCase().includes(remarkFilter)) return false;
    if (tagFilter) {
      const outbounds = Array.isArray(cfg.outbounds) ? cfg.outbounds : [];
      const hasTag = outbounds.some((ob) => String(ob?.tag || "").toLowerCase() === tagFilter);
      if (!hasTag) return false;
    }
    return true;
  });
}