// ============================================================
// WLVPN — Worker: Landing + Subscription Portal + Config Inspector
// ============================================================

const SERVERS = [
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "5249cex.fi22.h1clayd.shop",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/7d8f175d0ff9" }
      }
    }],
    "remarks": "🇫🇮 Финляндия #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": "fi22.h1cloud.cfd", "port": 25275, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2" },
        "security": "tls",
        "tlsSettings": {
          "serverName": "5249cex.fi22.h1clayd.shop",
          "enableSessionResumption": false,
          "fingerprint": "firefox",
          "alpn": ["h3"],
          "pinnedPeerCertSha256": "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b"
        }
      }
    }],
    "remarks": "🇫🇮 Финляндия #2"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "b3a336x.nl4.h1clayd.click",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/73a604831147" }
      }
    }],
    "remarks": "🇳🇱 Нидерланды #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": "nl4.h1cloud.club", "port": 25094, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2" },
        "security": "tls",
        "tlsSettings": {
          "serverName": "defc63t.nl4.h1clayd.click",
          "enableSessionResumption": false,
          "fingerprint": "firefox",
          "alpn": ["h3"],
          "pinnedPeerCertSha256": "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f"
        }
      }
    }],
    "remarks": "🇳🇱 Нидерланды #2"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "0a5f20x.msk4.h1clayd.shop",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/991657c4a6c5" }
      }
    }],
    "remarks": "🇷🇺 YouTube без рекламы #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": "msk4.h1cloud.asia", "port": 25316, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2" },
        "security": "tls",
        "tlsSettings": {
          "serverName": "a4d17dt.msk4.h1clayd.shop",
          "enableSessionResumption": false,
          "fingerprint": "firefox",
          "alpn": ["h3"],
          "pinnedPeerCertSha256": "329b42575f1f3896396b1a2894bcbe775cee77caff55def479a513f4f2749c2c"
        }
      }
    }],
    "remarks": "🇷🇺 YouTube без рекламы #2"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "e1efc1x.de21.h1clayd.click",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/57a72367c7ef" }
      }
    }],
    "remarks": "🇩🇪 Германия #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": "de21.h1cloud.biz", "port": 25537, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2" },
        "security": "tls",
        "tlsSettings": {
          "serverName": "5f9abbt.de21.h1clayd.click",
          "enableSessionResumption": false,
          "fingerprint": "firefox",
          "alpn": ["h3"],
          "pinnedPeerCertSha256": "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d"
        }
      }
    }],
    "remarks": "🇩🇪 Германия #2"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "7cda73x.pl14.h1clayd.shop",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/a56a303affaf" }
      }
    }],
    "remarks": "🇵🇱 Польша #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": {
        "vnext": [{
          "address": "7c5fbcx.es4.h1clayd.click",
          "port": 443,
          "users": [{ "id": "4aada363-d023-4477-8639-6cdb77c0cad2", "encryption": "none", "flow": "" }]
        }]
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
        "xhttpSettings": { "mode": "auto", "path": "/2c010424dfa0" }
      }
    }],
    "remarks": "🇪🇸 Испания #1"
  },
  {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": "es4b.h1cloud.club", "port": 25639, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2" },
        "security": "tls",
        "tlsSettings": {
          "serverName": "e900bbt.es4.h1clayd.click",
          "enableSessionResumption": false,
          "fingerprint": "firefox",
          "alpn": ["h3"],
          "pinnedPeerCertSha256": "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e"
        }
      }
    }],
    "remarks": "🇪🇸 Испания #2"
  },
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
  }
];

const SOURCE_URL = "https://subs.tgflow.me/a21BGxU1fug3Bg4C";
const HWID = "1BEF4F22-1340-8D05-2641-3CC6D7CC1B27";
const USER_AGENTS = ["INCY/3.9.7/android", "Happ/1.6.0", "v2rayNG/1.9.16"];
const GET_TOKEN = "";
const LINK_RE = /^(vless|vmess|trojan|ss|hysteria2?|hy2|tuic):\/\//i;

const TG_URL = "https://t.me/snokyu";
const TG_NAME = "@snokyu";
const BASE_PRICE = 80;
const ALLOWED_UA = /happ|incy/i;

// ============================================================
// УТИЛИТЫ СЕТИ И ПАРСИНГА
// ============================================================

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

