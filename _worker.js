// #fix 3
const ALLOWED_CLIENTS = ["happ", "incy", "v2raytun"];
const LAST_SEEN_THROTTLE_SEC = 300; // Обновляем lastSeenAt не чаще раза в 5 минут

// Регулярные выражения для отличия обычного браузера от proxy/VPN-клиентов
const BROWSER_UA_RE =
  /(mozilla|chrome|safari|firefox|edg|opera|opr|yabrowser|samsungbrowser|crios|fxios)\//i;
const PROXY_CLIENT_UA_RE =
  /(happ|v2ray|xray|hiddify|sing-box|singbox|clash|mihomo|shadowrocket|nekobox|nekoray|stash|surge|quantumult|loon|outline|amnezia|streisand|karing|v2box|foxsray|hysteria|incy)/i;

function isBrowserRequest(request) {
  const ua = request.headers.get("User-Agent") || "";
  if (!ua) return true;
  if (PROXY_CLIENT_UA_RE.test(ua)) return false;
  const accept = request.headers.get("Accept") || "";
  if (accept.includes("text/html")) return true;
  return BROWSER_UA_RE.test(ua);
}

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatExpiryBrowserInfo(sub, nowSec) {
  const expireSec = Number(sub?.expire || 0);
  if (!sub || sub.enabled === false) {
    return {
      dateText:
        expireSec > 0
          ? new Date(expireSec * 1000).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
          : "Не задан",
      statusText: "Подписка отключена — продлите в боте",
      urgent: true,
    };
  }
  if (!expireSec || expireSec <= 0) {
    return {
      dateText: "Бессрочно",
      statusText: "Активна",
      urgent: false,
    };
  }
  const diffSec = expireSec - nowSec;
  const daysLeft = Math.ceil(diffSec / 86400);
  const dateText = new Date(expireSec * 1000).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  });

  if (diffSec <= 0) {
    return {
      dateText,
      statusText: "Подписка истекла — продлите в боте",
      urgent: true,
    };
  }
  if (daysLeft <= 3) {
    return {
      dateText,
      statusText: `Скоро истекает (осталось ${daysLeft} дн.) — продлите в боте`,
      urgent: true,
    };
  }
  return {
    dateText,
    statusText: `Активна (осталось ${daysLeft} дн.)`,
    urgent: false,
  };
}

