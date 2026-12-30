export const BOT_PLANS = [
  { id: "1m", title: "1 месяц", period: "1 месяц", days: 30, price: 120, discount: 0 },
  { id: "3m", title: "3 месяца", period: "3 месяца", days: 90, price: 342, discount: 5 },
  { id: "6m", title: "6 месяцев", period: "6 месяцев", days: 180, price: 648, discount: 10 },
  { id: "9m", title: "9 месяцев", period: "9 месяцев", days: 270, price: 918, discount: 15 },
  { id: "12m", title: "12 месяцев", period: "12 месяцев", days: 365, price: 1152, discount: 20 }
];

export const ADMIN_USERNAME = "snokyxyz";
export const TG_SUPPORT_USERNAME = "wlvpnsupport_bot";
export const SUPPORT_BOT_USERNAME = "wlvpnsupport_bot";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const REQUIRED_CHANNEL_USERNAME = "wlvpnofficial";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
export const TRIAL_DAYS = 3;

const TG_STATE_PREFIX = "tg_state_";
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

function getChannelSubscribeKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📢 Подписаться на канал", url: "https://t.me/" + REQUIRED_CHANNEL_USERNAME }],
      [{ text: "✅ Проверить подписку", callback_data: "check_sub_channel" }]
    ]
  };
}

