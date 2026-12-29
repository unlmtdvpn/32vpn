const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
const UA   = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
const SOURCES = [
  "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ",
  "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
];
const HEADERS = {
  "User-Agent": UA,
  "Accept": "*/*",
  "hwid": HWID,
  "x-hwid": HWID,
  "x-app-version": "3.9.9"
};
const CACHE_KEY = "sub_cache";

export default {
  async fetch(request, env) {
    try {
      let data = await env.DB.get(CACHE_KEY, "json");
      if (!data) data = await refresh(env);
      return handle(data.main, data.backup);
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 500 });
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refresh(env));
  }
};

// ====== Системные функции ======

async function fetchSrc(url) {
  const u = new URL(url);
  u.searchParams.set("hwid", HWID);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);

  try {
    let r = await fetch(u.toString(), {
      headers: HEADERS,
      redirect: "manual",
      signal: ctrl.signal
    });

    // Обработка редиректов
    if (r.status >= 300 && r.status < 400) {
      const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
      r = await fetch(u.toString(), {
        headers: { ...HEADERS, ...(cookie ? { Cookie: cookie } : {}) },
        redirect: "manual",
        signal: ctrl.signal
      });
    }

    if (!r.ok) return { text: "", userinfo: null };
    return {
      text: await r.text(),
      userinfo: r.headers.get("subscription-userinfo") || null
    };
  } catch (_) {
    return { text: "", userinfo: null };
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(env) {
  const [main, backup] = await Promise.all(SOURCES.map(fetchSrc));
  const data = { main, backup };
  if (main.text || backup.text) await env.DB.put(CACHE_KEY, JSON.stringify(data));
  return data;
}

// ====== Утилиты ======

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  const chunk = 0x2000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64Utf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function detectFormat(text) {
  if (!text) return { type: "empty" };
  const t = text.trim();

  if (t.startsWith("[")) {
    try { const v = JSON.parse(t); if (Array.isArray(v)) return { type: "json", value: v }; } catch (_) {}
  }
  if (t.startsWith("{")) {
    try { const v = JSON.parse(t); if (v && typeof v === "object") return { type: "json", value: [v] }; } catch (_) {}
  }

  const c = t.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(c) && c.length > 16) {
    try {
      const d = fromBase64Utf8(c).trim();
      if (d.startsWith("[") || d.startsWith("{")) {
        try {
          const v = JSON.parse(d);
          return { type: "json", value: Array.isArray(v) ? v : [v], wasB64: true };
        } catch (_) {}
      }
      if (/:\/\//.test(d)) {
        return {
          type: "uris",
          value: d.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
          wasB64: true
        };
      }
    } catch (_) {}
  }

  if (/:\/\//.test(t)) {
    return {
      type: "uris",
      value: t.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
      wasB64: false
    };
  }

  return { type: "unknown", value: t };
}

