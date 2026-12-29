export const BOT_PLANS = [
  { id: "7d", title: "7 дней", days: 7, stars: 50 },
  { id: "30d", title: "30 дней", days: 30, stars: 150 },
  { id: "90d", title: "90 дней", days: 90, stars: 380 },
  { id: "365d", title: "365 дней", days: 365, stars: 1200 }
];

export const ADMIN_USERNAME = "snokyxyz";
export const TG_SUPPORT_USERNAME = "snokyxyz";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
export const TRIAL_DAYS = 3;

const TG_STATE_PREFIX = "tg_state_";
const PROMOS_KEY = "promo_codes_db";
const DAY_MS = 24 * 60 * 60 * 1000;
const GB_BYTES = 1024 * 1024 * 1024;
const BASE_TRAFFIC_GB = 10;
const DAILY_TRAFFIC_GB = 2;

const RAW_IMAGES = {
  main: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image1.jpeg",
  ref: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image2.jpeg",
  plans: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image3.jpeg",
  terms: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image4.jpeg"
};

export async function tgApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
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

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function ensureDailyTraffic(sub) {
  if (!sub || typeof sub !== "object") return false;
  let changed = false;
  const today = getTodayKey();

  if (typeof sub.traffic_total_bytes !== "number" || sub.traffic_total_bytes <= 0) {
    sub.traffic_total_bytes = BASE_TRAFFIC_GB * GB_BYTES;
    changed = true;
  }
  if (typeof sub.traffic_used_bytes !== "number" || sub.traffic_used_bytes < 0) {
    sub.traffic_used_bytes = 0;
    changed = true;
  }
  if (sub.last_traffic_day !== today) {
    sub.traffic_total_bytes += DAILY_TRAFFIC_GB * GB_BYTES;
    sub.last_traffic_day = today;
    changed = true;
  }
  return changed;
}

function formatBytes(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b >= GB_BYTES) return `${(b / GB_BYTES).toFixed(2)} ГБ`;
  return `${Math.round(b / (1024 * 1024))} МБ`;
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
    return await env.DB.get(`${TG_STATE_PREFIX}${tgId}`, "json");
  } catch {
    return null;
  }
}

async function setUserState(env, tgId, state) {
  await env.DB.put(`${TG_STATE_PREFIX}${tgId}`, JSON.stringify(state), {
    expirationTtl: 900
  });
}

async function clearUserState(env, tgId) {
  await env.DB.delete(`${TG_STATE_PREFIX}${tgId}`);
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
    ...(hasSub
      ? []
      : [[{ text: `🎁 Пробный период (${TRIAL_DAYS} дн.)`, callback_data: "claim_trial" }]]),
    [
      { text: "💬 Поддержка", url: `https://t.me/${TG_SUPPORT_USERNAME}` },
      { text: "📄 Соглашение", callback_data: "menu_terms" }
    ]
  ];
  if (hasSub) {
    rows.splice(1, 0, [{ text: "📱 Мои устройства", callback_data: "menu_devices" }]);
  }
  return { inline_keyboard: rows };
}

function getPlansKeyboard() {
  const rows = BOT_PLANS.map(p => [
    { text: `${p.title} — ⭐ ${p.stars}`, callback_data: `buy_${p.id}` }
  ]);
  rows.push([{ text: "⬅️ Назад", callback_data: "menu_main" }]);
  return { inline_keyboard: rows };
}

function getMySubKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📱 Мои устройства", callback_data: "menu_devices" }],
      [{ text: "🎟 Активировать промокод", callback_data: "menu_promo" }],
      [{ text: "🔄 Продлить", callback_data: "menu_plans" }],
      [{ text: "⬅️ Назад", callback_data: "menu_main" }]
    ]
  };
}

function getDevicesListKeyboard(devices) {
  const rows = devices.map((d, idx) => {
    const icon = d.enabled === false ? "🔴" : "🟢";
    const label = String(d.label || "Устройство").slice(0, 24);
    return [{ text: `${icon} ${label}`, callback_data: `dev_sel_${idx}` }];
  });
  rows.push([{ text: "⬅️ Назад", callback_data: "menu_sub" }]);
  return { inline_keyboard: rows };
}

