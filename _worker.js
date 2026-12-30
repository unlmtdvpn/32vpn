import { handleAdmin } from "./admin.js";
import {
  handleTelegramWebhook,
  tgApi,
  detectDeviceModel,
  normalizeSubDevices
} from "./bot.js";

const DEFAULT_SUPPORT_TOKEN = "9193349271:AAE8itJd5007U5wB8iSS-HEBRCNA01iBnwE";
const SUPPORT_TOKEN_KEY = "support_bot_token";
const TICKETS_KEY = "support_tickets_db";
const SUPPORT_STATE_PREFIX = "support_state_";
const SUPPORT_ADMIN_USERNAME = "snokyxyz";

async function getSupportBotToken(env, settings = null) {
  try {
    const stored = await env.DB.get(SUPPORT_TOKEN_KEY);
    if (stored && String(stored).trim()) return String(stored).trim();
  } catch (_) {}
  if (settings && typeof settings.support_bot_token === "string" && settings.support_bot_token.trim()) {
    return settings.support_bot_token.trim();
  }
  return DEFAULT_SUPPORT_TOKEN;
}

async function saveSupportBotToken(env, token) {
  const clean = String(token || "").trim();
  await env.DB.put(SUPPORT_TOKEN_KEY, clean || DEFAULT_SUPPORT_TOKEN);
}

async function getTickets(env) {
  try {
    const db = await env.DB.get(TICKETS_KEY, "json");
    return db && typeof db === "object" ? db : {};
  } catch {
    return {};
  }
}

async function saveTickets(env, tickets) {
  await env.DB.put(TICKETS_KEY, JSON.stringify(tickets));
}

async function handleSupportWebhook(request, env, deps) {
  const { tgApi: apiFn, getSettings, saveSettings, appendWebhookLog } = deps;
  const logFn = async (entry) => {
    if (typeof appendWebhookLog === "function") await appendWebhookLog(env, entry);
  };

  try {
    const settings = typeof getSettings === "function" ? await getSettings(env) : {};
    const token = await getSupportBotToken(env, settings);
    if (!token) return new Response("OK", { status: 200 });

    const update = await request.json().catch(() => null);
    if (!update) return new Response("OK", { status: 200 });

    const tickets = await getTickets(env);
    const msg = update.message;
    const cq = update.callback_query;

    if (cq) {
      const chatId = cq.message?.chat?.id;
      const from = cq.from || {};
      const tgId = String(from.id || chatId);
      const data = String(cq.data || "");
      await apiFn(token, "answerCallbackQuery", { callback_query_id: cq.id }).catch(() => {});
      if (!chatId) return new Response("OK", { status: 200 });

      if (data === "sup_create") {
        await env.DB.put(SUPPORT_STATE_PREFIX + tgId, JSON.stringify({ action: "awaiting_ticket_message" }), { expirationTtl: 1800 });
        await apiFn(token, "sendMessage", { chat_id: chatId, text: "✍️ Напишите сообщение для техподдержки одним текстом." });
      }
      return new Response("OK", { status: 200 });
    }

    if (!msg?.text) return new Response("OK", { status: 200 });
    const chatId = msg.chat.id;
    const from = msg.from || {};
    const tgId = String(from.id || chatId);
    const username = from.username || "";
    const displayName = [from.first_name, from.last_name].filter(Boolean).join(" ") || (username ? "@" + username : "User " + tgId);
    const text = msg.text.trim();

    if (/^\/start\b/i.test(text)) {
      await apiFn(token, "sendMessage", {
        chat_id: chatId,
        text: "👋 *Техподдержка WLVPN*\n\nНажмите кнопку ниже, чтобы создать тикет.",
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: [[{ text: "🎫 Создать тикет", callback_data: "sup_create" }]] }
      });
      return new Response("OK", { status: 200 });
    }

    const isAdmin = String(from.username || "").replace(/^@/, "").toLowerCase() === SUPPORT_ADMIN_USERNAME;
    if (isAdmin && settings.support_admin_chat_id !== String(chatId)) {
      settings.support_admin_chat_id = String(chatId);
      if (typeof saveSettings === "function") await saveSettings(env, settings);
    }

    if (/^\/admin\b/i.test(text) && isAdmin) {
      const list = Object.values(tickets).filter(t => t.status !== "closed").slice(0, 15);
      const body = list.length
        ? list.map(t => "• #" + t.id + " (" + (t.username ? "@" + t.username : t.user_id) + "): " + String(t.last_message || "").slice(0, 80)).join("\n")
        : "Открытых тикетов нет.";
      await apiFn(token, "sendMessage", { chat_id: chatId, text: "📥 *Открытые тикеты:*\n\n" + body, parse_mode: "Markdown" });
      return new Response("OK", { status: 200 });
    }

    const now = Date.now();
    const ticketId = String(now).slice(-6) + "_" + Math.random().toString(36).slice(2, 5);
    const ticket = {
      id: ticketId,
      user_id: tgId,
      username,
      name: displayName,
      status: "open",
      created_at: now,
      updated_at: now,
      last_message: text,
      messages: [{ from: "user", text, ts: now }]
    };
    tickets[ticketId] = ticket;
    await saveTickets(env, tickets);
    await env.DB.delete(SUPPORT_STATE_PREFIX + tgId).catch(() => {});

    if (settings.support_admin_chat_id) {
      await apiFn(token, "sendMessage", {
        chat_id: settings.support_admin_chat_id,
        text: "🆕 *Новый тикет #" + ticketId + "* от *" + (username ? "@" + username : displayName) + "* (`" + tgId + "`):\n\n" + text,
        parse_mode: "Markdown"
      }).catch(() => {});
    }

    await apiFn(token, "sendMessage", {
      chat_id: chatId,
      text: "✅ Тикет *#" + ticketId + "* создан! Оператор скоро ответит.",
      parse_mode: "Markdown"
    });
    return new Response("OK", { status: 200 });
  } catch (e) {
    await logFn({ ok: false, event: "support_webhook_error", detail: e?.message || String(e) });
    return new Response("OK", { status: 200 });
  }
}

