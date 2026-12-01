import { LANDING_HTML, PANEL_HTML, subscriptionPage } from "./site.js";
import { ADMIN_HTML, devicesSection } from "./admin.js";
import { handleTelegramUpdate } from "./bot.js";
import { SERVERS } from "./servers.js";

// ============================================================
// ЯДРО ВОРКЕРА — КОНФИГИ И МАРШРУТЫ
// ============================================================

const SOURCE_URL = "https://subs.tgflow.me/a21BGxU1fug3Bg4C";
const HWID = "1BEF4F22-1340-8D05-2641-3CC6D7CC1B27";
const USER_AGENTS = ["INCY/3.9.7/android", "Happ/1.6.0", "v2rayNG/1.9.16"];
const GET_TOKEN = "";
const LINK_RE = /^(vless|vmess|trojan|ss|hysteria2?|hy2|tuic):\/\//i;
const ALLOWED_UA = /happ|incy/i;

async function fetchWithTimeout(url, options, timeout = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (_) {
    clearTimeout(id);
    return null;
  }
}

function buildHeaders(ua) {
  return { "User-Agent": ua, "Accept": "*/*", "X-Hwid": HWID };
}

async function fetchSubscription(url) {
  for (const ua of USER_AGENTS) {
    const res = await fetchWithTimeout(url, { headers: buildHeaders(ua), cf: { cacheTtl: 0 } }, 8000);
    if (res && res.ok) {
      const body = await res.text();
      if (body && body.trim()) {
        return { body, ua, userinfo: res.headers.get("Subscription-Userinfo") || "" };
      }
    }
  }
  return null;
}

function decodeBase64(str) {
  const clean = str.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function extractConfigs(body) {
  const text = body.trim();

  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const json = JSON.parse(text);
      return { type: "json", configs: Array.isArray(json) ? json : [json] };
    } catch (_) {}
  }

  let plain = text;
  if (!text.includes("://")) {
    try { plain = decodeBase64(text); } catch (_) {}
  }

  const links = plain.split(/\r?\n/).map((l) => l.trim()).filter((l) => LINK_RE.test(l));
  return { type: "links", configs: links };
}

