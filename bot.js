export const BOT_PLANS = [
  { id: "1m", title: "1 месяц", period: "1 месяц", days: 30, price: 120, discount: 0 },
  { id: "3m", title: "3 месяца", period: "3 месяца", days: 90, price: 342, discount: 5 },
  { id: "6m", title: "6 месяцев", period: "6 месяцев", days: 180, price: 648, discount: 10 },
  { id: "9m", title: "9 месяцев", period: "9 месяцев", days: 270, price: 918, discount: 15 },
  { id: "12m", title: "12 месяцев", period: "12 месяцев", days: 365, price: 1152, discount: 20 }
];

export const ADMIN_USERNAME = "snokyxyz";
export const TG_SUPPORT_USERNAME = "snokyxyz";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
export const TRIAL_DAYS = 3;

export const TELEGRAM_PROXY = {
  type: "WEB-прокси",
  country: "Великобритания",
  server: "ai.profitscheck.com",
  secret: "dd0938fbefb860322fe035e5adf8f85084",
  webUrl: "https://vpn.snokyhosting.space/app"
};

const TG_STATE_PREFIX = "tg_state_";
const TG_PROXY_PREFIX = "tg_proxy_";
const PROMOS_KEY = "promo_codes_db";
const DAY_MS = 24 * 60 * 60 * 1000;
const GB_BYTES = 1024 * 1024 * 1024;

const RAW_IMAGES = {
  main: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image1.png",
  ref: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image2.png",
  plans: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image3.png",
  terms: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image4.png"
};

export async function tgApi(token, method, payload) {
  const url = "https://api.telegram.org/bot" + token + "/" + method;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  try {
    return await res.json();
  } catch {
    return { ok: false, description: "Invalid JSON from Telegram API" };
  }
}

function isAdminUser(from) {
  const uname = String(from?.username || "").replace(/^@/, "").toLowerCase();
  return uname === ADMIN_USERNAME.toLowerCase();
}

export function detectDeviceModel(ua) {
  const s = String(ua || "");
  if (/iphone/i.test(s)) return "iPhone";
  if (/ipad/i.test(s)) return "iPad";
  if (/android/i.test(s)) {
    const m = s.match(/;\s*([^;)]+)\s+Build/i);
    return m ? m[1].trim().slice(0, 32) : "Android";
  }
  if (/windows/i.test(s)) return "Windows PC";
  if (/macintosh|mac os x/i.test(s)) return "Mac";
  if (/linux/i.test(s)) return "Linux";
  return "Устройство";
}

export function normalizeSubDevices(sub) {
  if (!sub || typeof sub !== "object") return [];
  if (!Array.isArray(sub.devices)) sub.devices = [];
  return sub.devices;
}

export function findSubByTgUser(subs, username, userId) {
  if (!subs || typeof subs !== "object") return null;
  const uid = String(userId || "");
  const uname = String(username || "").replace(/^@/, "").toLowerCase();

  for (const [id, sub] of Object.entries(subs)) {
    if (!sub || typeof sub !== "object") continue;
    if (uid && String(sub.tg_id || "") === uid) return { id, sub };
  }
  if (uname) {
    for (const [id, sub] of Object.entries(subs)) {
      if (!sub || typeof sub !== "object") continue;
      const subUname = String(sub.tg_username || "").replace(/^@/, "").toLowerCase();
      if (subUname && subUname === uname) return { id, sub };
    }
  }
  return null;
}

function formatBytes(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b >= GB_BYTES) return (b / GB_BYTES).toFixed(2) + " ГБ";
  return Math.round(b / (1024 * 1024)) + " МБ";
}

function formatUnlimitedTraffic(sub) {
  const used = Number(sub?.traffic_used_bytes || 0);
  if (used > 0) {
    return formatBytes(used) + " / ∞ ГБ";
  }
  return "∞ ГБ";
}