async function isUserSubscribedToChannel(token, userId, logFn = null) {
  try {
    const res = await tgApi(token, "getChatMember", {
      chat_id: "@" + REQUIRED_CHANNEL_USERNAME,
      user_id: Number(userId)
    });
    if (!res || !res.ok) {
      if (logFn) {
        await logFn({
          ok: false,
          event: "channel_check_failed",
          detail: "user=" + userId + " -> " + (res?.description || "unknown")
        });
      }
      return false;
    }
    const status = res.result?.status;
    return status === "creator" || status === "administrator" || status === "member" || status === "restricted";
  } catch (e) {
    if (logFn) {
      await logFn({
        ok: false,
        event: "channel_check_exception",
        detail: "user=" + userId + " -> " + (e?.message || e)
      });
    }
    return false;
  }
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

function getMainKeyboard(hasSub, isAdmin = false) {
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
      : [[{ text: "🎁 Пробный период (" + TRIAL_DAYS + " дн.)", callback_data: "claim_trial" }]]),
    [
      { text: "💬 Поддержка", url: "https://t.me/" + SUPPORT_BOT_USERNAME },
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
    const contentType = res.headers.get("content-type") || "image/png";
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

      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const hasSub = Boolean(found);
      const isAdmin = isAdminUser(from);

      if (data === "check_sub_channel") {
        const isMember = await isUserSubscribedToChannel(token, tgId, logFn);
        if (!isMember) {
          await tgApi(token, "sendMessage", {
            chat_id: chatId,
            text: "❌ Подписка на канал @" + REQUIRED_CHANNEL_USERNAME + " не найдена. Подпишитесь и нажмите «Проверить подписку».",
            reply_markup: getChannelSubscribeKeyboard()
          });
          return new Response("OK", { status: 200 });
        }

        const statusText = found
          ? (found.sub.enabled === false ? "Выключена 🔴" : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at) ? "Истекла ⌛" : "Активна ✅ (до " + formatExpire(found.sub.expire_at) + ")"))
          : "Нет подписки";
        await renderScreen(
          token, chatId, messageId,
          "🚀 *" + escapeTgMarkdown(BRAND_NAME) + " — главное меню*\n\nСтатус: *" + escapeTgMarkdown(statusText) + "*",
          getMainKeyboard(hasSub, isAdmin), RAW_IMAGES.main, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "claim_trial") {
        const trialFlagKey = "trial_used_" + tgId;
        const alreadyUsed = await env.DB.get(trialFlagKey);
        if (alreadyUsed || found?.sub?.trial_used) {
          await tgApi(token, "sendMessage", { chat_id: chatId, text: "⚠️ Пробный период уже использован.", reply_markup: getMainKeyboard(hasSub, isAdmin) });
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
          getMainKeyboard(true, isAdmin), null, logFn
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_main") {
        await clearUserState(env, tgId);
        const statusText = found
          ? (found.sub.enabled === false ? "Выключена 🔴" : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at) ? "Истекла ⌛" : "Активна ✅ (до " + formatExpire(found.sub.expire_at) + ")"))
          : "Нет подписки";
        const trafficLine = found ? "\nТрафик: *" + escapeTgMarkdown(formatUnlimitedTraffic(found.sub)) + "*" : "";
        await renderScreen(
          token, chatId, messageId,
          "🚀 *" + escapeTgMarkdown(BRAND_NAME) + " — главное меню*\n\nСтатус: *" + escapeTgMarkdown(statusText) + "*" + trafficLine,
          getMainKeyboard(hasSub, isAdmin), RAW_IMAGES.main, logFn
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

      if (data === "menu_terms") {
        await renderScreen(token, chatId, messageId, "📄 *Пользовательское соглашение*", { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_main" }]] }, RAW_IMAGES.terms, logFn);
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("buy_")) {
        const planId = data.replace("buy_", "");
        const plan = BOT_PLANS.find(p => p.id === planId);
        if (!plan) return new Response("OK", { status: 200 });
        const msgText = "Я хочу купить подписку на " + plan.period + " за " + plan.price + " рублей";
        const supportBotUrl = "https://t.me/" + SUPPORT_BOT_USERNAME + "?start=buy_" + encodeURIComponent(plan.id);
        await renderScreen(
          token, chatId, messageId,
          "💳 *Оплата*\n\nТариф: *" + escapeTgMarkdown(plan.title) + "* (" + plan.price + " ₽)\n\n" +
          "Оформите заявку через бота поддержки — сообщение для оператора:\n`" + msgText + "`",
          {
            inline_keyboard: [
              [{ text: "🎫 Перейти в @" + SUPPORT_BOT_USERNAME, url: supportBotUrl }],
              [{ text: "⬅️ Назад", callback_data: "menu_plans" }]
            ]
          },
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
    const isAdmin = isAdminUser(from);

    if (/^\/start\b/i.test(text)) {
      await clearUserState(env, tgId);
      const isMember = await isUserSubscribedToChannel(token, tgId, logFn);
      if (!isMember) {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "📢 Для доступа к боту подпишитесь на наш канал @" + REQUIRED_CHANNEL_USERNAME + ", затем нажмите «Проверить подписку».",
          reply_markup: getChannelSubscribeKeyboard()
        });
        return new Response("OK", { status: 200 });
      }

      const subs = await getSubscriptions(env);
      const found = findSubByTgUser(subs, username, tgId);
      const hasSub = Boolean(found);
      const statusText = found
        ? (found.sub.enabled === false ? "Выключена 🔴" : (found.sub.expire_at && Date.now() > Number(found.sub.expire_at) ? "Истекла ⌛" : "Активна ✅ (до " + formatExpire(found.sub.expire_at) + ")"))
        : "Нет подписки";
      const trafficLine = found ? "\nТрафик: *" + escapeTgMarkdown(formatUnlimitedTraffic(found.sub)) + "*" : "";
      await renderScreen(
        token,
        chatId,
        null,
        "🚀 *" + escapeTgMarkdown(BRAND_NAME) + " — главное меню*\n\nСтатус: *" + escapeTgMarkdown(statusText) + "*" + trafficLine,
        getMainKeyboard(hasSub, isAdmin),
        RAW_IMAGES.main,
        logFn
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
      await tgApi(token, "sendMessage", { chat_id: chatId, text: "✅ Промокод активирован (+" + promo.days + " дн.).", reply_markup: getMainKeyboard(true, isAdmin) });
      return new Response("OK", { status: 200 });
    }

    if (state?.action === "rename_device") {
      const subs = await getSubscriptions(env);
      const sub = subs[state.subId];
      const devs = normalizeSubDevices(sub);
      if (devs[state.idx]) {
        devs[state.idx].label = text.slice(0, 32);
        await saveSubscriptions(env, subs);
      }
      await clearUserState(env, tgId);
      await tgApi(token, "sendMessage", { chat_id: chatId, text: "✅ Название устройства обновлено.", reply_markup: getMainKeyboard(true, isAdmin) });
      return new Response("OK", { status: 200 });
    }

    return new Response("OK", { status: 200 });
  } catch (e) {
    await logFn({ ok: false, event: "webhook_error", detail: e?.message || String(e) });
    return new Response("OK", { status: 200 });
  }
}