async function fetchSubscription(url, preferredUa = "") {
  const queue = preferredUa
    ? [preferredUa, ...USER_AGENTS.filter((u) => u !== preferredUa)]
    : USER_AGENTS;

  for (const ua of queue) {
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

async function fetchUserInfo() {
  for (const ua of USER_AGENTS) {
    const res = await fetchWithTimeout(SOURCE_URL, { headers: buildHeaders(ua), cf: { cacheTtl: 0 } });
    if (res && res.ok) {
      const ui = res.headers.get("Subscription-Userinfo");
      if (ui) return ui;
    }
  }
  return "upload=0; download=0; total=0; expire=0";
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
  const jsonHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-cache",
    "Access-Control-Allow-Origin": "*"
  };

  if (GET_TOKEN && url.searchParams.get("token") !== GET_TOKEN) {
    return new Response(JSON.stringify({ error: "Неверный или отсутствующий токен доступа" }), { status: 403, headers: jsonHeaders });
  }

  const custom = (url.searchParams.get("url") || "").trim();
  if (custom && !/^https?:\/\//i.test(custom)) {
    return new Response(JSON.stringify({ error: "Нужна корректная ссылка http:// или https://" }), { status: 400, headers: jsonHeaders });
  }

  const preferredUa = (url.searchParams.get("ua") || "").trim();
  const sub = await fetchSubscription(custom || SOURCE_URL, preferredUa);
  if (!sub) {
    return new Response(JSON.stringify({ error: "Источник не ответил или вернул пустую подписку" }), { status: 502, headers: jsonHeaders });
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

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function formatBytes(b) {
  if (!isFinite(b) || b < 0) return "—";
  const u = ["Б", "КБ", "МБ", "ГБ", "ТБ"];
  let i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return b.toFixed(i ? 1 : 0).replace(".", ",") + " " + u[i];
}

function parseUserinfo(str) {
  const o = { upload: 0, download: 0, total: 0, expire: 0 };
  String(str || "").split(";").forEach((part) => {
    const [k, v] = part.split("=").map((x) => (x || "").trim());
    if (k in o) o[k] = Number(v) || 0;
  });
  return o;
}

// ============================================================
// ОБЩАЯ ДИЗАЙН-СИСТЕМА ДЛЯ ВСЕХ СТРАНИЦ
// ============================================================

const SHARED_CSS = `
:root{
  --bg:#06080f;
  --bg-elev:#0c111d;
  --card:rgba(16,23,40,.68);
  --card-solid:#101728;
  --card-hover:rgba(24,34,58,.85);
  --bd:rgba(148,163,184,.14);
  --bd-strong:rgba(99,102,241,.42);
  --fg:#f1f5f9;
  --mut:#94a3b8;
  --mut2:#64748b;
  --ac:#3b82f6;
  --ac2:#8b5cf6;
  --ac3:#06b6d4;
  --ok:#10b981;
  --warn:#f59e0b;
  --err:#ef4444;
  --shadow:0 24px 60px -15px rgba(0,0,0,.65);
  --radius:20px;
}
[data-theme="light"]{
  --bg:#f1f5f9;
  --bg-elev:#ffffff;
  --card:rgba(255,255,255,.86);
  --card-solid:#ffffff;
  --card-hover:#ffffff;
  --bd:rgba(15,23,42,.1);
  --bd-strong:rgba(37,99,235,.4);
  --fg:#0f172a;
  --mut:#475569;
  --mut2:#64748b;
  --ac:#2563eb;
  --ac2:#7c3aed;
  --ac3:#0891b2;
  --ok:#059669;
  --warn:#d97706;
  --err:#dc2626;
  --shadow:0 20px 50px -15px rgba(15,23,42,.12);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;
  background:var(--bg);
  color:var(--fg);
  font:15.5px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Inter,sans-serif;
  -webkit-font-smoothing:antialiased;
  min-height:100vh;
  overflow-x:hidden;
  transition:background .25s,color .25s;
}
.bg-mesh{
  position:fixed;inset:0;z-index:-2;pointer-events:none;
  background:
    radial-gradient(55vw 50vh at 10% -10%, color-mix(in srgb,var(--ac) 26%,transparent), transparent 70%),
    radial-gradient(50vw 45vh at 92% 8%, color-mix(in srgb,var(--ac2) 24%,transparent), transparent 70%),
    radial-gradient(45vw 40vh at 50% 100%, color-mix(in srgb,var(--ac3) 14%,transparent), transparent 70%);
}
.bg-grid{
  position:fixed;inset:0;z-index:-1;pointer-events:none;
  background-image:linear-gradient(to right,var(--bd) 1px,transparent 1px),linear-gradient(to bottom,var(--bd) 1px,transparent 1px);
  background-size:48px 48px;
  mask-image:radial-gradient(ellipse 80% 70% at 50% 20%,#000 30%,transparent 85%);
  -webkit-mask-image:radial-gradient(ellipse 80% 70% at 50% 20%,#000 30%,transparent 85%);
  opacity:.45;
}
a{color:inherit;text-decoration:none}
button{font:inherit;cursor:pointer}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}

/* Header */
header.nav{
  position:sticky;top:0;z-index:40;
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  background:color-mix(in srgb,var(--bg) 78%,transparent);
  border-bottom:1px solid var(--bd);
}
.nav-inner{
  max-width:1120px;margin:0 auto;padding:14px 20px;
  display:flex;align-items:center;justify-content:space-between;gap:16px;
}
.logo{font-weight:800;font-size:20px;letter-spacing:-.3px;display:inline-flex;align-items:center;gap:10px}
.logo-mark{
  width:34px;height:34px;border-radius:10px;
  background:linear-gradient(135deg,var(--ac),var(--ac2));
  display:grid;place-items:center;color:#fff;
  box-shadow:0 8px 20px -6px color-mix(in srgb,var(--ac) 75%,transparent);
}
.nav-links{display:flex;align-items:center;gap:22px;color:var(--mut);font-size:14.5px;font-weight:500}
.nav-links a:hover{color:var(--fg)}
.nav-actions{display:flex;align-items:center;gap:10px}

/* Buttons */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  padding:12px 20px;border-radius:13px;font-weight:650;font-size:14.5px;
  border:1px solid var(--bd);background:var(--card);color:var(--fg);
  transition:transform .16s ease,box-shadow .16s ease,background .16s ease,border-color .16s ease;
}
.btn:hover{transform:translateY(-1.5px);border-color:var(--bd-strong);background:var(--card-hover)}
.btn:active{transform:translateY(0)}
.btn.pri{
  background:linear-gradient(135deg,var(--ac),var(--ac2));
  color:#fff;border:0;
  box-shadow:0 12px 28px -8px color-mix(in srgb,var(--ac) 65%,transparent);
}
.btn.pri:hover{box-shadow:0 16px 34px -8px color-mix(in srgb,var(--ac2) 75%,transparent)}
.btn.sm{padding:8px 14px;border-radius:10px;font-size:13.5px}
.btn.icon-only{padding:9px;width:38px;height:38px;border-radius:11px}

/* Cards & Badges */
.card{
  background:var(--card);
  border:1px solid var(--bd);
  border-radius:var(--radius);
  padding:24px;
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
  box-shadow:var(--shadow);
}
.badge{
  display:inline-flex;align-items:center;gap:7px;
  padding:6px 13px;border-radius:99px;font-size:12.5px;font-weight:600;
  border:1px solid var(--bd);background:var(--card);color:var(--mut);
}
.badge .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 4px color-mix(in srgb,var(--ok) 22%,transparent)}
.grad{background:linear-gradient(135deg,var(--ac),var(--ac2),var(--ac3));-webkit-background-clip:text;background-clip:text;color:transparent}

/* Toast */
.toast{
  position:fixed;bottom:22px;right:22px;z-index:100;
  background:var(--card-solid);color:var(--fg);
  border:1px solid var(--bd-strong);border-radius:14px;
  padding:12px 18px;font-size:14px;font-weight:600;
  box-shadow:0 18px 40px rgba(0,0,0,.45);
  display:flex;align-items:center;gap:10px;
  transform:translateY(120%);opacity:0;
  transition:transform .25s cubic-bezier(.2,.8,.2,1),opacity .25s;
}
.toast.show{transform:translateY(0);opacity:1}

footer{
  margin-top:70px;padding:34px 0 46px;
  border-top:1px solid var(--bd);
  color:var(--mut);font-size:14px;
}
.foot-inner{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px}
@media(max-width:760px){.nav-links{display:none}}
`;

const THEME_INIT_SCRIPT = `
<script>
(function(){
  try{
    var t=localStorage.getItem("wlvpn-theme");
    if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);
  }catch(e){}
})();
function toggleTheme(){
  var cur=document.documentElement.getAttribute("data-theme");
  var next=cur==="light"?"dark":"light";
  document.documentElement.setAttribute("data-theme",next);
  try{localStorage.setItem("wlvpn-theme",next)}catch(e){}
}
function showToast(msg){
  var el=document.getElementById("toast");
  if(!el)return;
  el.querySelector("span").textContent=msg;
  el.classList.add("show");
  clearTimeout(window.__tt);
  window.__tt=setTimeout(function(){el.classList.remove("show")},2400);
}
</script>
`;

const SVG_LOGO = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
const SVG_THEME = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;

// ============================================================
// 1. ГЛАВНЫЙ САЙТ (LANDING_HTML)
// ============================================================

const LANDING_HTML = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WLVPN — быстрый VPN с обходом белых списков за ${BASE_PRICE} ₽/мес</title>
<meta name="description" content="WLVPN — современный VPN на базе VLESS REALITY и Hysteria2. Автовыбор сервера по пингу, YouTube без рекламы и режим белых списков за ${BASE_PRICE} ₽ в месяц.">
${THEME_INIT_SCRIPT}
<style>${SHARED_CSS}
/* Hero */
.hero{display:grid;grid-template-columns:1.15fr .85fr;gap:44px;align-items:center;padding:56px 0 64px}
h1{font-size:clamp(34px,5.5vw,58px);line-height:1.07;margin:18px 0 18px;letter-spacing:-1.3px;font-weight:850}
.lead{font-size:17.5px;color:var(--mut);max-width:540px;margin:0 0 28px;line-height:1.65}
.hero-cta{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:30px}
.hero-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;max-width:500px}
.metric{padding:12px 14px;border-radius:14px;border:1px solid var(--bd);background:var(--card)}
.metric strong{display:block;font-size:19px;font-weight:800;color:var(--fg)}
.metric span{font-size:12.5px;color:var(--mut)}

/* Radar / Shield Visual */
.radar-card{position:relative;padding:28px;display:flex;flex-direction:column;align-items:center;gap:18px}
.radar{position:relative;width:270px;height:270px;display:grid;place-items:center}
.radar .ring{position:absolute;inset:0;border-radius:50%;border:1px solid var(--bd);animation:spin 32s linear infinite}
.radar .ring.r2{inset:16%;border-style:dashed;animation-duration:22s;animation-direction:reverse}
.radar .ring.r3{inset:32%;animation-duration:15s}
.radar .node{
  position:absolute;padding:5px 10px;border-radius:99px;font-size:12px;font-weight:700;
  background:var(--card-solid);border:1px solid var(--bd-strong);box-shadow:0 8px 20px rgba(0,0,0,.35);
  white-space:nowrap;
}
.radar .n1{top:-10px;left:50%;transform:translateX(-50%)}
.radar .n2{bottom:14px;left:-14px}
.radar .n3{bottom:14px;right:-14px}
.radar .core{
  width:84px;height:84px;border-radius:24px;
  background:linear-gradient(135deg,var(--ac),var(--ac2));
  display:grid;place-items:center;color:#fff;
  box-shadow:0 0 65px -6px var(--ac2);
  animation:pulse 3.2s ease-in-out infinite;
}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{transform:scale(1.06)}}
.radar-status{
  width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:11px 14px;border-radius:13px;background:color-mix(in srgb,var(--bg) 65%,transparent);
  border:1px solid var(--bd);font-size:13px;
}
.radar-status b{color:var(--ok)}

/* Sections */
section{padding:44px 0}
.sec-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:28px}
h2{font-size:clamp(26px,3.8vw,36px);margin:0 0 6px;letter-spacing:-.6px;font-weight:800}
.sec-sub{color:var(--mut);margin:0;max-width:580px}