function parseVlessToJson(urlStr) {
  try {
    const url = new URL(urlStr);
    const params = url.searchParams;

    let remarkName = "⚡ Сервер";
    if (url.hash) remarkName = decodeURIComponent(url.hash.slice(1)).replace(/\+/g, " ");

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

async function handleGet(url) {
  const jsonHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*" };

  if (GET_TOKEN && url.searchParams.get("token") !== GET_TOKEN) {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: jsonHeaders });
  }

  const custom = (url.searchParams.get("url") || "").trim();
  if (custom && !/^https?:\/\//i.test(custom)) {
    return new Response(JSON.stringify({ error: "Нужна ссылка http(s)://..." }), { status: 400, headers: jsonHeaders });
  }

  const sub = await fetchSubscription(custom || SOURCE_URL);
  if (!sub) {
    return new Response(JSON.stringify({ error: "Источник не отдал подписку" }), { status: 502, headers: jsonHeaders });
  }

  const { type, configs } = extractConfigs(sub.body);

  if (url.searchParams.get("format") !== "text" || type === "json") {
    const items = type === "links"
      ? configs.map((link) => ({ link, config: link.startsWith("vless://") ? parseVlessToJson(link) : null }))
      : configs;
    return new Response(JSON.stringify({
      userAgent: sub.ua,
      userinfo: sub.userinfo,
      type,
      count: items.length,
      configs: items
    }, null, 2), { status: 200, headers: jsonHeaders });
  }

  return new Response(configs.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Subscription-Userinfo": sub.userinfo,
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

// ============================================================
// ПОДПИСКИ (хранятся в Cloudflare KV, привязка с именем SUBS)
// ============================================================
const ADMIN_PATH = "/admin2026";
const DEAD_NAME = "⛔ Подписка истекла/отключена";
const LIMIT_NAME = "📵 Лимит устройств";
const BLOCKED_DEVICE_NAME = "🔒 Устройство заблокировано";
const DEFAULT_DEVICE_LIMIT = 6;

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function getSub(env, token) {
  if (!env.SUBS || !/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  return env.SUBS.get("sub:" + token, "json");
}

async function listSubs(env) {
  const keys = [];
  let cursor;
  do {
    const res = await env.SUBS.list({ prefix: "sub:", cursor });
    keys.push(...res.keys);
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  const items = await Promise.all(keys.map(async (k) => {
    const v = await env.SUBS.get(k.name, "json");
    return v ? { token: k.name.slice(4), ...v } : null;
  }));
  return items.filter(Boolean).sort((a, b) => (b.created || 0) - (a.created || 0));
}

function subStatus(sub) {
  if (!sub.enabled) return "disabled";
  if (sub.expire && sub.expire * 1000 < Date.now()) return "expired";
  if (sub.total && (sub.used || 0) >= sub.total) return "limit";
  return "active";
}

function subUserinfo(sub) {
  return "upload=0; download=" + Math.round(sub.used || 0) + "; total=" + Math.round(sub.total || 0) + "; expire=" + Math.round(sub.expire || 0);
}

function deviceLimitOf(sub) {
  return Number.isFinite(sub.deviceLimit) ? sub.deviceLimit : DEFAULT_DEVICE_LIMIT;
}

function readDevice(request) {
  const h = request.headers;
  const hwid = (h.get("x-hwid") || "").trim().slice(0, 128);
  if (!hwid) return null;
  const ua = (h.get("user-agent") || "").slice(0, 160);
  const app = /incy/i.test(ua) ? "INCY" : /happ/i.test(ua) ? "Happ" : "Другое";
  const rawOs = ((h.get("x-device-os") || "") + " " + ua).toLowerCase();
  const os = rawOs.includes("android") ? "Android" : /ios|iphone|ipad|darwin/.test(rawOs) ? "iOS" : ((h.get("x-device-os") || "").trim().slice(0, 30));
  return { hwid, ua, app, os, model: (h.get("x-device-model") || "").trim().slice(0, 60), osVer: (h.get("x-ver-os") || "").trim().slice(0, 30) };
}

function deadServer(name = DEAD_NAME) {
  return {
    "remarks": name,
    "meta": { "serverDescription": "wlvpn" },
    "log": { "loglevel": "none" },
    "inbounds": [{ "tag": "socks", "port": 10808, "listen": "127.0.0.1", "protocol": "socks", "settings": { "udp": true, "auth": "noauth" } }],
    "outbounds": [{
      "tag": "proxy",
      "protocol": "vless",
      "settings": { "vnext": [{ "address": "127.0.0.1", "port": 1, "users": [{ "id": "00000000-0000-0000-0000-000000000000", "encryption": "none", "flow": "" }] }] },
      "streamSettings": { "network": "tcp", "security": "none" }
    }],
    "routing": { "domainStrategy": "AsIs", "rules": [{ "type": "field", "network": "tcp,udp", "outboundTag": "proxy" }] }
  };
}

function jsonResponse(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}

function clientResponse(servers, userinfo, updateHours) {
  return new Response(JSON.stringify(servers, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": String(updateHours),
      "Subscription-Userinfo": userinfo,
      "announce": "wlvpn — бесплатный VPN сервис.",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

const HTML_HEADERS = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" };

function connectAppsSection(subUrl) {
  const encoded = encodeURIComponent(subUrl);
  const incyUrl = `incy://add/${encoded}`;
  const happUrl = `happ://add/${encoded}`;

  return `
<section style="max-width:560px;margin:20px auto;padding:18px;border-radius:16px;background:rgba(17,24,39,.92);border:1px solid rgba(59,130,246,.35);color:#f3f4f6;">
  <div style="font-size:16px;font-weight:700;margin-bottom:6px;">⚡ Быстрое подключение</div>
  <div style="font-size:13px;color:#9ca3af;margin-bottom:14px;">Нажмите на ваше приложение, чтобы импортировать подписку автоматически:</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
    <a href="${incyUrl}" style="display:block;text-align:center;padding:12px 14px;border-radius:12px;background:#2563eb;color:#fff;font-weight:600;text-decoration:none;">⚡ Открыть в INCY</a>
    <a href="${happUrl}" style="display:block;text-align:center;padding:12px 14px;border-radius:12px;background:#16a34a;color:#fff;font-weight:600;text-decoration:none;">Открыть в Happ</a>
  </div>
  <div style="display:flex;gap:8px;align-items:center;">
    <input id="wl-sub-url" type="text" readonly value="${subUrl}" style="flex:1;padding:9px 10px;border-radius:10px;border:1px solid #374151;background:#0b0f17;color:#93c5fd;font-size:12px;" />
    <button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('wl-sub-url').value);this.textContent='Скопировано';" style="padding:9px 12px;border-radius:10px;border:1px solid #4b5563;background:#1f2937;color:#fff;font-size:12px;cursor:pointer;">Копировать</button>
  </div>
</section>`;
}

async function handleAdmin(request, url, env) {
  const path = url.pathname.replace(/\/+$/, "");

  if (path === ADMIN_PATH) {
    return new Response(ADMIN_HTML, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex, nofollow" } });
  }
  if (!path.startsWith(ADMIN_PATH + "/api/")) return new Response("Not Found", { status: 404 });

  if (!env.SUBS) {
    return jsonResponse({ error: "Не подключено хранилище KV. Привяжи KV-namespace к воркеру с именем переменной SUBS." }, 500);
  }

  const route = path.slice((ADMIN_PATH + "/api/").length);

  if (request.method === "GET" && route === "list") {
    const subs = (await listSubs(env)).map((s) => ({ ...s, status: subStatus(s), deviceLimit: deviceLimitOf(s), devices: s.devices || [] }));
    return jsonResponse({ subs });
  }

  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return jsonResponse({ error: "Forbidden" }, 403);

  let body;
  try { body = await request.json(); } catch (_) { return jsonResponse({ error: "Некорректный JSON" }, 400); }
  const num = (v, d = 0) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);

  if (route === "save") {
    const token = body.token || null;
    let sub = token ? await getSub(env, token) : null;
    if (token && !sub) return jsonResponse({ error: "Подписка не найдена" }, 404);

    const isNew = !sub;
    sub = sub || { name: "", enabled: true, total: 0, used: 0, expire: 0, created: Date.now() };
    if (typeof body.name === "string") sub.name = body.name.trim().slice(0, 80);
    if (typeof body.enabled === "boolean") sub.enabled = body.enabled;
    if ("total" in body) sub.total = Math.round(num(body.total));
    if ("used" in body) sub.used = Math.round(num(body.used));
    if ("expire" in body) sub.expire = Math.round(num(body.expire));
    if ("deviceLimit" in body) sub.deviceLimit = Math.round(num(body.deviceLimit));
    if (!sub.name) return jsonResponse({ error: "Укажи название" }, 400);

    const key = isNew ? newToken() : token;
    await env.SUBS.put("sub:" + key, JSON.stringify(sub));
    return jsonResponse({ ok: true, token: key });
  }

  if (route === "extend") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    const days = num(body.days);
    if (!days) return jsonResponse({ error: "Укажи число дней" }, 400);
    const nowSec = Math.floor(Date.now() / 1000);
    const base = sub.expire && sub.expire > nowSec ? sub.expire : nowSec;
    sub.expire = base + Math.round(days * 86400);
    await env.SUBS.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true, expire: sub.expire });
  }

  if (route === "device-delete" || route === "devices-clear") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    sub.devices = route === "devices-clear" ? [] : (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await env.SUBS.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  if (route === "delete") {
    if (!(await getSub(env, body.token))) return jsonResponse({ error: "Подписка не найдена" }, 404);
    await env.SUBS.delete("sub:" + body.token);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Not Found" }, 404);
}

async function handleSub(request, url, env) {
  const parts = url.pathname.split("/").filter(Boolean);
  const token = parts[1] ? decodeURIComponent(parts[1]) : "";
  const sub = token ? await getSub(env, token) : null;
  const status = sub ? subStatus(sub) : "unknown";

  if (parts[2] === "device-delete" && request.method === "POST") {
    const origin = request.headers.get("Origin");
    if (!sub || (origin && origin !== url.origin)) return jsonResponse({ error: "Forbidden" }, 403);
    let body;
    try { body = await request.json(); } catch (_) { return jsonResponse({ error: "Некорректный JSON" }, 400); }
    sub.devices = (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await env.SUBS.put("sub:" + token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  const isClient = ALLOWED_UA.test(request.headers.get("User-Agent") || "");

  if (!isClient) {
    if (sub && status !== "disabled") {
      const subUrl = `${url.origin}/sub/${encodeURIComponent(token)}`;
      const extraBlocks = connectAppsSection(subUrl) + devicesSection(sub.devices, deviceLimitOf(sub));
      const baseHtml = subscriptionPage(subUserinfo(sub));
      const page = baseHtml.includes("<footer>")
        ? baseHtml.replace("<footer>", extraBlocks + "<footer>")
        : baseHtml + extraBlocks;
      return new Response(page, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
    }
    return new Response(LANDING_HTML, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
  }

  if (sub && status === "active") {
    const dev = readDevice(request);
    const blockedHwids = Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [];
    if (dev && blockedHwids.includes(dev.hwid)) {
      return clientResponse([deadServer(BLOCKED_DEVICE_NAME)], subUserinfo(sub), 1);
    }
    if (dev) {
      const limit = deviceLimitOf(sub);
      const list = sub.devices || (sub.devices = []);
      const now = Date.now();
      const found = list.find((d) => d.hwid === dev.hwid);
      if (found) {
        const changed = found.ua !== dev.ua || found.os !== dev.os || found.model !== dev.model || now - (found.last || 0) > 6 * 3600 * 1000;
        if (changed) {
          Object.assign(found, dev, { last: now });
          await env.SUBS.put("sub:" + token, JSON.stringify(sub));
        }
      } else if (limit && list.length >= limit) {
        return clientResponse([deadServer(LIMIT_NAME)], subUserinfo(sub), 1);
      } else {
        list.push({ ...dev, first: now, last: now });
        await env.SUBS.put("sub:" + token, JSON.stringify(sub));
      }
    }
    return clientResponse(SERVERS, subUserinfo(sub), 6);
  }

  return clientResponse([deadServer()], sub ? subUserinfo(sub) : "upload=0; download=0; total=0; expire=0", 1);
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = { ...(rawEnv || {}) };
    env.SUBS = env.SUBS || env.KV;
    env.KV = env.KV || env.SUBS;
    const url = new URL(request.url);

    if (request.method === "POST" && (url.pathname === "/webhook" || url.pathname === "/webhook/")) {
      const update = await request.json().catch(() => null);
      if (update) {
        ctx.waitUntil(handleTelegramUpdate(env, update, url.origin));
      }
      return new Response("OK", { status: 200 });
    }

    if (url.pathname === ADMIN_PATH || url.pathname.startsWith(ADMIN_PATH + "/")) {
      return handleAdmin(request, url, env);
    }

    if (url.pathname === "/get" || url.pathname === "/get/") {
      const hasApi = url.searchParams.has("url") || url.searchParams.has("format");
      if (!hasApi) {
        return new Response(PANEL_HTML, { status: 200, headers: HTML_HEADERS });
      }
      return handleGet(url);
    }

    if (url.pathname === "/") {
      return new Response(LANDING_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
    }

    if (url.pathname === "/sub" || url.pathname.startsWith("/sub/")) {
      return handleSub(request, url, env);
    }

    return new Response("Not Found", { status: 404 });
  }
};