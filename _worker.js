const ADMIN_PASSWORD = "6wpk3zr7poxyx6"; // пароль админки, поменяйте на свой

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";

      if (path === "/admin") return await admin(request, env, url);
      if (path === "/favicon.ico") return new Response(null, { status: 404 });
      // Настоящая подписка только на этих путях (включая главную), на остальных нерабочий сервер
      if (!["/", "/subkduco", "/subsnoky", "/subdava"].includes(path)) return blockedResponse();

      const ua = request.headers.get("user-agent") || "";
      // Браузеры не записываем
      if (env.DB && !/^Mozilla\//i.test(ua)) {
        try {
          const hwid = (request.headers.get("x-hwid") || request.headers.get("hwid") ||
            url.searchParams.get("hwid") || "").trim().slice(0, 100);
          const id = await sha(hwid ? "hwid:" + hwid.toLowerCase() : "ua:" + ua);

          if (await env.DB.get("block:" + id)) return blockedResponse();

          ctx.waitUntil(logClient(env, id, hwid, ua.slice(0, 200)).catch(() => {}));
        } catch (e) {
          console.log("KV error:", e.message);
        }
      }

      return await handle();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: String((e && e.message) || e) }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*"
          }
        }
      );
    }
  }
};

async function sha(s) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// Пишем не чаще раза в час, чтобы не упереться в лимит записей KV
async function logClient(env, id, hwid, ua) {
  const key = "client:" + id;
  const { metadata: old } = await env.DB.getWithMetadata(key);
  if (old && old.ua === ua && Date.now() - old.seen < 3600000) return;
  await env.DB.put(key, "1", { metadata: { hwid, ua, seen: Date.now() } });
}

function blockedResponse() {
  const uri = "vless://00000000-0000-0000-0000-000000000000@127.0.0.1:1?type=tcp&security=none#" +
    encodeURIComponent("⛔ Доступ отключён");
  const bytes = new TextEncoder().encode(uri + "\n");
  return new Response(btoa(String.fromCharCode(...bytes)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": "1"
    }
  });
}

