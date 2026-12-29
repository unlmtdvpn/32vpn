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

      // 3.1. Telegram Mini App HTML (/app)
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

      // 3.2. API для Telegram Mini App (без админки)
      if (path.startsWith("/api/miniapp/")) {
        return handleMiniAppApi(request, env, url.origin, path);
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

      await saveSubscriptions(env, subs);

      // 8. Получение кэшированных конфигов или обновление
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

// ====== Mini App KV API ======
const MINIAPP_PROMOS_KEY = "promo_codes_db";
const MINIAPP_DAY_MS = 24 * 60 * 60 * 1000;
const MINIAPP_TRIAL_DAYS = 3;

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
    if (!sub || typeof sub !== "object") continue;
    if (String(sub.tg_id || "") === user.id) return { id, sub };
  }
  const uname = user.username.replace(/^@/, "").toLowerCase();
  if (uname) {
    for (const [id, sub] of Object.entries(subs)) {
      if (!sub || typeof sub !== "object") continue;
      const sUname = String(sub.tg_username || "").replace(/^@/, "").toLowerCase();
      if (sUname && sUname === uname) return { id, sub };
    }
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
    subUrl: `${origin}/${encodeURIComponent(id)}`,
    trialUsed: Boolean(trialUsed || sub.trial_used)
  };
}