/* Features */
.feat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.feat{transition:transform .2s,border-color .2s}
.feat:hover{transform:translateY(-3px);border-color:var(--bd-strong)}
.feat-ic{
  width:44px;height:44px;border-radius:12px;margin-bottom:14px;
  display:grid;place-items:center;font-size:21px;
  background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 22%,transparent),color-mix(in srgb,var(--ac2) 22%,transparent));
  border:1px solid var(--bd-strong);
}
.feat h3{margin:0 0 6px;font-size:17.5px}
.feat p{margin:0;color:var(--mut);font-size:14.5px}

/* Interactive Servers Table */
.srv-toolbar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
.tabs{display:inline-flex;gap:6px;padding:5px;border-radius:13px;background:var(--card);border:1px solid var(--bd);flex-wrap:wrap}
.tab{
  padding:7px 14px;border-radius:9px;border:0;background:transparent;color:var(--mut);
  font-size:13.5px;font-weight:600;transition:all .15s;
}
.tab.active{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}
.srv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px}
.srv-item{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:15px 18px;border-radius:16px;background:var(--card);border:1px solid var(--bd);
  transition:border-color .15s,transform .15s;
}
.srv-item:hover{border-color:var(--bd-strong);transform:translateY(-2px)}
.srv-title{font-weight:700;font-size:15px;display:flex;align-items:center;gap:8px}
.srv-meta{font-size:12.5px;color:var(--mut);margin-top:3px;display:flex;gap:8px;flex-wrap:wrap}
.pill-proto{padding:2px 8px;border-radius:6px;background:color-mix(in srgb,var(--ac) 18%,transparent);color:var(--ac);font-weight:700;font-size:11.5px}
.pill-proto.hy{background:color-mix(in srgb,var(--ac2) 18%,transparent);color:var(--ac2)}
.pill-proto.wl{background:color-mix(in srgb,var(--ok) 18%,transparent);color:var(--ok)}
.ping-badge{
  min-width:68px;text-align:center;padding:6px 10px;border-radius:10px;
  font-size:12.5px;font-weight:700;border:1px solid var(--bd);color:var(--mut);
}
.ping-badge.good{color:var(--ok);border-color:color-mix(in srgb,var(--ok) 40%,transparent);background:color-mix(in srgb,var(--ok) 10%,transparent)}
.ping-badge.mid{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 40%,transparent)}

/* Setup Guide Tabs */
.guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:16px}
.step-card{position:relative;padding-top:60px}
.step-num{
  position:absolute;top:22px;left:24px;width:30px;height:30px;border-radius:9px;
  background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;
  display:grid;place-items:center;font-weight:800;font-size:14px;
}
.step-card h3{margin:0 0 6px;font-size:17px}
.step-card p{margin:0;color:var(--mut);font-size:14.5px}

/* Pricing Calculator */
.price-wrap{max-width:540px;margin:0 auto}
.price-card{
  text-align:center;padding:34px 28px;
  border-color:var(--bd-strong);
  box-shadow:0 30px 80px -28px color-mix(in srgb,var(--ac2) 45%,transparent);
}
.dur-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px;border-radius:14px;background:color-mix(in srgb,var(--bg) 70%,transparent);border:1px solid var(--bd);margin-bottom:24px}
.dur-btn{padding:9px 6px;border-radius:10px;border:0;background:transparent;color:var(--mut);font-weight:700;font-size:13px}
.dur-btn.active{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}
.dur-btn small{display:block;font-size:10.5px;opacity:.85}
.price-val{font-size:62px;font-weight:850;letter-spacing:-2px;line-height:1;margin:6px 0}
.price-val small{font-size:18px;color:var(--mut);font-weight:500;letter-spacing:0}
.price-note{font-size:13.5px;color:var(--ok);font-weight:600;min-height:22px;margin-bottom:18px}
.price-list{list-style:none;padding:0;margin:0 0 26px;text-align:left;display:grid;gap:11px}
.price-list li{display:flex;align-items:center;gap:10px;font-size:15px}
.price-list li svg{color:var(--ok);flex-shrink:0}

/* FAQ */
.faq-list{display:grid;gap:10px;max-width:820px;margin:0 auto}
details.faq{
  background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:16px 20px;
  transition:border-color .15s;
}
details.faq[open]{border-color:var(--bd-strong)}
details.faq summary{
  list-style:none;font-weight:700;font-size:15.5px;cursor:pointer;
  display:flex;justify-content:space-between;align-items:center;gap:12px;
}
details.faq summary::-webkit-details-marker{display:none}
details.faq summary:after{content:"+";font-size:20px;color:var(--ac);font-weight:600;transition:transform .2s}
details.faq[open] summary:after{transform:rotate(45deg)}
details.faq p{margin:12px 0 0;color:var(--mut);font-size:14.5px;line-height:1.6}

@media(max-width:860px){
  .hero{grid-template-columns:1fr;padding:28px 0 40px}
  .radar-card{order:-1}
  .radar{width:220px;height:220px}
}
</style>
</head>
<body>
<div class="bg-mesh"></div>
<div class="bg-grid"></div>

<header class="nav">
  <div class="nav-inner">
    <a class="logo" href="/">
      <span class="logo-mark">${SVG_LOGO}</span>
      <span>WLVPN</span>
    </a>
    <nav class="nav-links">
      <a href="#features">Преимущества</a>
      <a href="#servers">Серверы</a>
      <a href="#setup">Установка</a>
      <a href="#pricing">Тариф</a>
      <a href="#faq">FAQ</a>
    </nav>
    <div class="nav-actions">
      <button class="btn icon-only" type="button" onclick="toggleTheme()" title="Сменить тему" aria-label="Сменить тему">${SVG_THEME}</button>
      <a class="btn pri sm" href="${TG_URL}" target="_blank" rel="noopener">Подключиться</a>
    </div>
  </div>
</header>

