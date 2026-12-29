import { handleAdmin } from "./admin.js";
import {
  handleTelegramWebhook,
  tgApi,
  detectDeviceModel,
  normalizeSubDevices
} from "./bot.js";

const DEFAULT_SOURCES = [
  "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ",
  "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
];
const DEFAULT_HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
const DEFAULT_UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
const CACHE_KEY = "sub_cache";
const SETTINGS_KEY = "admin_settings";
const SUBS_KEY = "subscriptions_db";
const WEBHOOK_LOGS_KEY = "tg_webhook_logs";
const DEFAULT_SUB_ID = "default_sub";

const MB_BYTES = 1024 * 1024;
const GB_BYTES = 1024 * 1024 * 1024;
const BASE_TRAFFIC_GB = 10;
const DAILY_TRAFFIC_GB = 2;
const REFRESH_TRAFFIC_MB = 100; // ~0.1 GB за обновление

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // 1. Админ-панель и API
      if (path.startsWith("/admin")) {
        return handleAdmin(request, env, {
          getSettings,
          saveSettings,
          getSubscriptions,
          saveSubscriptions,
          tgApi,
          cacheKey: CACHE_KEY,
          defaultSubId: DEFAULT_SUB_ID
        });
      }

      // 2. Просмотр логов вебхука Telegram
      if (path === "/webhook") {
        return handleWebhookLogView(request, env);
      }

      // 3. Webhook Telegram-бота
      if (path === "/tg/webhook" && request.method === "POST") {
        return handleTelegramWebhook(request, env, url.origin, {
          getSettings,
          getSubscriptions,
          saveSubscriptions,
          appendWebhookLog,
          defaultSubId: DEFAULT_SUB_ID
        });
      }

      const settings = await getSettings(env);

      // 4. Глобальный рубильник
      if (!settings.global_enabled) {
        return createMessageResponse("Подписка отключена");
      }

      // 5. Проверка клиента (Happ / Incy)
      const ua = request.headers.get("user-agent") || "";
      if (!/happ|incy/i.test(ua)) {
        return createMessageResponse("Подписка отключена");
      }

      // 6. Поиск подписки по токену или корню "/"
      let subToken = url.searchParams.get("sub");
      if (!subToken) {
        subToken = (path === "/" || path === "") ? DEFAULT_SUB_ID : path.replace(/^\/+/, "");
      }

      const subs = await getSubscriptions(env);
      if (!subToken || !subs[subToken]) {
        return createMessageResponse("Подписка не найдена");
      }

      const sub = subs[subToken];
      if (!sub.enabled) {
        return createMessageResponse("Подписка отключена");
      }
      if (sub.expire_at && Date.now() > Number(sub.expire_at)) {
        return createMessageResponse("Подписка истекла");
      }

      // 7. Идентификация устройства и проверка лимита
      let hwid =
        url.searchParams.get("hwid") ||
        request.headers.get("hwid") ||
        request.headers.get("x-hwid");
      if (!hwid) {
        const ip = request.headers.get("cf-connecting-ip") || "unknown-ip";
        hwid = ip + "_" + simpleHash(ua);
      }

      const devices = normalizeSubDevices(sub);
      const maxDevices = Number(sub.max_devices) > 0 ? Number(sub.max_devices) : 5;
      const existingDevice = devices.find(d => d.hwid === hwid);

      if (existingDevice) {
        if (existingDevice.enabled === false) {
          return createMessageResponse("Устройство отключено");
        }
        existingDevice.last_seen = Date.now();
        existingDevice.ua = ua.slice(0, 80);
      } else {
        const activeCount = devices.filter(d => d.enabled !== false).length;
        if (activeCount >= maxDevices) {
          return createMessageResponse("Лимит устройств");
        }
        devices.push({
          hwid,
          label: detectDeviceModel(ua),
          enabled: true,
          ua: ua.slice(0, 80),
          last_seen: Date.now()
        });
      }

      // 8. Начисление персонального трафика (раз в день +2 ГБ, при каждом обновлении +100 МБ)
      // 8. Начисление персонального трафика (убрано — безлимитный режим)
      await saveSubscriptions(env, subs);

      // 9. Получение кэшированных конфигов или обновление
      let data = await env.DB.get(CACHE_KEY, "json");
      if (!data) {
        data = await refresh(env, settings.sources);
      }

      return handleSub(data.main, data.backup, sub);
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  },

  async scheduled(event, env, ctx) {
    const settings = await getSettings(env);
    ctx.waitUntil(refresh(env, settings.sources));
  }
};

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function applyAccountTraffic(sub, { isRefresh = false } = {}) {
  if (!sub || typeof sub !== "object") return sub;
  const today = getTodayKey();

  if (typeof sub.traffic_total_bytes !== "number" || sub.traffic_total_bytes <= 0) {
    sub.traffic_total_bytes = BASE_TRAFFIC_GB * GB_BYTES;
  }
  if (typeof sub.traffic_used_bytes !== "number" || sub.traffic_used_bytes < 0) {
    sub.traffic_used_bytes = 0;
  }

  if (sub.last_traffic_day !== today) {
    sub.traffic_total_bytes += DAILY_TRAFFIC_GB * GB_BYTES;
    sub.last_traffic_day = today;
  }

  if (isRefresh) {
    sub.traffic_total_bytes += REFRESH_TRAFFIC_MB * MB_BYTES;
  }

  return sub;
}

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

