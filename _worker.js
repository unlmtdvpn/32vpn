import { handleBuildCloudflareRequest } from "./build.js";
import { SERVERS, getExpiredServerArray } from "./servers.js";
import { handleSiteRequest } from "./site.js";

const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION = "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const FALLBACK_SERVERS = [];

async function loadOptionalModuleWithError(specifier) {
  try {
    const mod = await import(specifier);
    return { mod, error: null };
  } catch (e) {
    return { mod: null, error: e?.message || String(e) };
  }
}

async function loadOptionalModule(specifier) {
  const { mod } = await loadOptionalModuleWithError(specifier);
  return mod;
}

async function resolveBotHandler() {
  const candidates = ["./bot.js", "./Bot.js", "./src/bot.js"];
  let lastError = null;
  let lastMod = null;

  for (const path of candidates) {
    const { mod, error } = await loadOptionalModuleWithError(path);
    const handler = pickWorkerHandler(mod);
    if (handler) {
      return { handler, path, error: null, mod: null };
    }
    if (mod) {
      lastMod = mod;
      lastError = `${path}: missing default.fetch or fetch export`;
    } else if (error) {
      lastError = `${path}: ${error}`;
    }
  }

  return {
    handler: null,
    path: null,
    error: lastError || "bot.js not found in bundle",
    mod: lastMod,
  };
}

function pickWorkerHandler(mod) {
  if (!mod || typeof mod !== "object") return null;
  if (mod.default && typeof mod.default.fetch === "function") return mod.default;
  if (typeof mod.fetch === "function") return mod;
  return null;
}

async function getServersList() {
  if (Array.isArray(SERVERS)) return SERVERS;
  const mod = await loadOptionalModule("./servers.js");
  return Array.isArray(mod?.SERVERS) ? mod.SERVERS : FALLBACK_SERVERS;
}

async function getExpiredServersList() {
  if (typeof getExpiredServerArray === "function") return getExpiredServerArray();
  const mod = await loadOptionalModule("./servers.js");
  if (typeof mod?.getExpiredServerArray === "function") {
    return mod.getExpiredServerArray();
  }
  return [];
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

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function parseExpiresAt(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw > 1e12 ? Math.floor(raw / 1000) : Math.floor(raw);
  }
  const str = String(raw).trim();
  if (/^\d+$/.test(str)) {
    const num = Number(str);
    return num > 1e12 ? Math.floor(num / 1000) : Math.floor(num);
  }
  const parsed = Date.parse(str);
  return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000);
}

function isBrowserRequest(request) {
  const accept = (request.headers.get("Accept") || "").toLowerCase();
  const secFetchMode = (request.headers.get("Sec-Fetch-Mode") || "").toLowerCase();
  const secFetchDest = (request.headers.get("Sec-Fetch-Dest") || "").toLowerCase();
  const ua = (request.headers.get("User-Agent") || "").toLowerCase();

  if (secFetchMode === "navigate" || secFetchDest === "document") return true;
  if (accept.includes("text/html") && !accept.includes("application/json")) return true;
  if (
    /(mozilla|chrome|safari|firefox|edg|opera|yabrowser|crios|fxios)/.test(ua) &&
    !/(v2ray|clash|sing-box|happ|hiddify|nekoray|shadowrocket|streisand|outline|xray|mihomo|flclash|karing|v2box|stash|surge|quantumult)/.test(ua)
  ) {
    return true;
  }
  return false;
}

function extractDeviceId(request, url) {
  const qHwid = (url.searchParams.get("hwid") || "").trim();
  if (qHwid) return qHwid.slice(0, 128);

  const headerNames = [
    "x-hwid",
    "hwid",
    "x-device-id",
    "device-id",
    "x-client-id",
    "x-machine-id",
    "x-unique-id",
  ];
  for (const name of headerNames) {
    const val = (request.headers.get(name) || "").trim();
    if (val) return val.slice(0, 128);
  }

  const ua = (request.headers.get("User-Agent") || "").trim();
  if (ua) return `ua:${ua.slice(0, 140)}`;
  return null;
}

