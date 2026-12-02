/**
 * Полный массив конфигураций серверов (SERVERS) для WLVPN.
 * Каждая конфигурация содержит `remarks` и `meta: { serverDescription: "WLVPN" }`,
 * а также корректные блоки `inbounds`, `outbounds` и `routing`.
 */

const BASE_INBOUNDS = [
  {
    tag: "socks-in",
    port: 10808,
    listen: "127.0.0.1",
    protocol: "socks",
    settings: {
      auth: "noauth",
      udp: true
    },
    sniffing: {
      enabled: true,
      destOverride: ["http", "tls", "quic"]
    }
  },
  {
    tag: "http-in",
    port: 10809,
    listen: "127.0.0.1",
    protocol: "http",
    settings: {},
    sniffing: {
      enabled: true,
      destOverride: ["http", "tls", "quic"]
    }
  }
];

// Глубокое клонирование (structuredClone с фолбэком)
const deepClone = (obj) => {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(obj);
    } catch (_) {}
  }
  return JSON.parse(JSON.stringify(obj));
};

// Фабрики вместо общих ссылок
const makeBaseInbounds = () => deepClone(BASE_INBOUNDS);
const makeDirectOutbound = () => ({ tag: "direct", protocol: "freedom", settings: {} });
const makeBlockOutbound = () => ({ tag: "block", protocol: "blackhole", settings: {} });

/**
 * Собирает из всех серверов уникальные прокси-аутбаунды,
 * помечая приоритетные теги белого списка префиксом `wl-prio-`.
 */
function buildAutoSelectorOutbounds() {
  const proxyOutbounds = [];
  const seenTags = new Set(["direct", "block", "to-t5res"]);
  const whitelistSelectors = [];
  const otherSelectors = [];

  for (const srv of SERVERS) {
    if (!srv || !Array.isArray(srv.outbounds)) continue;
    const isWhitelistSrv = String(srv.remarks || srv.name || "").includes("Белый список");

    for (const ob of srv.outbounds) {
      if (!ob || typeof ob !== "object") continue;
      if (!ob.tag || seenTags.has(ob.tag)) continue;
      if (ob.protocol === "freedom" || ob.protocol === "blackhole" || ob.protocol === "loopback") continue;

      const clonedOb = deepClone(ob);
      const isWhitelistNode = isWhitelistSrv || String(clonedOb.tag).startsWith("whitelist-");

      if (isWhitelistNode) {
        const prioTag = `wl-prio-${clonedOb.tag}`;
        clonedOb.tag = prioTag;
        seenTags.add(prioTag);
        proxyOutbounds.push(clonedOb);
        whitelistSelectors.push(prioTag);
      } else {
        seenTags.add(clonedOb.tag);
        proxyOutbounds.push(clonedOb);
        otherSelectors.push(clonedOb.tag);
      }
    }
  }

  return {
    proxyOutbounds,
    whitelistSelectors,
    otherSelectors,
    allSelectors: [...whitelistSelectors, ...otherSelectors]
  };
}

