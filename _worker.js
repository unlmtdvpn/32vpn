// ============================================================
// WLVPN — Static JSON Sub + Userinfo from Source
// ============================================================

// ВСТАВЛЯЙ ССЫЛКИ СЮДА:
const VLESS_LINKS = [
  "vless://4aada363-d023-4477-8639-6cdb77c0cad2@6b83b0x.fi8.h1clayd.click:443?encryption=none&pbk=X91DOditRACMv59RWubXujk3CgDjaoZ-XXIPWcBcA0w&sid=a343ae230b063834&security=reality&sni=6b83b0x.fi8.h1clayd.click&fp=firefox&type=xhttp&path=%2F6800998ad1f5&mode=auto#%F0%9F%87%AB%F0%9F%87%AE%20%D0%A4%D0%B8%D0%BD%D0%BB%D1%8F%D0%BD%D0%B4%D0%B8%D1%8F",

"vless://b8a0974b-7d22-1b60-99c8-6d7b277ef2e2@191.217.243.101:8443?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=www.farlinehub.com&pbk=QfEH-lQ71mDj47vu3axYma_GfoJjogiZ3EWzZu2U0V8&sid=d994c2f49fdd1168#%F0%9F%87%B0%F0%9F%87%BF+%D0%9A%D0%B0%D0%B7%D0%B0%D1%85%D1%81%D1%82%D0%B0%D0%BD",

"vless://b8a0974b-7d22-1b5a-99c8-6d7b277ef2e2@191.217.243.101:8443?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=www.farlinehub.com&pbk=QfEH-lQ71mDj47vu3axYma_GfoJjogiZ3EWzZu2U0V8&sid=d994c2f49fdd1168#%F0%9F%87%B8%F0%9F%87%AC+%D0%A1%D0%B8%D0%BD%D0%B3%D0%B0%D0%BF%D1%83%D1%80",
  "vless://b8a0974b-7d22-4636-99c8-6d7b277ef2e2@217.60.82.35:2083?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=assets.grachtenhub.com&pbk=vLtYoU12dFEcX2XeufESX-a4dRIPDD8I9HKkd4FtC0s&sid=c83312388adc77b5#%F0%9F%87%B3%F0%9F%87%B1+%D0%9D%D0%B8%D0%B4%D0%B5%D1%80%D0%BB%D0%B0%D0%BD%D0%B4%D1%8B",
  "vless://b8a0974b-7d22-1b59-99c8-6d7b277ef2e2@191.217.243.101:8443?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=www.farlinehub.com&pbk=QfEH-lQ71mDj47vu3axYma_GfoJjogiZ3EWzZu2U0V8&sid=d994c2f49fdd1168#%F0%9F%87%BA%F0%9F%87%B8+%D0%A1%D0%A8%D0%90",
  "vless://b8a0974b-7d22-1b5d-99c8-6d7b277ef2e2@191.217.243.101:8443?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=www.farlinehub.com&pbk=QfEH-lQ71mDj47vu3axYma_GfoJjogiZ3EWzZu2U0V8&sid=d994c2f49fdd1168#%F0%9F%87%AC%F0%9F%87%A7+%D0%92%D0%B5%D0%BB%D0%B8%D0%BA%D0%BE%D0%B1%D1%80%D0%B8%D1%82%D0%B0%D0%BD%D0%B8%D1%8F",
  "vless://b8a0974b-7d22-4636-99c8-6d7b277ef2e2@31.56.16.89:2083?flow=xtls-rprx-vision&type=tcp&security=reality&fp=firefox&sni=taunusfiles.com&pbk=rk4ArdGU9zYrwrJntFGoZptT0Rc333S5BRO2fDjremo&sid=92132169ef33d72c#%F0%9F%87%B8%F0%9F%87%AA+%D0%A8%D0%B2%D0%B5%D1%86%D0%B8%D1%8F"
];

// ТВОЙ КАСТОМНЫЙ JSON-СЕРВЕР (балансировщик по пингу)
const CUSTOM_JSON_SERVER = {
  "remarks": "🇪🇺 Белый список",
  "log": { "loglevel": "warning" },
  "inbounds": [
    { "tag": "socks-in", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "auth": "noauth", "udp": true }, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } },
    { "tag": "http-in", "port": 10809, "listen": "127.0.0.1", "protocol": "http", "settings": {}, "sniffing": { "enabled": true, "destOverride": ["http", "tls", "quic"] } }
  ],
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

async function fetchUserInfo() {
  const headersList = [
    { "User-Agent": "INCY/3.9.7/android", "Accept": "*/*", "X-Hwid": HWID },
    { "User-Agent": "Happ/1.6.0", "Accept": "*/*", "X-Hwid": HWID }
  ];

  for (const headers of headersList) {
    const res = await fetchWithTimeout(SOURCE_URL, { headers, cf: { cacheTtl: 0 } });
    if (res && res.ok) {
      const ui = res.headers.get("Subscription-Userinfo");
      if (ui) return ui;
    }
  }
  return "upload=0; download=0; total=0; expire=0";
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

    if (url.pathname !== "/sub" && url.pathname !== "/sub/") {
      return new Response("Not Found", { status: 404 });
    }

    const userinfoPromise = fetchUserInfo();
    const finalServers = [];

    VLESS_LINKS.forEach((link) => {
      const srv = parseVlessToJson(link);
      if (srv) finalServers.push(srv);
    });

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