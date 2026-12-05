const BROWSER_SIGNATURE_RE = /(mozilla|chrome|safari|firefox|edg|opera|opr|yabrowser|samsungbrowser|crios|fxios)\//i;
const PROXY_CLIENT_UA_RE = /(incy|happ|v2ray|xray|hiddify|sing-box|singbox|clash|mihomo|shadowrocket|nekobox|nekoray|stash|surge|quantumult|loon|outline|amnezia|streisand|karing|v2box|foxsray|hysteria)/i;

const BRAND_NAME = "wlnew";
const BRAND_TITLE = "WLNEW";
const SERVICE_DESCRIPTION = "wlnew - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";

function isBrowserRequest(request) {
  const ua = request.headers.get("User-Agent") || "";
  if (!ua) return false;
  if (PROXY_CLIENT_UA_RE.test(ua)) return false;

  const accept = request.headers.get("Accept") || "";
  const secFetchMode = request.headers.get("Sec-Fetch-Mode") || "";
  const secFetchDest = request.headers.get("Sec-Fetch-Dest") || "";
  const hasBrowserHeaders =
    secFetchMode === "navigate" ||
    secFetchDest === "document" ||
    request.headers.has("Sec-CH-UA");

  if (BROWSER_SIGNATURE_RE.test(ua) && (accept.includes("text/html") || hasBrowserHeaders)) {
    return true;
  }

  return false;
}

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function formatExpiryInfo(expiresAt) {
  if (!expiresAt) {
    return { dateText: "Не задан", statusText: "Проверьте статус в боте", urgent: false };
  }
  const rawNum = typeof expiresAt === "number" ? expiresAt : Number(expiresAt);
  const ts = Number.isFinite(rawNum) && rawNum > 0
    ? (rawNum < 1e12 ? rawNum * 1000 : rawNum)
    : Date.parse(String(expiresAt));

  if (!Number.isFinite(ts)) {
    return { dateText: String(expiresAt), statusText: "Статус подписки", urgent: false };
  }

  const diffMs = ts - Date.now();
  const daysLeft = Math.ceil(diffMs / 86_400_000);
  const dateText = new Date(ts).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffMs <= 0) {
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

function renderSubscriptionBrowserPage({ sub = {}, botUsername = "wlnew_bot" }) {
  const expiry = formatExpiryInfo(sub.expiresAt || sub.expires_at || sub.exp);
  const planName = sub.planName || sub.plan || sub.tariff || BRAND_TITLE;
  const devices = Array.isArray(sub.devices)
    ? sub.devices
    : Array.isArray(sub.hwidList)
      ? sub.hwidList
      : [];
  const maxDevices = normalizeDeviceLimit(sub.maxDevices ?? sub.deviceLimit ?? sub.hwidLimit);

  const devicesHtml = devices.length
    ? `<ul class="list">${devices
        .map((d) => {
          const name = typeof d === "string" ? d : d.name || d.model || d.device || d.hwid || "Устройство";
          const lastSeen = typeof d === "object" && d.lastSeen ? ` · ${escapeHtml(d.lastSeen)}` : "";
          return `<li><span>${escapeHtml(name)}</span><small>${lastSeen}</small></li>`;
        })
        .join("")}</ul>`
    : `<p class="muted">Список подключённых устройств пуст или не передан.</p>`;

  const botUrl = `https://t.me/${encodeURIComponent(String(botUsername).replace(/^@/, ""))}`;

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${BRAND_TITLE} — Статус подписки</title>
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
      <h1>${BRAND_TITLE}</h1>
      <span class="badge">${escapeHtml(expiry.urgent ? "Требует внимания" : "Активна")}</span>
    </div>

    ${
      expiry.urgent
        ? `<div class="alert">${escapeHtml(expiry.statusText)}. Откройте бота для продления подписки.</div>`
        : ""
    }

    <div class="rows">
      <div class="row"><span>Статус</span><strong>${escapeHtml(expiry.statusText)}</strong></div>
      <div class="row"><span>Тариф</span><strong>${escapeHtml(planName)}</strong></div>
      <div class="row"><span>Действует до</span><strong>${escapeHtml(expiry.dateText)}</strong></div>
      <div class="row"><span>Лимит устройств</span><strong>${escapeHtml(`${devices.length} / ${maxDevices}`)}</strong></div>
    </div>

    <div class="section-title">Устройства (${devices.length} из ${maxDevices})</div>
    ${devicesHtml}

    <a class="btn" href="${escapeHtml(botUrl)}" target="_blank" rel="noopener">Продлить / управлять в боте</a>
  </main>
</body>
</html>`;
}

function getKv(env) {
  if (env && env.KV) return env.KV;
  if (env && env.SUBS_KV) return env.SUBS_KV;
  if (!env || typeof env !== "object") return null;
  for (const val of Object.values(env)) {
    if (val && typeof val.get === "function" && typeof val.put === "function") {
      return val;
    }
  }
  return null;
}

function isSubscriptionActive(sub) {
  if (!sub || typeof sub !== "object") return false;
  if (sub.active === false || sub.disabled === true || sub.blocked === true) return false;
  const expRaw = sub.expiresAt ?? sub.expires_at ?? sub.exp ?? null;
  if (expRaw === null || expRaw === undefined || expRaw === "") return true;
  const n = typeof expRaw === "number" ? expRaw : Number(expRaw);
  const ts = Number.isFinite(n) && n > 0
    ? (n < 1e12 ? n * 1000 : n)
    : Date.parse(String(expRaw));
  if (!Number.isFinite(ts)) return true;
  return ts > Date.now();
}

function extractClientDeviceId(request) {
  const hwid =
    request.headers.get("x-hwid") ||
    request.headers.get("X-Device-Id") ||
    request.headers.get("x-device-id") ||
    "";
  if (hwid.trim()) return hwid.trim();
  const ua = (request.headers.get("User-Agent") || "").trim();
  return ua ? ua.slice(0, 80) : "";
}

function registerOrCheckDevice(sub, request) {
  const limit = normalizeDeviceLimit(sub.maxDevices ?? sub.deviceLimit ?? sub.hwidLimit);
  const list = Array.isArray(sub.devices)
    ? [...sub.devices]
    : Array.isArray(sub.hwidList)
      ? [...sub.hwidList]
      : [];

  const deviceKey = extractClientDeviceId(request);
  if (!deviceKey) {
    return { allowed: true, devices: list, limit, changed: false };
  }

  const matchIdx = list.findIndex((item) => {
    if (typeof item === "string") return item === deviceKey;
    const id = item.hwid || item.id || item.name || item.device || "";
    return id === deviceKey;
  });

  const nowIso = new Date().toISOString().slice(0, 16).replace("T", " ");
  if (matchIdx >= 0) {
    const prev = list[matchIdx];
    if (typeof prev === "object" && prev !== null) {
      list[matchIdx] = { ...prev, lastSeen: nowIso };
    }
    return { allowed: true, devices: list, limit, changed: true };
  }

  if (list.length >= limit) {
    return { allowed: false, devices: list, limit, changed: false };
  }

  list.push({
    name: deviceKey,
    hwid: deviceKey,
    lastSeen: nowIso,
  });
  return { allowed: true, devices: list, limit, changed: true };
}

function buildSubscriptionPayload(sub, configs = []) {
  const title = `${BRAND_TITLE} — ${SERVICE_DESCRIPTION}`;
  const list = Array.isArray(configs) ? configs.filter(Boolean) : [];
  const lines = list.map((item) => {
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") {
      return String(item.uri || item.link || item.url || item.config || "").trim();
    }
    return "";
  }).filter(Boolean);

  return {
    name: BRAND_NAME,
    title,
    description: SERVICE_DESCRIPTION,
    configs: lines,
    raw: lines.join("\n"),
  };
}

function renderLegalPage(title, bodyText) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — ${BRAND_TITLE}</title>
  <style>
    body {
      margin: 0;
      padding: 24px;
      background: #07090d;
      color: #e5e7eb;
      font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    article {
      max-width: 680px;
      margin: 0 auto;
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 14px;
      padding: 24px;
    }
    h1 { margin-top: 0; font-size: 20px; }
    p { color: #cbd5e1; white-space: pre-line; }
    a { color: #38bdf8; }
  </style>
</head>
<body>
  <article>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(bodyText)}</p>
    <p><a href="/">На главную ${BRAND_TITLE}</a></p>
  </article>
</body>
</html>`;
}

async function handleSubscriptionRequest(request, env, token) {
  const kv = getKv(env);
  const subRaw = kv ? await kv.get(`sub:${token}`, { type: "json" }) : null;

  if (!subRaw || typeof subRaw !== "object") {
    return new Response("Подписка не найдена", { status: 404 });
  }

  const normalizedSub = {
    ...subRaw,
    maxDevices: normalizeDeviceLimit(subRaw.maxDevices ?? subRaw.deviceLimit ?? subRaw.hwidLimit),
  };

  if (isBrowserRequest(request)) {
    const html = renderSubscriptionBrowserPage({
      sub: normalizedSub,
      botUsername: env?.BOT_USERNAME || "wlnew_bot",
    });
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!isSubscriptionActive(normalizedSub)) {
    return new Response("Subscription expired or inactive. Renew in bot.", { status: 403 });
  }

  const deviceCheck = registerOrCheckDevice(normalizedSub, request);
  if (!deviceCheck.allowed) {
    return new Response(`Device limit reached (${deviceCheck.limit}).`, { status: 429 });
  }

  if (kv && deviceCheck.changed) {
    const updated = {
      ...normalizedSub,
      devices: deviceCheck.devices,
      hwidList: deviceCheck.devices,
      maxDevices: deviceCheck.limit,
    };
    await kv.put(`sub:${token}`, JSON.stringify(updated));
  }

  const configs = Array.isArray(normalizedSub.configs)
    ? normalizedSub.configs
    : Array.isArray(normalizedSub.links)
      ? normalizedSub.links
      : [];

  const payload = buildSubscriptionPayload(normalizedSub, configs);
  const accept = request.headers.get("Accept") || "";

  if (accept.includes("application/json")) {
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Profile-Title": encodeURIComponent(payload.title),
        "Cache-Control": "no-store",
      },
    });
  }

  const bodyText = payload.raw || "";
  const encodedBase64 = btoa(unescape(encodeURIComponent(bodyText)));

  return new Response(encodedBase64, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Profile-Title": encodeURIComponent(payload.title),
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const effectiveEnv = {
      ...env,
      PUBLIC_URL: env?.PUBLIC_URL || DEFAULT_PUBLIC_URL,
    };

    if (pathname === "/buildcloudflare" || pathname.startsWith("/api/buildcloudflare")) {
      const mod = await import("./build.js");
      if (typeof mod.handleBuildCloudflareRequest === "function") {
        const res = await mod.handleBuildCloudflareRequest(request, effectiveEnv, ctx);
        if (res) return res;
      }
      if (typeof mod.handleBuildCloudflare === "function") {
        return mod.handleBuildCloudflare(request, effectiveEnv, ctx);
      }
      if (mod.default && typeof mod.default.fetch === "function") {
        return mod.default.fetch(request, effectiveEnv, ctx);
      }
    }

    if (pathname === "/admin" || pathname.startsWith("/api/admin")) {
      const mod = await import("./admin.js");
      if (mod.default && typeof mod.default.fetch === "function") {
        return mod.default.fetch(request, effectiveEnv, ctx);
      }
    }

    if (pathname === "/bot" || pathname.startsWith("/api/bot")) {
      const mod = await import("./bot.js");
      if (mod.default && typeof mod.default.fetch === "function") {
        return mod.default.fetch(request, effectiveEnv, ctx);
      }
    }

    const subMatch = pathname.match(/^\/sub\/([^/?#]+)$/);
    if (subMatch) {
      return handleSubscriptionRequest(request, effectiveEnv, decodeURIComponent(subMatch[1]));
    }

    if (pathname === "/terms") {
      return new Response(
        renderLegalPage(
          "Пользовательское соглашение",
          `${BRAND_TITLE} — ${SERVICE_DESCRIPTION}\nИспользуя сервис, вы подтверждаете соблюдение правил подключения и лимита устройств (${DEFAULT_DEVICE_LIMIT}).`
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (pathname === "/privacy") {
      return new Response(
        renderLegalPage(
          "Политика конфиденциальности",
          `${BRAND_TITLE} — ${SERVICE_DESCRIPTION}\nХранятся только данные подписки, срок действия и идентификаторы подключённых устройств в пределах лимита (${DEFAULT_DEVICE_LIMIT}).`
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (
      pathname === "/" ||
      pathname === "/index.html" ||
      pathname === "/miniapp" ||
      pathname.startsWith("/miniapp/") ||
      pathname === "/api/miniapp" ||
      pathname.startsWith("/api/miniapp/")
    ) {
      const siteMod = await import("./site.js");
      if (typeof siteMod.handleSiteRequest === "function") {
        return siteMod.handleSiteRequest(request, effectiveEnv, ctx);
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};