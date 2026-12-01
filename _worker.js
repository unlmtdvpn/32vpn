import { LANDING_HTML, PANEL_HTML, subscriptionPage } from "./site.js";
import { ADMIN_HTML, devicesSection } from "./admin.js";
import { handleTelegramUpdate } from "./bot.js";

// ============================================================
// ЯДРО ВОРКЕРА — КОНФИГИ, СЕРВЕРЫ И МАРШРУТЫ
// ============================================================

const LOCATIONS = [
  {
    "remarks": "🇫🇮 Финляндия",
    "prefix": "fi",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "5249cex.fi22.h1clayd.shop",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "5249cex.fi22.h1clayd.shop",
            "publicKey": "drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU",
            "shortId": "c17d0b74515aa2f0",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/7d8f175d0ff9"
          }
        }
      },
      {
        "protocol": "hysteria",
        "settings": {
          "address": "fi22.h1cloud.cfd",
          "port": 25275,
          "version": 2
        },
        "streamSettings": {
          "network": "hysteria",
          "hysteriaSettings": {
            "version": 2,
            "auth": "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          "security": "tls",
          "tlsSettings": {
            "serverName": "5249cex.fi22.h1clayd.shop",
            "enableSessionResumption": false,
            "fingerprint": "firefox",
            "alpn": [
              "h3"
            ],
            "pinnedPeerCertSha256": "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b"
          }
        }
      }
    ]
  },
  {
    "remarks": "🇳🇱 Нидерланды",
    "prefix": "nl",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "b3a336x.nl4.h1clayd.click",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "b3a336x.nl4.h1clayd.click",
            "publicKey": "wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw",
            "shortId": "812078ae7a98e6c3",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/73a604831147"
          }
        }
      },
      {
        "protocol": "hysteria",
        "settings": {
          "address": "nl4.h1cloud.club",
          "port": 25094,
          "version": 2
        },
        "streamSettings": {
          "network": "hysteria",
          "hysteriaSettings": {
            "version": 2,
            "auth": "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          "security": "tls",
          "tlsSettings": {
            "serverName": "defc63t.nl4.h1clayd.click",
            "enableSessionResumption": false,
            "fingerprint": "firefox",
            "alpn": [
              "h3"
            ],
            "pinnedPeerCertSha256": "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f"
          }
        }
      }
    ]
  },
  {
    "remarks": "🇷🇺 YouTube без рекламы",
    "prefix": "yt",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "0a5f20x.msk4.h1clayd.shop",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "0a5f20x.msk4.h1clayd.shop",
            "publicKey": "mQ2pTx_8V8PVbAuomSl5b8KpdWUv3l1qVDLZYvc6Vik",
            "shortId": "046cd3192cdecee0",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/991657c4a6c5"
          }
        }
      },
      {
        "protocol": "hysteria",
        "settings": {
          "address": "msk4.h1cloud.asia",
          "port": 25316,
          "version": 2
        },
        "streamSettings": {
          "network": "hysteria",
          "hysteriaSettings": {
            "version": 2,
            "auth": "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          "security": "tls",
          "tlsSettings": {
            "serverName": "a4d17dt.msk4.h1clayd.shop",
            "enableSessionResumption": false,
            "fingerprint": "firefox",
            "alpn": [
              "h3"
            ],
            "pinnedPeerCertSha256": "329b42575f1f3896396b1a2894bcbe775cee77caff55def479a513f4f2749c2c"
          }
        }
      }
    ]
  },
  {
    "remarks": "🇩🇪 Германия",
    "prefix": "de",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "e1efc1x.de21.h1clayd.click",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "e1efc1x.de21.h1clayd.click",
            "publicKey": "7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc",
            "shortId": "8335dd4034be5e1b",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/57a72367c7ef"
          }
        }
      },
      {
        "protocol": "hysteria",
        "settings": {
          "address": "de21.h1cloud.biz",
          "port": 25537,
          "version": 2
        },
        "streamSettings": {
          "network": "hysteria",
          "hysteriaSettings": {
            "version": 2,
            "auth": "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          "security": "tls",
          "tlsSettings": {
            "serverName": "5f9abbt.de21.h1clayd.click",
            "enableSessionResumption": false,
            "fingerprint": "firefox",
            "alpn": [
              "h3"
            ],
            "pinnedPeerCertSha256": "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d"
          }
        }
      }
    ]
  },
  {
    "remarks": "🇵🇱 Польша",
    "prefix": "pl",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "7cda73x.pl14.h1clayd.shop",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "7cda73x.pl14.h1clayd.shop",
            "publicKey": "eh9acFkkfYy01WbQ9MS2ngudKJBFLUADJ9ROz8kqjTA",
            "shortId": "f5be5d6f5080b2ac",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/a56a303affaf"
          }
        }
      }
    ]
  },
  {
    "remarks": "🇪🇸 Испания",
    "prefix": "es",
    "nodes": [
      {
        "protocol": "vless",
        "settings": {
          "vnext": [
            {
              "address": "7c5fbcx.es4.h1clayd.click",
              "port": 443,
              "users": [
                {
                  "id": "4aada363-d023-4477-8639-6cdb77c0cad2",
                  "encryption": "none",
                  "flow": ""
                }
              ]
            }
          ]
        },
        "streamSettings": {
          "network": "xhttp",
          "security": "reality",
          "realitySettings": {
            "serverName": "7c5fbcx.es4.h1clayd.click",
            "publicKey": "Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w",
            "shortId": "38c2f6bfa90702d5",
            "fingerprint": "firefox"
          },
          "xhttpSettings": {
            "mode": "auto",
            "path": "/2c010424dfa0"
          }
        }
      },
      {
        "protocol": "hysteria",
        "settings": {
          "address": "es4b.h1cloud.club",
          "port": 25639,
          "version": 2
        },
        "streamSettings": {
          "network": "hysteria",
          "hysteriaSettings": {
            "version": 2,
            "auth": "4aada363-d023-4477-8639-6cdb77c0cad2"
          },
          "security": "tls",
          "tlsSettings": {
            "serverName": "e900bbt.es4.h1clayd.click",
            "enableSessionResumption": false,
            "fingerprint": "firefox",
            "alpn": [
              "h3"
            ],
            "pinnedPeerCertSha256": "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e"
          }
        }
      }
    ]
  }
];

