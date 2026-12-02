export const SERVERS = [
  // 🇫🇮 Финляндия (fi-1, fi-2)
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

  // 🇳🇱 Нидерланды (nl-1, nl-2)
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

  // 🇩🇪 Германия (de-1, de-2)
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

  // 🇵🇱 Польша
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

  // 🇪🇸 Испания (es-1, es-2)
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

  // 🇷🇺 Белый список #1 (whitelist-1..whitelist-6)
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

  // Служебные аутбаунды маршрутизации
  {
    tag: "direct",
    protocol: "freedom",
    settings: {}
  },
  {
    tag: "block",
    protocol: "blackhole",
    settings: {}
  },
  {
    tag: "to-t5res",
    protocol: "loopback",
    settings: {
      inboundTag: "in-t5res"
    }
  }
];

/**
 * Возвращает актуальный массив серверов.
 * @returns {Array<Object>}
 */
export function getServers() {
  try {
    return Array.isArray(SERVERS) ? SERVERS : [];
  } catch (_) {
    return [];
  }
}