async function getSettings(env) {
  try {
    let s = await env.DB.get(SETTINGS_KEY, "json");
    if (!s) {
      s = {
        global_enabled: true,
        sources: DEFAULT_SOURCES,
        admin_password: "admin123",
        tg_bot_token: "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA"
      };
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    } else if (!s.tg_bot_token) {
      s.tg_bot_token = "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA";
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    }
    return s;
  } catch {
    return {
      global_enabled: true,
      sources: DEFAULT_SOURCES,
      admin_password: "admin123",
      tg_bot_token: "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA"
    };
  }
}

async function saveSettings(env, settings) {
  await env.DB.put(SETTINGS_KEY, JSON.stringify(settings));
}

async function getSubscriptions(env) {
  try {
    let subs = await env.DB.get(SUBS_KEY, "json");
    if (!subs) subs = {};
    if (!subs[DEFAULT_SUB_ID]) {
      subs[DEFAULT_SUB_ID] = {
        id: DEFAULT_SUB_ID,
        name: "Подписка (/)",
        enabled: true,
        max_devices: 5,
        devices: [],
        traffic_used_bytes: 0,
        traffic_total_bytes: BASE_TRAFFIC_GB * GB_BYTES,
        last_traffic_day: getTodayKey(),
        created_at: Date.now()
      };
      await env.DB.put(SUBS_KEY, JSON.stringify(subs));
    }
    return subs;
  } catch {
    return {};
  }
}

async function saveSubscriptions(env, subs) {
  await env.DB.put(SUBS_KEY, JSON.stringify(subs));
}

async function appendWebhookLog(env, entry) {
  try {
    let logs = await env.DB.get(WEBHOOK_LOGS_KEY, "json");
    if (!Array.isArray(logs)) logs = [];
    logs.unshift({
      ts: new Date().toISOString(),
      ...entry
    });
    await env.DB.put(WEBHOOK_LOGS_KEY, JSON.stringify(logs.slice(0, 50)));
  } catch (_) {}
}