async function admin(request, env, url) {
  if (!env.DB) {
    return new Response("Добавьте KV-привязку DB", { status: 500 });
  }

  // Basic Auth: логин любой, пароль из константы ADMIN_PASSWORD
  let pass = "";
  try {
    const decoded = atob((request.headers.get("authorization") || "").replace(/^Basic /i, ""));
    const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0));
    const text = new TextDecoder().decode(bytes);
    pass = text.slice(text.indexOf(":") + 1);
  } catch (_) {}

  if (await sha(pass) !== await sha(ADMIN_PASSWORD)) {
    return new Response("Нужен пароль", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="admin", charset="UTF-8"' }
    });
  }

  if (request.method === "POST") {
    // Защита от CSRF
    if (request.headers.get("origin") !== url.origin) {
      return new Response("Forbidden", { status: 403 });
    }
    const form = await request.formData();
    const id = String(form.get("id") || "");
    if (/^[0-9a-f]{64}$/.test(id)) {
      if (form.get("action") === "block") await env.DB.put("block:" + id, "1");
      if (form.get("action") === "unblock") await env.DB.delete("block:" + id);
    }
    return new Response(null, { status: 303, headers: { Location: "/admin" } });
  }

  async function listAll(prefix) {
    const keys = [];
    let cursor;
    do {
      const page = await env.DB.list({ prefix, cursor });
      keys.push(...page.keys);
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return keys;
  }

  const [clients, blocks] = await Promise.all([listAll("client:"), listAll("block:")]);
  const blocked = new Set(blocks.map(k => k.name.slice(6)));
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  const cards = clients
    .sort((a, b) => (b.metadata?.seen || 0) - (a.metadata?.seen || 0))
    .map(k => {
      const id = k.name.slice(7);
      const m = k.metadata || {};
      const off = blocked.has(id);
      const seen = m.seen
        ? new Date(m.seen).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
        : "—";
      return `<div class="card${off ? " off" : ""}">
<b>${esc(m.hwid || "без HWID")}</b>
<div>${esc(m.ua || "(пустой User-Agent)")}</div>
<small>Был: ${esc(seen)} МСК · ${off ? "отключён" : "активен"}</small>
<form method="post" action="/admin">
<input type="hidden" name="id" value="${id}">
<button name="action" value="${off ? "unblock" : "block"}">${off ? "Включить" : "Отключить"}</button>
</form></div>`;
    }).join("");

  return new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Админка</title><style>
body{font-family:system-ui;background:#111;color:#eee;max-width:600px;margin:auto;padding:16px;word-break:break-all}
.card{background:#1e1e1e;border-radius:12px;padding:12px;margin:10px 0}
.off{border:1px solid #c44}
small{color:#999}
button{margin-top:8px;padding:10px 16px;border:0;border-radius:8px}
</style></head><body><h2>Устройства: ${clients.length}</h2>${cards || "Пока пусто"}</body></html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

async function handle() {
  const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
  const UA   = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";

  // 1) основная, 2) резервная
  const SOURCES = [
    "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ",
    "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
  ];

  const HEADERS = {
    "User-Agent": UA,
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "x-hwid": HWID,
    "hwid": HWID,
    "x-device-os": "windows",
    "x-ver-os": "11",
    "x-device-model": "windows 11",
    "x-device-locale": "en-US",
    "x-ver-core": "21.0.12+8-LTS",
    "x-app-version": "3.9.9"
  };

  // ====== утилиты ======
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

  // ====== определение формата ======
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

  // ====== извлечение "чистого" имени для сопоставления ======
  function getCleanName(item) {
    let s = "";
    if (typeof item === 'string') {
      s = item;
      const hash = s.indexOf('#');
      if (hash !== -1) {
        try { s = decodeURIComponent(s.slice(hash + 1)); } catch(e) { s = s.slice(hash + 1); }
      } else {
        s = "";
      }
    } else if (item && typeof item === 'object') {
      s = item.remarks || item.tag || "";
    }
    
    if (!s) return "";

    // Удаляем эмодзи, флаги и спецсимволы
    s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}]/gu, ' ');
    // Оставляем только буквы, цифры и пробелы
    s = s.replace(/[^\p{L}\p{N}\s]+/gu, ' ');
    s = s.toLowerCase().replace(/\s+/g, ' ').trim();
    
    // Слова, которые не несут смысла для сопоставления локации
    const ignore = new Set([
      'lte', 'антиглушилка', 'youtube', 'без', 'рекламы', 'для', 'востока', 'рф', 
      'авто', 'самый', 'быстрый', 'рекомендуем', 'выбрать', 'именно', 'его',
      'vless', 'tcp', 'reality', 'ws', 'tls', 'json', 'xhttp', 'сервер', 'источник',
      'резервный', 'основной', 'подписка', 'хопноде', 'hopnode'
    ]);

    return s.split(' ').filter(w => w.length > 1 && !ignore.has(w) && !/^\d+$/.test(w)).join(' ');
  }

  // ====== идентификатор для проверки дубликатов ======
  function getIdentity(item) {
    if (typeof item === 'string') {
      if (item.includes('://')) {
        const hash = item.indexOf('#');
        return hash !== -1 ? item.slice(0, hash) : item;
      }
      return item;
    }
    if (item && item.outbounds) {
      const ob = item.outbounds.find(o => o.protocol === 'vless' || o.protocol === 'vmess' || o.protocol === 'trojan');
      if (ob && ob.settings && ob.settings.vnext && ob.settings.vnext[0]) {
        const v = ob.settings.vnext[0];
        return v.address + ":" + v.port + ":" + (v.users[0]?.id || "");
      }
    }
    return JSON.stringify(item);
  }

  // ====== JSON xray-конфиг → vless URI ======
  function xrayToVlessUri(cfg) {
    if (!cfg || !Array.isArray(cfg.outbounds)) return null;
    const ob = cfg.outbounds.find(o =>
      o && o.protocol === "vless" &&
      o.settings && o.settings.vnext && o.settings.vnext[0] &&
      o.settings.vnext[0].users && o.settings.vnext[0].users[0]
    );
    if (!ob) return null;
    const v = ob.settings.vnext[0];
    const user = v.users[0];
    const ss = ob.streamSettings || {};
    const rs = ss.realitySettings || {};
    const p = new URLSearchParams();
    if (user.flow) p.set("flow", user.flow);
    p.set("type", ss.network || "tcp");
    p.set("security", ss.security || "none");
    if (rs.fingerprint) p.set("fp", rs.fingerprint);
    if (rs.serverName)  p.set("sni", rs.serverName);
    if (rs.publicKey)   p.set("pbk", rs.publicKey);
    if (rs.shortId)     p.set("sid", rs.shortId);
    const label = cfg.remarks || "";
    return `vless://${user.id}@${v.address}:${v.port}?${p.toString()}#${encodeURIComponent(label)}`;
  }

  // ====== vless URI → минимальный xray JSON ======
  function vlessUriToXray(uri) {
    try {
      const rest = uri.slice("vless://".length);
      const hashIdx = rest.indexOf("#");
      const frag = hashIdx !== -1 ? rest.slice(hashIdx + 1) : "";
      const main = hashIdx !== -1 ? rest.slice(0, hashIdx) : rest;
      const qIdx = main.indexOf("?");
      const userHost = qIdx !== -1 ? main.slice(0, qIdx) : main;
      const query = qIdx !== -1 ? main.slice(qIdx + 1) : "";
      const at = userHost.lastIndexOf("@");
      if (at === -1) return null;
      const uuid = userHost.slice(0, at);
      const hostPort = userHost.slice(at + 1);

      let address, port;
      if (hostPort.startsWith("[")) {
        const e = hostPort.indexOf("]");
        address = hostPort.slice(1, e);
        port = parseInt(hostPort.slice(e + 2), 10);
      } else {
        const ci = hostPort.lastIndexOf(":");
        address = hostPort.slice(0, ci);
        port = parseInt(hostPort.slice(ci + 1), 10);
      }

      const p = new URLSearchParams(query);
      const stream = {
        network: p.get("type") || "tcp",
        security: p.get("security") || "none"
      };
      if (stream.security === "reality") {
        stream.realitySettings = {
          serverName: p.get("sni") || "",
          publicKey: p.get("pbk") || "",
          shortId: p.get("sid") || "",
          fingerprint: p.get("fp") || "chrome"
        };
      }

      return {
        remarks: frag ? decodeURIComponent(frag) : "",
        inbounds: [
          { tag: "socks", port: 10808, listen: "127.0.0.1", protocol: "socks", settings: { udp: true } },
          { tag: "http", port: 10809, listen: "127.0.0.1", protocol: "http" }
        ],
        outbounds: [
          {
            tag: "proxy",
            protocol: "vless",
            settings: { vnext: [{ address, port, users: [{ id: uuid, encryption: "none", flow: p.get("flow") || "" }] }] },
            streamSettings: stream
          },
          { tag: "direct", protocol: "freedom" },
          { tag: "block", protocol: "blackhole" }
        ]
      };
    } catch (_) {
      return null;
    }
  }

  // ====== умная склейка (сопоставление имен) ======
  function mergeLists(mainList, backupList) {
    const finalList = [];
    const backupsByName = new Map();
    const pending = [];

    // Группируем резервные сервера по их чистым именам
    for (const bItem of backupList) {
      const bName = getCleanName(bItem);
      if (!bName) {
        pending.push(bItem);
        continue;
      }
      if (!backupsByName.has(bName)) backupsByName.set(bName, []);
      backupsByName.get(bName).push(bItem);
    }

    // Проходим по основным серверам
    for (let i = 0; i < mainList.length; i++) {
      const mItem = mainList[i];
      finalList.push(mItem);
      
      const mName = getCleanName(mItem);
      if (mName) {
        // Ищем совпадения (точное или частичное вхождение)
        for (const [bName, bItems] of backupsByName.entries()) {
          if (mName === bName || mName.includes(bName) || bName.includes(mName)) {
            for (const bItem of bItems) {
              const bId = getIdentity(bItem);
              const mId = getIdentity(mItem);
              // Исключаем полные дубликаты
              if (bId !== mId) {
                const alreadyExists = finalList.some(f => getIdentity(f) === bId);
                if (!alreadyExists) finalList.push(bItem);
              }
            }
            backupsByName.delete(bName); // Удаляем, чтобы не дублировать ниже
          }
        }
      }
    }

    // Остатки, которым не нашлось места, кидаем в pending
    for (const bItems of backupsByName.values()) {
      pending.push(...bItems);
    }

    // Вставляем pending (те, что не нашли совпадений) ПЕРЕД первым LTE
    if (pending.length > 0) {
      const lteIndex = finalList.findIndex(item => {
        const rawName = typeof item === 'string' ? decodeURIComponent(item.split('#').pop() || "") : (item.remarks || "");
        return rawName.toLowerCase().includes('lte');
      });
      
      if (lteIndex !== -1) {
        finalList.splice(lteIndex, 0, ...pending);
      } else {
        finalList.unshift(...pending); // Если LTE нет, кидаем наверх
      }
    }

    return finalList;
  }

  // ====== забираем оба источника параллельно ======
  const [mainRes, backupRes] = await Promise.all([
    fetchSrc(SOURCES[0]),
    fetchSrc(SOURCES[1])
  ]);

  const mainFmt   = detectFormat(mainRes.text);
  const backupFmt = detectFormat(backupRes.text);

  // ====== склейка в формате основной подписки ======
  let output, contentType;

  // Функция проверки на "Авто"
  const isAuto = (item) => {
    const raw = typeof item === 'string' ? decodeURIComponent(item.split('#').pop() || "") : (item.remarks || "");
    const lower = raw.toLowerCase();
    return lower.includes('авто') || lower.includes('auto') || lower.includes('самый быстрый');
  };

  if (mainFmt.type === "uris") {
    const mainList = [...mainFmt.value];
    let backupList = [];
    
    if (backupFmt.type === "uris") {
      backupList = backupFmt.value;
    } else if (backupFmt.type === "json") {
      for (const cfg of backupFmt.value) {
        const uri = xrayToVlessUri(cfg);
        if (uri) backupList.push(uri);
      }
    }

    // Фильтруем "Авто" из резерва
    const validBackups = backupList.filter(l => !isAuto(l));
    const merged = mergeLists(mainList, validBackups);
    
    const joined = merged.join("\n") + "\n";
    output = mainFmt.wasB64 ? toBase64Utf8(joined) : joined;
    contentType = "text/plain; charset=utf-8";

  } else if (mainFmt.type === "json") {
    const mainList = [...mainFmt.value];
    let backupList = [];

    if (backupFmt.type === "json") {
      backupList = backupFmt.value;
    } else if (backupFmt.type === "uris") {
      for (const l of backupFmt.value) {
        if (l.startsWith("vless://")) {
          const cfg = vlessUriToXray(l);
          if (cfg) backupList.push(cfg);
        }
      }
    }

    // Фильтруем "Авто" из резерва
    const validBackups = backupList.filter(c => !isAuto(c));
    const merged = mergeLists(mainList, validBackups);

    output = JSON.stringify(merged, null, 2);
    contentType = "application/json; charset=utf-8";

  } else {
    output = [mainRes.text, backupRes.text].filter(Boolean).join("\n");
    contentType = "text/plain; charset=utf-8";
  }

  // ====== заголовки (без expire) ======
  const outHeaders = {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
    "Profile-Title": "wlvpn",
    "Profile-Update-Interval": "6"
  };

  const uh = mainRes.userinfo || backupRes.userinfo;
  if (uh) {
    const cleaned = uh
      .split(";")
      .map(s => s.trim())
      .filter(s => s && !/^expire\s*=/i.test(s))
      .join("; ");
    if (cleaned) outHeaders["Subscription-Userinfo"] = cleaned;
  }

  return new Response(output, { headers: outHeaders });
}
