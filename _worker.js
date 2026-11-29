// ============================================================
// WLVPN — Static JSON Sub + Userinfo from Source
// ============================================================

// ВСТАВЛЯЙ ССЫЛКИ СЮДА:
const VLESS_LINKS = [
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@5249cex.fi22.h1clayd.shop:443?encryption=none&security=reality&type=xhttp&path=%2F7d8f175d0ff9&mode=auto&sni=5249cex.fi22.h1clayd.shop&fp=firefox&pbk=drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU&sid=c17d0b74515aa2f0#%F0%9F%87%AB%F0%9F%87%AE%20%D0%A4%D0%B8%D0%BD%D0%BB%D1%8F%D0%BD%D0%B4%D0%B8%D1%8F%20%231",
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@b3a336x.nl4.h1clayd.click:443?encryption=none&security=reality&type=xhttp&path=%2F73a604831147&mode=auto&sni=b3a336x.nl4.h1clayd.click&fp=firefox&pbk=wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw&sid=812078ae7a98e6c3#%F0%9F%87%B3%F0%9F%87%B1%20%D0%9D%D0%B8%D0%B4%D0%B5%D1%80%D0%BB%D0%B0%D0%BD%D0%B4%D1%8B%20%231",
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@0a5f20x.msk4.h1clayd.shop:443?encryption=none&security=reality&type=xhttp&path=%2F991657c4a6c5&mode=auto&sni=0a5f20x.msk4.h1clayd.shop&fp=firefox&pbk=mQ2pTx_8V8PVbAuomSl5b8KpdWUv3l1qVDLZYvc6Vik&sid=046cd3192cdecee0#%F0%9F%87%B7%F0%9F%87%BA%20YouTube%20%D0%B1%D0%B5%D0%B7%20%D1%80%D0%B5%D0%BA%D0%BB%D0%B0%D0%BC%D1%8B%20%231",
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@e1efc1x.de21.h1clayd.click:443?encryption=none&security=reality&type=xhttp&path=%2F57a72367c7ef&mode=auto&sni=e1efc1x.de21.h1clayd.click&fp=firefox&pbk=7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc&sid=8335dd4034be5e1b#%F0%9F%87%A9%F0%9F%87%AA%20%D0%93%D0%B5%D1%80%D0%BC%D0%B0%D0%BD%D0%B8%D1%8F%20%231",
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@7cda73x.pl14.h1clayd.shop:443?encryption=none&security=reality&type=xhttp&path=%2Fa56a303affaf&mode=auto&sni=7cda73x.pl14.h1clayd.shop&fp=firefox&pbk=eh9acFkkfYy01WbQ9MS2ngudKJBFLUADJ9ROz8kqjTA&sid=f5be5d6f5080b2ac#%F0%9F%87%B5%F0%9F%87%B1%20%D0%9F%D0%BE%D0%BB%D1%8C%D1%88%D0%B0%20%231",
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@7c5fbcx.es4.h1clayd.click:443?encryption=none&security=reality&type=xhttp&path=%2F2c010424dfa0&mode=auto&sni=7c5fbcx.es4.h1clayd.click&fp=firefox&pbk=Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w&sid=38c2f6bfa90702d5#%F0%9F%87%AA%F0%9F%87%B8%20%D0%98%D1%81%D0%BF%D0%B0%D0%BD%D0%B8%D1%8F%20%231"
];