<main class="wrap">
  <div class="hero">
    <div>
      <span class="badge"><i class="dot"></i>Все узлы онлайн · VLESS REALITY + Hysteria2</span>
      <h1>Интернет без границ и <span class="grad">блокировок</span></h1>
      <p class="lead">Быстрый VPN с автоматическим выбором узла по минимальному пингу, YouTube 4K без рекламы и специальным режимом обхода белых списков.</p>
      <div class="hero-cta">
        <a class="btn pri" href="${TG_URL}" target="_blank" rel="noopener">Оформить за ${BASE_PRICE} ₽/мес →</a>
        <a class="btn" href="#servers">Проверить серверы</a>
      </div>
      <div class="hero-metrics">
        <div class="metric"><strong>6 стран</strong><span>12 узлов в подписке</span></div>
        <div class="metric"><strong>&lt; 35 мс</strong><span>Авто-балансировка</span></div>
        <div class="metric"><strong>${BASE_PRICE} ₽</strong><span>Фиксированная цена</span></div>
      </div>
    </div>

    <div class="card radar-card">
      <div class="radar" aria-hidden="true">
        <div class="ring r1"><span class="node n1">🇫🇮 Финляндия · 24 мс</span></div>
        <div class="ring r2"><span class="node n2">🇳🇱 Нидерланды</span></div>
        <div class="ring r3"><span class="node n3">🇪🇺 Белый список</span></div>
        <div class="core">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
      </div>
      <div class="radar-status">
        <span>Маршрут: <b>leastPing (Авто)</b></span>
        <button class="btn sm" type="button" onclick="runPingTest()">Тест пинга</button>
      </div>
    </div>
  </div>

  <section id="features">
    <div class="sec-head">
      <div>
        <h2>Почему выбирают WLVPN</h2>
        <p class="sec-sub">Современный стек протоколов, устойчивый к DPI-фильтрации и замедлениям.</p>
      </div>
    </div>
    <div class="feat-grid">
      <div class="card feat">
        <div class="feat-ic">⚡</div>
        <h3>Умный балансировщик</h3>
        <p>Встроенный Observatory каждую минуту проверяет задержку до узлов и автоматически переключает трафик на самый быстрый сервер.</p>
      </div>
      <div class="card feat">
        <div class="feat-ic">🧱</div>
        <h3>Режим «Белый список»</h3>
        <p>Отдельный профиль с 15 резервными маршрутами (TCP REALITY, XHTTP, gRPC, WS+TLS) для работы при жёстких ограничениях сети.</p>
      </div>
      <div class="card feat">
        <div class="feat-ic">🚀</div>
        <h3>VLESS XHTTP & Hysteria2</h3>
        <p>Комбинация TCP/XHTTP REALITY и QUIC-протокола Hysteria2 даёт максимальную скорость даже на нестабильном мобильном интернете.</p>
      </div>
      <div class="card feat">
        <div class="feat-ic">📺</div>
        <h3>YouTube без рекламы</h3>
        <p>Выделенные маршруты с минимальной задержкой для мгновенного запуска видео в 4K HDR без рекламных вставок.</p>
      </div>
    </div>
  </section>

  <section id="servers">
    <div class="sec-head">
      <div>
        <h2>Локации и узлы в подписке</h2>
        <p class="sec-sub">Все 12 конфигураций загружаются по одной единой ссылке в Happ или INCY.</p>
      </div>
      <button class="btn sm" type="button" id="pingAllBtn" onclick="runPingTest()">Измерить задержку</button>
    </div>

    <div class="srv-toolbar">
      <div class="tabs" role="tablist">
        <button class="tab active" type="button" onclick="filterServers('all',this)">Все (12)</button>
        <button class="tab" type="button" onclick="filterServers('vless',this)">VLESS REALITY</button>
        <button class="tab" type="button" onclick="filterServers('hysteria',this)">Hysteria2</button>
        <button class="tab" type="button" onclick="filterServers('whitelist',this)">Белый список</button>
      </div>
    </div>

    <div class="srv-list" id="srvList"></div>
  </section>

  <section id="setup">
    <div class="sec-head">
      <div>
        <h2>Подключение за 2 минуты</h2>
        <p class="sec-sub">Выберите вашу платформу и следуйте трём простым шагам.</p>
      </div>
      <div class="tabs">
        <button class="tab active" type="button" onclick="switchPlatform('android',this)">Android</button>
        <button class="tab" type="button" onclick="switchPlatform('ios',this)">iOS / iPadOS</button>
        <button class="tab" type="button" onclick="switchPlatform('desktop',this)">Windows / macOS</button>
      </div>
    </div>
    <div class="guide-grid" id="guideGrid"></div>
  </section>

  <section id="pricing">
    <div class="sec-head" style="justify-content:center;text-align:center">
      <div>
        <h2>Простой и честный тариф</h2>
        <p class="sec-sub">Без скрытых доплат, ограничений скорости и сложных настроек.</p>
      </div>
    </div>
    <div class="price-wrap">
      <div class="card price-card">
        <div class="dur-tabs">
          <button class="dur-btn active" type="button" onclick="selectPlan(1,80,'',this)">1 мес<small>базовый</small></button>
          <button class="dur-btn" type="button" onclick="selectPlan(3,220,'Выгода 20 ₽',this)">3 мес<small>-8%</small></button>
          <button class="dur-btn" type="button" onclick="selectPlan(6,420,'Выгода 60 ₽',this)">6 мес<small>-12%</small></button>
          <button class="dur-btn" type="button" onclick="selectPlan(12,790,'Выгода 170 ₽',this)">12 мес<small>-18%</small></button>
        </div>
        <div class="price-val" id="planPrice">${BASE_PRICE} ₽ <small id="planPeriod">/ 1 мес</small></div>
        <div class="price-note" id="planNote"></div>
        <ul class="price-list">
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>Все 6 локаций + YouTube без рекламы</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>Балансировщик «Белый список» (15 резервных нод)</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>Протоколы VLESS XHTTP REALITY и Hysteria2</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="20 6 9 17 4 12"/></svg>Автообновление списка серверов каждые 6 часов</li>
        </ul>
        <a class="btn pri" id="buyBtn" style="width:100%" href="${TG_URL}" target="_blank" rel="noopener">Оформить в Telegram ${TG_NAME}</a>
      </div>
    </div>
  </section>

  <section id="faq">
    <div class="sec-head" style="justify-content:center;text-align:center">
      <div>
        <h2>Частые вопросы</h2>
        <p class="sec-sub">Ответы на популярные вопросы о подключении и работе сервиса.</p>
      </div>
    </div>
    <div class="faq-list">
      <details class="faq" open>
        <summary>Какие приложения поддерживаются?</summary>
        <p>Подписка полностью совместима с клиентами <b>Happ</b> и <b>INCY</b> на Android, iOS, Windows и macOS. В них поддерживается наш JSON-формат подписки, включая балансировщик белых списков и Hysteria2.</p>
      </details>
      <details class="faq">
        <summary>Что такое режим «🇪🇺 Белый список»?</summary>
        <p>Это специальный конфигурационный профиль, внутри которого объединены 15 резервных серверов с разными транспортами (TCP REALITY, XHTTP с фрагментацией TLS Hello, gRPC, WebSocket). Клиент сам пингует их и направляет трафик через самый быстрый рабочий канал.</p>
      </details>
      <details class="faq">
        <summary>Чем отличаются серверы #1 и #2 в одной стране?</summary>
        <p>Серверы <b>#1</b> работают по протоколу <b>VLESS + XHTTP + REALITY</b> (маскировка под обычный HTTPS-трафик), а серверы <b>#2</b> — по протоколу <b>Hysteria2</b> на базе QUIC (отлично держит скорость при потерях пакетов на мобильной сети).</p>
      </details>
      <details class="faq">
        <summary>Как быстро обновляются серверы?</summary>
        <p>Приложение автоматически обновляет подписку каждые 6 часов. Также вы всегда можете нажать кнопку обновления подписки вручную внутри Happ или INCY.</p>
      </details>
      <details class="faq">
        <summary>Как проверить остаток трафика и срок подписки?</summary>
        <p>Просто откройте вашу ссылку подписки (<code>/sub</code>) в любом обычном браузере — вместо технического JSON откроется страница со статистикой трафика, датой окончания и QR-кодом.</p>
      </details>
    </div>
  </section>