async function handleWebhookLogView(request, env) {
  const esc = (str) => String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const url = new URL(request.url);
  if (url.searchParams.get("clear") === "1") {
    await env.DB.delete(WEBHOOK_LOGS_KEY);
    return new Response(JSON.stringify({ cleared: true }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const settings = await getSettings(env);
  const token = (settings.tg_bot_token || "").trim();
  const webhookInfo = token ? await tgApi(token, "getWebhookInfo", {}) : null;

  let logs = [];
  try {
    const raw = await env.DB.get(WEBHOOK_LOGS_KEY, "json");
    if (Array.isArray(raw)) logs = raw;
  } catch (_) {}

  if (url.searchParams.get("format") === "json") {
    return new Response(JSON.stringify({
      has_token: Boolean(token),
      webhook_info: webhookInfo?.result || webhookInfo || null,
      logs
    }, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const rows = logs.length
    ? logs.map(item => {
        const statusColor = item.ok === false ? "#f87171" : "#34d399";
        return `<tr>
          <td style="padding:8px;border-bottom:1px solid #1e293b;white-space:nowrap;color:#94a3b8">${esc(item.ts || "")}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:${statusColor};font-weight:600">${item.ok === false ? "ERR" : "OK"}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:#e2e8f0">${esc(item.event || "")}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:#cbd5e1;font-family:monospace;font-size:12px;word-break:break-all">${esc(item.detail || "")}</td>
        </tr>`;
      }).join("")
    : `<tr><td colspan="4" style="padding:16px;text-align:center;color:#64748b">Записей пока нет</td></tr>`;

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Webhook Log</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#020617;color:#e2e8f0;margin:0;padding:24px}
    .card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px}
    pre{margin:0;white-space:pre-wrap;word-break:break-all;font-size:12px;color:#93c5fd}
    table{width:100%;border-collapse:collapse;font-size:13px}
    button{background:#334155;color:#fff;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;margin-right:8px}
    button:hover{background:#475569}
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <h2 style="margin:0;font-size:18px">Telegram Webhook Log (/webhook)</h2>
      <div>
        <button onclick="location.reload()">Обновить</button>
        <button onclick="fetch('/webhook?clear=1').then(()=>location.reload())">Очистить</button>
      </div>
    </div>
    <div>Token configured: <b>${token ? "YES" : "NO"}</b></div>
    <pre style="margin-top:8px">${esc(JSON.stringify(webhookInfo?.result || webhookInfo || {}, null, 2))}</pre>
  </div>
  <div class="card">
    <table>
      <thead>
        <tr style="color:#94a3b8;text-align:left">
          <th style="padding:8px;border-bottom:1px solid #334155">Время</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Статус</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Событие</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Детали</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

function createMessageResponse(msg) {
  const uri = `vless://00000000-0000-0000-0000-000000000000@127.0.0.1:443?type=tcp&security=none#${encodeURIComponent(msg)}`;
  return new Response(toBase64Utf8(uri + "\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "base64:" + toBase64Utf8("WLVPN 🎄❄️"),
      "Subscription-Userinfo": "upload=0; download=0; total=0; expire=0"
    }
  });
}

async function fetchSrc(url) {
  const u = new URL(url);
  u.searchParams.set("hwid", DEFAULT_HWID);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);

  try {
    let r = await fetch(u.toString(), {
      headers: {
        "User-Agent": DEFAULT_UA,
        "Accept": "*/*",
        "hwid": DEFAULT_HWID,
        "x-hwid": DEFAULT_HWID,
        "x-app-version": "3.9.9"
      },
      redirect: "manual",
      signal: ctrl.signal
    });

    if (r.status >= 300 && r.status < 400) {
      const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
      r = await fetch(u.toString(), {
        headers: {
          "User-Agent": DEFAULT_UA,
          "Accept": "*/*",
          "hwid": DEFAULT_HWID,
          "x-hwid": DEFAULT_HWID,
          "x-app-version": "3.9.9",
          ...(cookie ? { Cookie: cookie } : {})
        },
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

async function refresh(env, sources) {
  const srcList = (sources && sources.length > 0) ? sources : DEFAULT_SOURCES;
  const results = await Promise.all(srcList.map(fetchSrc));
  const main = results[0] || { text: "", userinfo: null };
  const backup = results[1] || { text: "", userinfo: null };
  const data = { main, backup };
  if (main.text || backup.text) await env.DB.put(CACHE_KEY, JSON.stringify(data));
  return data;
}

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
  if (t.startsWith("[")) { try { const v = JSON.parse(t); if (Array.isArray(v)) return { type: "json", value: v }; } catch (_) {} }
  if (t.startsWith("{")) { try { const v = JSON.parse(t); if (v && typeof v === "object") return { type: "json", value: [v] }; } catch (_) {} }

  const c = t.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(c) && c.length > 16) {
    try {
      const d = fromBase64Utf8(c).trim();
      if (d.startsWith("[") || d.startsWith("{")) {
        try { const v = JSON.parse(d); return { type: "json", value: Array.isArray(v) ? v : [v], wasB64: true }; } catch (_) {}
      }
      if (/:\/\//.test(d)) return { type: "uris", value: d.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: true };
    } catch (_) {}
  }
  if (/:\/\//.test(t)) return { type: "uris", value: t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: false };
  return { type: "unknown", value: t };
}

function handleSub(mainRes, backupRes, sub = null) {
  function getCleanName(item) {
    let s = typeof item === "string"
      ? (item.includes("#") ? decodeURIComponent(item.split("#").pop()) : "")
      : (item?.remarks || item?.tag || "");
    if (!s) return "";
    s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}]/gu, " ");
    s = s.replace(/[^\p{L}\p{N}\s]+/gu, " ");
    s = s.toLowerCase().replace(/\s+/g, " ").trim();
    const ignore = new Set(["lte", "антиглушилка", "youtube", "без", "рекламы", "для", "востока", "рф", "авто", "самый", "быстрый", "рекомендуем", "выбрать", "именно", "его", "vless", "tcp", "reality", "ws", "tls", "json", "xhttp", "сервер", "источник", "резервный", "основной", "подписка", "хопноде", "hopnode"]);
    return s.split(" ").filter(w => w.length > 1 && !ignore.has(w) && !/^\d+$/.test(w)).join(" ");
  }

  function getIdentity(item) {
    if (typeof item === "string") {
      const hash = item.indexOf("#");
      return hash !== -1 ? item.slice(0, hash) : item;
    }
    if (item?.outbounds) {
      const ob = item.outbounds.find(o => ["vless", "vmess", "trojan"].includes(o.protocol));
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
    if (item && typeof item === "object") {
      return Object.fromEntries(
        Object.entries(item)
          .filter(([k]) => k.toLowerCase() !== "serverdescription")
          .map(([k, v]) => [k, stripDescription(v)])
      );
    }
    return item;
  }

  const mainFmt = detectFormat(mainRes?.text || "");
  const backupFmt = detectFormat(backupRes?.text || "");
  let output;
  let contentType;
  const isAuto = (item) =>
    (typeof item === "string" ? decodeURIComponent(item.split("#").pop() || "") : (item.remarks || ""))
      .toLowerCase()
      .includes("auto");

  if (mainFmt.type === "uris") {
    const mainList = stripDescription(mainFmt.value);
    const backupList = backupFmt.type === "uris"
      ? backupFmt.value
      : (backupFmt.type === "json" ? backupFmt.value.map(xrayToVlessUri).filter(Boolean) : []);
    const merged = mergeLists(mainList, stripDescription(backupList).filter(l => !isAuto(l)));
    output = mainFmt.wasB64 ? toBase64Utf8(merged.join("\n") + "\n") : merged.join("\n") + "\n";
    contentType = "text/plain; charset=utf-8";
  } else if (mainFmt.type === "json") {
    output = JSON.stringify(mainFmt.value, null, 2);
    contentType = "application/json; charset=utf-8";
  } else {
    output = toBase64Utf8("");
    contentType = "text/plain; charset=utf-8";
  }

  // Персональный Subscription-Userinfo вместо общего 400 ГБ от источника
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  const usedBytes = Math.max(0, Math.floor(Number(sub?.traffic_used_bytes || 0)));
  const totalBytes = Math.max(
    BASE_TRAFFIC_GB * GB_BYTES,
  // Безлимитный Subscription-Userinfo (total=0 понимают Happ / Incy)
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  const userinfo = [
    `upload=0`,
    `download=0`,
    `total=0`,
    ...(expireSec > 0 ? [`expire=${expireSec}`] : [])
  ].join("; ");

  return new Response(output, {
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "base64:" + toBase64Utf8("wlvpn 🎄❄️"),
      "Subscription-Userinfo": userinfo
    }
  });
}