const ALLOWED_CLIENTS = ["happ", "incy", "v2raytun"];
const LAST_SEEN_THROTTLE_SEC = 300; // Обновляем lastSeenAt не чаще раза в 5 минут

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

function isAllowedUserAgent(ua) {
  const s = String(ua || "").toLowerCase();
  return ALLOWED_CLIENTS.some((c) => s.includes(c));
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

  const qHwid = url.searchParams.get("hwid") || url.searchParams.get("device_id") || url.searchParams.get("id");
  if (qHwid && qHwid.trim()) {
    return qHwid.trim().slice(0, 128);
  }

  const customClient = (request.headers.get("x-client-name") || request.headers.get("x-app-name") || "").trim();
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
  const customClient = (request.headers.get("x-client-name") || request.headers.get("x-app-name") || "").trim();
  const customOs = (request.headers.get("x-device-os") || "").trim();
  const customModel = (request.headers.get("x-device-model") || "").trim();

  const client =
    customClient ||
    ALLOWED_CLIENTS.find((c) => ua.toLowerCase().includes(c)) ||
    (ua.toLowerCase().includes("mozilla") || ua.toLowerCase().includes("chrome") || ua.toLowerCase().includes("safari")
      ? "Browser/Client"
      : "VPN Client");
  const os =
    customOs ||
    request.headers.get("sec-ch-ua-platform")?.replaceAll('"', "") ||
    (ua.toLowerCase().includes("android")
      ? "Android"
      : ua.toLowerCase().includes("iphone") || ua.toLowerCase().includes("ipad") || ua.toLowerCase().includes("ios")
      ? "iOS"
      : ua.toLowerCase().includes("windows")
      ? "Windows"
      : ua.toLowerCase().includes("mac")
      ? "macOS"
      : ua.toLowerCase().includes("linux")
      ? "Linux"
      : "");
  const model =
    customModel ||
    request.headers.get("sec-ch-ua-model")?.replaceAll('"', "") ||
    "";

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
      deviceLimit: Number.isFinite(limitRaw) && limitRaw >= 0 ? Math.floor(limitRaw) : 6,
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
  const limit = Number(deviceLimit);
  if (!Number.isFinite(limit) || limit <= 0) return false;
  const activeCount = (devices || []).filter((d) => !isDeviceBlocked(d)).length;
  const alreadyKnown = (devices || []).some((d) => d && d.hwid === currentHwid);
  if (alreadyKnown) {
    return activeCount > limit;
  }
  return activeCount >= limit;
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
    "announce": formatHeaderMetaValue(descText),
    "Subscription-Userinfo": `upload=0; download=${Math.max(0, Number(downloadBytes || 0))}; total=0; expire=${Math.max(0, Number(expireSec || 0))}`,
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
      const overLimit = hasReachedDeviceLimit(devices, sub.deviceLimit, hwid);

      if (existingIdx >= 0) {
        const existingDev = devices[existingIdx];
        if (isDeviceBlocked(existingDev) || overLimit) {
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
        if (overLimit) {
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
          `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>WLVPN</title></head><body><div>WLVPN</div><div>${url.hostname || ""}</div></body></html>`,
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