const DEFAULT_SOURCES = [
  "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ"
];
const DEFAULT_HWID = "40574432-BF49-2F49-9D52-10BC9728BD5C";
const DEFAULT_UA = "INCY/4.0.8/android";
const CACHE_KEY = "sub_cache";
const RAW_CACHE_KEY = "sub_raw_cache";
const SETTINGS_KEY = "admin_settings";
const SUBS_KEY = "subscriptions_db";
const WEBHOOK_LOGS_KEY = "tg_webhook_logs";
const DEFAULT_SUB_ID = "default_sub";

const MINIAPP_PROMOS_KEY = "promo_codes_db";
const MINIAPP_DAY_MS = 24 * 60 * 60 * 1000;
const MINIAPP_TRIAL_DAYS = 3;

export default {
  async fetch(request, env, ctx) {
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
          refreshCache: refresh,
          cacheKey: CACHE_KEY,
          rawCacheKey: RAW_CACHE_KEY,
          defaultSubId: DEFAULT_SUB_ID,
          supportBot: {
            getToken: (s) => getSupportBotToken(env, s),
            saveToken: (t) => saveSupportBotToken(env, t),
            getTickets: () => getTickets(env),
            saveTickets: (t) => saveTickets(env, t)
          }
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

      if ((path === "/support/webhook" || path === "/tg/support-webhook") && request.method === "POST") {
        return handleSupportWebhook(request, env, {
          tgApi,
          getSettings,
          saveSettings,
          appendWebhookLog
        });
      }

      if (path === "/app" || path === "/app/") {
        return new Response(getMiniAppHtml(), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache",
            "Expires": "0"
          }
        });
      }

      if (path.startsWith("/api/miniapp/")) {
        if (request.method === "OPTIONS") {
          return new Response(null, {
            status: 204,
            headers: {
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Methods": "POST, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type"
            }
          });
        }
        return handleMiniAppApi(request, env, url.origin, path);
      }

      const settings = await getSettings(env);
      if (!settings.global_enabled) {
        return createMessageResponse("Подписка отключена");
      }

      const ua = request.headers.get("user-agent") || "";
      if (!/happ|incy/i.test(ua)) {
        return createMessageResponse("Подписка отключена");
      }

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

      sub.devices = devices;
      await saveSubscriptions(env, subs);

      let data = await env.DB.get(CACHE_KEY, "json").catch(() => null);
      if (!data) {
        data = await refresh(env, settings.sources);
      }
      return handleSub(data.main, data.backup, sub);
    } catch (e) {
      return new Response(JSON.stringify({ error: e && e.message ? e.message : String(e) }), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" }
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
    if (!s || typeof s !== "object") {
      s = {
        global_enabled: true,
        sources: DEFAULT_SOURCES,
        admin_password: "admin123",
        tg_bot_token: "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA"
      };
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    }
    if (!Array.isArray(s.sources) || s.sources.length === 0) {
      s.sources = DEFAULT_SOURCES;
    }
    if (typeof s.global_enabled !== "boolean") {
      s.global_enabled = true;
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
    if (!subs || typeof subs !== "object") subs = {};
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
        return "<tr>" +
          "<td style='padding:8px;border-bottom:1px solid #1e293b;white-space:nowrap;color:#94a3b8'>" + esc(item.ts || "") + "</td>" +
          "<td style='padding:8px;border-bottom:1px solid #1e293b;color:" + statusColor + ";font-weight:600'>" + (item.ok === false ? "ERR" : "OK") + "</td>" +
          "<td style='padding:8px;border-bottom:1px solid #1e293b;color:#e2e8f0'>" + esc(item.event || "") + "</td>" +
          "<td style='padding:8px;border-bottom:1px solid #1e293b;color:#cbd5e1;font-family:monospace;font-size:12px;word-break:break-all'>" + esc(item.detail || "") + "</td>" +
          "</tr>";
      }).join("")
    : "<tr><td colspan='4' style='padding:16px;text-align:center;color:#64748b'>Записей пока нет</td></tr>";

  const html = "<!doctype html><html lang='ru'><head><meta charset='utf-8'><title>Webhook Log</title>" +
    "<style>body{font-family:system-ui,-apple-system,sans-serif;background:#020617;color:#e2e8f0;margin:0;padding:24px}.card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px}pre{margin:0;white-space:pre-wrap;word-break:break-all;font-size:12px;color:#93c5fd}table{width:100%;border-collapse:collapse;font-size:13px}button{background:#334155;color:#fff;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;margin-right:8px}</style></head><body>" +
    "<div class='card'><div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:12px'><h2 style='margin:0;font-size:18px'>Telegram Webhook Log (/webhook)</h2><div><button onclick='location.reload()'>Обновить</button><button onclick=\"fetch('/webhook?clear=1').then(()=>location.reload())\">Очистить</button></div></div>" +
    "<div>Token configured: <b>" + (token ? "YES" : "NO") + "</b></div><pre style='margin-top:8px'>" + esc(JSON.stringify(webhookInfo?.result || webhookInfo || {}, null, 2)) + "</pre></div>" +
    "<div class='card'><table><thead><tr style='color:#94a3b8;text-align:left'><th style='padding:8px;border-bottom:1px solid #334155'>Время</th><th style='padding:8px;border-bottom:1px solid #334155'>Статус</th><th style='padding:8px;border-bottom:1px solid #334155'>Событие</th><th style='padding:8px;border-bottom:1px solid #334155'>Детали</th></tr></thead><tbody>" + rows + "</tbody></table></div></body></html>";

  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function createMessageResponse(msg) {
  const uri = "vless://00000000-0000-0000-0000-000000000000@127.0.0.1:443?type=tcp&security=none#" + encodeURIComponent(msg);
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

function parseTgInitDataUser(initData) {
  try {
    if (!initData || typeof initData !== "string") return null;
    const params = new URLSearchParams(initData);
    const rawUser = params.get("user");
    if (!rawUser) return null;
    const user = JSON.parse(rawUser);
    if (!user || !user.id) return null;
    return {
      id: String(user.id),
      username: String(user.username || ""),
      firstName: String(user.first_name || ""),
      lastName: String(user.last_name || "")
    };
  } catch {
    return null;
  }
}

function findMiniAppSub(subs, user) {
  if (!subs || typeof subs !== "object" || !user) return null;
  for (const [id, sub] of Object.entries(subs)) {
    if (sub && String(sub.tg_id || "") === user.id) return { id, sub };
  }
  return null;
}

function serializeMiniAppState(origin, user, subs, trialUsed) {
  const found = findMiniAppSub(subs, user);
  if (!found) {
    return {
      hasSub: false,
      enabled: false,
      expireAt: 0,
      trafficUsedBytes: 0,
      maxDevices: 5,
      devices: [],
      subUrl: "",
      trialUsed: Boolean(trialUsed)
    };
  }
  const { id, sub } = found;
  const devices = normalizeSubDevices(sub).map(d => ({
    label: d.label || d.ua || "Устройство",
    enabled: d.enabled !== false,
    last_seen: d.last_seen || 0
  }));
  return {
    hasSub: true,
    enabled: sub.enabled !== false,
    expireAt: Number(sub.expire_at || 0),
    trafficUsedBytes: Number(sub.traffic_used_bytes || 0),
    maxDevices: Number(sub.max_devices || 5),
    devices,
    subUrl: origin + "/" + encodeURIComponent(id),
    trialUsed: Boolean(trialUsed || sub.trial_used)
  };
}

async function handleMiniAppApi(request, env, origin, path) {
  const corsHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders
    });
  }
  const body = await request.json().catch(() => ({}));
  const user = parseTgInitDataUser(body.initData || "");
  if (!user) {
    return new Response(JSON.stringify({ error: "Invalid Telegram initData" }), {
      status: 401,
      headers: corsHeaders
    });
  }

  const subs = await getSubscriptions(env);
  const trialKey = "trial_used_" + user.id;
  const trialUsed = Boolean(await env.DB.get(trialKey).catch(() => null));

  if (path === "/api/miniapp/state") {
    return new Response(JSON.stringify(serializeMiniAppState(origin, user, subs, trialUsed)), {
      headers: corsHeaders
    });
  }

  if (path === "/api/miniapp/trial") {
    const found = findMiniAppSub(subs, user);
    if (trialUsed || found?.sub?.trial_used) {
      return new Response(JSON.stringify({ error: "Пробный период уже использован" }), {
        status: 400,
        headers: corsHeaders
      });
    }
    const subId = found ? found.id : "tg_" + user.id;
    const now = Date.now();
    const existing = subs[subId] || {
      id: subId,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || ("User " + user.id),
      tg_id: user.id,
      tg_username: user.username,
      enabled: true,
      max_devices: 5,
      devices: [],
      expire_at: 0,
      created_at: now
    };
    const base = existing.expire_at && Number(existing.expire_at) > now ? Number(existing.expire_at) : now;
    existing.expire_at = base + MINIAPP_TRIAL_DAYS * MINIAPP_DAY_MS;
    existing.enabled = true;
    existing.trial_used = true;
    subs[subId] = existing;
    await saveSubscriptions(env, subs);
    await env.DB.put(trialKey, "1");
    return new Response(JSON.stringify({ ok: true, state: serializeMiniAppState(origin, user, subs, true) }), {
      headers: corsHeaders
    });
  }

  if (path === "/api/miniapp/promo") {
    const found = findMiniAppSub(subs, user);
    if (!found) {
      return new Response(JSON.stringify({ error: "Сначала оформите подписку или пробный доступ" }), {
        status: 400,
        headers: corsHeaders
      });
    }
    const code = String(body.code || "").toUpperCase().replace(/\s+/g, "");
    const promos = (await env.DB.get(MINIAPP_PROMOS_KEY, "json").catch(() => null)) || {};
    const promo = promos[code];
    if (!promo) {
      return new Response(JSON.stringify({ error: "Промокод не найден" }), {
        status: 404,
        headers: corsHeaders
      });
    }
    const usedBy = Array.isArray(promo.used_by) ? promo.used_by : [];
    if (usedBy.includes(user.id)) {
      return new Response(JSON.stringify({ error: "Промокод уже активирован" }), {
        status: 400,
        headers: corsHeaders
      });
    }
    const now = Date.now();
    const base = found.sub.expire_at && Number(found.sub.expire_at) > now ? Number(found.sub.expire_at) : now;
    found.sub.expire_at = base + Number(promo.days || 1) * MINIAPP_DAY_MS;
    found.sub.enabled = true;
    await saveSubscriptions(env, subs);
    promo.used_by = [...usedBy, user.id];
    promos[code] = promo;
    await env.DB.put(MINIAPP_PROMOS_KEY, JSON.stringify(promos));
    return new Response(
      JSON.stringify({ ok: true, days: Number(promo.days || 1), state: serializeMiniAppState(origin, user, subs, trialUsed) }),
      { headers: corsHeaders }
    );
  }

  if (path === "/api/miniapp/device") {
    const found = findMiniAppSub(subs, user);
    if (!found) {
      return new Response(JSON.stringify({ error: "Подписка не найдена" }), {
        status: 404,
        headers: corsHeaders
      });
    }
    const devices = normalizeSubDevices(found.sub);
    const idx = Number(body.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= devices.length) {
      return new Response(JSON.stringify({ error: "Устройство не найдено" }), {
        status: 404,
        headers: corsHeaders
      });
    }
    if (body.action === "toggle") devices[idx].enabled = devices[idx].enabled === false;
    else if (body.action === "delete") devices.splice(idx, 1);
    found.sub.devices = devices;
    await saveSubscriptions(env, subs);
    return new Response(JSON.stringify({ ok: true, state: serializeMiniAppState(origin, user, subs, trialUsed) }), {
      headers: corsHeaders
    });
  }

  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: corsHeaders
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
        "x-app-version": "4.0.8"
      },
      redirect: "manual",
      signal: ctrl.signal
    });

    if (r.status >= 300 && r.status < 400) {
      const locationHeader = r.headers.get("location");
      const targetUrl = locationHeader ? new URL(locationHeader, u.toString()).toString() : u.toString();
      const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
      r = await fetch(targetUrl, {
        headers: {
          "User-Agent": DEFAULT_UA,
          "Accept": "*/*",
          "hwid": DEFAULT_HWID,
          "x-hwid": DEFAULT_HWID,
          "x-app-version": "4.0.8",
          ...(cookie ? { Cookie: cookie } : {})
        },
        redirect: "manual",
        signal: ctrl.signal
      });
    }

    if (!r.ok) return { text: "", userinfo: null };
    return { text: await r.text(), userinfo: r.headers.get("subscription-userinfo") || null };
  } catch {
    return { text: "", userinfo: null };
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(env, sources) {
  const srcUrl = (Array.isArray(sources) && sources.find(s => typeof s === "string" && s.trim())) || DEFAULT_SOURCES[0];
  const main = await fetchSrc(srcUrl);
  const data = { main, backup: { text: "", userinfo: null }, updated_at: Date.now(), source: srcUrl };
  if (main.text) {
    await env.DB.put(CACHE_KEY, JSON.stringify(data));
    await env.DB.put(RAW_CACHE_KEY, main.text);
  }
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

function fromBase64Utf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function stripServerDescription(item) {
  if (typeof item === "string") {
    return item
      .replace(/([?&])serverDescription=[^&#]*(&?)/gi, (_, p1, p2) => (p2 ? p1 : ""))
      .replace(/[?&]#/, "#")
      .replace(/[?&]$/, "");
  }
  if (Array.isArray(item)) {
    return item.map(stripServerDescription);
  }
  if (item && typeof item === "object") {
    const out = {};
    for (const [k, v] of Object.entries(item)) {
      if (k.toLowerCase() === "serverdescription") continue;
      out[k] = stripServerDescription(v);
    }
    return out;
  }
  return item;
}

function cleanSubscriptionOutput(rawText) {
  if (!rawText) return { output: toBase64Utf8(""), contentType: "text/plain; charset=utf-8" };
  const t = rawText.trim();

  if (t.startsWith("[") || t.startsWith("{")) {
    try {
      const parsed = JSON.parse(t);
      return {
        output: JSON.stringify(stripServerDescription(parsed), null, 2),
        contentType: "application/json; charset=utf-8"
      };
    } catch {}
  }

  const compact = t.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 16) {
    try {
      const decoded = fromBase64Utf8(compact).trim();
      if (decoded.startsWith("[") || decoded.startsWith("{")) {
        const parsed = JSON.parse(decoded);
        return {
          output: toBase64Utf8(JSON.stringify(stripServerDescription(parsed))),
          contentType: "text/plain; charset=utf-8"
        };
      }
      if (/:\/\//.test(decoded)) {
        const cleaned = decoded
          .split(/\r?\n/)
          .map(line => stripServerDescription(line.trim()))
          .filter(Boolean)
          .join("\n") + "\n";
        return {
          output: toBase64Utf8(cleaned),
          contentType: "text/plain; charset=utf-8"
        };
      }
    } catch {}
  }

  if (/:\/\//.test(t)) {
    const cleaned = t
      .split(/\r?\n/)
      .map(line => stripServerDescription(line.trim()))
      .filter(Boolean)
      .join("\n") + "\n";
    return {
      output: cleaned,
      contentType: "text/plain; charset=utf-8"
    };
  }

  return { output: rawText, contentType: "text/plain; charset=utf-8" };
}

function handleSub(mainRes, backupRes, sub = null) {
  const { output, contentType } = cleanSubscriptionOutput(mainRes?.text || "");
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  const userinfo = ["upload=0", "download=0", "total=0", ...(expireSec > 0 ? ["expire=" + expireSec] : [])].join("; ");
  return new Response(output, {
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "base64:" + toBase64Utf8("WLVPN 🎄❄️"),
      "Subscription-Userinfo": userinfo
    }
  });
}

function getMiniAppHtml() {
  return `<!DOCTYPE html>
<html lang="ru" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>WLVPN ❄️ — Mini App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    :root { --bg-top:#040b1c; --bg-mid:#0a1936; --bg-bot:#071229; --glass:rgba(12,28,62,.72); --glass-border:rgba(186,230,253,.22); }
    html,body{margin:0;padding:0;min-height:100dvh;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f8fafc;background:radial-gradient(circle at 18% 8%,rgba(125,211,252,.24),transparent 44%),radial-gradient(circle at 86% 16%,rgba(224,242,254,.16),transparent 48%),linear-gradient(180deg,var(--bg-top) 0%,var(--bg-mid) 52%,var(--bg-bot) 100%);overflow-x:hidden;-webkit-tap-highlight-color:transparent}
    .glass{background:var(--glass);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid var(--glass-border);box-shadow:0 14px 36px rgba(2,8,23,.45),inset 0 1px 0 rgba(255,255,255,.12)}
    .tab-panel{transition:opacity .22s ease,transform .22s ease}
    .tab-enter{opacity:0;transform:translateY(8px)}
    .tab-active{opacity:1;transform:translateY(0)}
    .nav-indicator{position:absolute;top:0;bottom:0;left:0;width:25%;border-radius:1rem;background:linear-gradient(180deg,#fff 0%,#e0f2fe 100%);box-shadow:0 6px 20px rgba(186,230,253,.45);transition:transform .28s cubic-bezier(.22,1,.36,1);pointer-events:none}
    .garland{height:8px;background-image:radial-gradient(circle,#fff 2.4px,transparent 2.8px),radial-gradient(circle,#7dd3fc 2.4px,transparent 2.8px),radial-gradient(circle,#bae6fd 2.4px,transparent 2.8px);background-size:36px 8px;background-position:0 2px,12px 2px,24px 2px;background-repeat:repeat-x;opacity:.85;pointer-events:none}
    .ring-track{stroke:rgba(186,230,253,.18)}
    .ring-fill{stroke:#e0f2fe;stroke-linecap:round;transition:stroke-dashoffset .5s ease}
  </style>
</head>
<body class="pb-28">
  <div id="toast" class="fixed top-4 left-1/2 -translate-x-1/2 z-50 hidden max-w-[92vw] px-4 py-2.5 rounded-2xl glass border border-sky-200/40 text-xs sm:text-sm font-semibold text-white shadow-2xl pointer-events-none"></div>
  <div class="max-w-xl mx-auto px-4 pt-4 space-y-4">
    <header class="glass rounded-3xl p-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-white via-sky-200 to-blue-500 flex items-center justify-center text-slate-950 font-black text-base shrink-0 shadow-lg">❄️</div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 class="font-extrabold text-base text-white truncate">WLVPN</h1>
            <span id="statusBadge" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-400/20 text-sky-100 border border-sky-200/30">Готово</span>
          </div>
          <p id="userGreeting" class="text-xs text-sky-200/75 truncate">Telegram Mini App</p>
        </div>
      </div>
      <button type="button" data-action="refresh" class="w-10 h-10 rounded-2xl bg-sky-950/70 border border-sky-200/25 text-sky-100 flex items-center justify-center text-base">↻</button>
    </header>

    <section id="tab-home" class="tab-panel tab-active space-y-4">
      <div class="glass rounded-3xl p-5 relative overflow-hidden">
        <div class="garland -mx-5 -mt-5 mb-4"></div>
        <div class="flex items-center gap-4">
          <div class="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg class="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <circle class="ring-track" cx="48" cy="48" r="40" fill="none" stroke-width="7" />
              <circle id="daysRing" class="ring-fill" cx="48" cy="48" r="40" fill="none" stroke-width="7" stroke-dasharray="251.2" stroke-dashoffset="251.2" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span id="daysLeftNum" class="text-2xl font-black text-white leading-none">0</span>
              <span class="text-[10px] text-sky-200/75 mt-1">дней</span>
            </div>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] uppercase tracking-wider text-sky-200/70 font-semibold">Подписка</p>
            <h2 id="subHeadline" class="text-lg font-extrabold text-white mt-0.5 truncate">Нет подписки</h2>
            <p id="subExpireText" class="text-xs text-sky-200/75 mt-0.5">Оформите тариф или пробный период</p>
            <div class="mt-2.5 flex items-center gap-3 text-xs">
              <span class="px-2.5 py-1 rounded-xl bg-sky-950/75 border border-sky-200/20 text-sky-100 font-semibold">Трафик: <span class="text-white font-extrabold">∞ ГБ</span></span>
            </div>
          </div>
        </div>
        <div id="subLinkBox" class="hidden mt-4 rounded-2xl bg-sky-950/80 border border-sky-200/20 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-sky-200/75">Ссылка подписки (Happ / Incy)</span>
            <button type="button" data-action="copy-sub" class="px-3 py-1 rounded-xl bg-white text-sky-950 text-xs font-bold">Копировать</button>
          </div>
          <p id="subLinkText" class="text-xs font-mono text-sky-100 break-all select-all"></p>
        </div>
        <div id="trialBox" class="mt-4 rounded-2xl bg-sky-400/15 border border-sky-200/35 p-3.5 flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-white">❄️ Пробный период — 3 дня</p>
            <p class="text-xs text-sky-100/75 mt-0.5">Безлимит ∞ ГБ</p>
          </div>
          <button type="button" data-action="trial" class="px-3.5 py-2 rounded-2xl bg-white text-sky-950 font-extrabold text-xs shrink-0">Активировать</button>
        </div>
        <button type="button" data-action="tab" data-tab="plans" class="mt-4 w-full py-3 rounded-2xl bg-white text-sky-950 font-extrabold text-sm">Выбрать тариф</button>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <button type="button" data-action="tab" data-tab="plans" class="glass rounded-3xl p-4 text-left"><div class="text-xl mb-1.5">💳</div><div class="font-bold text-sm text-white">Тарифы</div><div class="text-xs text-sky-200/70">Карта РФ, до −20%</div></button>
        <button type="button" data-action="tab" data-tab="bonuses" class="glass rounded-3xl p-4 text-left"><div class="text-xl mb-1.5">🎟</div><div class="font-bold text-sm text-white">Бонусы</div><div class="text-xs text-sky-200/70">Коды и рефералы</div></button>
        <button type="button" data-action="tab" data-tab="profile" class="glass rounded-3xl p-4 text-left"><div class="text-xl mb-1.5">📱</div><div class="font-bold text-sm text-white">Устройства</div><div id="homeDevicesCount" class="text-xs text-sky-200/70">0 / 5 активно</div></button>
        <a href="https://t.me/snokyxyz" target="_blank" rel="noopener noreferrer" class="glass rounded-3xl p-4 text-left block"><div class="text-xl mb-1.5">💬</div><div class="font-bold text-sm text-white">Поддержка</div><div class="text-xs text-sky-200/70">@snokyxyz</div></a>
      </div>
    </section>

    <section id="tab-plans" class="tab-panel hidden space-y-3">
      <div class="glass rounded-3xl p-4"><h2 class="text-lg font-extrabold text-white">💳 Тарифы WLVPN</h2><p class="text-xs text-sky-200/75 mt-0.5">Оплата картой РФ • Безлимитный трафик ∞ ГБ</p></div>
      <div id="plansList" class="space-y-3"></div>
    </section>

    <section id="tab-bonuses" class="tab-panel hidden space-y-4">
      <div class="glass rounded-3xl p-5 space-y-4">
        <div><h2 class="text-lg font-extrabold text-white">🎟 Промокоды</h2><p class="text-xs text-sky-200/75 mt-0.5">Бонусные дни начисляются только при наличии подписки или пробного доступа</p></div>
        <div id="promoLockedBox" class="hidden rounded-2xl bg-sky-950/80 border border-sky-200/35 p-4 space-y-3">
          <p class="text-xs font-semibold text-sky-100">Сначала оформите пробный доступ или выберите тариф, чтобы не потратить промокод впустую.</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-action="trial" class="px-3.5 py-2 rounded-xl bg-white text-sky-950 text-xs font-bold">❄️ Пробный период (3 дн.)</button>
            <button type="button" data-action="tab" data-tab="plans" class="px-3.5 py-2 rounded-xl bg-sky-400/20 border border-sky-200/35 text-white text-xs font-semibold">💳 К тарифам</button>
          </div>
        </div>
        <form id="promoForm" class="space-y-3">
          <input id="promoInput" type="text" required maxlength="32" placeholder="Введите промокод" class="w-full px-4 py-3 rounded-2xl bg-sky-950/80 border border-sky-200/25 text-sm uppercase font-mono text-white" />
          <button type="submit" class="w-full py-3 rounded-2xl bg-white text-sky-950 font-extrabold text-sm">Активировать промокод</button>
        </form>
      </div>
      <div class="glass rounded-3xl p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div><h3 class="text-base font-extrabold text-white">👥 Реферальная ссылка</h3><p class="text-xs text-sky-200/75">+3 дня за приглашённого друга</p></div>
          <button type="button" data-action="copy-ref" class="px-3 py-1.5 rounded-xl bg-white text-sky-950 text-xs font-bold">Копировать</button>
        </div>
        <p id="bonusRefLinkText" class="text-xs font-mono text-sky-100 break-all bg-sky-950/80 border border-sky-200/20 rounded-2xl p-3"></p>
      </div>
    </section>

    <section id="tab-profile" class="tab-panel hidden space-y-4">
      <div class="glass rounded-3xl p-5 flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-sky-400/20 border border-sky-200/30 flex items-center justify-center text-lg font-extrabold text-white">❄️</div>
        <div class="min-w-0">
          <div id="profileName" class="text-base font-extrabold text-white truncate">Пользователь</div>
          <div id="profileId" class="text-xs font-mono text-sky-200/75">ID: —</div>
        </div>
      </div>
      <div class="glass rounded-3xl p-4 space-y-3">
        <div class="flex items-center justify-between"><h3 class="text-sm font-extrabold text-white">📱 Устройства</h3><span id="devicesLimitSubtitle" class="text-xs text-sky-200/75">0 / 5</span></div>
        <div id="devicesContainer" class="space-y-2"></div>
      </div>
    </section>
  </div>

  <nav class="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md glass rounded-3xl pt-2 pb-1.5 px-1.5 space-y-1">
    <div class="garland mx-6"></div>
    <div class="relative grid grid-cols-4 gap-1">
      <div id="navIndicator" class="nav-indicator" aria-hidden="true"></div>
      <button data-action="tab" data-tab="home" data-nav="home" type="button" class="nav-btn relative z-10 py-2 rounded-2xl text-xs font-extrabold text-sky-950">Главная</button>
      <button data-action="tab" data-tab="plans" data-nav="plans" type="button" class="nav-btn relative z-10 py-2 rounded-2xl text-xs font-semibold text-sky-100/80">Тарифы</button>
      <button data-action="tab" data-tab="bonuses" data-nav="bonuses" type="button" class="nav-btn relative z-10 py-2 rounded-2xl text-xs font-semibold text-sky-100/80">Бонусы</button>
      <button data-action="tab" data-tab="profile" data-nav="profile" type="button" class="nav-btn relative z-10 py-2 rounded-2xl text-xs font-semibold text-sky-100/80">Профиль</button>
    </div>
  </nav>

  <script>
    (function () {
      const BOT_USERNAME = "vpnwlproxy_bot";
      const SUPPORT_USERNAME = "snokyxyz";
      const PLANS = [
        { id: "1m", title: "1 месяц", period: "1 месяц", price: 120, discount: 0 },
        { id: "3m", title: "3 месяца", period: "3 месяца", price: 342, discount: 5 },
        { id: "6m", title: "6 месяцев", period: "6 месяцев", price: 648, discount: 10 },
        { id: "9m", title: "9 месяцев", period: "9 месяцев", price: 918, discount: 15 },
        { id: "12m", title: "12 месяцев", period: "12 месяцев", price: 1152, discount: 20 }
      ];
      const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
      if (tg) {
        try { tg.ready(); } catch (_) {}
        try { tg.expand(); } catch (_) {}
      }
      const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
      let activeTab = "home";
      let state = { hasSub:false, enabled:false, expireAt:0, trafficUsedBytes:0, maxDevices:5, devices:[], subUrl:"", trialUsed:false };

      function showToast(msg, isError){
        const el = document.getElementById("toast");
        if (!el) return;
        el.textContent = msg;
        el.className = "fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-2xl glass border text-xs sm:text-sm font-semibold text-white shadow-2xl pointer-events-none " + (isError ? "border-rose-300/60 text-rose-100" : "border-sky-200/50 text-white");
        el.classList.remove("hidden");
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => el.classList.add("hidden"), 2800);
      }

      async function copyText(text, label){
        if (!text) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            throw new Error("no clipboard");
          }
        } catch (_) {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          document.body.removeChild(ta);
        }
        showToast(label || "Скопировано");
      }

      async function api(endpoint, payload){
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.assign({ initData: (tg && tg.initData) || "" }, payload || {}))
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Ошибка");
        return data;
      }

      function fmtDate(ts){
        if (!ts) return "бессрочно";
        const d = new Date(Number(ts));
        return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
      }

      function updateNavIndicator(tab){
        const order = ["home","plans","bonuses","profile"];
        const idx = Math.max(0, order.indexOf(tab));
        const ind = document.getElementById("navIndicator");
        if (ind) ind.style.transform = "translateX(" + (idx * 100) + "%)";
      }

      function switchTab(tab){
        if (!["home","plans","bonuses","profile"].includes(tab)) tab = "home";
        activeTab = tab;
        for (const id of ["home","plans","bonuses","profile"]){
          const el = document.getElementById("tab-" + id);
          if (!el) continue;
          if (id === tab){
            el.classList.remove("hidden");
            el.classList.add("tab-active");
          } else {
            el.classList.add("hidden");
            el.classList.remove("tab-active");
          }
        }
        document.querySelectorAll(".nav-btn").forEach(btn => {
          const isActive = btn.dataset.nav === tab;
          btn.className = "nav-btn relative z-10 py-2 rounded-2xl text-xs transition-colors " + (isActive ? "font-extrabold text-sky-950" : "font-semibold text-sky-100/80");
        });
        updateNavIndicator(tab);
      }

      function renderAll(){
        const uid = (tgUser && tgUser.id) || "guest";
        const fullName = tgUser ? ([tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") || "Пользователь") : "Пользователь";
        const refUrl = "https://t.me/" + BOT_USERNAME + "?start=ref_" + uid;
        document.getElementById("userGreeting").textContent = (tgUser && tgUser.first_name) ? (tgUser.first_name + (tgUser.username ? " (@" + tgUser.username + ")" : "")) : "Telegram Mini App";
        document.getElementById("profileName").textContent = fullName;
        document.getElementById("profileId").textContent = "ID: " + uid;
        document.getElementById("bonusRefLinkText").textContent = refUrl;

        const badge = document.getElementById("statusBadge");
        const headline = document.getElementById("subHeadline");
        const expireEl = document.getElementById("subExpireText");
        const linkBox = document.getElementById("subLinkBox");
        const ring = document.getElementById("daysRing");
        const daysNum = document.getElementById("daysLeftNum");
        const circumference = 251.2;

        if (!state.hasSub){
          badge.textContent = "Нет подписки";
          headline.textContent = "Нет подписки";
          expireEl.textContent = "Активируйте пробный период или тариф";
          linkBox.classList.add("hidden");
          daysNum.textContent = "0";
          ring.style.strokeDashoffset = String(circumference);
        } else {
          const now = Date.now(), expMs = Number(state.expireAt || 0);
          const isExpired = expMs > 0 && expMs <= now;
          const daysLeft = expMs > now ? Math.max(1, Math.ceil((expMs - now) / 86400000)) : 0;
          badge.textContent = !state.enabled ? "Выключена" : (isExpired ? "Истекла" : "Активна");
          headline.textContent = !state.enabled ? "Подписка отключена" : (isExpired ? "Срок истёк" : "Подписка активна");
          expireEl.textContent = "До: " + fmtDate(expMs);
          linkBox.classList.remove("hidden");
          document.getElementById("subLinkText").textContent = state.subUrl || (location.origin + "/tg_" + uid);
          daysNum.textContent = String(daysLeft);
          ring.style.strokeDashoffset = String(circumference * (1 - Math.min(1, daysLeft / 30)));
        }

        document.getElementById("trialBox").classList.toggle("hidden", Boolean(state.hasSub || state.trialUsed));
        const locked = !state.hasSub;
        document.getElementById("promoLockedBox").classList.toggle("hidden", !locked);
        document.getElementById("promoForm").classList.toggle("opacity-50", locked);
        document.getElementById("promoForm").classList.toggle("pointer-events-none", locked);

        document.getElementById("plansList").innerHTML = PLANS.map(p => {
          const msg = "Я хочу купить подписку на " + p.period + " за " + p.price + " рублей";
          const url = "https://t.me/" + SUPPORT_USERNAME + "?text=" + encodeURIComponent(msg);
          const disc = p.discount ? ' <span class="text-xs text-sky-200 font-semibold">−' + p.discount + "%</span>" : "";
          return '<div class="glass rounded-3xl p-4 flex items-center justify-between gap-3"><div><div class="font-bold text-base text-white">' + p.title + disc + '</div><div class="text-xs text-sky-200/70">До 5 устройств • ∞ ГБ</div></div><a href="' + url + '" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-2xl bg-white text-sky-950 font-extrabold text-xs shrink-0">' + p.price + ' ₽</a></div>';
        }).join("");

        const devs = state.devices || [];
        const active = devs.filter(d => d.enabled !== false).length;
        const maxDev = state.maxDevices || 5;
        document.getElementById("homeDevicesCount").textContent = active + " / " + maxDev + " активно";
        document.getElementById("devicesLimitSubtitle").textContent = active + " / " + maxDev;
        document.getElementById("devicesContainer").innerHTML = devs.length
          ? devs.map((d,i)=>'<div class="rounded-2xl bg-sky-950/75 border border-sky-200/20 p-3.5 flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-sm font-bold text-white truncate">' + (d.enabled===false?"⚪":"❄️") + ' ' + (d.label||"Устройство") + '</div><div class="text-[11px] text-sky-200/70">' + fmtDate(d.last_seen) + '</div></div><div class="flex gap-1.5 shrink-0"><button type="button" data-action="dev" data-index="' + i + '" data-dev-action="toggle" class="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-sky-900/90 border border-sky-200/25 text-white">' + (d.enabled===false?"Вкл":"Выкл") + '</button><button type="button" data-action="dev" data-index="' + i + '" data-dev-action="delete" class="px-2.5 py-1.5 rounded-xl text-xs bg-rose-500/20 border border-rose-300/30 text-rose-100">🗑</button></div></div>').join("")
          : '<div class="rounded-2xl bg-sky-950/60 border border-sky-200/15 p-5 text-center text-xs text-sky-200/70">Устройств пока нет</div>';
      }

      async function refreshState(notify){
        renderAll();
        if (!tg || !tg.initData) return;
        try {
          state = await api("/api/miniapp/state");
          renderAll();
          if (notify) showToast("Обновлено");
        } catch (e) {
          renderAll();
          if (notify) showToast(e.message, true);
        }
      }

      document.addEventListener("click", async function (ev) {
        const btn = ev.target.closest("[data-action]");
        if (!btn) return;
        const action = btn.dataset.action;
        if (action === "tab") {
          switchTab(btn.dataset.tab || "home");
        } else if (action === "refresh") {
          await refreshState(true);
        } else if (action === "trial") {
          try {
            const d = await api("/api/miniapp/trial");
            state = d.state;
            renderAll();
            showToast("❄️ Пробный период активирован!");
          } catch (e) { showToast(e.message, true); }
        } else if (action === "copy-sub") {
          await copyText(document.getElementById("subLinkText")?.textContent || "", "Ссылка скопирована");
        } else if (action === "copy-ref") {
          await copyText(document.getElementById("bonusRefLinkText")?.textContent || "", "Реферальная ссылка скопирована");
        } else if (action === "dev") {
          try {
            const d = await api("/api/miniapp/device", { index: Number(btn.dataset.index), action: btn.dataset.devAction });
            state = d.state;
            renderAll();
            showToast("Обновлено");
          } catch (e) { showToast(e.message, true); }
        }
      });

      document.getElementById("promoForm")?.addEventListener("submit", async function (e) {
        e.preventDefault();
        const input = document.getElementById("promoInput");
        try {
          const d = await api("/api/miniapp/promo", { code: input.value.trim() });
          state = d.state;
          input.value = "";
          renderAll();
          showToast("🎟 Активировано (+" + d.days + " дн.)");
        } catch (err) { showToast(err.message, true); }
      });

      updateNavIndicator(activeTab);
      refreshState(false);
    })();
  </script>
</body>
</html>`;
}