async function handleMiniAppApi(request, env, origin, path) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const user = parseTgInitDataUser(body.initData || "");
  if (!user) {
    return new Response(JSON.stringify({ error: "Invalid Telegram initData" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }

  const subs = await getSubscriptions(env);
  const trialKey = `trial_used_${user.id}`;
  const trialUsed = Boolean(await env.DB.get(trialKey));

  if (path === "/api/miniapp/state") {
    return new Response(JSON.stringify(serializeMiniAppState(origin, user, subs, trialUsed)), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  if (path === "/api/miniapp/trial") {
    const found = findMiniAppSub(subs, user);
    if (trialUsed || found?.sub?.trial_used) {
      return new Response(JSON.stringify({ error: "Пробный период уже использован" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    const subId = found ? found.id : `tg_${user.id}`;
    const now = Date.now();
    const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || (user.username ? `@${user.username}` : `User ${user.id}`);
    const existing = subs[subId] || {
      id: subId,
      name: displayName,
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

    return new Response(JSON.stringify({
      ok: true,
      state: serializeMiniAppState(origin, user, subs, true)
    }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  if (path === "/api/miniapp/promo") {
    const found = findMiniAppSub(subs, user);
    if (!found) {
      return new Response(JSON.stringify({ error: "Сначала оформите подписку или пробный доступ" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    const code = String(body.code || "").toUpperCase().replace(/\s+/g, "");
    const promos = (await env.DB.get(MINIAPP_PROMOS_KEY, "json")) || {};
    const promo = promos[code];
    if (!promo) {
      return new Response(JSON.stringify({ error: "Промокод не найден" }), {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    const usedBy = Array.isArray(promo.used_by) ? promo.used_by : [];
    if (usedBy.includes(user.id)) {
      return new Response(JSON.stringify({ error: "Промокод уже активирован" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    if (usedBy.length >= Number(promo.max_uses || 1)) {
      return new Response(JSON.stringify({ error: "Лимит активаций исчерпан" }), {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" }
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

    return new Response(JSON.stringify({
      ok: true,
      days: Number(promo.days || 1),
      state: serializeMiniAppState(origin, user, subs, trialUsed)
    }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  if (path === "/api/miniapp/device") {
    const found = findMiniAppSub(subs, user);
    if (!found) {
      return new Response(JSON.stringify({ error: "Подписка не найдена" }), {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    const devices = normalizeSubDevices(found.sub);
    const idx = Number(body.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= devices.length) {
      return new Response(JSON.stringify({ error: "Устройство не найдено" }), {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    if (body.action === "toggle") {
      devices[idx].enabled = devices[idx].enabled === false;
    } else if (body.action === "delete") {
      devices.splice(idx, 1);
    }
    await saveSubscriptions(env, subs);

    return new Response(JSON.stringify({
      ok: true,
      state: serializeMiniAppState(origin, user, subs, trialUsed)
    }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function getMiniAppHtml() {
  return `<!DOCTYPE html>
<html lang="ru" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>WLVPN 🎄❄️ — Mini App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:radial-gradient(circle at 15% 10%,rgba(56,189,248,.18),transparent 42%),radial-gradient(circle at 85% 20%,rgba(129,140,248,.18),transparent 45%),linear-gradient(180deg,#050814 0%,#0b1226 100%);color:#f8fafc;min-height:100dvh}
    .glass{background:rgba(15,23,42,.72);backdrop-filter:blur(18px);border:1px solid rgba(148,163,184,.16)}
  </style>
</head>
<body class="pb-24">
  <div id="toast" class="fixed top-4 left-1/2 -translate-x-1/2 z-50 hidden max-w-[92vw] px-4 py-2.5 rounded-2xl glass border border-sky-400/40 text-sm font-medium text-sky-100 shadow-2xl"></div>
  <div class="max-w-xl mx-auto px-4 pt-5 space-y-4">
    <header class="glass rounded-3xl p-4 flex items-center justify-between gap-3 shadow-xl">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-emerald-400 flex items-center justify-center text-slate-950 font-extrabold text-lg shrink-0">WL</div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h1 class="font-bold text-base truncate">WLVPN 🎄❄️</h1>
            <span id="statusBadge" class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300">Загрузка</span>
          </div>
          <p id="userGreeting" class="text-xs text-slate-400 truncate">Telegram Mini App</p>
        </div>
      </div>
      <button type="button" onclick="refreshState(true)" class="p-2.5 rounded-2xl bg-slate-900/80 border border-slate-700/60 text-slate-300">↻</button>
    </header>

    <section id="tab-home" class="space-y-4">
      <div class="glass rounded-3xl p-5 shadow-xl space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-wider text-slate-400 font-semibold">Текущий статус</p>
            <h2 id="subHeadline" class="text-xl font-extrabold text-white mt-1">Нет подписки</h2>
            <p id="subExpireText" class="text-xs text-slate-400 mt-0.5">Оформите тариф или пробный период</p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-[11px] text-slate-400">Трафик</p>
            <p id="trafficValue" class="text-base font-bold text-emerald-300">∞ ГБ</p>
          </div>
        </div>
        <div id="subLinkBox" class="hidden rounded-2xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-400">Ссылка подписки (Happ / Incy)</span>
            <button type="button" onclick="copySubLink()" class="px-2.5 py-1 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-semibold">Копировать</button>
          </div>
          <p id="subLinkText" class="text-xs font-mono text-sky-200 break-all select-all"></p>
        </div>
        <div id="trialBox" class="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-4 flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-white">🎁 Пробный период — 3 дня</p>
            <p class="text-xs text-slate-300 mt-0.5">Безлимитный трафик ∞ ГБ</p>
          </div>
          <button type="button" onclick="claimTrial()" class="px-3.5 py-2 rounded-2xl bg-emerald-400 text-slate-950 font-bold text-xs shrink-0">Активировать</button>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <button type="button" onclick="switchTab('plans')" class="glass rounded-3xl p-4 text-left"><div class="text-2xl mb-1.5">🛒</div><div class="font-bold text-sm">Тарифы</div><div class="text-xs text-slate-400">Карта РФ, до −20%</div></button>
        <button type="button" onclick="switchTab('promo')" class="glass rounded-3xl p-4 text-left"><div class="text-2xl mb-1.5">🎟</div><div class="font-bold text-sm">Промокоды</div><div class="text-xs text-slate-400">Бонусные дни</div></button>
        <button type="button" onclick="switchTab('devices')" class="glass rounded-3xl p-4 text-left"><div class="text-2xl mb-1.5">📱</div><div class="font-bold text-sm">Устройства</div><div id="homeDevicesCount" class="text-xs text-slate-400">0 / 5 активно</div></button>
        <button type="button" onclick="switchTab('ref')" class="glass rounded-3xl p-4 text-left"><div class="text-2xl mb-1.5">👥</div><div class="font-bold text-sm">Рефералы</div><div class="text-xs text-slate-400">+3 дня за друга</div></button>
      </div>
    </section>

    <section id="tab-plans" class="hidden space-y-3">
      <div class="glass rounded-3xl p-4"><h2 class="text-lg font-extrabold">🛒 Тарифы WLVPN</h2><p class="text-xs text-slate-400 mt-0.5">Оплата картой РФ через @snokyxyz</p></div>
      <div id="plansList" class="space-y-3"></div>
    </section>

    <section id="tab-promo" class="hidden space-y-4">
      <div class="glass rounded-3xl p-5 space-y-4">
        <h2 class="text-lg font-extrabold">🎟 Активация промокода</h2>
        <div id="promoLockedBox" class="hidden rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4 space-y-3">
          <p class="text-sm font-semibold text-amber-200">Сначала оформите пробный доступ или выберите тариф</p>
          <div class="flex gap-2">
            <button type="button" onclick="claimTrial()" class="px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold">🎁 Пробный период (3 дн.)</button>
            <button type="button" onclick="switchTab('plans')" class="px-3.5 py-2 rounded-xl bg-sky-500/20 text-sky-200 text-xs font-semibold">🛒 К тарифам</button>
          </div>
        </div>
        <form id="promoForm" onsubmit="redeemPromo(event)" class="space-y-3">
          <input id="promoInput" type="text" required maxlength="32" placeholder="Введите промокод" class="w-full px-4 py-3 rounded-2xl bg-slate-950/80 border border-slate-700 text-sm uppercase font-mono text-white" />
          <button type="submit" class="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 font-extrabold text-sm">Активировать</button>
        </form>
      </div>
    </section>

    <section id="tab-devices" class="hidden space-y-3">
      <div class="glass rounded-3xl p-4"><h2 class="text-lg font-extrabold">📱 Мои устройства</h2><p id="devicesLimitSubtitle" class="text-xs text-slate-400">0 из 5 подключено</p></div>
      <div id="devicesContainer" class="space-y-2.5"></div>
    </section>

    <section id="tab-ref" class="hidden space-y-4">
      <div class="glass rounded-3xl p-5 space-y-3">
        <h2 class="text-lg font-extrabold">👥 Реферальная система</h2>
        <p id="refLinkText" class="text-xs font-mono text-sky-200 break-all bg-slate-950/70 p-3 rounded-2xl border border-slate-800"></p>
        <button type="button" onclick="copyRefLink()" class="w-full py-2.5 rounded-xl bg-slate-800 text-xs font-bold">Копировать ссылку</button>
      </div>
    </section>
  </div>

  <nav class="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md glass rounded-3xl p-1.5 grid grid-cols-4 gap-1">
    <button data-nav="home" type="button" onclick="switchTab('home')" class="nav-btn py-2 rounded-2xl text-xs font-semibold bg-sky-500/20 text-sky-300">🏠 Главная</button>
    <button data-nav="plans" type="button" onclick="switchTab('plans')" class="nav-btn py-2 rounded-2xl text-xs font-semibold text-slate-400">🛒 Тарифы</button>
    <button data-nav="promo" type="button" onclick="switchTab('promo')" class="nav-btn py-2 rounded-2xl text-xs font-semibold text-slate-400">🎟 Коды</button>
    <button data-nav="devices" type="button" onclick="switchTab('devices')" class="nav-btn py-2 rounded-2xl text-xs font-semibold text-slate-400">📱 Девайсы</button>
  </nav>

  <script>
    const BOT_USERNAME = "vpnwlproxy_bot";
    const SUPPORT_USERNAME = "snokyxyz";
    const PLANS = [
      { id: "1m", title: "1 месяц", period: "1 месяц", price: 120, discount: 0 },
      { id: "3m", title: "3 месяца", period: "3 месяца", price: 342, discount: 5 },
      { id: "6m", title: "6 месяцев", period: "6 месяцев", price: 648, discount: 10 },
      { id: "9m", title: "9 месяцев", period: "9 месяцев", price: 918, discount: 15 },
      { id: "12m", title: "12 месяцев", period: "12 месяцев", price: 1152, discount: 20 }
    ];
    const tg = window.Telegram?.WebApp || null;
    if (tg) { tg.ready(); tg.expand(); }
    const tgUser = tg?.initDataUnsafe?.user || null;
    let state = { hasSub:false, enabled:false, expireAt:0, trafficUsedBytes:0, maxDevices:5, devices:[], subUrl:"", trialUsed:false };

    function showToast(msg, isError=false){
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.className = "fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-2xl glass text-sm font-medium border " + (isError ? "border-rose-400/50 text-rose-200" : "border-sky-400/50 text-sky-100");
      el.classList.remove("hidden");
      setTimeout(()=>el.classList.add("hidden"), 2800);
    }

    async function api(endpoint, payload={}){
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: tg?.initData || "", ...payload })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      return data;
    }

    async function refreshState(notify=false){
      if (!tg?.initData) { renderAll(); return; }
      try {
        state = await api("/api/miniapp/state");
        renderAll();
        if (notify) showToast("Обновлено");
      } catch (e) {
        renderAll();
        if (notify) showToast(e.message, true);
      }
    }

    function fmtDate(ts){
      if (!ts) return "бессрочно";
      const d = new Date(Number(ts));
      return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
    }

    function renderAll(){
      const uid = tgUser?.id || "guest";
      document.getElementById("userGreeting").textContent = tgUser?.first_name ? (tgUser.first_name + (tgUser.username ? " (@" + tgUser.username + ")" : "")) : "Откройте через Telegram";
      document.getElementById("refLinkText").textContent = "https://t.me/" + BOT_USERNAME + "?start=ref_" + uid;
      const badge = document.getElementById("statusBadge");
      const headline = document.getElementById("subHeadline");
      const expireEl = document.getElementById("subExpireText");
      const linkBox = document.getElementById("subLinkBox");
      if (!state.hasSub){
        badge.textContent = "Нет подписки"; headline.textContent = "Нет подписки"; expireEl.textContent = "Активируйте пробный период или тариф"; linkBox.classList.add("hidden");
      } else {
        const exp = state.expireAt && Number(state.expireAt) <= Date.now();
        badge.textContent = !state.enabled ? "Выключена" : (exp ? "Истекла" : "Активна");
        headline.textContent = !state.enabled ? "Подписка отключена" : (exp ? "Срок истёк" : "Подписка активна");
        expireEl.textContent = "До: " + fmtDate(state.expireAt);
        linkBox.classList.remove("hidden");
        document.getElementById("subLinkText").textContent = state.subUrl || (location.origin + "/tg_" + uid);
      }
      document.getElementById("trafficValue").textContent = "∞ ГБ";
      document.getElementById("trialBox").classList.toggle("hidden", Boolean(state.hasSub || state.trialUsed));
      const locked = !state.hasSub;
      document.getElementById("promoLockedBox").classList.toggle("hidden", !locked);
      document.getElementById("promoForm").classList.toggle("opacity-50", locked);
      document.getElementById("promoForm").classList.toggle("pointer-events-none", locked);

      document.getElementById("plansList").innerHTML = PLANS.map(p => {
        const msg = "Я хочу купить подписку на " + p.period + " за " + p.price + " рублей";
        const url = "https://t.me/" + SUPPORT_USERNAME + "?text=" + encodeURIComponent(msg);
        const disc = p.discount ? " <span class=\\"text-xs text-emerald-300\\">−" + p.discount + "%</span>" : "";
        return "<div class=\\"glass rounded-3xl p-4 flex items-center justify-between gap-3\\"><div><div class=\\"font-bold text-base\\">" + p.title + disc + "</div><div class=\\"text-xs text-slate-400\\">До 5 устройств · ∞ ГБ</div></div><a href=\\"" + url + "\\" target=\\"_blank\\" class=\\"px-4 py-2.5 rounded-2xl bg-sky-400 text-slate-950 font-extrabold text-xs\\">" + p.price + " ₽</a></div>";
      }).join("");

      const devs = state.devices || [];
      const active = devs.filter(d => d.enabled !== false).length;
      document.getElementById("homeDevicesCount").textContent = active + " / " + (state.maxDevices || 5) + " активно";
      document.getElementById("devicesLimitSubtitle").textContent = active + " из " + (state.maxDevices || 5) + " подключено";
      document.getElementById("devicesContainer").innerHTML = devs.length ? devs.map((d,i)=>"<div class=\\"glass rounded-2xl p-3.5 flex items-center justify-between gap-3\\"><div><div class=\\"text-sm font-bold\\">" + (d.enabled===false?"🔴":"🟢") + " " + (d.label||"Устройство") + "</div><div class=\\"text-[11px] text-slate-400\\">" + fmtDate(d.last_seen) + "</div></div><div class=\\"flex gap-1.5\\"><button type=\\"button\\" onclick=\\"devAction(" + i + ",'toggle')\\" class=\\"px-2.5 py-1.5 rounded-xl text-xs bg-slate-800\\">" + (d.enabled===false?"Вкл":"Выкл") + "</button><button type=\\"button\\" onclick=\\"devAction(" + i + ",'delete')\\" class=\\"px-2.5 py-1.5 rounded-xl text-xs bg-rose-500/20 text-rose-300\\">🗑</button></div></div>").join("") : "<div class=\\"glass rounded-3xl p-6 text-center text-xs text-slate-400\\">Устройств пока нет</div>";
    }

    async function claimTrial(){
      try { const d = await api("/api/miniapp/trial"); state = d.state; renderAll(); showToast("🎁 Пробный период активирован!"); } catch(e){ showToast(e.message,true); }
    }
    async function redeemPromo(e){
      e.preventDefault();
      const input = document.getElementById("promoInput");
      try { const d = await api("/api/miniapp/promo",{code:input.value.trim()}); state = d.state; input.value=""; renderAll(); showToast("🎟 Активировано (+" + d.days + " дн.)"); } catch(err){ showToast(err.message,true); }
    }
    async function devAction(index, action){
      try { const d = await api("/api/miniapp/device",{index,action}); state = d.state; renderAll(); showToast("Обновлено"); } catch(e){ showToast(e.message,true); }
    }
    function switchTab(tab){
      for (const id of ["home","plans","promo","devices","ref"]) document.getElementById("tab-" + id).classList.toggle("hidden", id!==tab);
      document.querySelectorAll(".nav-btn").forEach(b=>b.className="nav-btn py-2 rounded-2xl text-xs font-semibold "+(b.dataset.nav===tab?"bg-sky-500/20 text-sky-300":"text-slate-400"));
    }
    function copySubLink(){ navigator.clipboard?.writeText(document.getElementById("subLinkText").textContent); showToast("Ссылка скопирована"); }
    function copyRefLink(){ navigator.clipboard?.writeText(document.getElementById("refLinkText").textContent); showToast("Реферальная ссылка скопирована"); }
    refreshState(false);
  </script>
</body>
</html>`;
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

  // Безлимитный Subscription-Userinfo (total=0 понимают Happ / Incy)
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  const userinfo = [
    "upload=0",
    "download=0",
    "total=0",
    ...(expireSec > 0 ? [`expire=${expireSec}`] : [])
  ].join("; ");

  return new Response(output, {
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "base64:" + toBase64Utf8("WLVPN 🎄❄️"),
      "Subscription-Userinfo": userinfo
    }
  });
}