function getDeviceActionKeyboard(idx, isEnabled) {
  return {
    inline_keyboard: [
      [{ text: "✏️ Переименовать", callback_data: `dev_ren_${idx}` }],
      [
        {
          text: isEnabled ? "⛔ Отключить" : "✅ Включить",
          callback_data: `dev_tgl_${idx}`
        }
      ],
      [{ text: "🗑 Удалить", callback_data: `dev_del_${idx}` }],
      [{ text: "⬅️ К списку", callback_data: "menu_devices" }]
    ]
  };
}

function getAdminMainKeyboard(globalEnabled) {
  return {
    inline_keyboard: [
      [
        {
          text: globalEnabled ? "🟢 Подписки: ВКЛ" : "🔴 Подписки: ВЫКЛ",
          callback_data: "adm_toggle_global"
        }
      ],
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
      {
        text: `🎟 ${code} (+${p.days}д, ${used}/${max})`,
        callback_data: `adm_promo_info_${encodeURIComponent(code)}`
      },
      {
        text: "🗑",
        callback_data: `adm_promo_del_${encodeURIComponent(code)}`
      }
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
    if (!res.ok) return { ok: false, reason: `fetch_status_${res.status}` };
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength === 0) return { ok: false, reason: "fetch_empty_body" };
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png") ? "png" : "jpeg";
    const blob = new Blob([buf], { type: contentType });

    const fd = new FormData();
    fd.append("chat_id", String(chatId));
    fd.append("photo", blob, `screen.${ext}`);
    fd.append("caption", caption);
    fd.append("parse_mode", "Markdown");
    if (replyMarkup) fd.append("reply_markup", JSON.stringify(replyMarkup));
    return { ok: true, formData: fd };
  } catch (e) {
    return { ok: false, reason: `fetch_error:${e?.message || e}` };
  } finally {
    clearTimeout(timer);
  }
}