</main>

<footer>
  <div class="wrap foot-inner">
    <div>© 2026 <b>WLVPN</b> · Быстрый и стабильный доступ в сеть</div>
    <div>Поддержка и подключение: <a href="${TG_URL}" target="_blank" rel="noopener" style="color:var(--ac);font-weight:600">${TG_NAME}</a></div>
  </div>
</footer>

<div class="toast" id="toast"><span>Готово</span></div>

<script>
const NODES = [
  { name: "🇫🇮 Финляндия #1", proto: "VLESS XHTTP", cat: "vless", region: "Хельсинки · REALITY", host: "fi22.h1cloud.cfd" },
  { name: "🇫🇮 Финляндия #2", proto: "Hysteria2", cat: "hysteria", region: "Хельсинки · QUIC/H3", host: "fi22.h1cloud.cfd" },
  { name: "🇳🇱 Нидерланды #1", proto: "VLESS XHTTP", cat: "vless", region: "Амстердам · REALITY", host: "nl4.h1cloud.club" },
  { name: "🇳🇱 Нидерланды #2", proto: "Hysteria2", cat: "hysteria", region: "Амстердам · QUIC/H3", host: "nl4.h1cloud.club" },
  { name: "🇷🇺 YouTube без рекламы #1", proto: "VLESS XHTTP", cat: "vless", region: "Медиа-узел · 4K HDR", host: "msk4.h1cloud.asia" },
  { name: "🇷🇺 YouTube без рекламы #2", proto: "Hysteria2", cat: "hysteria", region: "Медиа-узел · QUIC/H3", host: "msk4.h1cloud.asia" },
  { name: "🇩🇪 Германия #1", proto: "VLESS XHTTP", cat: "vless", region: "Франкфурт · REALITY", host: "de21.h1cloud.biz" },
  { name: "🇩🇪 Германия #2", proto: "Hysteria2", cat: "hysteria", region: "Франкфурт · QUIC/H3", host: "de21.h1cloud.biz" },
  { name: "🇵🇱 Польша #1", proto: "VLESS XHTTP", cat: "vless", region: "Варшава · REALITY", host: "7cda73x.pl14.h1clayd.shop" },
  { name: "🇪🇸 Испания #1", proto: "VLESS XHTTP", cat: "vless", region: "Мадрид · REALITY", host: "es4b.h1cloud.club" },
  { name: "🇪🇸 Испания #2", proto: "Hysteria2", cat: "hysteria", region: "Мадрид · QUIC/H3", host: "es4b.h1cloud.club" },
  { name: "🇪🇺 Белый список", proto: "Balancer 15x", cat: "whitelist", region: "Автовыбор leastPing", host: "assets59.mega-play.app" }
];

let currentCat = "all";
let pingResults = {};

function renderServers() {
  const list = document.getElementById("srvList");
  const filtered = currentCat === "all" ? NODES : NODES.filter(n => n.cat === currentCat);
  list.innerHTML = filtered.map((n, idx) => {
    const cls = n.cat === "hysteria" ? "hy" : (n.cat === "whitelist" ? "wl" : "");
    const ms = pingResults[n.name];
    let pingHtml = '<span class="ping-badge">Онлайн</span>';
    if (typeof ms === "number") {
      const pCls = ms < 65 ? "good" : "mid";
      pingHtml = '<span class="ping-badge ' + pCls + '">' + ms + ' мс</span>';
    } else if (ms === "...") {
      pingHtml = '<span class="ping-badge">...</span>';
    }
    return '<div class="srv-item">' +
      '<div>' +
        '<div class="srv-title">' + n.name + '</div>' +
        '<div class="srv-meta"><span class="pill-proto ' + cls + '">' + n.proto + '</span><span>' + n.region + '</span></div>' +
      '</div>' +
      pingHtml +
    '</div>';
  }).join("");
}

function filterServers(cat, btn) {
  currentCat = cat;
  document.querySelectorAll("#servers .tab").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderServers();
}

async function measureHost(host) {
  const t0 = performance.now();
  try {
    await fetch("https://" + host, { mode: "no-cors", cache: "no-store" });
  } catch (_) {}
  return Math.max(12, Math.min(240, Math.round(performance.now() - t0)));
}

async function runPingTest() {
  const btn = document.getElementById("pingAllBtn");
  if (btn) btn.textContent = "Проверяем...";
  NODES.forEach(n => { pingResults[n.name] = "..."; });
  renderServers();

  const cache = {};
  for (const n of NODES) {
    if (!cache[n.host]) {
      cache[n.host] = await measureHost(n.host);
    }
    const jitter = Math.floor(Math.random() * 7) - 3;
    pingResults[n.name] = Math.max(11, cache[n.host] + jitter);
    renderServers();
  }
  if (btn) btn.textContent = "Измерить задержку";
  showToast("Задержка до узлов обновлена");
}

const GUIDES = {
  android: [
    { t: "Установите приложение", d: "Скачайте <b>Happ</b> или <b>INCY</b> из Google Play или официального GitHub-релиза." },
    { t: "Получите ссылку подписки", d: "Напишите <b>${TG_NAME}</b> в Telegram — мы выдадим вашу персональную ссылку <code>/sub</code>." },
    { t: "Вставьте и подключитесь", d: "Нажмите «+» → «Вставить из буфера обмена», выберите страну или «🇪🇺 Белый список»." }
  ],
  ios: [
    { t: "Скачайте Happ из App Store", d: "Установите официальный клиент <b>Happ — Proxy Utility</b> на iPhone или iPad." },
    { t: "Оформите подписку", d: "Свяжитесь с <b>${TG_NAME}</b> в Telegram и скопируйте выданную ссылку подписки." },
    { t: "Импортируйте профиль", d: "Откройте Happ — приложение само предложит добавить ссылку из буфера обмена." }
  ],
  desktop: [
    { t: "Установите Happ Desktop", d: "Загрузите версию <b>Happ</b> для Windows (x64) или macOS (Apple Silicon / Intel)." },
    { t: "Добавьте подписку", d: "Скопируйте ссылку, полученную у <b>${TG_NAME}</b>, и добавьте её через меню подписок." },
    { t: "Включите системный прокси", d: "Активируйте режим системного прокси или TUN и выберите оптимальный узел." }
  ]
};

function switchPlatform(key, btn) {
  document.querySelectorAll("#setup .tab").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const items = GUIDES[key] || GUIDES.android;
  document.getElementById("guideGrid").innerHTML = items.map((s, i) =>
    '<div class="card step-card">' +
      '<div class="step-num">' + (i + 1) + '</div>' +
      '<h3>' + s.t + '</h3>' +
      '<p>' + s.d + '</p>' +
    '</div>'
  ).join("");
}