function renderSubscriptionHtml(token, subData, expired, limitReached, baseUrl) {
  const expiresSec = parseExpiresAt(subData?.expiresAt);
  const expText = expiresSec
    ? new Date(expiresSec * 1000).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
    : "Без срока";
  const maxDevices = normalizeDeviceLimit(subData?.maxDevices);
  const devicesCount = Array.isArray(subData?.devices) ? subData.devices.length : 0;
  const subUrl = `${baseUrl}/sub/${token}`;

  let statusBadge = "Активна";
  if (expired) statusBadge = "Подписка истекла";
  else if (limitReached) statusBadge = "Лимит устройств исчерпан";

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${BRAND_TITLE} — Подписка</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0;
      padding: 20px;
      background: #07090d;
      color: #f3f4f6;
      font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .box {
      max-width: 680px;
      margin: 24px auto;
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 16px;
      padding: 20px;
    }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .desc { color: #9ca3af; margin: 0 0 16px; }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #1c2432;
    }
    .row:last-of-type { border-bottom: none; }
    .label { color: #9ca3af; }
    .val { font-weight: 600; text-align: right; word-break: break-all; }
    .url-box {
      margin-top: 14px;
      background: #090c11;
      border: 1px solid #263244;
      border-radius: 10px;
      padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      word-break: break-all;
    }
    .btn {
      margin-top: 12px;
      background: #38bdf8;
      color: #061018;
      border: none;
      border-radius: 10px;
      padding: 10px 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .links { margin-top: 18px; display: flex; gap: 16px; font-size: 13px; }
    .links a { color: #93c5fd; text-decoration: none; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${BRAND_TITLE}</h1>
    <p class="desc">${SERVICE_DESCRIPTION}</p>
    <div class="row"><span class="label">Статус</span><span class="val">${statusBadge}</span></div>
    <div class="row"><span class="label">Действует до</span><span class="val">${expText}</span></div>
    <div class="row"><span class="label">Устройства</span><span class="val">${devicesCount} / ${maxDevices}</span></div>
    <div class="url-box" id="subLink">${subUrl}</div>
    <button class="btn" id="copyBtn" type="button">Скопировать ссылку подписки</button>
    <div class="links">
      <a href="${baseUrl}/terms">Пользовательское соглашение</a>
      <a href="${baseUrl}/privacy">Политика конфиденциальности</a>
    </div>
  </div>
  <script>
    document.getElementById("copyBtn").addEventListener("click", async () => {
      const text = document.getElementById("subLink").textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        document.getElementById("copyBtn").textContent = "Скопировано";
      } catch (e) {}
    });
  </script>
</body>
</html>`;
}

function renderLegalHtml(title, bodyHtml, baseUrl) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — ${BRAND_TITLE}</title>
  <style>
    body {
      margin: 0;
      padding: 24px;
      background: #07090d;
      color: #f3f4f6;
      font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .wrap {
      max-width: 760px;
      margin: 0 auto;
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 16px;
      padding: 24px;
    }
    h1 { margin-top: 0; font-size: 22px; }
    a { color: #93c5fd; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>${title}</h1>
    ${bodyHtml}
    <p><a href="${baseUrl}/">На главную ${BRAND_TITLE}</a></p>
  </div>
</body>
</html>`;
}

async function handleSubscriptionRequest(request, env, url) {
  const match = url.pathname.match(/^\/sub\/([A-Za-z0-9_-]+)$/);
  if (!match) {
    return new Response("Not Found", { status: 404 });
  }

  const token = match[1];
  const kv = getKv(env);
  const subData = kv ? await kv.get(`sub:${token}`, { type: "json" }) : null;

  if (!subData) {
    return new Response("Subscription not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expiresSec = parseExpiresAt(subData.expiresAt);
  const expired = expiresSec !== null && expiresSec <= nowSec;

  const maxDevices = normalizeDeviceLimit(subData.maxDevices);
  const existingDevices = Array.isArray(subData.devices)
    ? subData.devices.map((x) => String(x))
    : Array.isArray(subData.hwidList)
      ? subData.hwidList.map((x) => String(x))
      : [];

  let devices = Array.from(new Set(existingDevices));
  let limitReached = false;
  let devicesChanged = false;

  const deviceId = extractDeviceId(request, url);
  if (deviceId) {
    if (devices.includes(deviceId)) {
      limitReached = false;
    } else if (devices.length < maxDevices) {
      devices.push(deviceId);
      devicesChanged = true;
      limitReached = false;
    } else {
      limitReached = true;
    }
  } else if (devices.length > maxDevices) {
    limitReached = true;
  }

  if (devicesChanged && kv) {
    const updated = {
      ...subData,
      brand: BRAND_NAME,
      description: SERVICE_DESCRIPTION,
      maxDevices,
      devices,
      hwidList: devices,
      lastSeenAt: new Date().toISOString(),
    };
    await kv.put(`sub:${token}`, JSON.stringify(updated));
  }

  const baseUrl = DEFAULT_PUBLIC_URL;
  if (isBrowserRequest(request)) {
    return new Response(
      renderSubscriptionHtml(token, { ...subData, maxDevices, devices }, expired, limitReached, baseUrl),
      {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let payload;
  if (expired) {
    payload = await getExpiredServersList();
  } else if (limitReached) {
    payload = [];
  } else if (Array.isArray(subData.configs) && subData.configs.length > 0) {
    payload = subData.configs;
  } else {
    payload = await getServersList();
  }

  const bodyText =
    typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);

  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Profile-Title": BRAND_TITLE,
    "Subscription-Userinfo": `upload=0; download=0; total=0; expire=${expiresSec || 0}`,
  };

  return new Response(bodyText, { status: 200, headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const baseUrl = DEFAULT_PUBLIC_URL;

    if (pathname === "/terms") {
      return new Response(
        renderLegalHtml(
          "Пользовательское соглашение",
          `<p>${SERVICE_DESCRIPTION}</p><p>Используя сервис ${BRAND_TITLE}, вы соглашаетесь соблюдать правила использования и лимиты подключений (по умолчанию до ${DEFAULT_DEVICE_LIMIT} устройств на подписку).</p>`,
          baseUrl
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (pathname === "/privacy") {
      return new Response(
        renderLegalHtml(
          "Политика конфиденциальности",
          `<p>${BRAND_TITLE} обрабатывает только данные, необходимые для работы подписки, учёта срока действия и контроля лимита устройств (до ${DEFAULT_DEVICE_LIMIT} устройств).</p>`,
          baseUrl
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (pathname.startsWith("/sub/")) {
      return handleSubscriptionRequest(request, env, url);
    }

    if (pathname === "/bot" || pathname.startsWith("/bot/")) {
      const { handler: targetBot, error: botLoadError, mod: botMod } = await resolveBotHandler();
      if (targetBot) {
        return targetBot.fetch(request, env, ctx);
      }
      return new Response(
        JSON.stringify({
          error: "Bot module not available yet",
          reason: botLoadError || "Missing default.fetch or fetch export",
          hasDefaultExport: Boolean(botMod && "default" in botMod),
          hasFetchExport: Boolean(botMod && typeof botMod.fetch === "function"),
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        }
      );
    }

    if (pathname === "/admin" || pathname.startsWith("/api/admin")) {
      const { mod: adminMod, error: adminLoadError } = await loadOptionalModuleWithError("./admin.js");
      const targetAdmin = pickWorkerHandler(adminMod);
      if (targetAdmin) {
        return targetAdmin.fetch(request, env, ctx);
      }
      return new Response(
        JSON.stringify({
          error: "Admin module not available yet",
          reason: adminLoadError || "Missing default.fetch or fetch export",
          hasDefaultExport: Boolean(adminMod && "default" in adminMod),
          hasFetchExport: Boolean(adminMod && typeof adminMod.fetch === "function"),
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        }
      );
    }

    const buildHandler =
      typeof handleBuildCloudflareRequest === "function"
        ? handleBuildCloudflareRequest
        : (await loadOptionalModule("./build.js"))?.handleBuildCloudflareRequest;
    if (typeof buildHandler === "function") {
      const buildRes = await buildHandler(request);
      if (buildRes) {
        return buildRes;
      }
    }

    const siteHandler =
      typeof handleSiteRequest === "function"
        ? handleSiteRequest
        : (await loadOptionalModule("./site.js"))?.handleSiteRequest;
    if (typeof siteHandler === "function") {
      return siteHandler(request);
    }

    return new Response(
      `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${BRAND_TITLE}</title></head><body><div>${BRAND_TITLE}</div></body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  },
};