// ====== Основной обработчик (handle) ======
function handle(mainRes, backupRes) {
  function getCleanName(item) {
    let s = typeof item === 'string' ? (item.includes('#') ? decodeURIComponent(item.split('#').pop()) : "") : (item?.remarks || item?.tag || "");
    if (!s) return "";
    s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}]/gu, ' ');
    s = s.replace(/[^\p{L}\p{N}\s]+/gu, ' ');
    s = s.toLowerCase().replace(/\s+/g, ' ').trim();
    const ignore = new Set(['lte', 'антиглушилка', 'youtube', 'без', 'рекламы', 'для', 'востока', 'рф', 'авто', 'самый', 'быстрый', 'рекомендуем', 'выбрать', 'именно', 'его', 'vless', 'tcp', 'reality', 'ws', 'tls', 'json', 'xhttp', 'сервер', 'источник', 'резервный', 'основной', 'подписка', 'хопноде', 'hopnode']);
    return s.split(' ').filter(w => w.length > 1 && !ignore.has(w) && !/^\d+$/.test(w)).join(' ');
  }

  function getIdentity(item) {
    if (typeof item === 'string') {
      const hash = item.indexOf('#');
      return hash !== -1 ? item.slice(0, hash) : item;
    }
    if (item?.outbounds) {
      const ob = item.outbounds.find(o => ['vless', 'vmess', 'trojan'].includes(o.protocol));
      if (ob?.settings?.vnext?.[0]) return ob.settings.vnext[0].address + ":" + ob.settings.vnext[0].port;
    }
    return JSON.stringify(item);
  }

  function xrayToVlessUri(cfg) {
    const ob = cfg?.outbounds?.find(o => o.protocol === "vless" && o.settings?.vnext?.[0]?.users?.[0]);
    if (!ob) return null;
    const v = ob.settings.vnext[0];
    const user = v.users[0];
    const ss = ob.streamSettings || {};
    const rs = ss.realitySettings || {};
    const p = new URLSearchParams({ type: ss.network || "tcp", security: ss.security || "none" });
    if (user.flow) p.set("flow", user.flow);
    if (rs.serverName) p.set("sni", rs.serverName);
    return `vless://${user.id}@${v.address}:${v.port}?${p.toString()}#${encodeURIComponent(cfg.remarks || "")}`;
  }

  function vlessUriToXray(uri) {
    try {
      const parts = uri.replace("vless://", "").split("#");
      const [userHost, query] = parts[0].split("?");
      const [uuid, addrPort] = userHost.split("@");
      const [address, port] = addrPort.split(":");
      return { remarks: decodeURIComponent(parts[1] || ""), outbounds: [{ protocol: "vless", settings: { vnext: [{ address, port: parseInt(port), users: [{ id: uuid }] }] } }] };
    } catch (_) { return null; }
  }

  function mergeLists(mainList, backupList) {
    const finalList = [...mainList];
    const backupsByName = new Map();
    backupList.forEach(b => {
      const name = getCleanName(b);
      if (name) {
        if (!backupsByName.has(name)) backupsByName.set(name, []);
        backupsByName.get(name).push(b);
      }
    });
    
    finalList.forEach(m => {
      const mName = getCleanName(m);
      if (mName && backupsByName.has(mName)) {
        backupsByName.get(mName).forEach(b => {
          if (!finalList.some(f => getIdentity(f) === getIdentity(b))) finalList.push(b);
        });
        backupsByName.delete(mName);
      }
    });
    return finalList;
  }

  function stripDescription(item) {
    if (typeof item === "string") return item.replace(/[?&]serverDescription=[^&#]*/gi, "");
    if (Array.isArray(item)) return item.map(stripDescription);
    if (item && typeof item === "object") return Object.fromEntries(Object.entries(item).filter(([k]) => k.toLowerCase() !== "serverdescription").map(([k, v]) => [k, stripDescription(v)]));
    return item;
  }

  const mainFmt = detectFormat(mainRes.text), backupFmt = detectFormat(backupRes.text);
  let output, contentType;
  const isAuto = (item) => (typeof item === 'string' ? decodeURIComponent(item.split('#').pop() || "") : (item.remarks || "")).toLowerCase().includes('auto');

  if (mainFmt.type === "uris") {
    const mainList = stripDescription(mainFmt.value);
    const backupList = backupFmt.type === "uris" ? backupFmt.value : (backupFmt.type === "json" ? backupFmt.value.map(xrayToVlessUri).filter(Boolean) : []);
    const merged = mergeLists(mainList, stripDescription(backupList).filter(l => !isAuto(l)));
    output = mainFmt.wasB64 ? toBase64Utf8(merged.join("\n") + "\n") : merged.join("\n") + "\n";
    contentType = "text/plain; charset=utf-8";
  } else {
    output = JSON.stringify(mainFmt.value, null, 2);
    contentType = "application/json; charset=utf-8";
  }

  return new Response(output, { 
    headers: { 
      "Content-Type": contentType, 
      "Access-Control-Allow-Origin": "*",
      "Subscription-Userinfo": (mainRes.userinfo || backupRes.userinfo || "").replace(/expire=\d+/i, "")
    } 
  });
}