function createAutoSelectServerConfig() {
  const { proxyOutbounds, whitelistSelectors, otherSelectors, allSelectors } = buildAutoSelectorOutbounds();
  const balancers = [
    {
      tag: "balancer-auto-whitelist",
      selector: whitelistSelectors.length ? whitelistSelectors : allSelectors,
      strategy: { type: "leastPing" }
    }
  ];

  if (otherSelectors.length > 0) {
    balancers.push({
      tag: "balancer-auto-all",
      selector: allSelectors,
      strategy: { type: "leastPing" }
    });
  }

  const rules = [
    { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
    { type: "field", network: "tcp,udp", balancerTag: "balancer-auto-whitelist" }
  ];

  if (otherSelectors.length > 0) {
    rules.push({ type: "field", network: "tcp,udp", balancerTag: "balancer-auto-all" });
  }

  const firstProxy = proxyOutbounds[0] || {};
  const firstVnext = firstProxy?.settings?.vnext?.[0] || null;

  return {
    remarks: "⚡ Авто-выбор",
    name: "⚡ Авто-выбор",
    address: firstVnext?.address || firstProxy?.settings?.address || "46.8.21.89",
    port: Number(firstVnext?.port || firstProxy?.settings?.port || 12443) || 12443,
    protocol: firstProxy?.protocol || "vless",
    meta: {
      serverDescription: "WLVPN",
      serverName: "⚡ Авто-выбор",
      name: "⚡ Авто-выбор"
    },
    log: { loglevel: "warning" },
    dns: {
      hosts: {
        "ads.x5.ru": "91.206.100.25",
        "ligastavok.ru": "178.248.232.191",
        "sub-edge-05-1g.whitenw.net": "185.86.145.223",
        "sub-edge-08-1g.xrent.cloud": "87.242.94.254"
      },
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: allSelectors,
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers,
      rules
    },
    outbounds: [
      ...proxyOutbounds,
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  };
}

export const SERVERS = [
  // 🇫🇮 Финляндия
  {
    remarks: "🇫🇮 Финляндия",
    name: "🇫🇮 Финляндия",
    address: "5249cex.fi22.h1clayd.shop",
    port: 443,
    protocol: "vless",
    meta: { serverDescription: "WLVPN", serverName: "🇫🇮 Финляндия", name: "🇫🇮 Финляндия" },
    log: { loglevel: "warning" },
    dns: {
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: ["fi-"],
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [
        {
          tag: "balancer-fi",
          selector: ["fi-"],
          strategy: { type: "leastPing" }
        }
      ],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: "balancer-fi" }
      ]
    },
    outbounds: [
      {
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "5249cex.fi22.h1clayd.shop",
              port: 443,
              users: [
                {
                  id: "4aada363-d023-4477-8639-6cdb77c0cad2",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "5249cex.fi22.h1clayd.shop",
            publicKey: "drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU",
            shortId: "c17d0b74515aa2f0",
            fingerprint: "firefox"
          },
          xhttpSettings: {
            mode: "auto",
            path: "/7d8f175d0ff9"
          }
        },
        tag: "fi-1"
      },
      {
        protocol: "hysteria",
        settings: {
          address: "fi22.h1cloud.cfd",
          port: 25275,
          version: 2
        },
        streamSettings: {
          network: "hysteria",
          hysteriaSettings: {
            version: 2,
            auth: "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          security: "tls",
          tlsSettings: {
            serverName: "5249cex.fi22.h1clayd.shop",
            enableSessionResumption: false,
            fingerprint: "firefox",
            alpn: ["h3"],
            pinnedPeerCertSha256: "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b"
          }
        },
        tag: "fi-2"
      },
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  },

  // 🇳🇱 Нидерланды
  {
    remarks: "🇳🇱 Нидерланды",
    name: "🇳🇱 Нидерланды",
    address: "b3a336x.nl4.h1clayd.click",
    port: 443,
    protocol: "vless",
    meta: { serverDescription: "WLVPN", serverName: "🇳🇱 Нидерланды", name: "🇳🇱 Нидерланды" },
    log: { loglevel: "warning" },
    dns: {
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: ["nl-"],
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [
        {
          tag: "balancer-nl",
          selector: ["nl-"],
          strategy: { type: "leastPing" }
        }
      ],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: "balancer-nl" }
      ]
    },
    outbounds: [
      {
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "b3a336x.nl4.h1clayd.click",
              port: 443,
              users: [
                {
                  id: "4aada363-d023-4477-8639-6cdb77c0cad2",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "b3a336x.nl4.h1clayd.click",
            publicKey: "wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw",
            shortId: "812078ae7a98e6c3",
            fingerprint: "firefox"
          },
          xhttpSettings: {
            mode: "auto",
            path: "/73a604831147"
          }
        },
        tag: "nl-1"
      },
      {
        protocol: "hysteria",
        settings: {
          address: "nl4.h1cloud.club",
          port: 25094,
          version: 2
        },
        streamSettings: {
          network: "hysteria",
          hysteriaSettings: {
            version: 2,
            auth: "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          security: "tls",
          tlsSettings: {
            serverName: "defc63t.nl4.h1clayd.click",
            enableSessionResumption: false,
            fingerprint: "firefox",
            alpn: ["h3"],
            pinnedPeerCertSha256: "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f"
          }
        },
        tag: "nl-2"
      },
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  },

  // 🇩🇪 Германия
  {
    remarks: "🇩🇪 Германия",
    name: "🇩🇪 Германия",
    address: "e1efc1x.de21.h1clayd.click",
    port: 443,
    protocol: "vless",
    meta: { serverDescription: "WLVPN", serverName: "🇩🇪 Германия", name: "🇩🇪 Германия" },
    log: { loglevel: "warning" },
    dns: {
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: ["de-"],
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [
        {
          tag: "balancer-de",
          selector: ["de-"],
          strategy: { type: "leastPing" }
        }
      ],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: "balancer-de" }
      ]
    },
    outbounds: [
      {
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "e1efc1x.de21.h1clayd.click",
              port: 443,
              users: [
                {
                  id: "4aada363-d023-4477-8639-6cdb77c0cad2",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "e1efc1x.de21.h1clayd.click",
            publicKey: "7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc",
            shortId: "8335dd4034be5e1b",
            fingerprint: "firefox"
          },
          xhttpSettings: {
            mode: "auto",
            path: "/57a72367c7ef"
          }
        },
        tag: "de-1"
      },
      {
        protocol: "hysteria",
        settings: {
          address: "de21.h1cloud.biz",
          port: 25537,
          version: 2
        },
        streamSettings: {
          network: "hysteria",
          hysteriaSettings: {
            version: 2,
            auth: "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          security: "tls",
          tlsSettings: {
            serverName: "5f9abbt.de21.h1clayd.click",
            enableSessionResumption: false,
            fingerprint: "firefox",
            alpn: ["h3"],
            pinnedPeerCertSha256: "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d"
          }
        },
        tag: "de-2"
      },
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  },

  // 🇵🇱 Польша
  {
    remarks: "🇵🇱 Польша",
    name: "🇵🇱 Польша",
    address: "7cda73x.pl14.h1clayd.shop",
    port: 443,
    protocol: "vless",
    meta: { serverDescription: "WLVPN", serverName: "🇵🇱 Польша", name: "🇵🇱 Польша" },
    log: { loglevel: "warning" },
    dns: {
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    routing: {
      domainStrategy: "AsIs",
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", outboundTag: "pl-1" }
      ]
    },
    outbounds: [
      {
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "7cda73x.pl14.h1clayd.shop",
              port: 443,
              users: [
                {
                  id: "4aada363-d023-4477-8639-6cdb77c0cad2",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "7cda73x.pl14.h1clayd.shop",
            publicKey: "eh9acFkkfYy01WbQ9MS2ngudKJBFLUADJ9ROz8kqjTA",
            shortId: "f5be5d6f5080b2ac",
            fingerprint: "firefox"
          },
          xhttpSettings: {
            mode: "auto",
            path: "/a56a303affaf"
          }
        },
        tag: "pl-1"
      },
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  },

  // 🇪🇸 Испания
  {
    remarks: "🇪🇸 Испания",
    name: "🇪🇸 Испания",
    address: "7c5fbcx.es4.h1clayd.click",
    port: 443,
    protocol: "vless",
    meta: { serverDescription: "WLVPN", serverName: "🇪🇸 Испания", name: "🇪🇸 Испания" },
    log: { loglevel: "warning" },
    dns: {
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    inbounds: makeBaseInbounds(),
    observatory: {
      subjectSelector: ["es-"],
      probeURL: "https://www.gstatic.com/generate_204",
      probeInterval: "1m",
      enableConcurrency: true
    },
    routing: {
      domainStrategy: "AsIs",
      balancers: [
        {
          tag: "balancer-es",
          selector: ["es-"],
          strategy: { type: "leastPing" }
        }
      ],
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: "balancer-es" }
      ]
    },
    outbounds: [
      {
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "7c5fbcx.es4.h1clayd.click",
              port: 443,
              users: [
                {
                  id: "4aada363-d023-4477-8639-6cdb77c0cad2",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            serverName: "7c5fbcx.es4.h1clayd.click",
            publicKey: "Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w",
            shortId: "38c2f6bfa90702d5",
            fingerprint: "firefox"
          },
          xhttpSettings: {
            mode: "auto",
            path: "/2c010424dfa0"
          }
        },
        tag: "es-1"
      },
      {
        protocol: "hysteria",
        settings: {
          address: "es4b.h1cloud.club",
          port: 25639,
          version: 2
        },
        streamSettings: {
          network: "hysteria",
          hysteriaSettings: {
            version: 2,
            auth: "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          security: "tls",
          tlsSettings: {
            serverName: "e900bbt.es4.h1clayd.click",
            enableSessionResumption: false,
            fingerprint: "firefox",
            alpn: ["h3"],
            pinnedPeerCertSha256: "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e"
          }
        },
        tag: "es-2"
      },
      makeDirectOutbound(),
      makeBlockOutbound()
    ]
  },

  // 🇷🇺 Белый список #1
  {
    remarks: "🇷🇺 Белый список #1",
    name: "🇷🇺 Белый список #1",
    address: "46.8.21.89",
    port: 12443,
    protocol: "vless",
    log: { loglevel: "warning" },
    meta: { serverDescription: "WLVPN", serverName: "🇷🇺 Белый список #1", name: "🇷🇺 Белый список #1" },
    burstObservatory: {
      pingConfig: {
        connectivity: "",
        destination: "https://www.gstatic.com/generate_204",
        interval: "5m",
        sampling: 1,
        timeout: "5s"
      },
      subjectSelector: ["whitelist-"]
    },
    inbounds: [
      {
        tag: "socks-in",
        port: 10808,
        listen: "127.0.0.1",
        protocol: "socks",
        settings: {
          auth: "noauth",
          udp: true
        },
        sniffing: {
          enabled: true,
          destOverride: ["http", "tls", "quic"],
          routeOnly: false
        }
      },
      {
        tag: "http-in",
        port: 10809,
        listen: "127.0.0.1",
        protocol: "http",
        settings: {
          allowTransparent: false
        },
        sniffing: {
          enabled: true,
          destOverride: ["http", "tls", "quic"],
          routeOnly: false
        }
      },
      {
        tag: "in-t5res",
        port: 10829,
        listen: "127.0.0.1",
        protocol: "dokodemo-door",
        settings: {
          followRedirect: true,
          network: "tcp,udp"
        },
        sniffing: {
          enabled: true,
          destOverride: ["http", "tls", "quic"],
          routeOnly: true
        }
      }
    ],
    dns: {
      hosts: {
        "ads.x5.ru": "91.206.100.25",
        "ligastavok.ru": "178.248.232.191",
        "sub-edge-05-1g.whitenw.net": "185.86.145.223",
        "sub-edge-08-1g.xrent.cloud": "87.242.94.254"
      },
      servers: ["1.1.1.1", "1.0.0.1"],
      queryStrategy: "UseIP"
    },
    routing: {
      domainMatcher: "hybrid",
      domainStrategy: "IPIfNonMatch",
      balancers: [
        {
          tag: "balancer-whitelist",
          selector: ["whitelist-"],
          fallbackTag: "to-t5res",
          strategy: {
            type: "leastLoad",
            settings: {
              baselines: ["400ms", "1s"],
              expected: 3,
              maxRTT: "2s",
              tolerance: 0.3
            }
          }
        }
      ],
      rules: [
        { type: "field", network: "udp", port: "443", outboundTag: "block" },
        { type: "field", domain: ["geosite:private", "geosite:category-ru"], outboundTag: "direct" },
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", network: "tcp,udp", balancerTag: "balancer-whitelist" }
      ]
    },
    outbounds: [
      {
        tag: "whitelist-1",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "46.8.21.89",
              port: 12443,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "chrome",
            publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
            serverName: "ligastavok.ru",
            shortId: "f28145401b4f633a",
            spiderX: "/"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      {
        tag: "whitelist-2",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "sub-edge-05-1g.whitenw.net",
              port: 20001,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "chrome",
            publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
            serverName: "ligastavok.ru",
            shortId: "f28145401b4f633a",
            spiderX: "/"
          },
          sockopt: {
            domainStrategy: "UseIP"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      {
        tag: "whitelist-3",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "sub-edge-08-1g.xrent.cloud",
              port: 10488,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "chrome",
            publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
            serverName: "ligastavok.ru",
            shortId: "f28145401b4f633a",
            spiderX: "/"
          },
          sockopt: {
            domainStrategy: "UseIP"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      {
        tag: "whitelist-4",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "sub-edge-08-1g.xrent.cloud",
              port: 10488,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          finalmask: {
            tcp: [
              {
                settings: {
                  delay: "0",
                  length: "10-20",
                  packets: "tlshello"
                },
                type: "fragment"
              }
            ]
          },
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "firefox",
            publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs",
            serverName: "ads.x5.ru",
            shortId: "ab465f2860d26fa9",
            spiderX: "/"
          },
          sockopt: {
            domainStrategy: "UseIP"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      {
        tag: "whitelist-5",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "sub-edge-05-1g.whitenw.net",
              port: 20001,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          finalmask: {
            tcp: [
              {
                settings: {
                  delay: "0",
                  length: "10-20",
                  packets: "tlshello"
                },
                type: "fragment"
              }
            ]
          },
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "firefox",
            publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs",
            serverName: "ads.x5.ru",
            shortId: "ab465f2860d26fa9",
            spiderX: "/"
          },
          sockopt: {
            domainStrategy: "UseIP"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      {
        tag: "whitelist-6",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "46.8.21.89",
              port: 12443,
              users: [
                {
                  id: "6c2f9546-1508-4d08-aa1d-c8871265899f",
                  encryption: "none",
                  flow: ""
                }
              ]
            }
          ]
        },
        streamSettings: {
          network: "xhttp",
          security: "reality",
          realitySettings: {
            fingerprint: "chrome",
            publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
            serverName: "ligastavok.ru",
            shortId: "f28145401b4f633a",
            spiderX: "/"
          },
          xhttpSettings: {
            host: "",
            mode: "auto",
            path: "/"
          }
        }
      },
      makeDirectOutbound(),
      makeBlockOutbound(),
      {
        tag: "to-t5res",
        protocol: "loopback",
        settings: {
          inboundTag: "in-t5res"
        }
      }
    ]
  }
];

SERVERS.unshift(createAutoSelectServerConfig());

/**
 * Возвращает полный массив конфигураций серверов.
 * @returns {Array<Object>}
 */
export function getServers() {
  try {
    if (!Array.isArray(SERVERS)) return [];
    return SERVERS.map((cfg) => {
      if (!cfg || typeof cfg !== "object") return null;
      const cloned = deepClone(cfg);

      cloned.remarks = cloned.remarks || cloned.name || "WLVPN";
      cloned.name = cloned.name || cloned.remarks;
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
        serverDescription: "WLVPN",
        serverName: cloned.meta?.serverName || cloned.name,
        name: cloned.meta?.name || cloned.name
      };

      return cloned;
    }).filter(Boolean);
  } catch (_) {
    return [];
  }
}

/**
 * Возвращает полные конфигурации серверов с фильтрацией по remarks / tag.
 * @param {Object} [options]
 * @param {string} [options.remark]
 * @param {string} [options.tag]
 * @returns {Array<Object>}
 */
export function getFullServerConfigs(options = {}) {
  const list = getServers();
  const remarkFilter = String(options?.remark || "").trim().toLowerCase();
  const tagFilter = String(options?.tag || "").trim().toLowerCase();

  return list
    .filter((cfg) => {
      if (remarkFilter && !String(cfg.remarks || "").toLowerCase().includes(remarkFilter)) {
        return false;
      }
      if (tagFilter) {
        const outbounds = Array.isArray(cfg.outbounds) ? cfg.outbounds : [];
        const hasTag = outbounds.some((ob) => String(ob?.tag || "").toLowerCase() === tagFilter);
        if (!hasTag) return false;
      }
      return true;
    })
    .map((cfg) => cfg);
}