function buildLocation(loc) {
  const base = {
    "remarks": loc.remarks,
    "log": { "loglevel": "warning" },
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "inbounds": [
      { "tag": "socks-in", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "auth": "noauth", "udp": true }, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } },
      { "tag": "http-in", "port": 10809, "listen": "127.0.0.1", "protocol": "http", "settings": {}, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } }
    ]
  };
  const tail = [
    { "tag": "direct", "protocol": "freedom", "settings": {} },
    { "tag": "block", "protocol": "blackhole", "settings": {} }
  ];

  if (loc.nodes.length === 1) {
    return {
      ...base,
      "routing": {
        "domainStrategy": "AsIs",
        "rules": [
          { "type": "field", "ip": ["geoip:private"], "outboundTag": "direct" },
          { "type": "field", "network": "tcp,udp", "outboundTag": loc.prefix + "-1" }
        ]
      },
      "outbounds": [{ ...loc.nodes[0], "tag": loc.prefix + "-1" }, ...tail]
    };
  }

  const sel = loc.prefix + "-";
  const balancerTag = "balancer-" + loc.prefix;
  return {
    ...base,
    "observatory": { "subjectSelector": [sel], "probeURL": "https://www.gstatic.com/generate_204", "probeInterval": "1m", "enableConcurrency": true },
    "routing": {
      "domainStrategy": "AsIs",
      "balancers": [{ "tag": balancerTag, "selector": [sel], "strategy": { "type": "leastPing" } }],
      "rules": [
        { "type": "field", "ip": ["geoip:private"], "outboundTag": "direct" },
        { "type": "field", "network": "tcp,udp", "balancerTag": balancerTag }
      ]
    },
    "outbounds": [...loc.nodes.map((n, i) => ({ ...n, "tag": sel + (i + 1) })), ...tail]
  };
}