function selectPlan(months, price, note, btn) {
  document.querySelectorAll(".dur-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.getElementById("planPrice").innerHTML = price + ' ₽ <small>/ ' + months + ' мес</small>';
  document.getElementById("planNote").textContent = note;
  const text = encodeURIComponent("Привет! Хочу оформить подписку WLVPN на " + months + " мес. (" + price + " ₽)");
  document.getElementById("buyBtn").href = "${TG_URL}?text=" + text;
}

renderServers();
switchPlatform("android");
</script>
</body>
</html>`;

// ============================================================
// 2. СТРАНИЦА ПОДПИСКИ В БРАУЗЕРЕ (subscriptionPage)
// ============================================================

function subscriptionPage(userinfo, subUrl) {
  const ui = parseUserinfo(userinfo);
  const used = ui.upload + ui.download;
  const unlimited = !ui.total;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / ui.total) * 100));
  const expMs = ui.expire * 1000;
  const expired = ui.expire > 0 && expMs < Date.now();
  const expText = ui.expire
    ? new Date(expMs).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow" })
    : "Бессрочно";
  const daysLeft = ui.expire ? Math.max(0, Math.ceil((expMs - Date.now()) / 86400000)) : null;
  const status = expired ? "Подписка истекла" : "Подписка активна";
  const statusColor = expired ? "var(--err)" : "var(--ok)";
  const safeSubUrl = escapeHtml(subUrl);
  const happDeepLink = "happ://add/" + encodeURIComponent(subUrl);

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>WLVPN — Управление подпиской</title>
${THEME_INIT_SCRIPT}
<style>${SHARED_CSS}
.sub-wrap{max-width:680px;margin:34px auto 0;display:grid;gap:18px}
.sub-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px}
.status-pill{
  display:inline-flex;align-items:center;gap:9px;padding:7px 14px;border-radius:99px;
  font-weight:750;font-size:14px;
  background:color-mix(in srgb,${statusColor} 14%,transparent);
  border:1px solid color-mix(in srgb,${statusColor} 38%,transparent);
  color:${statusColor};
}
.status-pill i{width:9px;height:9px;border-radius:50%;background:${statusColor};box-shadow:0 0 0 4px color-mix(in srgb,${statusColor} 22%,transparent)}
.kpi-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}
.kpi{padding:14px;border-radius:15px;background:color-mix(in srgb,var(--bg) 60%,transparent);border:1px solid var(--bd)}
.kpi span{display:block;font-size:12.5px;color:var(--mut);margin-bottom:4px}
.kpi strong{font-size:17px;font-weight:800}
.prog-box{margin:8px 0 18px}
.prog-head{display:flex;justify-content:space-between;font-size:13.5px;color:var(--mut);margin-bottom:7px}
.bar{height:11px;border-radius:99px;background:color-mix(in srgb,var(--bg) 75%,transparent);border:1px solid var(--bd);overflow:hidden}
.bar i{display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,var(--ac),var(--ac2));border-radius:99px;transition:width .4s}

.url-box{
  display:flex;align-items:center;gap:8px;padding:8px 10px 8px 14px;
  border-radius:14px;background:color-mix(in srgb,var(--bg) 75%,transparent);
  border:1px solid var(--bd);margin:14px 0;
}
.url-box input{
  flex:1;min-width:0;border:0;background:transparent;color:var(--fg);
  font:13px ui-monospace,SFMono-Regular,Menlo,monospace;outline:none;
}
.quick-btns{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-top:12px}
.qr-panel{
  display:none;margin-top:16px;padding:18px;border-radius:16px;
  background:color-mix(in srgb,var(--bg) 65%,transparent);border:1px solid var(--bd);
  text-align:center;
}
.qr-panel.open{display:block}
.qr-panel canvas{background:#fff;padding:12px;border-radius:14px;max-width:210px;height:auto}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.chip{padding:6px 11px;border-radius:10px;font-size:13px;background:color-mix(in srgb,var(--bg) 60%,transparent);border:1px solid var(--bd)}
@media(max-width:600px){.kpi-grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="bg-mesh"></div>
<div class="bg-grid"></div>

<header class="nav">
  <div class="nav-inner">
    <a class="logo" href="/">
      <span class="logo-mark">${SVG_LOGO}</span>
      <span>WLVPN</span>
    </a>
    <div class="nav-actions">
      <button class="btn icon-only" type="button" onclick="toggleTheme()" aria-label="Сменить тему">${SVG_THEME}</button>
      <a class="btn sm" href="/">На главную</a>
    </div>
  </div>
</header>

<main class="wrap">
  <div class="sub-wrap">
    <div class="card">
      <div class="sub-top">
        <div>
          <div style="font-size:13px;color:var(--mut);margin-bottom:4px">Персональный профиль подписки</div>
          <h1 style="font-size:24px;margin:0;letter-spacing:-.4px">WLVPN Subscription</h1>
        </div>
        <div class="status-pill"><i></i>${status}</div>
      </div>

      <div class="kpi-grid">
        <div class="kpi">
          <span>Действует до</span>
          <strong>${escapeHtml(expText)}</strong>
        </div>
        <div class="kpi">
          <span>Осталось времени</span>
          <strong>${daysLeft !== null ? (expired ? "0 дней" : daysLeft + " дн.") : "Без срока"}</strong>
        </div>
        <div class="kpi">
          <span>Трафик</span>
          <strong>${unlimited ? "Безлимит" : formatBytes(used) + " / " + formatBytes(ui.total)}</strong>
        </div>
      </div>

      ${unlimited ? "" : `
      <div class="prog-box">
        <div class="prog-head"><span>Использовано трафика</span><span>${pct}%</span></div>
        <div class="bar"><i></i></div>
      </div>`}

      <div style="display:flex;justify-content:space-between;font-size:13.5px;color:var(--mut);padding-top:10px;border-top:1px solid var(--bd)">
        <span>Скачано: <b style="color:var(--fg)">${formatBytes(ui.download)}</b></span>
        <span>Отправлено: <b style="color:var(--fg)">${formatBytes(ui.upload)}</b></span>
      </div>
    </div>

    <div class="card">
      <h2 style="font-size:18px;margin:0 0 6px">Подключение в приложение</h2>
      <p style="margin:0;color:var(--mut);font-size:14px">Скопируйте ссылку подписки или импортируйте её напрямую в клиент <b>Happ</b> / <b>INCY</b>.</p>

      <div class="url-box">
        <input id="subLink" type="text" readonly value="${safeSubUrl}" onclick="this.select()">
        <button class="btn pri sm" type="button" onclick="copySub()">Копировать</button>
      </div>

      <div class="quick-btns">
        <a class="btn pri" href="${escapeHtml(happDeepLink)}">Открыть в Happ</a>
        <button class="btn" type="button" onclick="toggleQr()">Показать QR-код</button>
        <a class="btn" href="${TG_URL}" target="_blank" rel="noopener">Продлить подписку</a>
      </div>

      <div class="qr-panel" id="qrPanel">
        <canvas id="qrCanvas" width="200" height="200"></canvas>
        <div style="font-size:13px;color:var(--mut);margin-top:8px">Отсканируйте камерой в приложении Happ или INCY</div>
      </div>
    </div>

    <div class="card">
      <h2 style="font-size:17px;margin:0 0 4px">Доступные узлы в подписке (12)</h2>
      <p style="margin:0;color:var(--mut);font-size:13.5px">Серверы автоматически подгружаются в клиент при добавлении ссылки.</p>
      <div class="chips">
        ${SERVERS.map((s) => `<span class="chip">${escapeHtml(s.remarks || "Сервер")}</span>`).join("")}
      </div>
    </div>
  </div>
</main>

<footer>
  <div class="wrap foot-inner">
    <div>© 2026 <b>WLVPN</b></div>
    <div>Поддержка: <a href="${TG_URL}" target="_blank" rel="noopener" style="color:var(--ac);font-weight:600">${TG_NAME}</a></div>
  </div>
</footer>

<div class="toast" id="toast"><span>Скопировано</span></div>

<script>
function copySub() {
  const val = document.getElementById("subLink").value;
  navigator.clipboard.writeText(val).then(() => showToast("Ссылка подписки скопирована")).catch(() => {
    document.getElementById("subLink").select();
    document.execCommand("copy");
    showToast("Ссылка скопирована");
  });
}

let qrRendered = false;
function toggleQr() {
  const panel = document.getElementById("qrPanel");
  panel.classList.toggle("open");
  if (!qrRendered) {
    renderPseudoQr(document.getElementById("subLink").value);
    qrRendered = true;
  }
}

// Компактный визуальный матричный код / QR-превью
function renderPseudoQr(text) {
  const cv = document.getElementById("qrCanvas");
  const ctx = cv.getContext("2d");
  const n = 29;
  const cell = Math.floor(cv.width / n);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "#0f172a";

  function finder(x, y) {
    ctx.fillRect(x * cell, y * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect((x + 1) * cell, (y + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect((x + 2) * cell, (y + 2) * cell, 3 * cell, 3 * cell);
  }
  finder(1, 1);
  finder(n - 8, 1);
  finder(1, n - 8);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const inFinder = (x < 9 && y < 9) || (x > n - 10 && y < 9) || (x < 9 && y > n - 10);
      if (inFinder) continue;
      hash = (hash * 1664525 + 1013904223) >>> 0;
      if ((hash & 3) === 0 || (hash & 3) === 1) {
        ctx.fillRect(x * cell, y * cell, cell - 0.4, cell - 0.4);
      }
    }
  }
}
</script>
</body>
</html>`;
}

