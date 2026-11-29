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
const PRICE = "80 ₽";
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

const PANEL_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Доставатель конфигов</title>
<style>
:root{--bg:#f6f7f9;--card:#fff;--fg:#14171c;--mut:#6b7280;--bd:#dfe3e8;--ac:#2563eb;--ac2:#1d4ed8;--code:#0f172a;--codefg:#e2e8f0;--err:#dc2626}
@media(prefers-color-scheme:dark){:root{--bg:#0e1116;--card:#171b22;--fg:#e6e9ee;--mut:#8b94a3;--bd:#2a313c;--ac:#3b82f6;--ac2:#60a5fa;--code:#0a0d12;--codefg:#d6deeb;--err:#f87171}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:16px}
main{max-width:860px;margin:0 auto}
h1{font-size:22px;margin:8px 0 4px}
p.sub{color:var(--mut);margin:0 0 16px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:16px}
label{display:block;font-weight:600;margin-bottom:6px}
.row{display:flex;gap:8px;flex-wrap:wrap}
input[type=url]{flex:1 1 320px;min-width:0;padding:11px 12px;border:1px solid var(--bd);border-radius:8px;background:var(--bg);color:var(--fg);font:inherit}
input:focus{outline:2px solid var(--ac);outline-offset:1px}
button{padding:11px 16px;border:0;border-radius:8px;background:var(--ac);color:#fff;font:inherit;font-weight:600;cursor:pointer}
button:hover{background:var(--ac2)}
button.sec{background:transparent;color:var(--fg);border:1px solid var(--bd)}
button.sec:hover{background:var(--bg)}
button:disabled{opacity:.6;cursor:wait}
.hint{color:var(--mut);font-size:13px;margin-top:8px}
#meta{margin:16px 0 8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;color:var(--mut);font-size:13px}
#meta b{color:var(--fg)}
.tools{margin-left:auto;display:flex;gap:8px}
pre{margin:0;background:var(--code);color:var(--codefg);border-radius:10px;padding:14px;overflow:auto;max-height:65vh;font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-all}
.err{color:var(--err);font-weight:600}
[hidden]{display:none!important}
</style></head><body><main>
<h1>Доставатель конфигов</h1>
<p class="sub">Вставь ссылку подписки — получишь конфиги в JSON.</p>
<form class="card" id="f">
<label for="u">Ссылка подписки</label>
<div class="row">
<input id="u" type="url" placeholder="https://example.com/sub/token" autocomplete="off" required>
<button id="go" type="submit">Достать</button>
</div>
<div class="hint">Опрашивается как INCY, Happ и v2rayNG по очереди — берётся первый удачный ответ.</div>
</form>
<div id="meta" hidden>
<span>Клиент: <b id="m-ua"></b></span><span>Конфигов: <b id="m-n"></b></span><span>Трафик: <b id="m-ui"></b></span>
<span class="tools"><button class="sec" id="cp" type="button">Копировать</button><button class="sec" id="dl" type="button">Скачать</button></span>
</div>
<pre id="out" hidden></pre>
</main>
<script>
const $=id=>document.getElementById(id);
const token=new URLSearchParams(location.search).get("token");
try{const s=localStorage.getItem("lastUrl");if(s)$("u").value=s}catch(_){}
let last="";
function fmt(b){if(!isFinite(b))return"?";const u=["Б","КБ","МБ","ГБ","ТБ"];let i=0;while(b>=1024&&i<4){b/=1024;i++}return b.toFixed(i?1:0)+" "+u[i]}
function ui(s){if(!s)return"—";const o={};s.split(";").forEach(x=>{const[k,v]=x.trim().split("=");o[k]=+v});
const used=(o.upload||0)+(o.download||0);return o.total?fmt(used)+" / "+fmt(o.total):fmt(used)}
$("f").addEventListener("submit",async e=>{
 e.preventDefault();
 const u=$("u").value.trim();
 try{localStorage.setItem("lastUrl",u)}catch(_){}
 const q=new URLSearchParams({format:"json",url:u});if(token)q.set("token",token);
 $("go").disabled=true;$("go").textContent="Загрузка…";
 const out=$("out");out.hidden=false;out.className="";out.textContent="Запрашиваю…";$("meta").hidden=true;
 try{
  const r=await fetch("/get?"+q);const t=await r.text();
  let j;try{j=JSON.parse(t)}catch(_){j=null}
  if(!r.ok){out.className="err";out.textContent=(j&&j.error)||("Ошибка "+r.status);last="";return}
  last=j?JSON.stringify(j,null,2):t;out.textContent=last;
  if(j&&j.userAgent){$("m-ua").textContent=j.userAgent;$("m-n").textContent=j.count;$("m-ui").textContent=ui(j.userinfo);$("meta").hidden=false}
 }catch(err){out.className="err";out.textContent="Сеть: "+err.message}
 finally{$("go").disabled=false;$("go").textContent="Достать"}
});
$("cp").onclick=async()=>{if(!last)return;try{await navigator.clipboard.writeText(last);$("cp").textContent="Скопировано";setTimeout(()=>$("cp").textContent="Копировать",1200)}catch(_){}};
$("dl").onclick=()=>{if(!last)return;const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([last],{type:"application/json"}));a.download="configs.json";a.click()};
</script></body></html>`;

const BASE_CSS = `
:root{--bg:#07090f;--bg2:#0d1220;--card:rgba(255,255,255,.045);--bd:rgba(255,255,255,.09);--fg:#eef1f8;--mut:#9aa4b8;--ac:#4f8cff;--ac2:#8b5cf6;--ok:#34d399}
@media(prefers-color-scheme:light){:root{--bg:#f4f6fb;--bg2:#e9edf7;--card:rgba(255,255,255,.75);--bd:rgba(15,23,42,.09);--fg:#0f172a;--mut:#56627a;--ac:#2563eb;--ac2:#7c3aed;--ok:#059669}}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;overflow-x:hidden}
body:before{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(60vw 50vh at 15% -5%,color-mix(in srgb,var(--ac) 32%,transparent),transparent 70%),radial-gradient(55vw 45vh at 95% 10%,color-mix(in srgb,var(--ac2) 28%,transparent),transparent 70%),linear-gradient(var(--bg),var(--bg2))}
a{color:inherit;text-decoration:none}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:14px 24px;border-radius:14px;font-weight:700;border:1px solid var(--bd);transition:transform .15s,box-shadow .15s}
.btn:hover{transform:translateY(-2px)}
.btn.pri{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;border:0;box-shadow:0 10px 30px -8px color-mix(in srgb,var(--ac) 70%,transparent)}
.btn.sec{background:var(--card);backdrop-filter:blur(10px)}
.card{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:24px;backdrop-filter:blur(12px)}
header.nav{display:flex;align-items:center;justify-content:space-between;padding:22px 0}
.logo{font-weight:800;font-size:20px;letter-spacing:.3px;display:flex;align-items:center;gap:10px}
.logo i{width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--ac),var(--ac2));display:inline-grid;place-items:center;font-style:normal;font-size:16px}
.grad{background:linear-gradient(135deg,var(--ac),var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent}
footer{padding:40px 0 50px;color:var(--mut);font-size:14px;text-align:center}
`;

const LANDING_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WLVPN — быстрый VPN за 80 ₽ в месяц</title>
<meta name="description" content="WLVPN — VPN с серверами в нескольких странах, автоматическим выбором самого быстрого сервера и обходом белых списков. 80 ₽ в месяц.">
<style>${BASE_CSS}
.hero{display:grid;grid-template-columns:1.15fr .85fr;gap:40px;align-items:center;padding:50px 0 70px}
.pill{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border:1px solid var(--bd);border-radius:99px;background:var(--card);font-size:13px;color:var(--mut)}
.pill b{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 4px color-mix(in srgb,var(--ok) 25%,transparent)}
h1{font-size:clamp(34px,6vw,60px);line-height:1.08;margin:18px 0 16px;letter-spacing:-1px}
.lead{font-size:18px;color:var(--mut);max-width:520px;margin:0 0 28px}
.cta{display:flex;gap:12px;flex-wrap:wrap}
.shield{position:relative;aspect-ratio:1;max-width:360px;margin:0 auto;width:100%}
.shield .ring{position:absolute;inset:0;border-radius:50%;border:1px solid var(--bd);animation:spin 28s linear infinite}
.shield .ring:nth-child(2){inset:12%;animation-duration:20s;animation-direction:reverse;border-style:dashed}
.shield .ring:nth-child(3){inset:26%;animation-duration:14s}
.shield .core{position:absolute;inset:36%;border-radius:28%;background:linear-gradient(135deg,var(--ac),var(--ac2));display:grid;place-items:center;font-size:clamp(28px,7vw,52px);box-shadow:0 0 80px -10px var(--ac2);animation:pulse 3s ease-in-out infinite}
.dot{position:absolute;width:12px;height:12px;border-radius:50%;background:var(--ok);box-shadow:0 0 14px var(--ok)}
.shield .ring:nth-child(1) .dot{top:-6px;left:50%}
.shield .ring:nth-child(2) .dot{bottom:-6px;left:30%;background:var(--ac)}
.shield .ring:nth-child(3) .dot{top:20%;right:-6px;background:var(--ac2)}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{transform:scale(1.06)}}
section{padding:34px 0}
h2{font-size:clamp(26px,4vw,38px);margin:0 0 8px;letter-spacing:-.5px}
.sub{color:var(--mut);margin:0 0 28px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.feat .ic{font-size:26px;margin-bottom:10px}
.feat h3{margin:0 0 6px;font-size:18px}
.feat p{margin:0;color:var(--mut);font-size:15px}
.steps{counter-reset:s}
.step{position:relative;padding-top:56px}
.step:before{counter-increment:s;content:counter(s);position:absolute;top:20px;left:24px;width:30px;height:30px;border-radius:10px;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;display:grid;place-items:center;font-weight:800}
.step h3{margin:0 0 6px}.step p{margin:0;color:var(--mut);font-size:15px}
.price{max-width:460px;margin:0 auto;text-align:center;padding:36px 28px;border-color:color-mix(in srgb,var(--ac) 45%,var(--bd));box-shadow:0 30px 80px -30px var(--ac2)}
.amount{font-size:64px;font-weight:800;letter-spacing:-2px;line-height:1}
.amount small{font-size:18px;color:var(--mut);font-weight:500;letter-spacing:0}
.price ul{list-style:none;padding:0;margin:22px 0 26px;text-align:left;display:grid;gap:10px}
.price li:before{content:"✓";color:var(--ok);font-weight:800;margin-right:10px}
.price .btn{width:100%;justify-content:center}
.countries{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.countries span{padding:8px 14px;border:1px solid var(--bd);border-radius:12px;background:var(--card);font-size:15px}
@media(max-width:820px){.hero{grid-template-columns:1fr;padding-top:20px}.shield{max-width:260px;order:-1}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head><body>
<div class="wrap">
<header class="nav"><div class="logo"><i>🛡</i>WLVPN</div><a class="btn sec" href="${TG_URL}" style="padding:10px 18px">Подключиться</a></header>

<div class="hero">
  <div>
    <span class="pill"><b></b>Сервис работает</span>
    <h1>VPN, который <span class="grad">просто работает</span></h1>
    <p class="lead">Быстрое подключение, серверы в нескольких странах и автоматический выбор самого быстрого узла. Обход белых списков — в комплекте. Всего ${PRICE} в месяц.</p>
    <div class="cta">
      <a class="btn pri" href="${TG_URL}">Подключиться в Telegram →</a>
      <a class="btn sec" href="#how">Как это работает</a>
    </div>
  </div>
  <div class="shield" aria-hidden="true">
    <div class="ring"><span class="dot"></span></div><div class="ring"><span class="dot"></span></div><div class="ring"><span class="dot"></span></div>
    <div class="core">🔒</div>
  </div>
</div>

<section>
  <h2>Почему WLVPN</h2>
  <p class="sub">Современные протоколы и ничего лишнего.</p>
  <div class="grid">
    <div class="card feat"><div class="ic">⚡</div><h3>Автовыбор сервера</h3><p>Балансировщик по пингу сам подключает к самому быстрому серверу из доступных.</p></div>
    <div class="card feat"><div class="ic">🧱</div><h3>Белые списки</h3><p>Отдельный режим для работы, когда обычные VPN блокируются.</p></div>
    <div class="card feat"><div class="ic">🛰</div><h3>VLESS, REALITY, Hysteria2</h3><p>Современные протоколы, которые трудно распознать и заблокировать.</p></div>
    <div class="card feat"><div class="ic">📺</div><h3>YouTube без рекламы</h3><p>Отдельные серверы для комфортного просмотра видео.</p></div>
  </div>
</section>

<section>
  <h2>Серверы</h2>
  <p class="sub">Выбирай страну вручную или доверься автоподбору.</p>
  <div class="countries"><span>🇫🇮 Финляндия</span><span>🇳🇱 Нидерланды</span><span>🇩🇪 Германия</span><span>🇵🇱 Польша</span><span>🇪🇸 Испания</span><span>🇷🇺 YouTube без рекламы</span><span>🇪🇺 Белый список</span></div>
</section>

<section id="how">
  <h2>Подключение за 3 шага</h2>
  <p class="sub">Займёт пару минут.</p>
  <div class="grid steps">
    <div class="card step"><h3>Напиши нам</h3><p>Открой Telegram и напиши ${TG_NAME} — оформим подписку.</p></div>
    <div class="card step"><h3>Получи ссылку</h3><p>Пришлём персональную ссылку на подписку.</p></div>
    <div class="card step"><h3>Добавь в приложение</h3><p>Вставь ссылку в Happ или INCY — серверы подтянутся сами.</p></div>
  </div>
</section>

<section>
  <h2>Тариф</h2>
  <p class="sub">Один понятный тариф без скрытых платежей.</p>
  <div class="card price">
    <div class="amount">${PRICE} <small>/ месяц</small></div>
    <ul><li>Все серверы и страны</li><li>Автовыбор самого быстрого сервера</li><li>Режим белых списков</li><li>Работает в Happ и INCY</li></ul>
    <a class="btn pri" href="${TG_URL}">Оформить в Telegram ${TG_NAME}</a>
  </div>
</section>

<footer>© WLVPN · Поддержка и оплата: <a href="${TG_URL}" style="text-decoration:underline">${TG_NAME}</a></footer>
</div></body></html>`;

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

function subscriptionPage(userinfo) {
  const ui = parseUserinfo(userinfo);
  const used = ui.upload + ui.download;
  const unlimited = !ui.total;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / ui.total) * 100));
  const expMs = ui.expire * 1000;
  const expired = ui.expire > 0 && expMs < Date.now();
  const expText = ui.expire
    ? new Date(expMs).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow" })
    : "Бессрочно";
  const daysLeft = ui.expire ? Math.ceil((expMs - Date.now()) / 86400000) : null;
  const status = expired ? "Подписка истекла" : "Подписка активна";
  const statusColor = expired ? "#f87171" : "var(--ok)";

  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>WLVPN — данные подписки</title>
<style>${BASE_CSS}
.box{max-width:520px;margin:30px auto 0}
.status{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px;margin-bottom:22px}
.status b{width:10px;height:10px;border-radius:50%;background:${statusColor};box-shadow:0 0 0 4px color-mix(in srgb,${statusColor} 25%,transparent)}
.row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--bd)}
.row span{color:var(--mut)}.row strong{text-align:right}
.bar{height:10px;border-radius:99px;background:var(--bd);overflow:hidden;margin:6px 0 14px}
.bar i{display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,var(--ac),var(--ac2));border-radius:99px}
.note{color:var(--mut);font-size:14px;margin:18px 0 0}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}
</style></head><body><div class="wrap">
<header class="nav"><a class="logo" href="/"><i>🛡</i>WLVPN</a></header>
<div class="box card">
  <div class="status"><b></b>${status}</div>
  <div class="row"><span>Действует до</span><strong>${escapeHtml(expText)}</strong></div>
  ${daysLeft !== null && !expired ? `<div class="row"><span>Осталось дней</span><strong>${daysLeft}</strong></div>` : ""}
  <div class="row"><span>Использовано</span><strong>${formatBytes(used)}${unlimited ? "" : " из " + formatBytes(ui.total)}</strong></div>
  ${unlimited ? `<div class="row"><span>Лимит трафика</span><strong>Безлимит</strong></div>` : `<div class="bar"><i></i></div>`}
  <div class="row"><span>Загружено</span><strong>${formatBytes(ui.download)}</strong></div>
  <div class="row"><span>Отправлено</span><strong>${formatBytes(ui.upload)}</strong></div>
  <p class="note">Это ссылка подписки. Добавь её в приложение <b>Happ</b> или <b>INCY</b> — в браузере серверы не показываются.</p>
  <div class="actions"><a class="btn pri" href="${TG_URL}">Продлить / поддержка</a><a class="btn sec" href="/">На сайт</a></div>
</div>
<footer>© WLVPN</footer>
</div></body></html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/get" || url.pathname === "/get/") {
      const hasApi = url.searchParams.has("url") || url.searchParams.has("format");
      if (!hasApi) {
        return new Response(PANEL_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
      }
      return handleGet(url);
    }

    if (url.pathname === "/") {
      return new Response(LANDING_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }

    if (url.pathname !== "/sub" && url.pathname !== "/sub/") {
      return new Response("Not Found", { status: 404 });
    }

    const userinfo = await fetchUserInfo();

    if (!ALLOWED_UA.test(request.headers.get("User-Agent") || "")) {
      return new Response(subscriptionPage(userinfo), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Robots-Tag": "noindex" }
      });
    }

    return new Response(JSON.stringify(SERVERS, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Profile-Title": "wlvpn",
        "Profile-Update-Interval": "6",
        "Subscription-Userinfo": userinfo,
        "announce": "wlvpn — бесплатный VPN сервис.",
        "Cache-Control": "no-cache",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};