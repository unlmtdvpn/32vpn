import { SERVERS, getExpiredServerArray } from "./servers.js";
import { handleAdminRequest, devicesSection } from "./admin.js";
import { handleSiteRequest } from "./site.js";

const ALLOWED_CLIENT_PATTERNS = [
  /happ/i,
  /incy/i,
  /v2raytun/i
];

function isAllowedClient(userAgent = "") {
  if (!userAgent) return false;
  return ALLOWED_CLIENT_PATTERNS.some((rx) => rx.test(userAgent));
}

function parseClientInfo(request) {
  const headers = request.headers;
  const ua = headers.get("user-agent") || "";
  const candidateHeaders = [
    "x-hwid",
    "hwid",
    "x-device-id",
    "x-client-id",
    "x-machine-id",
    "x-verge-hwid"
  ];

  let hwid = "";
  for (const name of candidateHeaders) {
    const val = headers.get(name);
    if (val && val.trim()) {
      hwid = val.trim();
      break;
    }
  }

  if (!hwid) {
    const url = new URL(request.url);
    const queryHwid = url.searchParams.get("hwid") || url.searchParams.get("device_id");
    if (queryHwid && queryHwid.trim()) hwid = queryHwid.trim();
  }

  if (!hwid) {
    const acceptLang = headers.get("accept-language") || "";
    const ip = headers.get("cf-connecting-ip") || "";
    hwid = `fallback:${ua}|${acceptLang}|${ip}`;
  }

  let app = "Unknown";
  if (/happ/i.test(ua)) app = "Happ";
  else if (/v2raytun/i.test(ua)) app = "v2RayTun";
  else if (/incy/i.test(ua)) app = "INCY";

  const osHeader = headers.get("x-device-os") || headers.get("x-os") || "";
  let os = osHeader.trim();
  if (!os) {
    if (/android/i.test(ua)) os = "Android";
    else if (/iphone|ipad|ios/i.test(ua)) os = "iOS";
    else if (/windows/i.test(ua)) os = "Windows";
    else if (/mac os|macos|darwin/i.test(ua)) os = "macOS";
    else if (/linux/i.test(ua)) os = "Linux";
    else os = "неизвестно";
  }

  const model = (headers.get("x-device-model") || headers.get("x-model") || "").trim();

  return { hwid, app, os, model, ua };
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function computeStatus(sub) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (!sub.enabled) return "disabled";
  if (Number(sub.expire) > 0 && nowSec >= Number(sub.expire)) return "expired";
  if (Number(sub.total) > 0 && Number(sub.used) >= Number(sub.total)) return "limit";
  return "active";
}

// Формируем Subscription-Userinfo в стиле исходного воркера:
// total=0 оставляем безлимитным (не ограничиваем трафик в клиентах), expire передаёт дату окончания
function subUserinfo(sub) {
  const used = Math.round(Number(sub?.used) || 0);
  const expire = Math.round(Number(sub?.expire) || 0);
  return `upload=0; download=${used}; total=0; expire=${expire}`;
}

// Заголовки подписки как в присланном воркере + корректное название и безлимит трафика
function buildClientHeaders(sub, isBlocked, updateHours) {
  const rawTitle = isBlocked
    ? "Подписка истекла 🚫"
    : (sub?.name || "wlvpn");

  // Клиенты поддерживают base64:... для кириллицы/эмодзи и обычный текст для ASCII
  const hasNonAscii = /[^\x20-\x7E]/.test(rawTitle);
  const profileTitle = hasNonAscii
    ? `base64:${encodeBase64Utf8(rawTitle)}`
    : rawTitle;

  const announceText = isBlocked
    ? "Подписка истекла или отключена 🚫"
    : `${rawTitle} — безлимитный трафик`;

  return {
    "Content-Type": "application/json; charset=utf-8",
    "Profile-Title": profileTitle,
    "Profile-Update-Interval": String(updateHours),
    "Subscription-Userinfo": subUserinfo(sub),
    "announce": hasNonAscii ? `base64:${encodeBase64Utf8(announceText)}` : announceText,
    "Cache-Control": "no-cache",
    "Access-Control-Allow-Origin": "*"
  };
}

function buildDeviceLimitServerArray() {
  return [
    {
      "remarks": "Лимит устройств 🚫",
      "log": { "loglevel": "none" },
      "inbounds": [],
      "outbounds": [
        {
          "tag": "limit-null",
          "protocol": "vless",
          "settings": {
            "vnext": [
              {
                "address": "127.0.0.1",
                "port": 0,
                "users": [
                  {
                    "id": "00000000-0000-0000-0000-000000000000",
                    "encryption": "none"
                  }
                ]
              }
            ]
          }
        }
      ]
    }
  ];
}