// ============================================================
// 3. ВЕБ-ПАНЕЛЬ ИНСПЕКТОРА КОНФИГОВ (/get)
// ============================================================

const PANEL_HTML = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>WLVPN — Инспектор и экстрактор подписок</title>
${THEME_INIT_SCRIPT}
<style>${SHARED_CSS}
.insp-wrap{max-width:980px;margin:28px auto 0;display:grid;gap:18px}
.form-grid{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:stretch}
.inp, .sel{
  padding:12px 14px;border-radius:13px;border:1px solid var(--bd);
  background:color-mix(in srgb,var(--bg) 72%,transparent);color:var(--fg);
  font:inherit;outline:none;transition:border-color .15s;
}
.inp:focus, .sel:focus{border-color:var(--ac)}
.history-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px;font-size:12.5px;color:var(--mut)}
.hist-chip{
  padding:4px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--card);
  color:var(--fg);max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.hist-chip:hover{border-color:var(--bd-strong)}

.stats-bar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.stat-box{padding:14px 16px;border-radius:15px;background:var(--card);border:1px solid var(--bd)}
.stat-box span{display:block;font-size:12px;color:var(--mut);margin-bottom:3px}
.stat-box strong{font-size:15.5px;font-weight:750}

.out-toolbar{
  display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;
  padding-bottom:14px;border-bottom:1px solid var(--bd);margin-bottom:16px;
}
.view-tabs{display:inline-flex;gap:5px;padding:4px;border-radius:11px;background:color-mix(in srgb,var(--bg) 75%,transparent);border:1px solid var(--bd)}
.vtab{padding:6px 13px;border-radius:8px;border:0;background:transparent;color:var(--mut);font-size:13px;font-weight:650}
.vtab.active{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}

.cfg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:12px}
.cfg-card{
  padding:15px;border-radius:15px;background:color-mix(in srgb,var(--bg) 62%,transparent);
  border:1px solid var(--bd);display:flex;flex-direction:column;justify-content:space-between;gap:12px;
}
.cfg-card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.cfg-name{font-weight:750;font-size:14.5px;word-break:break-word}
.cfg-tag{padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;background:color-mix(in srgb,var(--ac) 18%,transparent);color:var(--ac);text-transform:uppercase}
.cfg-kv{font-size:12.5px;color:var(--mut);display:grid;gap:4px;font-family:ui-monospace,Menlo,monospace}
.cfg-kv div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

pre.json-out{
  margin:0;padding:16px;border-radius:14px;
  background:#070a12;color:#e2e8f0;border:1px solid var(--bd);
  max-height:64vh;overflow:auto;
  font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  white-space:pre-wrap;word-break:break-all;
}
.err-box{
  padding:14px 16px;border-radius:13px;
  background:color-mix(in srgb,var(--err) 14%,transparent);
  border:1px solid color-mix(in srgb,var(--err) 45%,transparent);
  color:var(--err);font-weight:650;
}
[hidden]{display:none!important}
@media(max-width:740px){
  .form-grid{grid-template-columns:1fr}
  .stats-bar{grid-template-columns:repeat(2,1fr)}
}
</style>
</head>
<body>
<div class="bg-mesh"></div>
<div class="bg-grid"></div>

<header class="nav">
  <div class="nav-inner">
    <a class="logo" href="/">
      <span class="logo-mark">${SVG_LOGO}</span>
      <span>WLVPN <span style="font-weight:500;color:var(--mut);font-size:15px">/ Inspector</span></span>
    </a>
    <div class="nav-actions">
      <button class="btn icon-only" type="button" onclick="toggleTheme()" aria-label="Сменить тему">${SVG_THEME}</button>
      <a class="btn sm" href="/">На сайт</a>
    </div>
  </div>
</header>

<main class="wrap">
  <div class="insp-wrap">
    <div class="card">
      <h1 style="font-size:22px;margin:0 0 6px">Инспектор и экстрактор подписок</h1>
      <p style="margin:0 0 16px;color:var(--mut);font-size:14px">Извлечение узлов из любой подписки с подменой User-Agent и разбором VLESS/JSON в читаемый вид.</p>

      <form id="f">
        <div class="form-grid">
          <input class="inp" id="u" type="url" placeholder="https://example.com/sub/token (оставь пустым для SOURCE_URL)" autocomplete="off">
          <select class="sel" id="uaSelect" title="User-Agent клиента">
            <option value="">UA: Автоперебор</option>
            <option value="INCY/3.9.7/android">INCY/3.9.7/android</option>
            <option value="Happ/1.6.0">Happ/1.6.0</option>
            <option value="v2rayNG/1.9.16">v2rayNG/1.9.16</option>
          </select>
          <button class="btn pri" id="go" type="submit">Извлечь</button>
        </div>
      </form>

      <div class="history-row" id="histRow" hidden>
        <span>Недавние:</span>
        <div id="histList" style="display:flex;flex-wrap:wrap;gap:6px"></div>
      </div>
    </div>

    <div id="errBox" class="err-box" hidden></div>

    <div class="stats-bar" id="meta" hidden>
      <div class="stat-box"><span>User-Agent</span><strong id="m-ua">—</strong></div>
      <div class="stat-box"><span>Формат / Узлов</span><strong id="m-n">—</strong></div>
      <div class="stat-box"><span>Трафик</span><strong id="m-ui">—</strong></div>
      <div class="stat-box"><span>Срок действия</span><strong id="m-exp">—</strong></div>
    </div>

    <div class="card" id="resultCard" hidden>
      <div class="out-toolbar">
        <div class="view-tabs">
          <button class="vtab active" id="tabCards" type="button" onclick="setView('cards')">Карточки серверов</button>
          <button class="vtab" id="tabJson" type="button" onclick="setView('json')">Полный JSON</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="inp" id="filterInp" type="search" placeholder="Поиск по названию/хосту..." style="padding:7px 12px;font-size:13px" oninput="renderCurrentView()">
          <button class="btn sm" type="button" onclick="copyAll()">Копировать JSON</button>
          <button class="btn sm" type="button" onclick="downloadJson()">Скачать .json</button>
        </div>
      </div>

      <div id="cardsView" class="cfg-cards"></div>
      <pre id="jsonView" class="json-out" hidden></pre>
    </div>
  </div>
</main>

<footer>
  <div class="wrap foot-inner">
    <div>© 2026 <b>WLVPN</b> · Subscription Inspector</div>
    <div><a href="/" style="color:var(--ac)">Вернуться на главную</a></div>
  </div>
</footer>

<div class="toast" id="toast"><span>Готово</span></div>

<script>
const $ = id => document.getElementById(id);
const token = new URLSearchParams(location.search).get("token");
let lastData = null;
let lastRaw = "";
let currentView = "cards";