async function renderScreen(token, chatId, messageId, text, replyMarkup, photoUrl = null, logFn = null) {
  if (photoUrl) {
    const prepared = await fetchPhotoFormData(chatId, photoUrl, text, replyMarkup);
    if (prepared.ok) {
      try {
        const upRes = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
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
          await logFn({
            ok: false,
            event: "photo_upload_failed",
            detail: `${photoUrl} -> ${upJson?.description || "unknown"}`
          });
        }
      } catch (e) {
        if (logFn) {
          await logFn({
            ok: false,
            event: "photo_upload_exception",
            detail: `${photoUrl} -> ${e?.message || e}`
          });
        }
      }
    } else if (logFn) {
      await logFn({
        ok: false,
        event: "photo_fetch_failed",
        detail: `${photoUrl} -> ${prepared.reason}`
      });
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
    if (logFn) {
      await logFn({
        ok: false,
        event: "photo_url_failed",
        detail: `${photoUrl} -> ${urlRes?.description || "unknown"}`
      });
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
  return `${origin}/${encodeURIComponent(subId)}`;
}

function ensureUserSub(subs, tgId, username, displayName, defaultDays = 0) {
  const existing = findSubByTgUser(subs, username, tgId);
  if (existing) {
    existing.sub.tg_id = String(tgId);
    if (username) existing.sub.tg_username = username;
    if (displayName) existing.sub.name = displayName;
    if (!Array.isArray(existing.sub.devices)) existing.sub.devices = [];
    if (!existing.sub.max_devices) existing.sub.max_devices = 5;
    ensureDailyTraffic(existing.sub);
    return existing;
  }

  const subId = `tg_${tgId}`;
  const now = Date.now();
  subs[subId] = {
    id: subId,
    name: displayName || (username ? `@${username}` : `User ${tgId}`),
    tg_id: String(tgId),
    tg_username: username || "",
    enabled: true,
    max_devices: 5,
    devices: [],
    traffic_used_bytes: 0,
    traffic_total_bytes: BASE_TRAFFIC_GB * GB_BYTES,
    last_traffic_day: getTodayKey(),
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
    rows.push([{ text: `🎁 Пробный период (${TRIAL_DAYS} дн.)`, callback_data: "claim_trial" }]);
  }
  rows.push([{ text: "🛒 Тарифы", callback_data: "menu_plans" }]);
  rows.push([{ text: "⬅️ Назад", callback_data: "menu_main" }]);
  return {
    text:
      `🎟 *Промокоды*\n\n` +
      `Сначала оформите ${trialAlreadyUsed ? "подписку" : "пробный доступ или подписку"}, ` +
      `чтобы бонусные дни не сгорели впустую.`,
    replyMarkup: { inline_keyboard: rows }
  };
}

export async function handleTelegramWebhook(request, env, origin, deps) {
  const {
    getSettings,
    getSubscriptions,
    saveSubscriptions,
    appendWebhookLog
  } = deps;

  const logFn = async (entry) => {
    if (typeof appendWebhookLog === "function") {
      await appendWebhookLog(env, entry);
    }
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
      await tgApi(token, "answerPreCheckoutQuery", {
        pre_checkout_query_id: update.pre_checkout_query.id,
        ok: true
      });
      return new Response("OK", { status: 200 });
    }

    if (update.message?.successful_payment) {
      const msg = update.message;
      const chatId = msg.chat.id;
      const from = msg.from || {};
      const tgId = String(from.id || chatId);
      const username = from.username || "";
      const displayName = [from.first_name, from.last_name].filter(Boolean).join(" ") || (username ? `@${username}` : `User ${tgId}`);
      const payload = String(msg.successful_payment.invoice_payload || "");
      const plan = BOT_PLANS.find(p => payload === `plan_${p.id}`) || BOT_PLANS[1];

      const subs = await getSubscriptions(env);
      const { id: subId, sub } = ensureUserSub(subs, tgId, username, displayName, 0);
      extendSubDays(sub, plan.days);
      await saveSubscriptions(env, subs);

      const subUrl = buildSubUrl(origin, subId);
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        parse_mode: "Markdown",
        text:
          `✅ *Оплата прошла!* (${escapeTgMarkdown(BRAND_NAME)})\n\n` +
          `Тариф: *${escapeTgMarkdown(plan.title)}*\n` +
          `Действует до: *${escapeTgMarkdown(formatExpire(sub.expire_at))}*\n` +
          `Трафик: *${formatBytes(sub.traffic_used_bytes)} / ${formatBytes(sub.traffic_total_bytes)}*\n\n` +
          `Ссылка подписки:\n\`${subUrl}\``,
        reply_markup: getMainKeyboard(true)
      });
      return new Response("OK", { status: 200 });
    }

    if (update.callback_query) {
      const cq = update.callback_query;
      const chatId = cq.message?.chat?.id;
      const messageId = cq.message?.message_id;
      const from = cq.from || {};
      const tgId = String(from.id || chatId);
      const username = from.username || "";
      const displayName = [from.first_name, from.last_name].filter(Boolean).join(" ") || (username ? `@${username}` : `User ${tgId}`);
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
            token,
            chatId,
            messageId,
            `🛠 *Админ-панель ${escapeTgMarkdown(BRAND_NAME)}*\n\n` +
              `Пользователей/подписок: *${totalSubs}* (активных: *${activeSubs}*)\n` +
              `Промокодов: *${Object.keys(promos).length}*`,
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_toggle_global") {
          const curSettings = await getSettings(env);
          curSettings.global_enabled = !curSettings.global_enabled;
          await env.DB.put("admin_settings", JSON.stringify(curSettings));
          await renderScreen(
            token,
            chatId,
            messageId,
            `🛠 *Админ-панель ${escapeTgMarkdown(BRAND_NAME)}*\n\n` +
              `Глобальный статус изменён: *${curSettings.global_enabled ? "ВКЛ" : "ВЫКЛ"}*`,
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_refresh_cache") {
          await env.DB.delete("sub_cache");
          const curSettings = await getSettings(env);
          await renderScreen(
            token,
            chatId,
            messageId,
            `✅ Кэш источников сброшен, при следующем запросе он обновится.`,
            getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
            null,
            logFn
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
            ? slice.map(([id, s]) => {
                const st = s.enabled === false ? "🔴" : "🟢";
                const label = s.tg_username ? `@${s.tg_username}` : (s.name || id);
                return `${st} \`${id}\` — ${escapeTgMarkdown(label)} (до ${escapeTgMarkdown(formatExpire(s.expire_at))})`;
              })
            : ["Подписок пока нет"];

          const rows = slice.map(([id, s]) => [
            {
              text: `${s.enabled === false ? "🔴" : "🟢"} ${String(s.tg_username || s.name || id).slice(0, 26)}`,
              callback_data: `adm_user_${encodeURIComponent(id)}`
            }
          ]);

          const nav = [];
          if (safePage > 0) nav.push({ text: "⬅️", callback_data: `adm_users_${safePage - 1}` });
          nav.push({ text: `${safePage + 1}/${totalPages}`, callback_data: "adm_noop" });
          if (safePage < totalPages - 1) nav.push({ text: "➡️", callback_data: `adm_users_${safePage + 1}` });
          rows.push(nav);
          rows.push([{ text: "⬅️ В админку", callback_data: "adm_main" }]);

          await renderScreen(
            token,
            chatId,
            messageId,
            `👥 *Пользователи и подписки* (${entries.length})\n\n` + lines.join("\n"),
            { inline_keyboard: rows },
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_user_") && !data.startsWith("adm_users_")) {
          const subId = decodeURIComponent(data.replace("adm_user_", ""));
          const subs = await getSubscriptions(env);
          const s = subs[subId];
          if (!s) {
            await renderScreen(token, chatId, messageId, "Подписка не найдена.", {
              inline_keyboard: [[{ text: "⬅️ К списку", callback_data: "adm_users_0" }]]
            });
            return new Response("OK", { status: 200 });
          }

          const devs = normalizeSubDevices(s);
          const text =
            `👤 *Подписка* \`${escapeTgMarkdown(subId)}\`\n` +
            `Имя: *${escapeTgMarkdown(s.name || "—")}*\n` +
            `TG: ${s.tg_username ? `@${escapeTgMarkdown(s.tg_username)}` : "—"} (ID: \`${escapeTgMarkdown(s.tg_id || "—")}\`)\n` +
            `Статус: *${s.enabled === false ? "Выключена" : "Активна"}*\n` +
            `До: *${escapeTgMarkdown(formatExpire(s.expire_at))}*\n` +
            `Трафик: *${formatBytes(s.traffic_used_bytes || 0)} / ${formatBytes(s.traffic_total_bytes || BASE_TRAFFIC_GB * GB_BYTES)}*\n` +
            `Устройств: *${devs.length}/${s.max_devices || 5}*`;

          const kb = {
            inline_keyboard: [
              [
                { text: "+7д", callback_data: `adm_add_${encodeURIComponent(subId)}_7` },
                { text: "+30д", callback_data: `adm_add_${encodeURIComponent(subId)}_30` },
                { text: "+90д", callback_data: `adm_add_${encodeURIComponent(subId)}_90` }
              ],
              [
                {
                  text: s.enabled === false ? "✅ Включить" : "⛔ Выключить",
                  callback_data: `adm_tgl_${encodeURIComponent(subId)}`
                },
                { text: "🔄 Сброс устройств", callback_data: `adm_rst_${encodeURIComponent(subId)}` }
              ],
              [{ text: "🗑 Удалить подписку", callback_data: `adm_del_${encodeURIComponent(subId)}` }],
              [{ text: "⬅️ К списку", callback_data: "adm_users_0" }]
            ]
          };
          await renderScreen(token, chatId, messageId, text, kb, null, logFn);
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_add_")) {
          const rest = data.replace("adm_add_", "");
          const lastUnderscore = rest.lastIndexOf("_");
          const subId = decodeURIComponent(rest.slice(0, lastUnderscore));
          const days = Number(rest.slice(lastUnderscore + 1)) || 0;
          const subs = await getSubscriptions(env);
          if (subs[subId]) {
            extendSubDays(subs[subId], days);
            await saveSubscriptions(env, subs);
          }
          update.callback_query.data = `adm_user_${encodeURIComponent(subId)}`;
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data.startsWith("adm_tgl_")) {
          const subId = decodeURIComponent(data.replace("adm_tgl_", ""));
          const subs = await getSubscriptions(env);
          if (subs[subId]) {
            subs[subId].enabled = subs[subId].enabled === false;
            await saveSubscriptions(env, subs);
          }
          update.callback_query.data = `adm_user_${encodeURIComponent(subId)}`;
          return handleTelegramWebhook(request, env, origin, deps);
        }

        if (data.startsWith("adm_rst_")) {
          const subId = decodeURIComponent(data.replace("adm_rst_", ""));
          const subs = await getSubscriptions(env);
          if (subs[subId]) {
            subs[subId].devices = [];
            await saveSubscriptions(env, subs);
          }
          update.callback_query.data = `adm_user_${encodeURIComponent(subId)}`;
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
            ? `🎟 *Промокоды* (${codes.length})\n\n` +
              codes.map(c => {
                const p = promos[c];
                const used = Array.isArray(p.used_by) ? p.used_by.length : 0;
                return `• \`${escapeTgMarkdown(c)}\` — *+${p.days}д*, исп. *${used}/${p.max_uses || 1}*`;
              }).join("\n")
            : "🎟 *Промокодов пока нет.*";
          await renderScreen(token, chatId, messageId, text, getAdminPromosKeyboard(promos), null, logFn);
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_promo_new") {
          await setUserState(env, tgId, { action: "admin_create_promo" });
          await renderScreen(
            token,
            chatId,
            messageId,
            `➕ *Создание промокода*\n\n` +
              `Отправь сообщение в формате:\n\`КОД ДНИ ЛИМИТ\`\n\n` +
              `Пример: \`WINTER30 30 50\``,
            { inline_keyboard: [[{ text: "⬅️ Отмена", callback_data: "adm_promos" }]] },
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_promo_del_")) {
          const code = decodeURIComponent(data.replace("adm_promo_del_", "")).toUpperCase();
          const promos = await getPromos(env);
          delete promos[code];
          await savePromos(env, promos);
          await renderScreen(
            token,
            chatId,
            messageId,
            `🗑 Промокод \`${escapeTgMarkdown(code)}\` удалён.`,
            getAdminPromosKeyboard(promos),
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        if (data.startsWith("adm_promo_info_")) {
          const code = decodeURIComponent(data.replace("adm_promo_info_", "")).toUpperCase();
          const promos = await getPromos(env);
          const p = promos[code];
          const used = Array.isArray(p?.used_by) ? p.used_by.length : 0;
          await renderScreen(
            token,
            chatId,
            messageId,
            p
              ? `🎟 *Промокод* \`${escapeTgMarkdown(code)}\`\nДней: *+${p.days}*\nИспользований: *${used}/${p.max_uses || 1}*`
              : "Промокод не найден.",
            {
              inline_keyboard: [
                ...(p ? [[{ text: "🗑 Удалить", callback_data: `adm_promo_del_${encodeURIComponent(code)}` }]] : []),
                [{ text: "⬅️ К промокодам", callback_data: "adm_promos" }]
              ]
            },
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }

        return new Response("OK", { status: 200 });
      }

      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const hasSub = Boolean(found);

      if (found && ensureDailyTraffic(found.sub)) {
        await saveSubscriptions(env, subs);
      }

      if (data === "claim_trial") {
        const trialFlagKey = `trial_used_${tgId}`;
        const alreadyUsed = await env.DB.get(trialFlagKey);
        if (alreadyUsed || found?.sub?.trial_used) {
          await tgApi(token, "sendMessage", {
            chat_id: chatId,
            text: "⚠️ Пробный период уже был использован для этого аккаунта.",
            reply_markup: getMainKeyboard(hasSub)
          });
          return new Response("OK", { status: 200 });
        }

        const { id: subId, sub } = ensureUserSub(subs, tgId, username, displayName, 0);
        extendSubDays(sub, TRIAL_DAYS);
        sub.trial_used = true;
        await saveSubscriptions(env, subs);
        await env.DB.put(trialFlagKey, "1");

        const subUrl = buildSubUrl(origin, subId);
        await renderScreen(
          token,
          chatId,
          messageId,
          `🎁 *Пробный период активирован!* (+${TRIAL_DAYS} дн.)\n\n` +
            `Действует до: *${escapeTgMarkdown(formatExpire(sub.expire_at))}*\n` +
            `Трафик: *${formatBytes(sub.traffic_used_bytes)} / ${formatBytes(sub.traffic_total_bytes)}*\n\n` +
            `Ссылка подписки:\n\`${subUrl}\``,
          getMainKeyboard(true),
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_main") {
        await clearUserState(env, tgId);
        const statusText = found
          ? (found.sub.enabled === false
              ? "Выключена 🔴"
              : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at)
                  ? "Истекла ⌛"
                  : `Активна ✅ (до ${formatExpire(found.sub.expire_at)})`))
          : "Нет подписки";
        const trafficLine = found
          ? `\nТрафик: *${formatBytes(found.sub.traffic_used_bytes)} / ${formatBytes(found.sub.traffic_total_bytes)}* (+${DAILY_TRAFFIC_GB} ГБ/день)`
          : "";
        await renderScreen(
          token,
          chatId,
          messageId,
          `🚀 *${escapeTgMarkdown(BRAND_NAME)} — главное меню*\n\nСтатус: *${escapeTgMarkdown(statusText)}*${trafficLine}`,
          getMainKeyboard(hasSub),
          RAW_IMAGES.main,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_plans") {
        const lines = BOT_PLANS.map(p => `• *${p.title}* — ⭐ ${p.stars} Stars`).join("\n");
        await renderScreen(
          token,
          chatId,
          messageId,
          `🛒 *Тарифы ${escapeTgMarkdown(BRAND_NAME)}*\n\n${lines}`,
          getPlansKeyboard(),
          RAW_IMAGES.plans,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_promo") {
        if (!found) {
          await clearUserState(env, tgId);
          const alreadyUsed = Boolean(await env.DB.get(`trial_used_${tgId}`));
          const prompt = buildNeedSubPromoResponse(alreadyUsed);
          await renderScreen(token, chatId, messageId, prompt.text, prompt.replyMarkup, null, logFn);
          return new Response("OK", { status: 200 });
        }

        await setUserState(env, tgId, { action: "redeem_promo" });
        await renderScreen(
          token,
          chatId,
          messageId,
          `🎟 *Активация промокода*\n\nОтправь промокод следующим сообщением.`,
          { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] },
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_sub") {
        if (!found) {
          await renderScreen(
            token,
            chatId,
            messageId,
            `📋 *Моя подписка*\n\nАктивной подписки пока нет. Выбери тариф или возьми пробный период.`,
            {
              inline_keyboard: [
                [{ text: "🛒 Тарифы", callback_data: "menu_plans" }],
                [{ text: `🎁 Пробный период (${TRIAL_DAYS} дн.)`, callback_data: "claim_trial" }],
                [{ text: "⬅️ Назад", callback_data: "menu_main" }]
              ]
            },
            null,
            logFn
          );
          return new Response("OK", { status: 200 });
        }
        const subUrl = buildSubUrl(origin, found.id);
        const devs = normalizeSubDevices(found.sub);
        await renderScreen(
          token,
          chatId,
          messageId,
          `📋 *Моя подписка*\n\n` +
            `Статус: *${found.sub.enabled === false ? "Выключена 🔴" : "Активна ✅"}*\n` +
            `Действует до: *${escapeTgMarkdown(formatExpire(found.sub.expire_at))}*\n` +
            `Трафик: *${formatBytes(found.sub.traffic_used_bytes)} / ${formatBytes(found.sub.traffic_total_bytes)}*\n` +
            `Бонус: *+${DAILY_TRAFFIC_GB} ГБ/день* и *+0.1 ГБ* за обновление\n` +
            `Устройств: *${devs.length}/${found.sub.max_devices || 5}*\n\n` +
            `Ссылка:\n\`${subUrl}\``,
          getMySubKeyboard(),
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_devices") {
        if (!found) return new Response("OK", { status: 200 });
        const devs = normalizeSubDevices(found.sub);
        await renderScreen(
          token,
          chatId,
          messageId,
          `📱 *Мои устройства* (${devs.length}/${found.sub.max_devices || 5})`,
          getDevicesListKeyboard(devs),
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_sel_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_sel_", ""));
        const devs = normalizeSubDevices(found.sub);
        const d = devs[idx];
        if (!d) return new Response("OK", { status: 200 });
        await renderScreen(
          token,
          chatId,
          messageId,
          `📱 *${escapeTgMarkdown(d.label || "Устройство")}*\n` +
            `Статус: *${d.enabled === false ? "Отключено 🔴" : "Активно 🟢"}*\n` +
            `Последняя активность: *${escapeTgMarkdown(formatExpire(d.last_seen))}*`,
          getDeviceActionKeyboard(idx, d.enabled !== false),
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_ren_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_ren_", ""));
        await setUserState(env, tgId, { action: "rename_device", subId: found.id, idx });
        await renderScreen(
          token,
          chatId,
          messageId,
          `✏️ Отправь новое название для устройства.`,
          { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: `dev_sel_${idx}` }]] },
          null,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("dev_tgl_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_tgl_", ""));
        const devs = normalizeSubDevices(found.sub);
        if (devs[idx]) {
          devs[idx].enabled = devs[idx].enabled === false;
          await saveSubscriptions(env, subs);
        }
        update.callback_query.data = `dev_sel_${idx}`;
        return handleTelegramWebhook(request, env, origin, deps);
      }

      if (data.startsWith("dev_del_")) {
        if (!found) return new Response("OK", { status: 200 });
        const idx = Number(data.replace("dev_del_", ""));
        const devs = normalizeSubDevices(found.sub);
        if (devs[idx]) {
          devs.splice(idx, 1);
          await saveSubscriptions(env, subs);
        }
        update.callback_query.data = "menu_devices";
        return handleTelegramWebhook(request, env, origin, deps);
      }

      if (data === "menu_ref") {
        const refLink = `https://t.me/${BOT_USERNAME}?start=ref_${tgId}`;
        await renderScreen(
          token,
          chatId,
          messageId,
          `👥 *Реферальная система*\n\n` +
            `Приглашай друзей и получай *+${REFERRAL_BONUS_DAYS} дней* после их первой активации.\n\n` +
            `Твоя ссылка:\n\`${refLink}\``,
          { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] },
          RAW_IMAGES.ref,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_terms") {
        await renderScreen(
          token,
          chatId,
          messageId,
          `📄 *Пользовательское соглашение ${escapeTgMarkdown(BRAND_NAME)}*\n\n` +
            `Сервис предоставляется «как есть». Соблюдайте лимит устройств и правила использования.`,
          { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] },
          RAW_IMAGES.terms,
          logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("buy_")) {
        const planId = data.replace("buy_", "");
        const plan = BOT_PLANS.find(p => p.id === planId);
        if (!plan) return new Response("OK", { status: 200 });

        await tgApi(token, "sendInvoice", {
          chat_id: chatId,
          title: `${BRAND_NAME} — ${plan.title}`,
          description: `Подписка на ${plan.title} (до 5 устройств)`,
          payload: `plan_${plan.id}`,
          currency: "XTR",
          prices: [{ label: plan.title, amount: plan.stars }]
        });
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

    if (/^\/admin\b/i.test(text)) {
      if (!isAdminUser(from)) return new Response("OK", { status: 200 });
      await clearUserState(env, tgId);
      const curSettings = await getSettings(env);
      const subs = await getSubscriptions(env);
      const promos = await getPromos(env);
      const totalSubs = Object.keys(subs).length;
      const activeSubs = Object.values(subs).filter(s => s?.enabled && (!s.expire_at || Number(s.expire_at) > Date.now())).length;

      await renderScreen(
        token,
        chatId,
        null,
        `🛠 *Админ-панель ${escapeTgMarkdown(BRAND_NAME)}*\n\n` +
          `Пользователей/подписок: *${totalSubs}* (активных: *${activeSubs}*)\n` +
          `Промокодов: *${Object.keys(promos).length}*`,
        getAdminMainKeyboard(Boolean(curSettings.global_enabled)),
        null,
        logFn
      );
      return new Response("OK", { status: 200 });
    }

    const state = await getUserState(env, tgId);

    if (state?.action === "admin_create_promo") {
      if (!isAdminUser(from)) {
        await clearUserState(env, tgId);
        return new Response("OK", { status: 200 });
      }
      const parts = text.split(/\s+/);
      const code = String(parts[0] || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      const days = Number(parts[1] || 0);
      const maxUses = Math.max(1, Number(parts[2] || 1));

      if (!code || !days || days <= 0) {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "❌ Неверный формат. Пример: `WINTER30 30 50`",
          parse_mode: "Markdown"
        });
        return new Response("OK", { status: 200 });
      }

      const promos = await getPromos(env);
      promos[code] = {
        code,
        days,
        max_uses: maxUses,
        used_by: promos[code]?.used_by || [],
        created_at: Date.now()
      };
      await savePromos(env, promos);
      await clearUserState(env, tgId);

      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        text: `✅ Промокод \`${escapeTgMarkdown(code)}\` сохранён (+${days}д, лимит ${maxUses}).`,
        parse_mode: "Markdown",
        reply_markup: getAdminPromosKeyboard(promos)
      });
      return new Response("OK", { status: 200 });
    }

    if (state?.action === "redeem_promo") {
      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      if (!found) {
        await clearUserState(env, tgId);
        const alreadyUsed = Boolean(await env.DB.get(`trial_used_${tgId}`));
        const prompt = buildNeedSubPromoResponse(alreadyUsed);
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: prompt.text,
          parse_mode: "Markdown",
          reply_markup: prompt.replyMarkup
        });
        return new Response("OK", { status: 200 });
      }

      const code = text.toUpperCase().replace(/\s+/g, "");
      const promos = await getPromos(env);
      const promo = promos[code];

      if (!promo) {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "❌ Промокод не найден.",
          reply_markup: { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] }
        });
        return new Response("OK", { status: 200 });
      }

      const usedBy = Array.isArray(promo.used_by) ? promo.used_by : [];
      if (usedBy.includes(tgId)) {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "⚠️ Ты уже активировал этот промокод.",
          reply_markup: { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] }
        });
        return new Response("OK", { status: 200 });
      }

      if (usedBy.length >= Number(promo.max_uses || 1)) {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "❌ Лимит активаций этого промокода исчерпан.",
          reply_markup: { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] }
        });
        return new Response("OK", { status: 200 });
      }

      ensureDailyTraffic(found.sub);
      extendSubDays(found.sub, Number(promo.days || 1));
      await saveSubscriptions(env, subs);

      promo.used_by = [...usedBy, tgId];
      promos[code] = promo;
      await savePromos(env, promos);
      await clearUserState(env, tgId);

      const subUrl = buildSubUrl(origin, found.id);
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        parse_mode: "Markdown",
        text:
          `✅ Промокод \`${escapeTgMarkdown(code)}\` активирован (*+${promo.days} дней*).\n` +
          `Действует до: *${escapeTgMarkdown(formatExpire(found.sub.expire_at))}*\n` +
          `Трафик: *${formatBytes(found.sub.traffic_used_bytes)} / ${formatBytes(found.sub.traffic_total_bytes)}*\n\n` +
          `Ссылка подписки:\n\`${subUrl}\``,
        reply_markup: getMainKeyboard(true)
      });
      return new Response("OK", { status: 200 });
    }

    if (state?.action === "rename_device") {
      const subs = await getSubscriptions(env);
      const sub = subs[state.subId];
      if (sub) {
        const devs = normalizeSubDevices(sub);
        if (devs[state.idx]) {
          devs[state.idx].label = text.slice(0, 36);
          await saveSubscriptions(env, subs);
        }
      }
      await clearUserState(env, tgId);
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        text: "✅ Название устройства обновлено.",
        reply_markup: { inline_keyboard: [[{ text: "📱 К устройствам", callback_data: "menu_devices" }]] }
      });
      return new Response("OK", { status: 200 });
    }

    if (/^\/start\b/i.test(text)) {
      await clearUserState(env, tgId);
      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const hasSub = Boolean(found);

      if (found && ensureDailyTraffic(found.sub)) {
        await saveSubscriptions(env, subs);
      }

      const statusText = found
        ? (found.sub.enabled === false
            ? "Выключена 🔴"
            : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at)
                ? "Истекла ⌛"
                : `Активна ✅ (до ${formatExpire(found.sub.expire_at)})`))
        : "Нет подписки";
      const trafficLine = found
        ? `\nТрафик: *${formatBytes(found.sub.traffic_used_bytes)} / ${formatBytes(found.sub.traffic_total_bytes)}* (+${DAILY_TRAFFIC_GB} ГБ/день)`
        : "";

      await renderScreen(
        token,
        chatId,
        null,
        `🚀 *${escapeTgMarkdown(BRAND_NAME)} — главное меню*\n\nСтатус: *${escapeTgMarkdown(statusText)}*${trafficLine}`,
        getMainKeyboard(hasSub),
        RAW_IMAGES.main,
        logFn
      );
      return new Response("OK", { status: 200 });
    }

    return new Response("OK", { status: 200 });
  } catch (e) {
    await logFn({
      ok: false,
      event: "webhook_error",
      detail: e?.stack || e?.message || String(e)
    });
    return new Response("OK", { status: 200 });
  }
}