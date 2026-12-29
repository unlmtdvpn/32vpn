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

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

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

      if (path === "/webhook") {
        return handleWebhookLogView(request, env);
      }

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
      if (!settings.global_enabled) {
        return createMessageResponse("Подписка отключена");
      }

      const ua = request.headers.get("user-agent") || "";
      if (!/happ|incy/i.test(ua)) {
        return createMessageResponse("Подписка отключена");
      }

      let subToken = url.searchParams.get("sub") || (path === "/" || path === "" ? DEFAULT_SUB_ID : path.replace(/^\/+/, ""));
      const subs = await getSubscriptions(env);
      if (!subToken || !subs[subToken]) {
        return createMessageResponse("Подписка не найдена");
      }

      const sub = subs[subToken];
      if (!sub.enabled) {
        return createMessageResponse("Подписка отключена");
      }
      if (sub.expire_at && Date.now() > sub.expire_at) {
        return createMessageResponse("Подписка истекла");
      }

      let hwid = url.searchParams.get("hwid") || request.headers.get("hwid") || request.headers.get("x-hwid");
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
        await saveSubscriptions(env, subs);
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
        await saveSubscriptions(env, subs);
      }

      let data = await env.DB.get(CACHE_KEY, "json");
      if (!data) data = await refresh(env, settings.sources);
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
    }
    return s;
  } catch {
    return { global_enabled: true, sources: DEFAULT_SOURCES, admin_password: "admin123", tg_bot_token: "" };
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
    logs.unshift({ ts: new Date().toISOString(), ...entry });
    await env.DB.put(WEBHOOK_LOGS_KEY, JSON.stringify(logs.slice(0, 50)));
  } catch (_) {}
}

async function handleWebhookLogView(request, env) {
  const esc = (str) => String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const url = new URL(request.url);
  if (url.searchParams.get("clear") === "1") {
    await env.DB.delete(WEBHOOK_LOGS_KEY);
    return new Response(JSON.stringify({ cleared: true }), { headers: { "Content-Type": "application/json" } });
  }
  const settings = await getSettings(env);
  const token = (settings.tg_bot_token || "").trim();
  const webhookInfo = token ? await tgApi(token, "getWebhookInfo", {}) : null;
  const logs = (await env.DB.get(WEBHOOK_LOGS_KEY, "json")) || [];
  const rows = Array.isArray(logs) && logs.length
    ? logs.map(item => `<tr><td>${esc(item.ts)}</td><td>${item.ok === false ? "ERR" : "OK"}</td><td>${esc(item.event)}</td><td><code>${esc(item.detail)}</code></td></tr>`).join("")
    : `<tr><td colspan="4">Записей пока нет</td></tr>`;
  return new Response(`<!doctype html><meta charset="utf-8"><body style="background:#020617;color:#e2e8f0;font-family:sans-serif;padding:20px">
    <h2>Webhook Log</h2>
    <pre>${esc(JSON.stringify(webhookInfo?.result || webhookInfo || {}, null, 2))}</pre>
    <table border="1" cellpadding="8" cellspacing="0" width="100%">${rows}</table>
  </body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function createMessageResponse(msg) {
  const uri = `vless://00000000-0000-0000-0000-000000000000@127.0.0.1:443?type=tcp&security=none#${encodeURIComponent(msg)}`;
  return new Response(toBase64Utf8(uri + "\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": msg,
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
    const r = await fetch(u.toString(), {
      headers: { "User-Agent": DEFAULT_UA, "Accept": "*/*", "hwid": DEFAULT_HWID, "x-hwid": DEFAULT_HWID }
    });
    if (!r.ok) return { text: "", userinfo: null };
    return { text: await r.text(), userinfo: r.headers.get("subscription-userinfo") || null };
  } catch {
    return { text: "", userinfo: null };
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(env, sources) {
  const srcList = sources && sources.length ? sources : DEFAULT_SOURCES;
  const results = await Promise.all(srcList.map(fetchSrc));
  const data = { main: results[0] || { text: "", userinfo: null }, backup: results[1] || { text: "", userinfo: null } };
  if (data.main.text || data.backup.text) await env.DB.put(CACHE_KEY, JSON.stringify(data));
  return data;
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x2000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x2000));
  }
  return btoa(binary);
}

function handleSub(mainRes, backupRes, sub = null) {
  const rawUserinfo = mainRes.userinfo || backupRes.userinfo || "";
  const baseUserinfo = rawUserinfo.split(";").map(p => p.trim()).filter(p => p && !/^expire=/i.test(p));
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  if (expireSec > 0) baseUserinfo.push(`expire=${expireSec}`);
  const body = mainRes.text || toBase64Utf8("");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "wlvpn 🎄❄️",
      "Subscription-Userinfo": baseUserinfo.join("; ")
    }
  });
}