function renderSubBrowserPage(sub) {
  const status = computeStatus(sub);
  const statusLabels = {
    active: "Активна",
    disabled: "Отключена",
    expired: "Истекла",
    limit: "Трафик исчерпан"
  };
  const expText = Number(sub.expire) > 0
    ? new Date(Number(sub.expire) * 1000).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/Moscow"
      })
    : "Бессрочно";

  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${String(sub.name || "Подписка").replace(/[<>&"]/g, "")}</title>
<style>
  :root { --bg:#0b0b0c; --card:#141417; --bd:#27272d; --fg:#f5f5f7; --mut:#9a9aa6; --err:#f87171; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font-family:ui-sans-serif,system-ui,-apple-system,sans-serif; padding:24px; }
  .wrap { max-width:680px; margin:0 auto; }
  .card { background:var(--card); border:1px solid var(--bd); border-radius:16px; padding:20px; }
  h1 { margin:0 0 8px; font-size:22px; }
  .meta { color:var(--mut); font-size:14px; display:grid; gap:6px; margin-top:12px; }
  .btn { background:#1f1f24; color:var(--fg); border:1px solid var(--bd); border-radius:10px; font:inherit; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <h1>${String(sub.name || "Подписка").replace(/[<>&"]/g, "")}</h1>
    <div class="meta">
      <div>Статус: <b>${statusLabels[status] || status}</b></div>
      <div>Действует до: <b>${expText}</b></div>
      <div>Трафик: <b>Безлимит</b></div>
      <div>Userinfo: <code>${subUserinfo(sub)}</code></div>
    </div>
  </div>
  ${devicesSection(sub.devices || [], Number(sub.deviceLimit) || 0)}
</div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache"
    }
  });
}

async function handleSubscription(request, env, token) {
  if (!token || token.length < 3) {
    return new Response("Subscription not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const kvKey = `sub:${token}`;
  const rawSub = await env.SUBS_KV.get(kvKey);
  if (!rawSub) {
    return new Response("Subscription not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const sub = JSON.parse(rawSub);
  const ua = request.headers.get("user-agent") || "";

  if (!isAllowedClient(ua)) {
    if (/mozilla/i.test(ua)) {
      return renderSubBrowserPage(sub);
    }
    return new Response("Forbidden: client not allowed", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const status = computeStatus(sub);
  if (status !== "active") {
    return new Response(JSON.stringify(getExpiredServerArray(), null, 2), {
      status: 200,
      headers: buildClientHeaders(sub, true, 1)
    });
  }

  const info = parseClientInfo(request);
  const devices = Array.isArray(sub.devices) ? sub.devices : [];
  const limit = Math.max(0, Number(sub.deviceLimit) || 0);
  const nowMs = Date.now();
  const idx = devices.findIndex((d) => d && d.hwid === info.hwid);

  if (idx === -1) {
    if (limit > 0 && devices.length >= limit) {
      return new Response(JSON.stringify(buildDeviceLimitServerArray(), null, 2), {
        status: 200,
        headers: buildClientHeaders(sub, false, 1)
      });
    }
    devices.push({
      hwid: info.hwid,
      app: info.app,
      os: info.os,
      model: info.model,
      ua: info.ua,
      last: nowMs
    });
  } else {
    devices[idx] = {
      ...devices[idx],
      app: info.app || devices[idx].app,
      os: info.os || devices[idx].os,
      model: info.model || devices[idx].model,
      ua: info.ua || devices[idx].ua,
      last: nowMs
    };
  }

  sub.devices = devices;
  await env.SUBS_KV.put(kvKey, JSON.stringify(sub));

  return new Response(JSON.stringify(SERVERS, null, 2), {
    status: 200,
    headers: buildClientHeaders(sub, false, 6)
  });
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = { ...(rawEnv || {}) };
    env.SUBS_KV = env.SUBS_KV || env.SUBS || env.KV;
    env.SUBS = env.SUBS_KV;

    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/" || pathname === "/index.html") {
      return handleSiteRequest(request, env, ctx);
    }

    if (pathname === "/adminn" || pathname === "/adminn/" || pathname.startsWith("/adminn/api/")) {
      return handleAdminRequest(request, env, ctx);
    }

    const subDevDelMatch = pathname.match(/^\/sub\/([^/?#]+)\/device-delete\/?$/);
    if (subDevDelMatch && request.method.toUpperCase() === "POST") {
      const token = decodeURIComponent(subDevDelMatch[1]);
      const kvKey = `sub:${token}`;
      const raw = await env.SUBS_KV.get(kvKey);
      if (!raw) return new Response("Not found", { status: 404 });
      const body = await request.json().catch(() => ({}));
      const sub = JSON.parse(raw);
      sub.devices = (sub.devices || []).filter((d) => d.hwid !== body.hwid);
      await env.SUBS_KV.put(kvKey, JSON.stringify(sub));
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    const subMatch = pathname.match(/^\/sub\/([^/?#]+)\/?$/);
    if (subMatch) {
      return handleSubscription(request, env, decodeURIComponent(subMatch[1]));
    }

    return new Response("Not Found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
};