// HYSTERIA2-СЕРВЕРЫ (из подписки)
const HYSTERIA_SERVERS = [
  {"name": "🇫🇮 Финляндия #2", "address": "fi22.h1cloud.cfd", "port": 25275, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2", "sni": "5249cex.fi22.h1clayd.shop", "fp": "firefox", "pin": "988c7c2a8274cb1c08acaf81b9944f71f03266c2f9ab4e6f5f8ad9c9cfe47a8b"},
  {"name": "🇳🇱 Нидерланды #2", "address": "nl4.h1cloud.club", "port": 25094, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2", "sni": "defc63t.nl4.h1clayd.click", "fp": "firefox", "pin": "06a87f2ddb2b3be0134c5ab95bdd5ce0215aa656a8fb4b37c0560e640941630f"},
  {"name": "🇷🇺 YouTube без рекламы #2", "address": "msk4.h1cloud.asia", "port": 25316, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2", "sni": "a4d17dt.msk4.h1clayd.shop", "fp": "firefox", "pin": "329b42575f1f3896396b1a2894bcbe775cee77caff55def479a513f4f2749c2c"},
  {"name": "🇩🇪 Германия #2", "address": "de21.h1cloud.biz", "port": 25537, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2", "sni": "5f9abbt.de21.h1clayd.click", "fp": "firefox", "pin": "7ee27cdc83641a10382f976566ac16f8fe6043343ce3d7cf4bb7648c8e7c634d"},
  {"name": "🇪🇸 Испания #2", "address": "es4b.h1cloud.club", "port": 25639, "auth": "4aada363-d023-4477-8639-6cdb77c0cad2", "sni": "e900bbt.es4.h1clayd.click", "fp": "firefox", "pin": "3a7d165e7f34eb0eaeb97c2baeee2787f9f8f2e683f4987e30ba11b88c787c2e"}
];

// ТВОЙ КАСТОМНЫЙ JSON-СЕРВЕР (балансировщик по пингу)
const CUSTOM_JSON_SERVER = {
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
    { "tag": "whitelist-6", "protocol": "vless", "settings": { "vnext": [{ "address": "185.178.208.167", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "mlkem768x25519plus.native.0rtt.ZTVz9hFazcYZnwYXQtgWxbofSaOwZsMIDZWhRdeRLEgzR3EGU9NG2OxL6tYhAA1K44CiMvSEDLt-jmFGy8IY9eXF2uB391m2BYF4hXK6dxOSiBRzHsRiQzgNGWy5zcOKh8FSvVAUh0pWmFpuPIleTEI3NBQWyRunAdhQqgVbPYKRfAHIUeud7WaznWFo2IFtOTAzmCd0JtKwgFGzZMdSW1gx9ncfYiOumGw_FfJTpAe_HsuRmQiSFgyohqB6k4UwCdnMDSQHNbcf5WIekRNuoAe3tqt4nzKwjEoiSNRzP8lYhSbGxwt6d7otCedUYscs5waO6HtQy7OAmoDKTWtwexlYoAcVJPkQUnhTy1Afz8eaayckQuxDOHIeAYRqfysdx4RGGih9Luex1Tc_u0R5EuqW-SWXJrQ55BxdqicjK2ae0WXF7QyzA7h3KsLHneSCqFgKPBKe_TBwneixtYUENzBM3AyYnHkH_iZU_RhP9DxSvZt_Dzdjd1YUAplas9FoYQezHuNtTFcAvQUJ1yBOFMYMU2htlpc4INA1phAH4PsOfLyQhLUleTJeJZFfaGgjI9NT2IkE9qS_sNcF4Ehk2oatbyF_tQfBKwgqavQ4SlQ39rQ7jcm6tSAB1CuPPHlN2jU-3EZ7d1kiaNuLuUUp7ykItqi6AEAD1tpsI8TPRoA0eJQfaXdrp0urWwl_Q7OBF7ssLHxeGhGSH3bLhEV0URVsOvZZHFy_6Ag04rbCrCiNGnuOupFMj3wxTCNwawEuvTudmtTA0cs1H9FLWrPJyFJa7aNGHSa1C9eXW0JKAmcgxiZuuSlM5aG_0ZZgDqHJaYW4E5uYbyiLuym_43WZeasiu3ZMpaa-x1RHt2yY9vUC21jLOeCoePkv9vMZ4miP4uNdRYygu9sS17M7nAmxHeqAkjKDf3XHvdi8cVFbJ8g-mCsR0fxX5rxjyLUe3Wh9kxJCQ-oQlmhMyZZCo6mj_Es-VEJiL1qtL6avFcliXBMTs5OnyEu6tvVX9lW2LCYfpDk6dZl9hSrJtGNvGrI8_4t4qzeGRpiYJYF2GWei-tiTgKZmYkN-V2oTLceHVYEiNsbMWuhcf-ARBFiO3Hwc08kYoDJjXdgP45QaB7Z75ZvCKrKf3WuZ49AZfKGtxOJNuASjJGVfTGynFTCXIeV1T8kKzwMRXaySIGU0-lwrtQdgFApcG3TELwmGwpJ0PKcBc9nDpQuRT-hiS1HLggqwCekFyBTHAtlzyfycsTMPFaymbrNGT3Yf7iaHSKjFKQUMOvwQW9ga3xC1T0RbJLV3SzrJMbdMKEnFAZbBzgYFdLWNVEVPq0UjQlsybpkymflwwgByJhbBVURAkdXKZLVs17OveRS0GqdRxJOhQWAuvSxgc1hAqQAXrAOG5OUC7XIEq-YuxWMcz8S_xHtooQiW70cLWPzMawytoeGKwchzlvrH-5A1XepeMCjEvhpGwVWUfraP3dDM8rSfrAC9CNVXAiMDmHmzKOS9bwNqqMA0lGzGzGAqGtx0LDMijnSTiJuSgnC3X939RlPBU4V3gG8aKTXiGTqEV2mq3i6ZQlJv_nQ", "flow": "" }] }] }, "streamSettings": { "network": "ws", "security": "tls", "tlsSettings": { "serverName": "upload.4ch.pro", "fingerprint": "firefox", "alpn": ["http/1.1"] }, "wsSettings": { "path": "/v1/sync/16a0156e37cf5cb781a41f10", "headers": { "Host": "upload.4ch.pro" }, "heartbeatPeriod": 15 } }, "mux": { "enabled": true, "concurrency": 8, "xudpConcurrency": 16, "xudpProxyUDP443": "reject" } },
    { "tag": "whitelist-7", "protocol": "vless", "settings": { "vnext": [{ "address": "46.8.210.199", "port": 8443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl5.4ch.pro", "publicKey": "JiMQz87-fl8bc-ToiFfw6AptkkW3qFUNCyiGlzjPyAw", "shortId": "152388b9be6bc4f4", "spiderX": "/" } } },
    { "tag": "whitelist-8", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.37.72", "port": 443, "users": [{ "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl27.4ch.pro", "publicKey": "p1uCYmIME2c3dseM4phm9a6aMwM02OxP-bWqBtj1YCk", "shortId": "a07f10de99560b75", "spiderX": "/" } } },
    { "tag": "whitelist-9", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.36.45", "port": 443, "users": [{ "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl29.4ch.pro", "publicKey": "kScHLG2nX3pOANhS1gArGC2PMiZMch_ZTkg8dJyixho", "shortId": "b03f723a287d9339", "spiderX": "/" } } },
    { "tag": "whitelist-10", "protocol": "vless", "settings": { "vnext": [{ "address": "188.225.47.178", "port": 443, "users": [{ "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2", "encryption": "none", "flow": "xtls-rprx-vision" }] }] }, "streamSettings": { "network": "tcp", "security": "reality", "realitySettings": { "fingerprint": "firefox", "serverName": "wl26.4ch.pro", "publicKey": "LpDKpTXSH5wZAfkSYoINlFAYzGI2AiEfdpFbiUAekQo", "shortId": "439a6bd97870c88a", "spiderX": "/" } } },
    {"tag": "whitelist-11", "protocol": "vless", "settings": {"vnext": [{"address": "46.8.21.89", "port": 12443, "users": [{"id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": ""}]}]}, "streamSettings": {"network": "xhttp", "security": "reality", "realitySettings": {"serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/"}, "xhttpSettings": {"host": "", "mode": "auto", "path": "/"}}},
    {"tag": "whitelist-12", "protocol": "vless", "settings": {"vnext": [{"address": "sub-edge-05-1g.whitenw.net", "port": 20001, "users": [{"id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": ""}]}]}, "streamSettings": {"network": "xhttp", "security": "reality", "realitySettings": {"serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/"}, "xhttpSettings": {"host": "", "mode": "auto", "path": "/"}, "sockopt": {"domainStrategy": "UseIP"}}},
    {"tag": "whitelist-13", "protocol": "vless", "settings": {"vnext": [{"address": "sub-edge-08-1g.xrent.cloud", "port": 10488, "users": [{"id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": ""}]}]}, "streamSettings": {"network": "xhttp", "security": "reality", "realitySettings": {"serverName": "ligastavok.ru", "fingerprint": "chrome", "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", "shortId": "f28145401b4f633a", "spiderX": "/"}, "xhttpSettings": {"host": "", "mode": "auto", "path": "/"}, "sockopt": {"domainStrategy": "UseIP"}}},
    {"tag": "whitelist-14", "protocol": "vless", "settings": {"vnext": [{"address": "sub-edge-08-1g.xrent.cloud", "port": 10488, "users": [{"id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": ""}]}]}, "streamSettings": {"network": "xhttp", "security": "reality", "realitySettings": {"serverName": "ads.x5.ru", "fingerprint": "firefox", "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", "shortId": "ab465f2860d26fa9", "spiderX": "/"}, "xhttpSettings": {"host": "", "mode": "auto", "path": "/"}, "sockopt": {"domainStrategy": "UseIP"}, "finalmask": {"tcp": [{"type": "fragment", "settings": {"packets": "tlshello", "length": "10-20", "delay": "0"}}]}}},
    {"tag": "whitelist-15", "protocol": "vless", "settings": {"vnext": [{"address": "sub-edge-05-1g.whitenw.net", "port": 20001, "users": [{"id": "6c2f9546-1508-4d08-aa1d-c8871265899f", "encryption": "none", "flow": ""}]}]}, "streamSettings": {"network": "xhttp", "security": "reality", "realitySettings": {"serverName": "ads.x5.ru", "fingerprint": "firefox", "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", "shortId": "ab465f2860d26fa9", "spiderX": "/"}, "xhttpSettings": {"host": "", "mode": "auto", "path": "/"}, "sockopt": {"domainStrategy": "UseIP"}, "finalmask": {"tcp": [{"type": "fragment", "settings": {"packets": "tlshello", "length": "10-20", "delay": "0"}}]}}},
    { "tag": "direct", "protocol": "freedom", "settings": {} },
    { "tag": "block", "protocol": "blackhole", "settings": {} }
  ]
};

const SOURCE_URL = "https://subs.tgflow.me/a21BGxU1fug3Bg4C";
const HWID = "1BEF4F22-1340-8D05-2641-3CC6D7CC1B27";

async function fetchWithTimeout(url, options, timeout = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    return null;
  }
}

// Клиенты, под которых маскируемся, чтобы источник отдал данные
const USER_AGENTS = ["INCY/3.9.7/android", "Happ/1.6.0", "v2rayNG/1.9.16"];

// Если задать токен, /get будет работать только с ?token=ТВОЙ_ТОКЕН
const GET_TOKEN = "";

function buildHeaders(ua) {
  return { "User-Agent": ua, "Accept": "*/*", "X-Hwid": HWID };
}

// Перебирает клиентов, пока источник не отдаст подписку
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

const LINK_RE = /^(vless|vmess|trojan|ss|hysteria2?|hy2|tuic):\/\//i;

function decodeBase64(str) {
  const clean = str.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

// Достаёт конфиги из тела подписки: JSON, список ссылок или base64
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

// /get                          -> веб-панель (поле ссылки + вывод JSON)
// /get?url=ССЫЛКА&format=json   -> JSON (для vless-ссылок добавляется разобранный конфиг)
// /get?url=ССЫЛКА&format=text   -> список ссылок, по одной в строке
// без url берётся SOURCE_URL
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

function buildHysteriaJson(h) {
  return {
    "dns": { "servers": ["1.1.1.1", "1.0.0.1"], "queryStrategy": "UseIP" },
    "routing": { "domainStrategy": "AsIs" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "hysteria",
      "settings": { "address": h.address, "port": h.port, "version": 2 },
      "streamSettings": {
        "network": "hysteria",
        "hysteriaSettings": { "version": 2, "auth": h.auth },
        "security": "tls",
        "tlsSettings": { "serverName": h.sni, "enableSessionResumption": false, "fingerprint": h.fp, "alpn": ["h3"], "pinnedPeerCertSha256": h.pin }
      }
    }],
    "remarks": h.name
  };
}

function parseVlessToJson(urlStr) {
  try {
    const url = new URL(urlStr);
    const params = url.searchParams;

    let remarkName = "⚡ Сервер";
    if (url.hash) remarkName = decodeURIComponent(url.hash.slice(1)).replace(/\+/g, ' ');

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

    if (url.pathname !== "/sub" && url.pathname !== "/sub/") {
      return new Response("Not Found", { status: 404 });
    }

    const userinfoPromise = fetchUserInfo();
    const finalServers = [];

    VLESS_LINKS.forEach((link) => {
      const srv = parseVlessToJson(link);
      if (srv) finalServers.push(srv);
    });

    HYSTERIA_SERVERS.forEach((h) => finalServers.push(buildHysteriaJson(h)));

    if (CUSTOM_JSON_SERVER) {
      finalServers.push(CUSTOM_JSON_SERVER);
    }

    const userinfo = await userinfoPromise;

    return new Response(JSON.stringify(finalServers, null, 2), {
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