const WHITELIST_SERVER =
{
    "remarks": "🇪🇺 Белый список",
    "log": { "loglevel": "warning" },
    "inbounds": [
      { "tag": "socks-in", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "auth": "noauth", "udp": true }, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } },
      { "tag": "http-in", "port": 10809, "listen": "127.0.0.1", "protocol": "http", "settings": {}, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } }
    ],
    "dns": {
      "hosts": {
        "ads.x5.ru": "91.206.100.25",
        "ligastavok.ru": "178.248.232.191",
        "sub-edge-05-1g.whitenw.net": "185.86.145.223",
        "sub-edge-08-1g.xrent.cloud": "87.242.94.254"
      },
      "servers": ["1.1.1.1", "1.0.0.1"],
      "queryStrategy": "UseIP"
    },
    "observatory": { "subjectSelector": ["whitelist-"], "probeURL": "https://www.gstatic.com/generate_204", "probeInterval": "1m", "enableConcurrency": true },
    "routing": {
      "domainStrategy": "AsIs",
      "balancers": [{ "tag": "balancer-whitelist", "selector": ["whitelist-"], "strategy": { "type": "leastPing" } }],
      "rules": [
        { "type": "field", "ip": ["geoip:private"], "outboundTag": "direct" },
        { "type": "field", "network": "tcp,udp", "balancerTag": "balancer-whitelist" }
      ]
    },
    "outbounds": [
      { "tag": "whitelist-1", "protocol": "vless", "settings": { "vnext": [{ "address": "assets59.mega-play.app", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "assets59.mega-play.app", "publicKey": "NXuW25g9WpE81q1tjzM_Q5CuiuyNefinY_NWNsMXOUE", "shortId": "4ec1810508cd7623", "spiderX": "/" } } },
      { "tag": "whitelist-2", "protocol": "vless", "settings": { "vnext": [{ "address": "185.178.208.140", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "mlkem768x25519plus.native.0rtt.JYjPCEOhBnNWRbEL_sx8Iugem-txGNW3SGCu7erEjjeWh7eaynlG3fOaUARhcwgergUxMwQA38cOqzR7g-iQ1XS3dWk66oKg3iMdsspWS2WZYomz60ACIwiIPTWoAgBFd6xpjuSGIYpkW8iqWpwFyCaFzPrEJlgM9zW86Je_rYygnBya7IB-CMlIsehWyqu6QZg4_9Mt5vhcmDc_aNq8xBoqeccoTsgHtfqlPIjOXbi6VRk_KTbFiJaZtBicsSywmNoad_MdmqYo5QkmR3dTeNypDIJ0-5O_BQVRhtFXgCauHMJu_lWHZPs-HshWC8wIH5cRgFeillMuKOVYdSA3RON4iImRmfU-H5KBRWau2PrGAhdqjelvpTqpN8VWYnwnpcRAf0xXMlhu3wJK4yiazGVmfgXGm8dCeVfAGuhUfgnN-bRjsQnFnJd7z9IXWVN5xbAK0xx-4pmaL0ZFVMygSTO0L8moN6w4LApr32O3g2SMKztUeOmGKHObuDOGneeDrlUgQXBZAKFOPPl7MsQ2OUJAGelcyHgvctQoFyLBywxFw8tfGTt61nKK0lplX6dHSsI6TeVWvutzksOgMCFG9yIuX3d0TNCM2-Q-vYGaOrUEW4VLTUOEp8PM5uCSIqgIaOUDYUuUVAJzIlkSpkR41YO76vwc2AwIsylMxCB7O8O3YHChlVYl0uW7R3Isv3ajWHutVrbNrZGiIHAQdTUYp0HIUEeC6XTJawAQleet4GRoj0oO-sNkEnxGd6RYLbe-NYxpnLA0K1gBlJIuTfRdYIDEdFdiYaIvBlkCaIFp2rZuSkmJeJIiW4qQgodNxoJpkBlpukVzY4XPkgUPWGBlQZJE8llIweBx8GNgnxWKxux4ikAaSnWB1XQ9tkWxDGtmr6e-sZRRAaJTSXRnW9tsSfyI4QsGIpZxd-pWNHJarRcqrMs_ZtCIfGpu6Bwla5xQYsRF-GYB8eV39tV5hDEwCLuR06YNHnY0HOLIMXwEfZKJ9uuE1Zq8OHm6e1u-a7uoWATD0yWOhsG100q1c5iWQLJ8kiE4CBxLptqrIsMCw4dVdrMlYqtPuhEVwfqKM8M7t-Cm1kECcjdSTIwvzmd2I_iFjMJoO1wVFNWHmdxwaZeyLVC0u6IUKhuu1Ye1V6E6YSJrjBlj9Km_20MUjdhQ2_M4abecceKLSRyAKcLOy2BWkRoFWFaJJJkfmsapihqNwqWEU-Q-Pzqb46d7f5Q9_WpHIxCLdfFYqccnLTYO4yc7SbOusoob2KxYs8fH6DK8HDWwKCAqfTpDUjKODtu62-Zvdoys1DzKiwWb4jdFJrB3PWoTm4S77MAP7ccfdGNir5BDZaeJJVQtGju2mVvCcVcH38GTAYHKvLYPevhr7OiL9KAJwcAFGGEm8EnAukltqvoZgRMGvJt0yIAeLAe9DAFMUVRHgXI_IZAywYR7WdwQJ-nLXTEYh5QJYQcE97CO7VjF0xiahywZKisaeSZGyqS7AC1gHurKHjGvccBPVpxDeVcL4HdQVxGLiQaYdpgiBmXVxUUmdOcGtPRWp05LKOQ5xFz6AJD3A_GQjvNYdas", "flow": "" }] }] }, "streamSettings": { "network": "ws", "security": "tls", "tlsSettings": { "serverName": "ws.4ch.pro", "fingerprint": "firefox", "alpn": ["http/1.1"] }, "wsSettings": { "path": "/v2/updates/bf106e2ea8622d2f61f6a9", "headers": { "Host": "ws.4ch.pro" }, "heartbeatPeriod": 30 } }, "mux": { "enabled": true, "concurrency": 8, "xudpConcurrency": 16, "xudpProxyUDP443": "reject" } },
      { "tag": "whitelist-3", "protocol": "vless", "settings": { "vnext": [{ "address": "194.55.239.109", "port": 443, "users": [{ "id": "b8a0974b-7d22-f243-99c8-6d7b277ef2e2", "encryption": "none" }] }] }, "streamSettings": { "network": "grpc", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "cloud.4ch.pro", "publicKey": "zpG3tgdseNoxANrk4Ec0TLRrnJ_8KU2DVu1a3hqDeyg", "shortId": "3b78ffb4514cfc4b", "spiderX": "/" }, "grpcSettings": { "serviceName": "x5.lk.v1.AccountService" } } },
      { "tag": "whitelist-4", "protocol": "vless", "settings": { "vnext": [{ "address": "46.8.210.199", "port": 8444, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl9.4ch.pro", "publicKey": "L7wE4G9NM0Qxi-z58Jlx0Ao0ddriAnjVkKe4wFWWIG0", "shortId": "ac0a5e6844805fc8", "spiderX": "/" } } },
      { "tag": "whitelist-5", "protocol": "vless", "settings": { "vnext": [{ "address": "assets57.mega-play.app", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "assets57.mega-play.app", "publicKey": "6RW54R1rJu0oqvh_Ag5WAYYnyDiclypogyU79nCBMUo", "shortId": "eef4ec246e2defa8", "spiderX": "/" } } },
      { "tag": "whitelist-6", "protocol": "vless", "settings": { "vnext": [{ "address": "185.178.208.167", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "mlkem768x25519plus.native.0rtt.ZTVz9hFazcYZnwYXQtgWxbofSaOwZsMIDZWhRdeRLEgzR3EGU9NG2OxL6tYhAA1K44CiMvSEDLt-jmFGy8IY9eXF2uB391m2BYF4hXK6dxOSiBRzHsRiQzgNGWy5zcOKh8FSvVAUh0pWmFpuPIleTEI3NBQWyRunAdhQqgVbPYKRfAHIUeud7WaznWFo2IFtOTAzmCd0JtKwgFGzZMdSW1gx9ncfYiOumGw_FfJTpAe_HsuRmQiSFgyohqB6k4UwCdnMDSQHNbcf5WIekRNuoAe3tqt4nzKwjEoiSNRzP8lYhSbGxwt6d7otCedUYscs5waO6HtQy7OAmoDKTWtwexlYoAcVJPkQUnhTy1Afz8eaayckQuxDOHIeAYRqfysdx4RGGih9Luex1Tc_u0R5EuqW-SWXJrQ55BxdqicjK2ae0WXF7QyzA7h3KsLHneSCqFgKPBKe_TBwneixtYUENzBM3AyYnHkH_iZU_RhP9DxSvZt_Dzdjd1YUAplas9FoYQezHuNtTFcAvQUJ1yBOFMYMU2htlpc4INA1phAH4PsOfLyQhLUleTJeJZFfaGgjI9NT2IkE9qS_sNcF4Ehk2oatbyF_tQfBKwgqavQ4SlQ39rQ7jcm6tSAB1CuPPHlN2jU-3EZ7d1kiaNuLuUUp7ykItqi6AEAD1tpsI8TPRoA0eJQfaXdrp0urWwl_Q7OBF7ssLHxeGhGSH3bLhEV0URVsOvZZHFy_6Ag04rbCrCiNGnuOupFMj3wxTCNwawEuvTudmtTA0cs1H9FLWrPJyFJa7aNGHSa1C9eXW0JKAmcgxiZuuSlM5aG_0ZZgDqHJaYW4E5uYbyiLuym_43WZeasiu3ZMpaa-x1RHt2yY9vUC21jLOeCoePkv9vMZ4miP4uNdRYygu9sS17M7nAmxHeqAkjKDf3XHvdi8cVFbJ8g-mCsR0fxX5rxjyLUe3Wh9kxJCQ-oQlmhMyZZCo6mj_Es-VEJiL1qtL6avFcliXBMTs5OnyEu6tvVX9lW2LCYfpDk6dZl9hSrJtGNvGrI8_4t4qzeGRpiYJYF2GWei-tiTgKZmYkN-V2oTLceHVYEiNsbMWuhcf-ARBFiO3Hwc08kYoDJjXdgP45QaB7Z75ZvCKrKf3WuZ49AZfKGtxOJNuASjJGVfTGynFTCXIeV1T8kKzwMRXaySIGU0-lwrtQdgFApcG3TELwmGwpJ0PKcBc9nDpQuRT-hiS1HLggqwCekFyBTHAtlzyfycsTMPFaymbrNGT3Yf7iaHSKjFKQUMOvwQW9ga3xC1T0RbJLV3SzrJMbdMKEnFAZbBzgYFdLWNVEVPq0UjQlsybpkymflwwgByJhbBVURAkdXKZLVs17OveRS0GqdRxJOhQWAuvSxgc1hAqQAXrAOG5OUC7XIEq-YuxWMcz8S_xHtooQiW70cLWPzMawytoeGKwchzlvrH-5A1XepeMCjEvhpGwVWUfraP3dDM8rSfrAC9CNVXAiMDmHmzKOS9bwNqqMA0lGzGzGAqGtx0LDMijnSTiJuSgnC3X939RlPBU4V3gG8aKTXiGTqEV2mq3i6ZQlJv_nQ", "flow": "" }] }] }, "streamSettings": { "network": "ws", "security": "tls", "tlsSettings": { "serverName": "ws.4ch.pro", "fingerprint": "firefox", "alpn": ["http/1.1"] }, "wsSettings": { "path": "/v2/updates/bf106e2ea8622d2f61f6a9", "headers": { "Host": "ws.4ch.pro" }, "heartbeatPeriod": 30 } }, "mux": { "enabled": true, "concurrency": 8, "xudpConcurrency": 16, "xudpProxyUDP443": "reject" } },
      { "tag": "whitelist-7", "protocol": "vless", "settings": { "vnext": [{ "address": "46.8.210.199", "port": 8443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl5.4ch.pro", "publicKey": "JiMQz87-fl8bc-ToiFfw6AptkkW3qFUNCyiGlzjPyAw", "shortId": "152388b9be6bc4f4", "spiderX": "/" } } },
      { "tag": "whitelist-8", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.37.72", "port": 443, "users": [{ "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl27.4ch.pro", "publicKey": "p1uCYmIME2c3dseM4phm9a6aMwM02OxP-bWqBtj1YCk", "shortId": "a07f10de99560b75", "spiderX": "/" } } },
      { "tag": "whitelist-9", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.36.45", "port": 443, "users": [{ "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl29.4ch.pro", "publicKey": "kScHLG2nX3pOANhS1gArGC2PMiZMch_ZTkg8dJyixho", "shortId": "b03f723a287d9339", "spiderX": "/" } } },
      { "tag": "whitelist-10", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.47.178", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl26.4ch.pro", "publicKey": "LpDKpTXSH5wZAfkSYoINlFAYzGI2AiEfdpFbiUAekQo", "shortId": "439a6bd97870c88a", "spiderX": "/" } } },
      { "tag": "whitelist-11", "protocol": "vless", "settings": { "vnext": [{ "address": "46.8.21.89", "port": 12443, "users": [{ "id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": "" }] }] }, "streamSettings": { "network": "xhttp", "security": "reality", "realitySettings": { "serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/" }, "xhttpSettings": { "host": "", "mode": "auto", "path": "/" } } },
      { "tag": "whitelist-12", "protocol": "vless", "settings": { "vnext": [{ "address": "sub-edge-05-1g.whitenw.net", "port": 20001, "users": [{ "id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": "" }] }] }, "streamSettings": { "network": "xhttp", "security": "reality", "realitySettings": { "serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/" }, "xhttpSettings": { "host": "", "mode": "auto", "path": "/" }, "sockopt": { "domainStrategy": "UseIP" } } },
      { "tag": "whitelist-13", "protocol": "vless", "settings": { "vnext": [{ "address": "sub-edge-08-1g.xrent.cloud", "port": 10488, "users": [{ "id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": "" }] }] }, "streamSettings": { "network": "xhttp", "security": "reality", "realitySettings": { "serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/" }, "xhttpSettings": { "host": "", "mode": "auto", "path": "/" }, "sockopt": { "domainStrategy": "UseIP" } } },
      { "tag": "whitelist-14", "protocol": "vless", "settings": { "vnext": [{ "address": "sub-edge-08-1g.xrent.cloud", "port": 10488, "users": [{ "id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": "" }] }] }, "streamSettings": { "network": "xhttp", "security": "reality", "realitySettings": { "serverName": "ads.x5.ru", "fingerprint": "firefox", "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", "shortId": "ab465f2860d26fa9", "spiderX": "/" }, "xhttpSettings": { "host": "", "mode": "auto", "path": "/" }, "sockopt": { "domainStrategy": "UseIP" }, "finalmask": { "tcp": [{ "type": "fragment", "settings": { "packets": "tlshello", "length": "10-20", "delay": "0" } }] } } },
      { "tag": "whitelist-15", "protocol": "vless", "settings": { "vnext": [{ "address": "sub-edge-05-1g.whitenw.net", "port": 20001, "users": [{ "id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": "" }] }] }, "streamSettings": { "network": "xhttp", "security": "reality", "realitySettings": { "serverName": "ads.x5.ru", "fingerprint": "firefox", "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", "shortId": "ab465f2860d26fa9", "spiderX": "/" }, "xhttpSettings": { "host": "", "mode": "auto", "path": "/" }, "sockopt": { "domainStrategy": "UseIP" }, "finalmask": { "tcp": [{ "type": "fragment", "settings": { "packets": "tlshello", "length": "10-20", "delay": "0" } }] } } },
      { "tag": "direct", "protocol": "freedom", "settings": {} },
      { "tag": "block", "protocol": "blackhole", "settings": {} }
    ]
  };

function buildAuto() {
  const wlNodes = WHITELIST_SERVER.outbounds.filter((o) => o.tag.startsWith("whitelist-"));
  const wifiNodes = [];
  LOCATIONS.forEach((l) => l.nodes.forEach((n, i) => wifiNodes.push({ ...n, "tag": l.prefix + "-" + (i + 1) })));
  const wifiSelectors = LOCATIONS.map((l) => l.prefix + "-");

  return {
    "remarks": "🔁 Авто - выбор",
    "log": { "loglevel": "warning" },
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "inbounds": [
      { "tag": "socks-in", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "auth": "noauth", "udp": true }, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } },
      { "tag": "http-in", "port": 10809, "listen": "127.0.0.1", "protocol": "http", "settings": {}, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } },
      { "tag": "in-wifi", "port": 10829, "listen": "127.0.0.1", "protocol": "dokodemo-door", "settings": { "followRedirect": true, "network": "tcp,udp" }, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"], "routeOnly": true } }
    ],
    "observatory": { "subjectSelector": ["whitelist-", ...wifiSelectors], "probeURL": "https://www.gstatic.com/generate_204", "probeInterval": "1m", "enableConcurrency": true },
    "routing": {
      "domainStrategy": "AsIs",
      "balancers": [
        { "tag": "balancer-wl", "selector": ["whitelist-"], "strategy": { "type": "leastPing" }, "fallbackTag": "to-wifi" },
        { "tag": "balancer-wifi", "selector": wifiSelectors, "strategy": { "type": "leastPing" }, "fallbackTag": wifiNodes[0].tag }
      ],
      "rules": [
        { "type": "field", "inboundTag": ["in-wifi"], "balancerTag": "balancer-wifi" },
        { "type": "field", "ip": ["geoip:private"], "outboundTag": "direct" },
        { "type": "field", "network": "tcp,udp", "balancerTag": "balancer-wl" }
      ]
    },
    "outbounds": [
      ...wlNodes,
      ...wifiNodes,
      { "tag": "to-wifi", "protocol": "loopback", "settings": { "inboundTag": "in-wifi" } },
      { "tag": "direct", "protocol": "freedom", "settings": {} },
      { "tag": "block", "protocol": "blackhole", "settings": {} }
    ]
  };
}

const SERVERS = [buildAuto(), ...LOCATIONS.map(buildLocation), WHITELIST_SERVER];

const SOURCE_URL = "https://subs.tgflow.me/a21BGxU1fug3Bg4C";
const HWID = "1BEF4F22-1340-8D05-2641-3CC6D7CC1B27";
const USER_AGENTS = ["INCY/3.9.7/android", "Happ/1.6.0", "v2rayNG/1.9.16"];
const GET_TOKEN = "";
const LINK_RE = /^(vless|vmess|trojan|ss|hysteria2?|hy2|tuic):\/\//i;
const ALLOWED_UA = /happ|incy/i;

async function fetchWithTimeout(url, options, timeout = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (_) {
    clearTimeout(id);
    return null;
  }
}

function buildHeaders(ua) {
  return { "User-Agent": ua, "Accept": "*/*", "X-Hwid": HWID };
}

async function fetchSubscription(url) {
  for (const ua of USER_AGENTS) {
    const res = await fetchWithTimeout(url, { headers: buildHeaders(ua), cf: { cacheTtl: 0 } }, 8000);
    if (res && res.ok) {
      const body = await res.text();
      if (body && body.trim()) {
        return { body, ua, userinfo: res.headers.get("Subscription-Userinfo") || "" };
      }
    }
  }
  return null;
}

function decodeBase64(str) {
  const clean = str.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function extractConfigs(body) {
  const text = body.trim();

  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const json = JSON.parse(text);
      return { type: "json", configs: Array.isArray(json) ? json : [json] };
    } catch (_) {}
  }

  let plain = text;
  if (!text.includes("://")) {
    try { plain = decodeBase64(text); } catch (_) {}
  }

  const links = plain.split(/\r?\n/).map((l) => l.trim()).filter((l) => LINK_RE.test(l));
  return { type: "links", configs: links };
}

function parseVlessToJson(urlStr) {
  try {
    const url = new URL(urlStr);
    const params = url.searchParams;

    let remarkName = "⚡ Сервер";
    if (url.hash) remarkName = decodeURIComponent(url.hash.slice(1)).replace(/\+/g, " ");

    const ob = {
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": url.hostname,
          "port": parseInt(url.port) || 443,
          "users": [{ "id": url.username, "encryption": "none", "flow": params.get("flow") || "" }]
        }]
      },
      "streamSettings": {
        "network": params.get("type") || "tcp",
        "security": params.get("security") || "reality",
        "realitySettings": {
          "serverName": params.get("sni") || url.hostname,
          "publicKey": params.get("pbk") || "",
          "shortId": params.get("sid") || "",
          "fingerprint": params.get("fp") || "chrome"
        }
      }
    };

    const type = params.get("type") || "tcp";
    if (type === "xhttp") ob.streamSettings.xhttpSettings = { "mode": "auto", "path": params.get("path") || "/" };
    else if (type === "grpc") ob.streamSettings.grpcSettings = { "serviceName": params.get("serviceName") || "", "authority": "", "multiMode": false };

    return {
      "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
      "routing": { "domainStrategy": "AsIs" },
      "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
      "outbounds": [ob],
      "remarks": remarkName
    };
  } catch (_) {
    return null;
  }
}