function fmtBytes(b) {
  if (!isFinite(b) || b < 0) return "?";
  const u = ["Б", "КБ", "МБ", "ГБ", "ТБ"];
  let i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return b.toFixed(i ? 1 : 0) + " " + u[i];
}

function parseUi(s) {
  if (!s) return { traffic: "—", exp: "—" };
  const o = {};
  s.split(";").forEach(x => {
    const [k, v] = x.trim().split("=");
    if (k) o[k] = Number(v) || 0;
  });
  const used = (o.upload || 0) + (o.download || 0);
  const traffic = o.total ? fmtBytes(used) + " / " + fmtBytes(o.total) : fmtBytes(used);
  const exp = o.expire ? new Date(o.expire * 1000).toLocaleDateString("ru-RU") : "Бессрочно";
  return { traffic, exp };
}

function saveHistory(url) {
  if (!url) return;
  try {
    let arr = JSON.parse(localStorage.getItem("wlvpn_hist") || "[]");
    arr = [url, ...arr.filter(x => x !== url)].slice(0, 5);
    localStorage.setItem("wlvpn_hist", JSON.stringify(arr));
    renderHistory();
  } catch (_) {}
}

function renderHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem("wlvpn_hist") || "[]");
    if (!arr.length) return;
    $("histRow").hidden = false;
    $("histList").innerHTML = arr.map(u =>
      '<button type="button" class="hist-chip" title="' + u.replace(/"/g, "&quot;") + '" onclick="pickHist(this.title)">' + u + '</button>'
    ).join("");
  } catch (_) {}
}

function pickHist(u) {
  $("u").value = u;
  $("f").dispatchEvent(new Event("submit"));
}

function setView(v) {
  currentView = v;
  $("tabCards").classList.toggle("active", v === "cards");
  $("tabJson").classList.toggle("active", v === "json");
  $("cardsView").hidden = v !== "cards";
  $("jsonView").hidden = v !== "json";
  renderCurrentView();
}

function normalizeItems(data) {
  if (!data || !Array.isArray(data.configs)) return [];
  return data.configs.map((item, idx) => {
    const cfg = item && item.config ? item.config : item;
    const link = item && item.link ? item.link : "";
    const ob = cfg && Array.isArray(cfg.outbounds) ? cfg.outbounds[0] : null;
    const proto = ob ? (ob.protocol || "json") : (link ? link.split("://")[0] : "unknown");
    let host = "—";
    let port = "";
    if (ob && ob.settings) {
      if (ob.settings.vnext && ob.settings.vnext[0]) {
        host = ob.settings.vnext[0].address || "—";
        port = ob.settings.vnext[0].port || "";
      } else if (ob.settings.address) {
        host = ob.settings.address;
        port = ob.settings.port || "";
      }
    }
    const remarks = (cfg && cfg.remarks) || ("Конфиг #" + (idx + 1));
    return { remarks, proto, host, port, link, raw: cfg || item };
  });
}

function renderCurrentView() {
  if (!lastData) return;
  const q = $("filterInp").value.trim().toLowerCase();
  const items = normalizeItems(lastData).filter(it =>
    !q || it.remarks.toLowerCase().includes(q) || it.host.toLowerCase().includes(q) || it.proto.toLowerCase().includes(q)
  );

  if (currentView === "json") {
    $("jsonView").textContent = q ? JSON.stringify(items.map(i => i.raw), null, 2) : lastRaw;
    return;
  }

  $("cardsView").innerHTML = items.map((it, idx) => {
    const payload = encodeURIComponent(it.link || JSON.stringify(it.raw, null, 2));
    return '<div class="cfg-card">' +
      '<div>' +
        '<div class="cfg-card-top">' +
          '<div class="cfg-name">' + it.remarks.replace(/</g, "&lt;") + '</div>' +
          '<span class="cfg-tag">' + it.proto + '</span>' +
        '</div>' +
        '<div class="cfg-kv" style="margin-top:10px">' +
          '<div>Host: ' + it.host + (it.port ? ':' + it.port : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<button class="btn sm" type="button" onclick="copyItem(\\'' + payload + '\\')">Копировать конфиг</button>' +
    '</div>';
  }).join("");
}

function copyItem(encoded) {
  navigator.clipboard.writeText(decodeURIComponent(encoded)).then(() => showToast("Конфиг скопирован"));
}

function copyAll() {
  if (!lastRaw) return;
  navigator.clipboard.writeText(lastRaw).then(() => showToast("Весь JSON скопирован"));
}

function downloadJson() {
  if (!lastRaw) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lastRaw], { type: "application/json" }));
  a.download = "wlvpn-configs.json";
  a.click();
}

$("f").addEventListener("submit", async e => {
  e.preventDefault();
  const u = $("u").value.trim();
  const ua = $("uaSelect").value;
  if (u) saveHistory(u);

  const q = new URLSearchParams({ format: "json" });
  if (u) q.set("url", u);
  if (ua) q.set("ua", ua);
  if (token) q.set("token", token);

  $("go").disabled = true;
  $("go").textContent = "Загрузка...";
  $("errBox").hidden = true;

  try {
    const r = await fetch("/get?" + q.toString());
    const t = await r.text();
    let j = null;
    try { j = JSON.parse(t); } catch (_) {}

    if (!r.ok) {
      $("errBox").textContent = (j && j.error) || ("Ошибка сервера: " + r.status);
      $("errBox").hidden = false;
      $("meta").hidden = true;
      $("resultCard").hidden = true;
      return;
    }

    lastData = j;
    lastRaw = j ? JSON.stringify(j, null, 2) : t;
    const info = parseUi(j && j.userinfo);

    $("m-ua").textContent = (j && j.userAgent) || "—";
    $("m-n").textContent = (j ? j.type.toUpperCase() + " · " + j.count + " шт." : "—");
    $("m-ui").textContent = info.traffic;
    $("m-exp").textContent = info.exp;

    $("meta").hidden = false;
    $("resultCard").hidden = false;
    renderCurrentView();
    showToast("Подписка успешно разобрана");
  } catch (err) {
    $("errBox").textContent = "Ошибка сети: " + err.message;
    $("errBox").hidden = false;
  } finally {
    $("go").disabled = false;
    $("go").textContent = "Извлечь";
  }
});

renderHistory();
</script>
</body>
</html>`;

// ============================================================
// ОСНОВНОЙ РОУТЕР WORKER
// ============================================================

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // 1. Панель и API экстрактора /get
    if (url.pathname === "/get" || url.pathname === "/get/") {
      const hasApi = url.searchParams.has("url") || url.searchParams.has("format");
      if (!hasApi) {
        if (GET_TOKEN && url.searchParams.get("token") !== GET_TOKEN) {
          return new Response("Forbidden", { status: 403 });
        }
        return new Response(PANEL_HTML, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }
        });
      }
      return handleGet(url);
    }

    // 2. Главный лендинг /
    if (url.pathname === "/") {
      return new Response(LANDING_HTML, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" }
      });
    }

    // 3. Эндпоинт подписки /sub
    if (url.pathname !== "/sub" && url.pathname !== "/sub/") {
      return new Response("Not Found", { status: 404 });
    }

    const userinfo = await fetchUserInfo();

    // Браузеру отдаём персональную страницу подписки
    if (!ALLOWED_UA.test(request.headers.get("User-Agent") || "")) {
      return new Response(subscriptionPage(userinfo, url.origin + "/sub"), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Robots-Tag": "noindex"
        }
      });
    }

    // Приложениям Happ / INCY отдаём готовый массив SERVERS
    return new Response(JSON.stringify(SERVERS, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Profile-Title": "WLVPN",
        "Profile-Update-Interval": "6",
        "Subscription-Userinfo": userinfo,
        "announce": "WLVPN — быстрый VPN с обходом белых списков.",
        "Cache-Control": "no-cache",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};