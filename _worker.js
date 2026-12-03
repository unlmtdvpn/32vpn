// ==================== ЛОКАЦИИ ====================
export const LOCATIONS = [
  {
    remarks: "🇦🇹 Австрия", prefix: "at", priority: true,
    nodes: [
      {
        protocol: "vless",
        settings: { 
          vnext: [{ 
            address: "185.86.147.77", 
            port: 10091, 
            users: [{ id: "c72b9dcb-019f-4f5f-a5ec-ec449e271ef5", encryption: "none", flow: "xtls-rprx-vision" }] 
          }] 
        },
        streamSettings: {
          network: "tcp", 
          security: "reality",
          realitySettings: { serverName: "185.86.147.77", publicKey: "fpAoJ_4IHyRsIOo7KDxBNA6of11EJlOQ-pmjIWRTJBg", shortId: "abcd", fingerprint: "firefox" }
        }
      }
    ]
  },
  {
    remarks: "🇫🇮 Финляндия", prefix: "fi",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "5249cex.fi22.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "5249cex.fi22.h1clayd.shop", publicKey: "drdyiPYcwltpYvEKjh1MFoM4s2an0mF44ZMYa7j1RCU", shortId: "c17d0b74515aa2f0", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/7d8f175d0ff9" } } }
    ]
  },
  {
    remarks: "🇳🇱 Нидерланды", prefix: "nl",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "b3a336x.nl4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "b3a336x.nl4.h1clayd.click", publicKey: "wrmXxOr9g-Mep88N8qGM-CbpGhMk8Q3sC5k4FfcaRgw", shortId: "812078ae7a98e6c3", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/73a604831147" } } }
    ]
  },
  {
    remarks: "🇷🇺 YouTube без рекламы", prefix: "yt",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "0a5f20x.msk4.h1clayd.shop", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "0a5f20x.msk4.h1clayd.shop", publicKey: "mQ2pTx_8V8PVbAuomSl5b8KpdWUv3l1qVDLZYvc6Vik", shortId: "046cd3192cdecee0", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/991657c4a6c5" } } }
    ]
  },
  {
    remarks: "🇩🇪 Германия", prefix: "de",
    nodes: [
      { protocol: "vless", settings: { vnext: [{ address: "e1efc1x.de21.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "e1efc1x.de21.h1clayd.click", publicKey: "7AXVB8IKiy258VkFOAGmFzN0cUQ69ndM4MRATrNcDSc", shortId: "8335dd4034be5e1b", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/57a72367c7ef" } } }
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
      { protocol: "vless", settings: { vnext: [{ address: "7c5fbcx.es4.h1clayd.click", port: 443, users: [{ id: "4aada363-d023-4477-8639-6cdb77c0cad2", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { serverName: "7c5fbcx.es4.h1clayd.click", publicKey: "Z4Yl_Gg_2Zc_ekgb_FhBBil3v4u6lu8GkwcdMSBZe0w", shortId: "38c2f6bfa90702d5", fingerprint: "firefox" }, xhttpSettings: { mode: "auto", path: "/2c010424dfa0" } } }
    ]
  }
];

const WHITELIST_OUTBOUNDS = [
  { tag: "whitelist-1", protocol: "vless", settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
  { tag: "whitelist-2", protocol: "vless", settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
  { tag: "whitelist-3", protocol: "vless", settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
  { tag: "whitelist-4", protocol: "vless", settings: { vnext: [{ address: "sub-edge-08-1g.xrent.cloud", port: 10488, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] }, network: "xhttp", security: "reality", realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
  { tag: "whitelist-5", protocol: "vless", settings: { vnext: [{ address: "sub-edge-05-1g.whitenw.net", port: 20001, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { finalmask: { tcp: [{ settings: { delay: "0", length: "10-20", packets: "tlshello" }, type: "fragment" }] }, network: "xhttp", security: "reality", realitySettings: { fingerprint: "firefox", publicKey: "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs", serverName: "ads.x5.ru", shortId: "ab465f2860d26fa9", spiderX: "/" }, sockopt: { domainStrategy: "UseIP" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } },
  { tag: "whitelist-6", protocol: "vless", settings: { vnext: [{ address: "46.8.21.89", port: 12443, users: [{ id: "6c2f9546-1508-4d08-aa1d-c8871265899f", encryption: "none", flow: "" }] }] }, streamSettings: { network: "xhttp", security: "reality", realitySettings: { fingerprint: "chrome", publicKey: "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10", serverName: "ligastavok.ru", shortId: "f28145401b4f633a", spiderX: "/" }, xhttpSettings: { host: "", mode: "auto", path: "/" } } }
];

// ==================== КОНВЕРТЕР В VLESS ====================
function toVless(node, remarks) {
  if (node.protocol !== "vless") return null;
  
  const vnext = node.settings.vnext[0];
  const user = vnext.users[0];
  const stream = node.streamSettings;

  const params = new URLSearchParams();
  params.append("encryption", user.encryption || "none");
  params.append("security", stream.security || "none");

  if (user.flow) params.append("flow", user.flow);

  if (stream.security === "reality") {
    const reality = stream.realitySettings;
    params.append("sni", reality.serverName);
    params.append("fp", reality.fingerprint || "chrome");
    params.append("pbk", reality.publicKey);
    if (reality.shortId) params.append("sid", reality.shortId);
  }

  params.append("type", stream.network || "tcp");

  if (stream.network === "xhttp") {
    const xhttp = stream.xhttpSettings;
    if (xhttp.path) params.append("path", xhttp.path);
    if (xhttp.mode) params.append("mode", xhttp.mode);
    if (xhttp.host) params.append("host", xhttp.host);
  } else if (stream.network === "tcp") {
    params.append("headerType", "none");
  }

  const encodedName = encodeURIComponent(remarks);
  return `vless://${user.id}@${vnext.address}:${vnext.port}?${params.toString()}#${encodedName}`;
}

// ==================== ВОРКЕР ====================
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // Основная подписка
    if (path === '/sub' || path === '/') {
      let links = [];

      // Локации (AT, FI, NL, YT, DE, PL, ES)
      LOCATIONS.forEach(loc => {
        loc.nodes.forEach((node, i) => {
          const name = loc.nodes.length > 1 ? `${loc.remarks} ${i + 1}` : loc.remarks;
          const link = toVless(node, name);
          if (link) links.push(link);
        });
      });

      // Белый список
      WHITELIST_OUTBOUNDS.forEach((ob, i) => {
        const link = toVless(ob, `🇷🇺 Белый список #${i + 1}`);
        if (link) links.push(link);
      });

      // Кодируем в Base64 для подписки
      const rawText = links.join("\n");
      // Костыль для правильного UTF-8 в btoa
      const base64 = btoa(unescape(encodeURIComponent(rawText)));

      return new Response(base64, {
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'public, max-age=3600'
        }
      });
    }

    // Отладочный вывод чистых ссылок (если нужно посмотреть глазами)
    if (path === '/raw') {
      let links = [];
      LOCATIONS.forEach(loc => loc.nodes.forEach(n => { const l = toVless(n, loc.remarks); if(l) links.push(l); }));
      WHITELIST_OUTBOUNDS.forEach(ob => { const l = toVless(ob, "🇷🇺 Белый список"); if(l) links.push(l); });
      return new Response(links.join("\n"), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }

    return new Response("Not found. Use /sub", { status: 404 });
  }
};