function formatExpire(ts) {
  if (!ts) return "бессрочно";
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeTgMarkdown(str) {
  return String(str || "").replace(/[_*`[\]]/g, "\\$&");
}

async function getUserState(env, tgId) {
  try {
    return await env.DB.get(TG_STATE_PREFIX + tgId, "json");
  } catch {
    return null;
  }
}

async function setUserState(env, tgId, state) {
  await env.DB.put(TG_STATE_PREFIX + tgId, JSON.stringify(state), {
    expirationTtl: 900
  });
}

async function clearUserState(env, tgId) {
  await env.DB.delete(TG_STATE_PREFIX + tgId);
}

async function getPromos(env) {
  try {
    const db = await env.DB.get(PROMOS_KEY, "json");
    return db && typeof db === "object" ? db : {};
  } catch {
    return {};
  }
}

async function savePromos(env, promos) {
  await env.DB.put(PROMOS_KEY, JSON.stringify(promos));
}

function getMainKeyboard(hasSub) {
  const rows = [
    [
      { text: "🛒 Тарифы", callback_data: "menu_plans" },
      { text: "📋 Моя подписка", callback_data: "menu_sub" }
    ],
    [
      { text: "🎟 Промокоды", callback_data: "menu_promo" },
      { text: "👥 Реферальная система", callback_data: "menu_ref" }
    ],
    [
      { text: "🌐 Telegram Proxy", callback_data: "menu_proxy" }
    ],
    ...(hasSub
      ? []
      : [[{ text: "🎁 Пробный период (" + TRIAL_DAYS + " дн.)", callback_data: "claim_trial" }]]),
    [
      { text: "📄 Соглашение", callback_data: "menu_terms" }
    ]
  ];
  return { inline_keyboard: rows };
}

function getPlansKeyboard() {
  return {
    inline_keyboard: [
      ...BOT_PLANS.map(p => [{ text: p.title + " — " + p.price + " ₽", callback_data: "buy_" + p.id }]),
      [{ text: "⬅️ Назад", callback_data: "menu_main" }]
    ]
  };
}

function getProxyKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "✅ Применить WEB-прокси", callback_data: "apply_proxy" }],
      [{ text: "⬅️ Назад", callback_data: "menu_main" }]
    ]
  };
}

function getMySubKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📱 Мои устройства", callback_data: "menu_devices" }],
      [{ text: "🛒 Продлить тариф", callback_data: "menu_plans" }],
      [{ text: "⬅️ Назад", callback_data: "menu_main" }]
    ]
  };
}

function getDevicesListKeyboard(devices) {
  const rows = devices.map((d, idx) => {
    const icon = d.enabled === false ? "🔴" : "🟢";
    const label = String(d.label || "Устройство").slice(0, 24);
    return [{ text: icon + " " + label, callback_data: "dev_sel_" + idx }];
  });
  rows.push([{ text: "⬅️ Назад", callback_data: "menu_sub" }]);
  return { inline_keyboard: rows };
}

function getDeviceActionKeyboard(idx, isEnabled) {
  return {
    inline_keyboard: [
      [{ text: "✏️ Переименовать", callback_data: "dev_ren_" + idx }],
      [{ text: isEnabled ? "⛔ Отключить" : "✅ Включить", callback_data: "dev_tgl_" + idx }],
      [{ text: "🗑 Удалить", callback_data: "dev_del_" + idx }],
      [{ text: "⬅️ К списку", callback_data: "menu_devices" }]
    ]
  };
}

function getAdminMainKeyboard(globalEnabled) {
  return {
    inline_keyboard: [
      [{ text: globalEnabled ? "🟢 Подписки: ВКЛ" : "🔴 Подписки: ВЫКЛ", callback_data: "adm_toggle_global" }],
      [
        { text: "👥 Пользователи", callback_data: "adm_users_0" },
        { text: "🎟 Промокоды", callback_data: "adm_promos" }
      ],
      [{ text: "🔄 Обновить кэш источников", callback_data: "adm_refresh_cache" }],
      [{ text: "✖️ Закрыть", callback_data: "adm_close" }]
    ]
  };
}

function getAdminPromosKeyboard(promos) {
  const codes = Object.keys(promos || {});
  const rows = codes.slice(0, 20).map(code => {
    const p = promos[code];
    const used = Array.isArray(p.used_by) ? p.used_by.length : 0;
    const max = Number(p.max_uses || 1);
    return [
      { text: "🎟 " + code + " (+" + p.days + "д, " + used + "/" + max + ")", callback_data: "adm_promo_info_" + encodeURIComponent(code) },
      { text: "🗑", callback_data: "adm_promo_del_" + encodeURIComponent(code) }
    ];
  });
  rows.push([{ text: "➕ Создать промокод", callback_data: "adm_promo_new" }]);
  rows.push([{ text: "⬅️ В админку", callback_data: "adm_main" }]);
  return { inline_keyboard: rows };
}

async function fetchPhotoFormData(chatId, photoUrl, caption, replyMarkup) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(photoUrl, {
      headers: { "User-Agent": "WLVPN-Bot/1.0" },
      signal: ctrl.signal
    });
    if (!res.ok) return { ok: false, reason: "fetch_status_" + res.status };
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength === 0) return { ok: false, reason: "fetch_empty_body" };
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png") ? "png" : "jpeg";
    const blob = new Blob([buf], { type: contentType });

    const fd = new FormData();
    fd.append("chat_id", String(chatId));
    fd.append("photo", blob, "screen." + ext);
    fd.append("caption", caption);
    fd.append("parse_mode", "Markdown");
    if (replyMarkup) fd.append("reply_markup", JSON.stringify(replyMarkup));
    return { ok: true, formData: fd };
  } catch (e) {
    return { ok: false, reason: "fetch_error:" + (e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function renderScreen(token, chatId, messageId, text, replyMarkup, photoUrl = null, logFn = null) {
  if (photoUrl) {
    const prepared = await fetchPhotoFormData(chatId, photoUrl, text, replyMarkup);
    if (prepared.ok) {
      try {
        const upRes = await fetch("https://api.telegram.org/bot" + token + "/sendPhoto", {
          method: "POST",
          body: prepared.formData
        });
        const upJson = await upRes.json().catch(() => ({}));
        if (upJson?.ok) {
          if (messageId) {
            await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => {});
          }
          return upJson;
        }
        if (logFn) {
          await logFn({ ok: false, event: "photo_upload_failed", detail: photoUrl + " -> " + (upJson?.description || "unknown") });
        }
      } catch (e) {
        if (logFn) {
          await logFn({ ok: false, event: "photo_upload_exception", detail: photoUrl + " -> " + (e?.message || e) });
        }
      }
    }

    const urlRes = await tgApi(token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption: text,
      parse_mode: "Markdown",
      ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    });
    if (urlRes?.ok) {
      if (messageId) {
        await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => {});
      }
      return urlRes;
    }
  }

  if (messageId) {
    const edited = await tgApi(token, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "Markdown",
      ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    });
    if (edited?.ok) return edited;
  }

  return tgApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
    ...(replyMarkup ? { reply_markup: replyMarkup } : {})
  });
}

function buildSubUrl(origin, subId) {
  return origin + "/" + encodeURIComponent(subId);
}

function ensureUserSub(subs, tgId, username, displayName, defaultDays = 0) {
  const existing = findSubByTgUser(subs, username, tgId);
  if (existing) {
    existing.sub.tg_id = String(tgId);
    if (username) existing.sub.tg_username = username;
    if (displayName) existing.sub.name = displayName;
    if (!Array.isArray(existing.sub.devices)) existing.sub.devices = [];
    if (!existing.sub.max_devices) existing.sub.max_devices = 5;
    return existing;
  }

  const subId = "tg_" + tgId;
  const now = Date.now();
  subs[subId] = {
    id: subId,
    name: displayName || (username ? "@" + username : "User " + tgId),
    tg_id: String(tgId),
    tg_username: username || "",
    enabled: true,
    max_devices: 5,
    devices: [],
    expire_at: defaultDays > 0 ? now + defaultDays * DAY_MS : 0,
    created_at: now
  };
  return { id: subId, sub: subs[subId] };
}

function extendSubDays(sub, days) {
  const now = Date.now();
  const base = sub.expire_at && Number(sub.expire_at) > now ? Number(sub.expire_at) : now;
  const next = base + Number(days) * DAY_MS;
  sub.expire_at = Math.max(now, next);
  sub.enabled = true;
}

function buildNeedSubPromoResponse(trialAlreadyUsed) {
  const rows = [];
  if (!trialAlreadyUsed) {
    rows.push([{ text: "🎁 Пробный период (" + TRIAL_DAYS + " дн.)", callback_data: "claim_trial" }]);
  }
  rows.push([{ text: "🛒 Тарифы", callback_data: "menu_plans" }]);
  rows.push([{ text: "⬅️ Назад", callback_data: "menu_main" }]);
  return {
    text:
      "🎟 *Промокоды*\n\n" +
      "Сначала оформите " + (trialAlreadyUsed ? "подписку" : "пробный доступ или подписку") +
      ", чтобы бонусные дни не сгорели впустую.",
    replyMarkup: { inline_keyboard: rows }
  };
}

export async function handleTelegramWebhook(request, env, origin, deps) {
  const { getSettings, getSubscriptions, saveSubscriptions, appendWebhookLog } = deps;
  const logFn = async (entry) => {
    if (typeof appendWebhookLog === "function") await appendWebhookLog(env, entry);
  };

  try {
    const settings = await getSettings(env);
    const token = (settings.tg_bot_token || "").trim();
    if (!token) {
      await logFn({ ok: false, event: "missing_token", detail: "tg_bot_token is empty" });
      return new Response("OK", { status: 200 });
    }

    const update = await request.json().catch(() => null);
    if (!update) return new Response("OK", { status: 200 });

    if (update.pre_checkout_query) {
      await tgApi(token, "answerPreCheckoutQuery", { pre_checkout_query_id: update.pre_checkout_query.id, ok: true });
      return new Response("OK", { status: 200 });
    }

    if (update.callback_query) {
      const cq = update.callback_query;
      const chatId = cq.message?.chat?.id;
      const messageId = cq.message?.message_id;
      const from = cq.from || {};
      const tgId = String(from.id || chatId);
      const username = from.username || "";
      const displayName = [from.first_name, from.last_name].filter(Boolean).join(" ") || (username ? "@" + username : "User " + tgId);
      const data = String(cq.data || "");

      await tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id }).catch(() => {});
      if (!chatId) return new Response("OK", { status: 200 });

      if (data.startsWith("adm_")) {
        if (!isAdminUser(from)) return new Response("OK", { status: 200 });

        if (data === "adm_close") {
          await clearUserState(env, tgId);
          await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => {});
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_main") {
          await clearUserState(env, tgId);
          const curSettings = await getSettings(env);
          const subs = await getSubscriptions(env);
          const promos = await getPromos(env);
          const totalSubs = Object.keys(subs).length;
          const activeSubs = Object.values(subs).filter(s => s?.enabled && (!s.expire_at || Number(s.expire_at) > Date.now())).length;
          await renderScreen(
            token, chatId, messageId,
            "🛠 *Админ-панель " + escapeTgMarkdown(BRAND_NAME) + "*\n\n" +
            "Подписок: *" + totalSubs + "* (активных: *" + activeSubs + "*)\n" +
            "Промокодов: *" + Object.keys(promos).length + "*",
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null, logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_toggle_global") {
          const curSettings = await getSettings(env);
          curSettings.global_enabled = !curSettings.global_enabled;
          await env.DB.put("admin_settings", JSON.stringify(curSettings));
          await renderScreen(
            token, chatId, messageId,
            "🛠 *Админ-панель " + escapeTgMarkdown(BRAND_NAME) + "*\n\n" +
            "Глобальный статус: *" + (curSettings.global_enabled ? "ВКЛ" : "ВЫКЛ") + "*",
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null, logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_refresh_cache") {
          await env.DB.delete("sub_cache");
          const curSettings = await getSettings(env);
          await renderScreen(
            token, chatId, messageId,
            "✅ Кэш источников сброшен.",
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null, logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_users_")) {
          const page = Math.max(0, Number(data.replace("adm_users_", "")) || 0);
          const subs = await getSubscriptions(env);
          const entries = Object.entries(subs);
          const perPage = 8;
          const totalPages = Math.max(1, Math.ceil(entries.length / perPage));
          const safePage = Math.min(page, totalPages - 1);
          const slice = entries.slice(safePage * perPage, safePage * perPage + perPage);

          const lines = slice.length
            ? slice.map(([id, s]) => (s.enabled === false ? "🔴" : "🟢") + " `" + id + "` — " + escapeTgMarkdown(s.tg_username ? "@" + s.tg_username : (s.name || id)))
            : ["Подписок пока нет"];

          const rows = slice.map(([id, s]) => [{
            text: (s.enabled === false ? "🔴" : "🟢") + " " + String(s.tg_username || s.name || id).slice(0, 26),
            callback_data: "adm_user_" + encodeURIComponent(id)
          }]);
          const nav = [];
          if (safePage > 0) nav.push({ text: "⬅️", callback_data: "adm_users_" + (safePage - 1) });
          nav.push({ text: (safePage + 1) + "/" + totalPages, callback_data: "adm_noop" });
          if (safePage < totalPages - 1) nav.push({ text: "➡️", callback_data: "adm_users_" + (safePage + 1) });
          rows.push(nav);
          rows.push([{ text: "⬅️ В админку", callback_data: "adm_main" }]);

          await renderScreen(token, chatId, messageId, "👥 *Пользователи* (" + entries.length + ")\n\n" + lines.join("\n"), { inline_keyboard: rows }, null, logFn);
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_user_") && !data.startsWith("adm_users_")) {
          const subId = decodeURIComponent(data.replace("adm_user_", ""));
          const subs = await getSubscriptions(env);
          const s = subs[subId];
          if (!s) return new Response("OK", { status: 200 });
          const devs = normalizeSubDevices(s);
          const kb = {
            inline_keyboard: [
              [
                { text: "+7д", callback_data: "adm_add_" + encodeURIComponent(subId) + "_7" },
                { text: "+30д", callback_data: "adm_add_" + encodeURIComponent(subId) + "_30" },
                { text: "+90д", callback_data: "adm_add_" + encodeURIComponent(subId) + "_90" }
              ],
              [
                { text: s.enabled === false ? "✅ Включить" : "⛔ Выключить", callback_data: "adm_tgl_" + encodeURIComponent(subId) },
                { text: "🔄 Сброс устройств", callback_data: "adm_rst_" + encodeURIComponent(subId) }
              ],
              [{ text: "🗑 Удалить подписку", callback_data: "adm_del_" + encodeURIComponent(subId) }],
              [{ text: "⬅️ К списку", callback_data: "adm_users_0" }]
            ]
          };
          await renderScreen(
            token, chatId, messageId,
            "👤 *Подписка* `" + escapeTgMarkdown(subId) + "`\n" +
            "Статус: *" + (s.enabled === false ? "Выключена" : "Активна") + "*\n" +
            "До: *" + escapeTgMarkdown(formatExpire(s.expire_at)) + "*\n" +
            "Устройств: *" + devs.length + "/" + (s.max_devices || 5) + "*",
            kb, null, logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_add_")) {
          const rest = data.replace("adm_add_", "");
          const idx = rest.lastIndexOf("_");
          const subId = decodeURIComponent(rest.slice(0, idx));
          const days = Number(rest.slice(idx + 1)) || 0;
          const subs = await getSubscriptions(env);
          if (subs[subId]) { extendSubDays(subs[subId], days); await saveSubscriptions(env, subs); }
          update.callback_query.data = "adm_user_" + encodeURIComponent(subId);
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data.startsWith("adm_tgl_")) {
          const subId = decodeURIComponent(data.replace("adm_tgl_", ""));
          const subs = await getSubscriptions(env);
          if (subs[subId]) { subs[subId].enabled = subs[subId].enabled === false; await saveSubscriptions(env, subs); }
          update.callback_query.data = "adm_user_" + encodeURIComponent(subId);
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data.startsWith("adm_rst_")) {
          const subId = decodeURIComponent(data.replace("adm_rst_", ""));
          const subs = await getSubscriptions(env);
          if (subs[subId]) { subs[subId].devices = []; await saveSubscriptions(env, subs); }
          update.callback_query.data = "adm_user_" + encodeURIComponent(subId);
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data.startsWith("adm_del_")) {
          const subId = decodeURIComponent(data.replace("adm_del_", ""));
          const subs = await getSubscriptions(env);
          delete subs[subId];
          await saveSubscriptions(env, subs);
          update.callback_query.data = "adm_users_0";
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data === "adm_promos") {
          await clearUserState(env, tgId);
          const promos = await getPromos(env);
          const codes = Object.keys(promos);
          const text = codes.length
            ? "🎟 *Промокоды*\n\n" + codes.map(c => "• `" + escapeTgMarkdown(c) + "` — *+" + promos[c].days + "д*").join("\n")
            : "🎟 *Промокодов пока нет.*";
          await renderScreen(token, chatId, messageId, text, getAdminPromosKeyboard(promos), null, logFn);
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_promo_new") {
          await setUserState(env, tgId, { action: "admin_create_promo" });
          await renderScreen(token, chatId, messageId, "➕ Отправь: `КОД ДНИ ЛИМИТ`", { inline_keyboard: [[{ text: "⬅️ Отмена", callback_data: "adm_promos" }]] }, null, logFn);
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_promo_del_")) {
          const code = decodeURIComponent(data.replace("adm_promo_del_", "")).toUpperCase();
          const promos = await getPromos(env);
          delete promos[code];
          await savePromos(env, promos);
          await renderScreen(token, chatId, messageId, "🗑 Удалён `" + escapeTgMarkdown(code) + "`", getAdminPromosKeyboard(promos), null, logFn);
          return new Response("OK", { status: 200 });
        }

        return new Response("OK", { status: 200 });
      }

      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const hasSub = Boolean(found);

      if (data === "claim_trial") {
        const trialFlagKey = "trial_used_" + tgId;
        const alreadyUsed = await env.DB.get(trialFlagKey);
        if (alreadyUsed || found?.sub?.trial_used) {
          await tgApi(token, "sendMessage", { chat_id: chatId, text: "⚠️ Пробный период уже использован.", reply_markup: getMainKeyboard(hasSub) });
          return new Response("OK", { status: 200 });
        }
        const { id: subId, sub } = ensureUserSub(subs, tgId, username, displayName, 0);
        extendSubDays(sub, TRIAL_DAYS);
        sub.trial_used = true;
        await saveSubscriptions(env, subs);
        await env.DB.put(trialFlagKey, "1");
        await renderScreen(
          token, chatId, messageId,
          "🎁 *Пробный период активирован!* (+" + TRIAL_DAYS + " дн.)\n\nСсылка:\n`" + buildSubUrl(origin, subId) + "`",
          getMainKeyboard(true), null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_main") {
        await clearUserState(env, tgId);
        const proxyApplied = Boolean(await env.DB.get(TG_PROXY_PREFIX + tgId));
        const statusText = found
          ? (found.sub.enabled === false ? "Выключена 🔴" : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at) ? "Истекла ⌛" : "Активна ✅ (до " + formatExpire(found.sub.expire_at) + ")"))
          : "Нет подписки";
        const trafficLine = found ? "\nТрафик: *" + escapeTgMarkdown(formatUnlimitedTraffic(found.sub)) + "*" : "";
        const proxyLine = "\nWEB-прокси: *" + (proxyApplied ? "применён ✅" : "не применён") + "*";
        await renderScreen(
          token, chatId, messageId,
          "🚀 *" + escapeTgMarkdown(BRAND_NAME) + " — главное меню*\n\nСтатус: *" + escapeTgMarkdown(statusText) + "*" + trafficLine + proxyLine,
          getMainKeyboard(hasSub), RAW_IMAGES.main, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_plans") {
        const lines = BOT_PLANS.map(p => "• *" + p.title + "* — *" + p.price + " ₽*").join("\n");
        await renderScreen(token, chatId, messageId, "🛒 *Тарифы " + escapeTgMarkdown(BRAND_NAME) + "*\n\n" + lines, getPlansKeyboard(), RAW_IMAGES.plans, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_promo") {
        if (!found) {
          await clearUserState(env, tgId);
          const alreadyUsed = Boolean(await env.DB.get("trial_used_" + tgId));
          const prompt = buildNeedSubPromoResponse(alreadyUsed);
          await renderScreen(token, chatId, messageId, prompt.text, prompt.replyMarkup, null, logFn);
          return new Response("OK", { status: 200 });
        }
        await setUserState(env, tgId, { action: "redeem_promo" });
        await renderScreen(token, chatId, messageId, "🎟 Отправь промокод следующим сообщением.", { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] }, null, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_sub") {
        if (!found) {
          await renderScreen(token, chatId, messageId, "📋 Активной подписки пока нет.", { inline_keyboard: [[{ text: "🛒 Тарифы", callback_data: "menu_plans" }], [{ text: "⬅️ Назад", callback_data: "menu_main" }]] }, null, logFn);
          return new Response("OK", { status: 200 });
        }
        const devs = normalizeSubDevices(found.sub);
        await renderScreen(
          token, chatId, messageId,
          "📋 *Моя подписка*\n\nДо: *" + escapeTgMarkdown(formatExpire(found.sub.expire_at)) + "*\nУстройств: *" + devs.length + "/" + (found.sub.max_devices || 5) + "*\n\n`" + buildSubUrl(origin, found.id) + "`",
          getMySubKeyboard(), null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_devices") {
        if (!found) return new Response("OK", { status: 200 });
        const devs = normalizeSubDevices(found.sub);
        await renderScreen(token, chatId, messageId, "📱 *Мои устройства*", getDevicesListKeyboard(devs), null, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_sel_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_sel_", ""));
        const devs = normalizeSubDevices(found.sub);
        const d = devs[idx];
        if (!d) return new Response("OK", { status: 200 });
        await renderScreen(token, chatId, messageId, "📱 *" + escapeTgMarkdown(d.label || "Устройство") + "*", getDeviceActionKeyboard(idx, d.enabled !== false), null, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_ren_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_ren_", ""));
        await setUserState(env, tgId, { action: "rename_device", subId: found.id, idx });
        await renderScreen(token, chatId, messageId, "✏️ Отправь новое название.", { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "dev_sel_" + idx }]] }, null, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_tgl_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_tgl_", ""));
        const devs = normalizeSubDevices(found.sub);
        if (devs[idx]) { devs[idx].enabled = devs[idx].enabled === false; await saveSubscriptions(env, subs); }
        update.callback_query.data = "dev_sel_" + idx;
        return handleTelegramWebhook(request, env, origin, deps);
      }

      if (data.startsWith("dev_del_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_del_", ""));
        const devs = normalizeSubDevices(found.sub);
        if (devs[idx]) { devs.splice(idx, 1); await saveSubscriptions(env, subs); }
        update.callback_query.data = "menu_devices";
        return handleTelegramWebhook(request, env, origin, deps);
      }

      if (data === "menu_ref") {
        const refLink = "https://t.me/" + BOT_USERNAME + "?start=ref_" + tgId;
        await renderScreen(token, chatId, messageId, "👥 *Реферальная система*\n\n+" + REFERRAL_BONUS_DAYS + " дней за друга.\n\n`" + refLink + "`", { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] }, RAW_IMAGES.ref, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_proxy") {
        const proxyApplied = Boolean(await env.DB.get(TG_PROXY_PREFIX + tgId));
        await renderScreen(
          token, chatId, messageId,
          "🌐 *Прокси-сервер для Telegram*\n\n" +
          "• Тип: *" + escapeTgMarkdown(TELEGRAM_PROXY.type) + "*\n" +
          "• Страна: *" + escapeTgMarkdown(TELEGRAM_PROXY.country) + "*\n" +
          "• Сервер: `" + escapeTgMarkdown(TELEGRAM_PROXY.server) + "`\n" +
          "• Ключ: `" + escapeTgMarkdown(TELEGRAM_PROXY.secret) + "`\n" +
          "• Состояние: *" + (proxyApplied ? "применён ✅" : "не применён") + "*",
          getProxyKeyboard(), null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "apply_proxy") {
        await env.DB.put(TG_PROXY_PREFIX + tgId, JSON.stringify({
          enabled: true,
          server: TELEGRAM_PROXY.server,
          applied_at: Date.now()
        }));
        await renderScreen(
          token, chatId, messageId,
          "✅ *WEB-прокси применён*\n\nСервер: `" + escapeTgMarkdown(TELEGRAM_PROXY.server) + "`\nСтатус сохранён в вашем профиле бота.",
          { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] },
          null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_terms") {
        await renderScreen(token, chatId, messageId, "📄 *Пользовательское соглашение*", { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] }, RAW_IMAGES.terms, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("buy_")) {
        const planId = data.replace("buy_", "");
        const plan = BOT_PLANS.find(p => p.id === planId);
        if (!plan) return new Response("OK", { status: 200 });
        const msgText = "Я хочу купить подписку на " + plan.period + " за " + plan.price + " рублей";
        const buyUrl = "https://t.me/" + TG_SUPPORT_USERNAME + "?text=" + encodeURIComponent(msgText);
        await renderScreen(
          token, chatId, messageId,
          "💳 *Оплата*\n\nТариф: *" + escapeTgMarkdown(plan.title) + "* (" + plan.price + " ₽)",
          { inline_keyboard: [[{ text: "💳 Написать @" + TG_SUPPORT_USERNAME, url: buyUrl }], [{ text: "⬅️ Назад", callback_data: "menu_plans" }]] },
          null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      return new Response("OK", { status: 200 });
    }

    const msg = update.message;
    if (!msg?.text) return new Response("OK", { status: 200 });
    const chatId = msg.chat.id;
    const from = msg.from || {};
    const tgId = String(from.id || chatId);
    const username = from.username || "";
    const text = msg.text.trim();

    if (/^\/start\b/i.test(text)) {
      await clearUserState(env, tgId);
      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const proxyApplied = Boolean(await env.DB.get(TG_PROXY_PREFIX + tgId));
      const statusText = found
        ? (found.sub.enabled === false ? "Выключена 🔴" : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at) ? "Истекла ⌛" : "Активна ✅ (до " + formatExpire(found.sub.expire_at) + ")"))
        : "Нет подписки";
      const proxyLine = "\nWEB-прокси: *" + (proxyApplied ? "применён ✅" : "не применён") + "*";
      await renderScreen(
        token, chatId, null,
        "🚀 *" + escapeTgMarkdown(BRAND_NAME) + " — главное меню*\n\nСтатус: *" + escapeTgMarkdown(statusText) + "*" + proxyLine,
        getMainKeyboard(Boolean(found)), RAW_IMAGES.main, logFn
      );
      return new Response("OK", { status: 200 });
    }

    const state = await getUserState(env, tgId);
    if (state?.action === "redeem_promo") {
      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      if (!found) {
        await clearUserState(env, tgId);
        const alreadyUsed = Boolean(await env.DB.get("trial_used_" + tgId));
        const prompt = buildNeedSubPromoResponse(alreadyUsed);
        await tgApi(token, "sendMessage", { chat_id: chatId, text: prompt.text, parse_mode: "Markdown", reply_markup: prompt.replyMarkup });
        return new Response("OK", { status: 200 });
      }
      const code = text.toUpperCase().replace(/\s+/g, "");
      const promos = await getPromos(env);
      const promo = promos[code];
      if (!promo) {
        await tgApi(token, "sendMessage", { chat_id: chatId, text: "❌ Промокод не найден." });
        return new Response("OK", { status: 200 });
      }
      extendSubDays(found.sub, Number(promo.days || 1));
      await saveSubscriptions(env, subs);
      await clearUserState(env, tgId);
      await tgApi(token, "sendMessage", { chat_id: chatId, text: "✅ Промокод активирован (+" + promo.days + " дн.).", reply_markup: getMainKeyboard(true) });
      return new Response("OK", { status: 200 });
    }

    return new Response("OK", { status: 200 });
  } catch (e) {
    await logFn({ ok: false, event: "webhook_error", detail: e?.message || String(e) });
    return new Response("OK", { status: 200 });
  }
}