function renderSubscriptionBrowserPage({
  sub,
  token,
  botUsername = "wlvpn_bot",
  nowSec = Math.floor(Date.now() / 1000),
}) {
  const expiry = formatExpiryBrowserInfo(sub, nowSec);
  const title = sub?.name || token || "WLVPN";
  const devices = Array.isArray(sub?.devices) ? sub.devices : [];
  const maxDevices = Number(sub?.deviceLimit || 6);
  const botUrl = `https://t.me/${encodeURIComponent(String(botUsername || "wlvpn_bot").replace(/^@+/, ""))}`;

  const devicesHtml = devices.length
    ? `<ul class="list">${devices
        .map((d) => {
          const label = [d.app || d.client, d.os, d.model].filter(Boolean).join(" · ") || "Устройство";
          const seenRaw = d.last || (d.lastSeenAt ? Number(d.lastSeenAt) * 1000 : 0);
          const seenText = seenRaw
            ? new Date(seenRaw).toLocaleString("ru-RU", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Europe/Moscow",
              })
            : "";
          return `<li><span>${escapeHtml(label)}</span><small>${escapeHtml(seenText)}</small></li>`;
        })
        .join("")}</ul>`
    : `<p class="muted">Подключённых устройств пока нет.</p>`;

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WLVPN — Данные подписки</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #07090d;
      --card: #11161f;
      --line: #1f2937;
      --text: #f3f4f6;
      --muted: #9ca3af;
      --ok: #22c55e;
      --warn: #f59e0b;
      --accent: #38bdf8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--bg);
      color: var(--text);
      font: 15px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 20px;
    }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    h1 { margin: 0; font-size: 18px; }
    .badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: ${expiry.urgent ? "rgba(245,158,11,.15)" : "rgba(34,197,94,.15)"};
      color: ${expiry.urgent ? "var(--warn)" : "var(--ok)"};
    }
    .alert {
      margin-top: 14px;
      padding: 12px;
      border-radius: 12px;
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.35);
      color: #fde68a;
      font-size: 13px;
    }
    .rows { margin-top: 14px; border-top: 1px solid var(--line); }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid var(--line);
      font-size: 14px;
    }
    .row span { color: var(--muted); }
    .section-title { margin: 16px 0 8px; font-size: 13px; color: var(--muted); }
    .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
    .list li {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      font-size: 13px;
    }
    .list small { color: var(--muted); }
    .muted { margin: 0; color: var(--muted); font-size: 13px; }
    .btn {
      display: block;
      margin-top: 18px;
      text-align: center;
      text-decoration: none;
      padding: 11px 14px;
      border-radius: 12px;
      background: var(--accent);
      color: #061018;
      font-weight: 700;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="top">
      <h1>WLVPN</h1>
      <span class="badge">${escapeHtml(expiry.urgent ? "Требует внимания" : "Активна")}</span>
    </div>

    ${
      expiry.urgent
        ? `<div class="alert">${escapeHtml(expiry.statusText)}. Откройте бота для продления подписки.</div>`
        : ""
    }

    <div class="rows">
      <div class="row"><span>Профиль</span><strong>${escapeHtml(title)}</strong></div>
      <div class="row"><span>Статус</span><strong>${escapeHtml(expiry.statusText)}</strong></div>
      <div class="row"><span>Действует до</span><strong>${escapeHtml(expiry.dateText)}</strong></div>
      <div class="row"><span>Устройства</span><strong>${escapeHtml(
        maxDevices > 0 ? `${devices.length} / ${maxDevices}` : `${devices.length} (без лимита)`
      )}</strong></div>
    </div>

    <div class="section-title">Устройства</div>
    ${devicesHtml}

    <a class="btn" href="${escapeHtml(botUrl)}" target="_blank" rel="noopener">Продлить / управлять в боте</a>
  </main>
</body>
</html>`;
}

let cachedSiteModule = null;
let cachedAdminModule = null;
let cachedServersModule = null;
let cachedBotModule = null;

function getKvBinding(env, customName) {
  if (!env || typeof env !== "object") return null;

  if (customName && typeof customName === "string") {
    const trimmed = customName.trim();
    if (trimmed && env[trimmed] && typeof env[trimmed].get === "function") {
      return env[trimmed];
    }
  }

  if (env.KV && typeof env.KV.get === "function") {
    return env.KV;
  }

  if (env.SUBS_KV && typeof env.SUBS_KV.get === "function") {
    return env.SUBS_KV;
  }

  for (const key of Object.keys(env)) {
    const candidate = env[key];
    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate.get === "function" &&
      typeof candidate.put === "function" &&
      typeof candidate.list === "function"
    ) {
      return candidate;
    }
  }

  return null;
}

async function loadSiteModule() {
  if (cachedSiteModule !== null) return cachedSiteModule;
  try {
    const mod = await import("./site.js");
    cachedSiteModule = mod && typeof mod.handleSiteRequest === "function" ? mod : false;
  } catch (err) {
    console.error("Failed to load site.js:", err);
    cachedSiteModule = false;
  }
  return cachedSiteModule;
}

async function loadAdminModule() {
  if (cachedAdminModule !== null) return cachedAdminModule;
  try {
    const mod = await import("./admin.js");
    cachedAdminModule = mod && typeof mod.handleAdminRequest === "function" ? mod : false;
  } catch (err) {
    console.error("Failed to load admin.js:", err);
    cachedAdminModule = false;
  }
  return cachedAdminModule;
}

async function loadServersModule() {
  if (cachedServersModule !== null) return cachedServersModule;
  try {
    const mod = await import("./servers.js");
    cachedServersModule = mod || false;
  } catch (err) {
    console.error("Failed to load servers.js:", err);
    cachedServersModule = false;
  }
  return cachedServersModule;
}

async function loadBotModule() {
  if (cachedBotModule !== null) return cachedBotModule;
  try {
    const mod = await import("./bot.js");
    cachedBotModule = mod && typeof mod.handleTelegramWebhook === "function" ? mod : false;
  } catch (err) {
    console.error("Failed to load bot.js:", err);
    cachedBotModule = false;
  }
  return cachedBotModule;
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(String(str ?? ""));
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function formatHeaderMetaValue(value) {
  const raw = String(value ?? "");
  if (/^[\x20-\x7E]*$/.test(raw)) {
    return raw;
  }
  return "base64:" + encodeBase64Utf8(raw);
}

function sanitizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function extractHwid(request, url) {
  const customHeaders = [
    "x-hwid",
    "hwid",
    "x-device-id",
    "x-client-id",
    "x-machine-id",
    "x-verge-hwid",
    "x-singbox-hwid",
  ];
  for (const h of customHeaders) {
    const val = request.headers.get(h);
    if (val && val.trim()) {
      return val.trim().slice(0, 128);
    }
  }

  const qHwid =
    url.searchParams.get("hwid") || url.searchParams.get("device_id") || url.searchParams.get("id");
  if (qHwid && qHwid.trim()) {
    return qHwid.trim().slice(0, 128);
  }

  const customClient = (
    request.headers.get("x-client-name") ||
    request.headers.get("x-app-name") ||
    ""
  ).trim();
  const customOs = (request.headers.get("x-device-os") || "").trim();
  const customModel = (request.headers.get("x-device-model") || "").trim();
  const ua = (request.headers.get("user-agent") || "unknown-client").trim().slice(0, 100);
  const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "noip")
    .split(",")[0]
    .trim()
    .slice(0, 45);

  if (customClient || customOs || customModel) {
    return `hdr:${customClient}:${customOs}:${customModel}:${ip}`.slice(0, 128);
  }

  return `dev:${ip}:${ua}`.slice(0, 128);
}

function parseDeviceMeta(request) {
  const ua = (request.headers.get("user-agent") || "Unknown Client").slice(0, 200);
  const customClient = (
    request.headers.get("x-client-name") ||
    request.headers.get("x-app-name") ||
    ""
  ).trim();
  const customOs = (request.headers.get("x-device-os") || "").trim();
  const customModel = (request.headers.get("x-device-model") || "").trim();

  const client =
    customClient ||
    ALLOWED_CLIENTS.find((c) => ua.toLowerCase().includes(c)) ||
    (ua.toLowerCase().includes("mozilla") ||
    ua.toLowerCase().includes("chrome") ||
    ua.toLowerCase().includes("safari")
      ? "Browser/Client"
      : "VPN Client");
  const os =
    customOs ||
    request.headers.get("sec-ch-ua-platform")?.replaceAll('"', "") ||
    (ua.toLowerCase().includes("android")
      ? "Android"
      : ua.toLowerCase().includes("iphone") ||
        ua.toLowerCase().includes("ipad") ||
        ua.toLowerCase().includes("ios")
      ? "iOS"
      : ua.toLowerCase().includes("windows")
      ? "Windows"
      : ua.toLowerCase().includes("mac")
      ? "macOS"
      : ua.toLowerCase().includes("linux")
      ? "Linux"
      : "");
  const model =
    customModel || request.headers.get("sec-ch-ua-model")?.replaceAll('"', "") || "";

  return {
    client: String(client).slice(0, 64),
    os: String(os).slice(0, 64),
    model: String(model).slice(0, 80),
    ua,
  };
}

function safeParseSubscription(raw, token) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== "object") return null;

    const expireRaw = Number(parsed.expire ?? parsed.expiresAt ?? 0);
    const expire = Number.isFinite(expireRaw)
      ? expireRaw > 1e12
        ? Math.floor(expireRaw / 1000)
        : Math.floor(expireRaw)
      : 0;

    const downloadRaw = Number(parsed.download ?? parsed.usedBytes ?? parsed.used ?? 0);
    const limitRaw = Number(parsed.deviceLimit ?? 6);
    const normalizedLimit =
      Number.isFinite(limitRaw) && limitRaw >= 0
        ? limitRaw === 3
          ? 6
          : Math.floor(limitRaw)
        : 6;

    return {
      token: sanitizeToken(parsed.token || token),
      name:
        typeof parsed.name === "string"
          ? parsed.name
          : typeof parsed.label === "string"
          ? parsed.label
          : "",
      label: typeof parsed.label === "string" ? parsed.label : "",
      source: parsed.source === "telegram" ? "telegram" : "manual",
      enabled: parsed.enabled !== false,
      expire: expire > 0 ? expire : 0,
      download: Number.isFinite(downloadRaw) && downloadRaw >= 0 ? Math.floor(downloadRaw) : 0,
      deviceLimit: normalizedLimit,
      devices: Array.isArray(parsed.devices)
        ? parsed.devices.filter((d) => d && typeof d === "object" && typeof d.hwid === "string")
        : [],
      createdAt: Number(parsed.createdAt) || 0,
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch (err) {
    console.error("Failed to parse subscription JSON:", err);
    return null;
  }
}

function isSubscriptionActive(sub, nowSec) {
  if (!sub || sub.enabled === false) return false;
  if (sub.expire && sub.expire > 0 && sub.expire <= nowSec) return false;
  return true;
}

function isDeviceBlocked(device) {
  return Boolean(device && device.blocked === true);
}

function hasReachedDeviceLimit(devices, deviceLimit, currentHwid) {
  const rawLimit = Number(deviceLimit ?? 6);
  const limit = rawLimit === 3 ? 6 : rawLimit;
  if (!Number.isFinite(limit) || limit <= 0) return false;
  const activeDevices = (devices || []).filter((d) => d && !isDeviceBlocked(d));
  const alreadyKnown = activeDevices.some((d) => d.hwid === currentHwid);
  if (alreadyKnown) {
    return activeDevices.length > limit;
  }
  return activeDevices.length >= limit;
}

async function getPayloadArray(active, serversMod) {
  if (active) {
    if (serversMod && Array.isArray(serversMod.SERVERS)) {
      return serversMod.SERVERS;
    }
    return [];
  }
  if (serversMod && typeof serversMod.getExpiredServerArray === "function") {
    try {
      const expArr = serversMod.getExpiredServerArray();
      if (Array.isArray(expArr)) return expArr;
    } catch (err) {
      console.error("getExpiredServerArray error:", err);
    }
  }
  return [];
}

async function safeKvPut(kv, key, value) {
  if (!kv || typeof kv.put !== "function") return;
  try {
    await kv.put(key, typeof value === "string" ? value : JSON.stringify(value));
  } catch (err) {
    console.error(`KV.put failed for ${key}:`, err);
  }
}

function buildSubscriptionResponse(payloadArray, active, downloadBytes, expireSec) {
  const titleText = active ? "wlvpn" : "Подписка истекла 🚫";
  const descText = active
    ? "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи."
    : "Подписка истекла или отключена 🚫";

  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Profile-Title": formatHeaderMetaValue(titleText),
    "Profile-Description": formatHeaderMetaValue(descText),
    announce: formatHeaderMetaValue(descText),
    "Subscription-Userinfo": `upload=0; download=${Math.max(
      0,
      Number(downloadBytes || 0)
    )}; total=0; expire=${Math.max(0, Number(expireSec || 0))}`,
  };

  return new Response(JSON.stringify(payloadArray), {
    status: 200,
    headers,
  });
}

async function handleSubscription(request, env, token, isDirectGet) {
  try {
    const cleanToken = sanitizeToken(token);
    if (!cleanToken) {
      const serversMod = await loadServersModule();
      const arr = await getPayloadArray(true, serversMod);
      return buildSubscriptionResponse(arr, true, 0, 0);
    }

    const serversMod = await loadServersModule();
    const kv = getKvBinding(env);

    if (!kv || typeof kv.get !== "function") {
      console.error("KV binding is missing");
      const arr = await getPayloadArray(true, serversMod);
      return buildSubscriptionResponse(arr, true, 0, 0);
    }

    const kvKey = `sub:${cleanToken}`;
    let rawSub = null;
    try {
      rawSub = await kv.get(kvKey);
    } catch (err) {
      console.error(`KV.get failed for ${kvKey}:`, err);
    }

    const sub = safeParseSubscription(rawSub, cleanToken);
    const nowSec = Math.floor(Date.now() / 1000);

    if (!isDirectGet && isBrowserRequest(request)) {
      const botUsername = String(
        env?.BOT_USERNAME || env?.TELEGRAM_BOT_USERNAME || "wlvpn_bot"
      ).trim();
      const html = renderSubscriptionBrowserPage({
        sub,
        token: cleanToken,
        botUsername,
        nowSec,
      });
      return new Response(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    let active = sub ? isSubscriptionActive(sub, nowSec) : true;
    const download = sub ? sub.download : 0;
    const expire = sub ? sub.expire : 0;

    if (sub) {
      const url = new URL(request.url);
      const hwid = extractHwid(request, url);
      const meta = parseDeviceMeta(request);

      let mutated = false;
      const devices = [...sub.devices];
      const existingIdx = devices.findIndex((d) => d.hwid === hwid);

      if (existingIdx >= 0) {
        const existingDev = devices[existingIdx];
        if (isDeviceBlocked(existingDev)) {
          active = false;
        }
        const prevSeen = Number(existingDev.lastSeenAt || 0);
        if (nowSec - prevSeen >= LAST_SEEN_THROTTLE_SEC || !existingDev.app) {
          devices[existingIdx] = {
            ...existingDev,
            client: meta.client || existingDev.client,
            app: meta.client || existingDev.app || existingDev.client,
            os: meta.os || existingDev.os,
            model: meta.model || existingDev.model,
            ua: meta.ua || existingDev.ua,
            lastSeenAt: nowSec,
            last: Date.now(),
          };
          mutated = true;
        }
      } else {
        if (hasReachedDeviceLimit(devices, sub.deviceLimit, hwid)) {
          active = false;
        }
        devices.push({
          hwid,
          client: meta.client,
          app: meta.client,
          os: meta.os,
          model: meta.model,
          ua: meta.ua,
          blocked: false,
          firstSeenAt: nowSec,
          lastSeenAt: nowSec,
          last: Date.now(),
        });
        mutated = true;
      }

      if (mutated) {
        const updatedRecord = {
          ...sub,
          devices,
          updatedAt: nowSec,
        };
        await safeKvPut(kv, kvKey, updatedRecord);
      }
    }

    const arr = await getPayloadArray(active, serversMod);
    return buildSubscriptionResponse(arr, active, download, expire);
  } catch (err) {
    console.error("Unhandled error in handleSubscription:", err);
    const serversMod = await loadServersModule();
    const arr = await getPayloadArray(true, serversMod);
    return buildSubscriptionResponse(arr, true, 0, 0);
  }
}

async function handleDeviceDelete(request, env, token) {
  try {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const cleanToken = sanitizeToken(token);
    if (!cleanToken) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const kv = getKvBinding(env);
    if (!kv || typeof kv.get !== "function") {
      return new Response(JSON.stringify({ error: "KV unavailable" }), {
        status: 503,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const url = new URL(request.url);
    let body = {};
    try {
      const txt = await request.text();
      if (txt) body = JSON.parse(txt);
    } catch (_) {
      body = {};
    }

    const targetHwid = String(
      body?.hwid || url.searchParams.get("hwid") || request.headers.get("x-hwid") || ""
    ).trim();

    if (!targetHwid) {
      return new Response(JSON.stringify({ error: "Missing hwid" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const kvKey = `sub:${cleanToken}`;
    const raw = await kv.get(kvKey);
    const sub = safeParseSubscription(raw, cleanToken);
    if (!sub) {
      return new Response(JSON.stringify({ error: "Subscription not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    const beforeLen = sub.devices.length;
    const nextDevices = sub.devices.filter((d) => d.hwid !== targetHwid);

    if (nextDevices.length !== beforeLen) {
      await safeKvPut(kv, kvKey, {
        ...sub,
        devices: nextDevices,
        updatedAt: Math.floor(Date.now() / 1000),
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        removed: beforeLen - nextDevices.length,
        devicesCount: nextDevices.length,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }
    );
  } catch (err) {
    console.error("handleDeviceDelete error:", err);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, "") || "/";

      if (pathname === "/" || pathname === "/index.html") {
        const siteMod = await loadSiteModule();
        if (siteMod) {
          return await siteMod.handleSiteRequest(request, env, ctx);
        }
        return new Response(
          `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>WLVPN</title></head><body><div>WLVPN</div><div>${
            url.hostname || ""
          }</div></body></html>`,
          {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }
        );
      }

      if (
        pathname === "/miniapp" ||
        pathname.startsWith("/miniapp/") ||
        pathname === "/api/miniapp" ||
        pathname.startsWith("/api/miniapp/")
      ) {
        return new Response("MiniApp disabled", {
          status: 410,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      }

      if (
        pathname === "/admin2026" ||
        pathname.startsWith("/admin2026/") ||
        pathname === "/adminn" ||
        pathname.startsWith("/adminn/") ||
        pathname === "/api/admin" ||
        pathname.startsWith("/api/admin/")
      ) {
        const adminMod = await loadAdminModule();
        if (adminMod) {
          return await adminMod.handleAdminRequest(request, env, ctx);
        }
        return new Response(
          JSON.stringify({ ok: false, error: "Admin module (admin.js) is not available" }),
          {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" },
          }
        );
      }

      if (
        pathname === "/bot/webhook" ||
        pathname === "/webhook" ||
        pathname === "/api/bot/webhook"
      ) {
        const botMod = await loadBotModule();
        if (botMod) {
          return await botMod.handleTelegramWebhook(request, env, ctx);
        }
        return new Response(
          JSON.stringify({ ok: false, error: "Bot module (bot.js) is not available" }),
          {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" },
          }
        );
      }

      const subMatch = pathname.match(/^\/sub\/([^/]+)(?:\/(get|device-delete))?$/i);
      if (subMatch) {
        const token = decodeURIComponent(subMatch[1] || "");
        const subAction = (subMatch[2] || "").toLowerCase();

        if (subAction === "get") {
          return await handleSubscription(request, env, token, true);
        }
        if (subAction === "device-delete") {
          return await handleDeviceDelete(request, env, token);
        }
        return await handleSubscription(request, env, token, false);
      }

      return new Response("Not Found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    } catch (err) {
      console.error("Top-level fetch error:", err);
      return new Response(JSON.stringify({ error: "Internal Server Error" }), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }
  },
};