async function handleGet(url) {
  const jsonHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*" };

  if (GET_TOKEN && url.searchParams.get("token") !== GET_TOKEN) {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: jsonHeaders });
  }

  const custom = (url.searchParams.get("url") || "").trim();
  if (custom && !/^https?:\/\//i.test(custom)) {
    return new Response(JSON.stringify({ error: "Нужна ссылка http(s)://..." }), { status: 400, headers: jsonHeaders });
  }

  const sub = await fetchSubscription(custom || SOURCE_URL);
  if (!sub) {
    return new Response(JSON.stringify({ error: "Источник не отдал подписку" }), { status: 502, headers: jsonHeaders });
  }

  const { type, configs } = extractConfigs(sub.body);

  if (url.searchParams.get("format") !== "text" || type === "json") {
    const items = type === "links"
      ? configs.map((link) => ({ link, config: link.startsWith("vless://") ? parseVlessToJson(link) : null }))
      : configs;
    return new Response(JSON.stringify({
      userAgent: sub.ua,
      userinfo: sub.userinfo,
      type,
      count: items.length,
      configs: items
    }, null, 2), { status: 200, headers: jsonHeaders });
  }

  return new Response(configs.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Subscription-Userinfo": sub.userinfo,
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

// ============================================================
// ПОДПИСКИ (хранятся в Cloudflare KV, привязка с именем SUBS)
// ============================================================
const ADMIN_PATH = "/admin2026";
const DEAD_NAME = "⛔ Подписка истекла/отключена";
const LIMIT_NAME = "📵 Лимит устройств";
const BLOCKED_DEVICE_NAME = "🔒 Устройство заблокировано";
const DEFAULT_DEVICE_LIMIT = 6;

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function getSub(env, token) {
  if (!env.SUBS || !/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  return env.SUBS.get("sub:" + token, "json");
}

async function listSubs(env) {
  const keys = [];
  let cursor;
  do {
    const res = await env.SUBS.list({ prefix: "sub:", cursor });
    keys.push(...res.keys);
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  const items = await Promise.all(keys.map(async (k) => {
    const v = await env.SUBS.get(k.name, "json");
    return v ? { token: k.name.slice(4), ...v } : null;
  }));
  return items.filter(Boolean).sort((a, b) => (b.created || 0) - (a.created || 0));
}

function subStatus(sub) {
  if (!sub.enabled) return "disabled";
  if (sub.expire && sub.expire * 1000 < Date.now()) return "expired";
  if (sub.total && (sub.used || 0) >= sub.total) return "limit";
  return "active";
}

function subUserinfo(sub) {
  return "upload=0; download=" + Math.round(sub.used || 0) + "; total=" + Math.round(sub.total || 0) + "; expire=" + Math.round(sub.expire || 0);
}

function deviceLimitOf(sub) {
  return Number.isFinite(sub.deviceLimit) ? sub.deviceLimit : DEFAULT_DEVICE_LIMIT;
}

function readDevice(request) {
  const h = request.headers;
  const hwid = (h.get("x-hwid") || "").trim().slice(0, 128);
  if (!hwid) return null;
  const ua = (h.get("user-agent") || "").slice(0, 160);
  const app = /incy/i.test(ua) ? "INCY" : /happ/i.test(ua) ? "Happ" : "Другое";
  const rawOs = ((h.get("x-device-os") || "") + " " + ua).toLowerCase();
  const os = rawOs.includes("android") ? "Android" : /ios|iphone|ipad|darwin/.test(rawOs) ? "iOS" : ((h.get("x-device-os") || "").trim().slice(0, 30));
  return { hwid, ua, app, os, model: (h.get("x-device-model") || "").trim().slice(0, 60), osVer: (h.get("x-ver-os") || "").trim().slice(0, 30) };
}

function deadServer(name = DEAD_NAME) {
  return {
    "remarks": name,
    "log": { "loglevel": "none" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": { "vnext": [{ "address": "127.0.0.1", "port": 1, "users": [{ "id": "00000000-0000-0000-0000-000000000000", "encryption": "none", "flow": "" }] }] },
      "streamSettings": { "network": "tcp", "security": "none" }
    }],
    "routing": { "domainStrategy": "AsIs", "rules": [{ "type": "field", "network": "tcp,udp", "outboundTag": "proxy" }] }
  };
}

function jsonResponse(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}

function clientResponse(servers, userinfo, updateHours) {
  return new Response(JSON.stringify(servers, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": String(updateHours),
      "Subscription-Userinfo": userinfo,
      "announce": "wlvpn — бесплатный VPN сервис.",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

const HTML_HEADERS = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" };

async function handleAdmin(request, url, env) {
  const path = url.pathname.replace(/\/+$/, "");

  if (path === ADMIN_PATH) {
    return new Response(ADMIN_HTML, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex, nofollow" } });
  }
  if (!path.startsWith(ADMIN_PATH + "/api/")) return new Response("Not Found", { status: 404 });

  if (!env.SUBS) {
    return jsonResponse({ error: "Не подключено хранилище KV. Привяжи KV-namespace к воркеру с именем переменной SUBS." }, 500);
  }

  const route = path.slice((ADMIN_PATH + "/api/").length);

  if (request.method === "GET" && route === "list") {
    const subs = (await listSubs(env)).map((s) => ({ ...s, status: subStatus(s), deviceLimit: deviceLimitOf(s), devices: s.devices || [] }));
    return jsonResponse({ subs });
  }

  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return jsonResponse({ error: "Forbidden" }, 403);

  let body;
  try { body = await request.json(); } catch (_) { return jsonResponse({ error: "Некорректный JSON" }, 400); }
  const num = (v, d = 0) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);

  if (route === "save") {
    const token = body.token || null;
    let sub = token ? await getSub(env, token) : null;
    if (token && !sub) return jsonResponse({ error: "Подписка не найдена" }, 404);

    const isNew = !sub;
    sub = sub || { name: "", enabled: true, total: 0, used: 0, expire: 0, created: Date.now() };
    if (typeof body.name === "string") sub.name = body.name.trim().slice(0, 80);
    if (typeof body.enabled === "boolean") sub.enabled = body.enabled;
    if ("total" in body) sub.total = Math.round(num(body.total));
    if ("used" in body) sub.used = Math.round(num(body.used));
    if ("expire" in body) sub.expire = Math.round(num(body.expire));
    if ("deviceLimit" in body) sub.deviceLimit = Math.round(num(body.deviceLimit));
    if (!sub.name) return jsonResponse({ error: "Укажи название" }, 400);

    const key = isNew ? newToken() : token;
    await env.SUBS.put("sub:" + key, JSON.stringify(sub));
    return jsonResponse({ ok: true, token: key });
  }

  if (route === "extend") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    const days = num(body.days);
    if (!days) return jsonResponse({ error: "Укажи число дней" }, 400);
    const nowSec = Math.floor(Date.now() / 1000);
    const base = sub.expire && sub.expire > nowSec ? sub.expire : nowSec;
    sub.expire = base + Math.round(days * 86400);
    await env.SUBS.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true, expire: sub.expire });
  }

  if (route === "device-delete" || route === "devices-clear") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    sub.devices = route === "devices-clear" ? [] : (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await env.SUBS.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  if (route === "delete") {
    if (!(await getSub(env, body.token))) return jsonResponse({ error: "Подписка не найдена" }, 404);
    await env.SUBS.delete("sub:" + body.token);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Not Found" }, 404);
}

async function handleSub(request, url, env) {
  const parts = url.pathname.split("/").filter(Boolean);
  const token = parts[1] ? decodeURIComponent(parts[1]) : "";
  const sub = token ? await getSub(env, token) : null;
  const status = sub ? subStatus(sub) : "unknown";

  if (parts[2] === "device-delete" && request.method === "POST") {
    const origin = request.headers.get("Origin");
    if (!sub || (origin && origin !== url.origin)) return jsonResponse({ error: "Forbidden" }, 403);
    let body;
    try { body = await request.json(); } catch (_) { return jsonResponse({ error: "Некорректный JSON" }, 400); }
    sub.devices = (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await env.SUBS.put("sub:" + token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  const isClient = ALLOWED_UA.test(request.headers.get("User-Agent") || "");

  if (!isClient) {
    if (sub && status !== "disabled") {
      const page = subscriptionPage(subUserinfo(sub)).replace("<footer>", devicesSection(sub.devices, deviceLimitOf(sub)) + "<footer>");
      return new Response(page, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
    }
    return new Response(LANDING_HTML, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
  }

  if (sub && status === "active") {
    const dev = readDevice(request);
    const blockedHwids = Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [];
    if (dev && blockedHwids.includes(dev.hwid)) {
      return clientResponse([deadServer(BLOCKED_DEVICE_NAME)], subUserinfo(sub), 1);
    }
    if (dev) {
      const limit = deviceLimitOf(sub);
      const list = sub.devices || (sub.devices = []);
      const now = Date.now();
      const found = list.find((d) => d.hwid === dev.hwid);
      if (found) {
        const changed = found.ua !== dev.ua || found.os !== dev.os || found.model !== dev.model || now - (found.last || 0) > 6 * 3600 * 1000;
        if (changed) {
          Object.assign(found, dev, { last: now });
          await env.SUBS.put("sub:" + token, JSON.stringify(sub));
        }
      } else if (limit && list.length >= limit) {
        return clientResponse([deadServer(LIMIT_NAME)], subUserinfo(sub), 1);
      } else {
        list.push({ ...dev, first: now, last: now });
        await env.SUBS.put("sub:" + token, JSON.stringify(sub));
      }
    }
    return clientResponse(SERVERS, subUserinfo(sub), 6);
  }

  return clientResponse([deadServer()], sub ? subUserinfo(sub) : "upload=0; download=0; total=0; expire=0", 1);
}

function buildAppSchemeUrl(app, subUrl) {
  const encoded = encodeURIComponent(subUrl);
  if (app === "happ") return `happ://add/${encoded}`;
  return `incy://add/${encoded}`;
}

async function handleConnectRedirect(url, env) {
  const parts = url.pathname.split("/").filter(Boolean); // ["connect", "incy"|"happ", "<token>"]
  const app = (parts[1] || "incy").toLowerCase();
  const token = parts[2] ? decodeURIComponent(parts[2]) : "";

  const sub = token ? await getSub(env, token) : null;
  if (!sub) {
    return new Response("Subscription not found", { status: 404 });
  }

  const subUrl = `${url.origin}/sub/${encodeURIComponent(token)}`;
  const schemeUrl = buildAppSchemeUrl(app, subUrl);
  const appTitle = app === "happ" ? "Happ" : "INCY";

  if (url.searchParams.get("direct") === "1") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: schemeUrl,
        "Cache-Control": "no-store"
      }
    });
  }

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>WLVPN — Открытие в ${appTitle}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f17;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;padding:20px}
    .card{max-width:420px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:16px;padding:24px;text-align:center}
    h1{margin:0 0 10px;font-size:20px}
    p{margin:0 0 18px;color:#9ca3af;font-size:14px;line-height:1.45}
    .btn{display:block;width:100%;box-sizing:border-box;padding:12px 16px;border-radius:12px;text-decoration:none;font-weight:600;margin-bottom:10px}
    .primary{background:#2563eb;color:#fff}
    .secondary{background:#1f2937;color:#e5e7eb}
    code{display:block;word-break:break-all;background:#0b0f17;padding:10px;border-radius:10px;font-size:12px;color:#93c5fd;margin-top:12px}
  </style>
</head>
<body>
  <div class="card">
    <h1>🔥⚡ Открытие в ${appTitle}</h1>
    <p>Если приложение не открылось автоматически, нажмите кнопку ниже.</p>
    <a class="btn primary" href="${schemeUrl}">⚡ Открыть в ${appTitle}</a>
    <a class="btn secondary" href="${subUrl}">📄 Открыть страницу подписки</a>
    <code>${subUrl}</code>
  </div>
  <script>
    setTimeout(function () {
      window.location.href = ${JSON.stringify(schemeUrl)};
    }, 120);
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = { ...(rawEnv || {}) };
    env.SUBS = env.SUBS || env.KV;
    env.KV = env.KV || env.SUBS;
    const url = new URL(request.url);

    if (request.method === "POST" && (url.pathname === "/webhook" || url.pathname === "/webhook/")) {
      const update = await request.json().catch(() => null);
      if (update) {
        ctx.waitUntil(handleTelegramUpdate(env, update, url.origin));
      }
      return new Response("OK", { status: 200 });
    }

    if (url.pathname.startsWith("/connect/")) {
      return handleConnectRedirect(url, env);
    }

    if (url.pathname === ADMIN_PATH || url.pathname.startsWith(ADMIN_PATH + "/")) {
      return handleAdmin(request, url, env);
    }

    if (url.pathname === "/get" || url.pathname === "/get/") {
      const hasApi = url.searchParams.has("url") || url.searchParams.has("format");
      if (!hasApi) {
        return new Response(PANEL_HTML, { status: 200, headers: HTML_HEADERS });
      }
      return handleGet(url);
    }

    if (url.pathname === "/") {
      return new Response(LANDING_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }

    if (url.pathname === "/sub" || url.pathname.startsWith("/sub/")) {
      return handleSub(request, url, env);
    }

    return new Response("Not Found", { status: 404 });
  }
};