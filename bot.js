// ====== Тарифы и константы Telegram-бота ======
export const BOT_PLANS = [
  { id: "1m", label: "🔥 1 месяц — 120 ₽", period: "1 месяц", days: 30, price: 120 },
  { id: "3m", label: "⚡️ 3 месяца — 340 ₽", period: "3 месяца", days: 90, price: 340 },
  { id: "6m", label: "💎 6 месяцев — 620 ₽", period: "6 месяцев", days: 180, price: 620 },
  { id: "12m", label: "👑 1 год — 860 ₽", period: "1 год", days: 365, price: 860 }
];

export const TG_SUPPORT_USERNAME = "snokyxyz";
export const BOT_ADMIN_USERNAME = "snokyxyz";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
const TG_STATE_PREFIX = "tg_state_";

const MENU_IMAGES = {
  home: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image1.png",
  ref: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image2.png",
  buy: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image3.png",
  terms: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/image4.png"
};

// ====== Telegram Bot API Helper ======
export async function tgApi(token, method, payload) {
  if (!token) return null;
  try {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: isFormData ? undefined : { "Content-Type": "application/json" },
      body: isFormData ? payload : JSON.stringify(payload)
    });
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchPhotoFormData(chatId, photoUrl, caption, parseMode, replyMarkup) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const imgRes = await fetch(photoUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: ctrl.signal
    });
    if (!imgRes.ok) {
      return { ok: false, error: `fetch_status_${imgRes.status}` };
    }
    const buf = await imgRes.arrayBuffer();
    if (!buf.byteLength) {
      return { ok: false, error: "empty_image_buffer" };
    }
    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("photo", new Blob([buf], { type: contentType }), "menu.jpeg");
    if (caption) form.append("caption", caption);
    if (parseMode) form.append("parse_mode", parseMode);
    if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
    return { ok: true, form };
  } catch (e) {
    return { ok: false, error: e?.message || "fetch_failed" };
  } finally {
    clearTimeout(timer);
  }
}

// ====== Определение модели устройства по User-Agent ======
export function detectDeviceModel(ua) {
  const s = String(ua || "");
  if (/iqoo/i.test(s)) return "iQOO";
  if (/vivo/i.test(s)) return "Vivo";
  if (/samsung|sm-|galaxy/i.test(s)) return "Samsung";
  if (/iphone/i.test(s)) return "iPhone";
  if (/ipad/i.test(s)) return "iPad";
  if (/xiaomi|redmi|poco/i.test(s)) return "Xiaomi";
  if (/realme/i.test(s)) return "Realme";
  if (/oneplus/i.test(s)) return "OnePlus";
  if (/huawei|honor/i.test(s)) return "Huawei";
  if (/pixel/i.test(s)) return "Google Pixel";
  if (/windows/i.test(s)) return "Windows PC";
  if (/macintosh|mac os/i.test(s)) return "Mac";
  if (/android/i.test(s)) return "Android";
  return "Устройство";
}

// ====== Нормализация устройств подписки ======
export function normalizeSubDevices(sub) {
  if (!sub) return [];
  if (!Array.isArray(sub.devices)) sub.devices = [];
  sub.devices = sub.devices.map((d, idx) => {
    if (typeof d === "string") {
      return {
        hwid: d,
        label: `Устройство ${idx + 1}`,
        enabled: true,
        ua: "—",
        last_seen: Date.now()
      };
    }
    return {
      hwid: d.hwid,
      label: d.label || detectDeviceModel(d.ua) || `Устройство ${idx + 1}`,
      enabled: d.enabled !== false,
      ua: d.ua || "—",
      last_seen: d.last_seen || Date.now()
    };
  });
  return sub.devices;
}

// ====== Поиск подписки по Telegram username или tg_id ======
export function findSubByTgUser(subs, username, userId) {
  const cleanUser = (username || "").toLowerCase().replace(/^@/, "");
  const entries = Object.values(subs || {});
  if (cleanUser) {
    const byName = entries.find(s => (s.tg_username || "").toLowerCase().replace(/^@/, "") === cleanUser);
    if (byName) return byName;
  }
  return entries.find(s => String(s.tg_id) === String(userId)) || null;
}

function formatExpire(ts) {
  if (!ts) return "Безлимит";
  return new Date(ts).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeTgMarkdown(str) {
  return String(str || "").replace(/([_*`\[])/g, "\\$1");
}

function isBotAdmin(from) {
  const uname = String(from?.username || "").toLowerCase().replace(/^@/, "");
  return uname === BOT_ADMIN_USERNAME.toLowerCase();
}

function getBotAdminKeyboard(settings) {
  const globalOn = settings?.global_enabled !== false;
  return {
    inline_keyboard: [
      [
        {
          text: globalOn ? "🟢 Рубильник: ВКЛ" : "🔴 Рубильник: ВЫКЛ",
          callback_data: "adm_toggle_global"
        },
        { text: "🔄 Сбросить кэш", callback_data: "adm_clear_cache" }
      ],
      [{ text: "👥 Список пользователей (0)", callback_data: "adm_users_0" }],
      [{ text: "🏠 В меню", callback_data: "menu_home" }]
    ]
  };
}

function buildAdminDashboardView(subs, settings, page = 0) {
  const entries = Object.values(subs || {});
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const slice = entries.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const activeSubs = entries.filter(s => s.enabled !== false).length;
  const totalDevices = entries.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0);

  const lines = [
    `🛠 *Админ-панель ${BRAND_NAME}*`,
    `Рубильник: *${settings?.global_enabled !== false ? "ВКЛ ✅" : "ВЫКЛ 🔒"}*`,
    `Пользователей/подписок: *${entries.length}* (активных: *${activeSubs}*), устройств: *${totalDevices}*`,
    ""
  ];

  if (!slice.length) {
    lines.push("Список пользователей пуст.");
  } else {
    slice.forEach((s, i) => {
      const idx = safePage * pageSize + i + 1;
      const devs = Array.isArray(s.devices) ? s.devices : [];
      const activeDevs = devs.filter(d => typeof d === "string" || d.enabled !== false).length;
      const uname = s.tg_username ? ` (${s.tg_username})` : "";
      lines.push(
        `${idx}. *${escapeTgMarkdown(s.name || s.id)}*${escapeTgMarkdown(uname)} — ` +
        `${s.enabled !== false ? "✅" : "🔒"} · ${activeDevs}/${s.max_devices || 5} · ${formatExpire(s.expire_at)}`
      );
    });
  }

  const rows = [
    [
      {
        text: settings?.global_enabled !== false ? "🟢 Рубильник: ВКЛ" : "🔴 Рубильник: ВЫКЛ",
        callback_data: "adm_toggle_global"
      },
      { text: "🔄 Сбросить кэш", callback_data: "adm_clear_cache" }
    ]
  ];

  slice.forEach(s => {
    const shortId = String(s.id).slice(0, 24);
    const label = `${s.enabled !== false ? "✅" : "🔒"} ${(s.tg_username || s.name || s.id).slice(0, 18)}`;
    rows.push([{ text: label, callback_data: `adm_sub_${shortId}` }]);
  });

  if (totalPages > 1) {
    const nav = [];
    if (safePage > 0) nav.push({ text: "⬅️", callback_data: `adm_users_${safePage - 1}` });
    nav.push({ text: `${safePage + 1}/${totalPages}`, callback_data: `adm_users_${safePage}` });
    if (safePage < totalPages - 1) nav.push({ text: "➡️", callback_data: `adm_users_${safePage + 1}` });
    rows.push(nav);
  }

  rows.push([{ text: "🏠 В меню", callback_data: "menu_home" }]);
  return { text: lines.join("\n"), replyMarkup: { inline_keyboard: rows } };
}

function buildAdminSubView(sub, page = 0) {
  const devs = normalizeSubDevices(sub);
  const activeDevs = devs.filter(d => d.enabled !== false).length;
  const text =
    `👤 *Подписка: ${escapeTgMarkdown(sub.name || sub.id)}*\n` +
    `ID: \`${escapeTgMarkdown(sub.id)}\`\n` +
    `TG: ${escapeTgMarkdown(sub.tg_username || "—")} (${sub.tg_id || "—"})\n` +
    `Тариф: *${escapeTgMarkdown(sub.plan || "Основной")}*\n` +
    `Статус: *${sub.enabled !== false ? "Активна ✅" : "Отключена 🔒"}*\n` +
    `Срок: *${formatExpire(sub.expire_at)}*\n` +
    `Устройства: *${activeDevs} / ${sub.max_devices || 5}* (всего: ${devs.length})`;

  const sid = String(sub.id).slice(0, 24);
  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "-7д", callback_data: `adm_exp_${sid}_-7` },
        { text: "+7д", callback_data: `adm_exp_${sid}_7` },
        { text: "+30д", callback_data: `adm_exp_${sid}_30` },
        { text: "+90д", callback_data: `adm_exp_${sid}_90` }
      ],
      [
        { text: sub.enabled !== false ? "🔒 Выключить" : "✅ Включить", callback_data: `adm_tog_${sid}` },
        { text: "🔄 Сброс устройств", callback_data: `adm_rst_${sid}` }
      ],
      [{ text: "🗑 Удалить подписку", callback_data: `adm_del_${sid}` }],
      [{ text: "⬅️ К списку пользователей", callback_data: `adm_users_${page}` }]
    ]
  };
  return { text, replyMarkup };
}

// ====== Состояние ожидания ввода в KV ======
async function getUserState(env, tgId) {
  try {
    return await env.DB.get(`${TG_STATE_PREFIX}${tgId}`, "json");
  } catch {
    return null;
  }
}

async function setUserState(env, tgId, state) {
  try {
    await env.DB.put(`${TG_STATE_PREFIX}${tgId}`, JSON.stringify(state), { expirationTtl: 600 });
  } catch (_) {}
}

async function clearUserState(env, tgId) {
  try {
    await env.DB.delete(`${TG_STATE_PREFIX}${tgId}`);
  } catch (_) {}
}

// ====== Клавиатуры ======
function getMainKeyboard(hasSub) {
  const rows = [];
  if (!hasSub) {
    rows.push([{ text: "🎁 Попробовать бесплатно (3 дня)", callback_data: "activate_trial" }]);
  }
  rows.push([
    { text: "🛒 Тарифы", callback_data: "menu_buy" },
    { text: "📋 Моя подписка", callback_data: "menu_my_sub" }
  ]);
  rows.push([
    { text: "👥 Реферальная система", callback_data: "menu_ref" },
    { text: "💬 Поддержка", url: `https://t.me/${TG_SUPPORT_USERNAME}` }
  ]);
  rows.push([
    { text: "📄 Пользовательское соглашение", callback_data: "menu_terms" }
  ]);
  return { inline_keyboard: rows };
}

function getPlansKeyboard() {
  return {
    inline_keyboard: [
      ...BOT_PLANS.map(p => [{ text: p.label, callback_data: `buy_${p.id}` }]),
      [{ text: "⬅️ Назад в меню", callback_data: "menu_home" }]
    ]
  };
}

function getMySubKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📱 Устройства", callback_data: "my_devices" }],
      [
        { text: "🛒 Тарифы", callback_data: "menu_buy" },
        { text: "🏠 В меню", callback_data: "menu_home" }
      ]
    ]
  };
}

function getDevicesListKeyboard(devices) {
  const rows = (devices || []).map((d, i) => [
    {
      text: `${d.enabled === false ? "🔒" : "📱"} ${d.label || `Устройство ${i + 1}`}`,
      callback_data: `dev_view_${i}`
    }
  ]);
  rows.push([
    { text: "⬅️ К подписке", callback_data: "menu_my_sub" },
    { text: "🏠 В меню", callback_data: "menu_home" }
  ]);
  return { inline_keyboard: rows };
}

function getDeviceActionKeyboard(idx, isEnabled) {
  return {
    inline_keyboard: [
      [
        { text: "✏️ Переименовать", callback_data: `dev_rename_${idx}` },
        { text: isEnabled ? "🔒 Заблокировать" : "✅ Разблокировать", callback_data: `dev_toggle_${idx}` }
      ],
      [{ text: "🗑 Удалить устройство", callback_data: `dev_delete_${idx}` }],
      [
        { text: "⬅️ К устройствам", callback_data: "my_devices" },
        { text: "🏠 В меню", callback_data: "menu_home" }
      ]
    ]
  };
}

// ====== Отправка / обновление экрана с безопасным fallback на текст ======
async function renderScreen(token, chatId, messageId, text, replyMarkup, parseMode = "Markdown", photoUrl = null, env = null, appendWebhookLog = null) {
  if (photoUrl) {
    // 1. Скачиваем картинку в воркере и шлём напрямую файлом (multipart/form-data)
    const prepared = await fetchPhotoFormData(chatId, photoUrl, text, parseMode, replyMarkup);
    let sentPhoto = null;

    if (prepared.ok) {
      sentPhoto = await tgApi(token, "sendPhoto", prepared.form);
      if (sentPhoto?.ok) {
        if (messageId) {
          await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId });
        }
        return sentPhoto;
      }
    }

    // 2. Запасной вариант: пробуем отправить по прямому URL
    if (!sentPhoto?.ok) {
      sentPhoto = await tgApi(token, "sendPhoto", {
        chat_id: chatId,
        photo: photoUrl,
        caption: text,
        parse_mode: parseMode,
        reply_markup: replyMarkup
      });
      if (sentPhoto?.ok) {
        if (messageId) {
          await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId });
        }
        return sentPhoto;
      }
    }

    if (env && typeof appendWebhookLog === "function") {
      await appendWebhookLog(env, {
        ok: false,
        event: "photo_failed",
        detail: `url=${photoUrl} prep=${prepared.ok ? "ok" : prepared.error} err=${JSON.stringify(sentPhoto || {}).slice(0, 220)}`
      });
    }
  }

  if (messageId) {
    const edited = await tgApi(token, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: parseMode,
      reply_markup: replyMarkup,
      disable_web_page_preview: true
    });
    if (edited?.ok) return edited;
  }

  return tgApi(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: parseMode,
    reply_markup: replyMarkup,
    disable_web_page_preview: true
  });
}

// ====== Обработчик Webhook от Telegram ======
export async function handleTelegramWebhook(request, env, origin, deps) {
  const {
    getSettings,
    getSubscriptions,
    saveSubscriptions,
    appendWebhookLog,
    defaultSubId
  } = deps;

  try {
    const settings = await getSettings(env);
    const token = (settings.tg_bot_token || "").trim();
    if (!token) {
      await appendWebhookLog(env, { ok: false, event: "missing_token", detail: "tg_bot_token is empty" });
      return new Response("Bot token not configured", { status: 200 });
    }

    const update = await request.json();
    const message = update.message;
    const cb = update.callback_query;

    const from = message?.from || cb?.from;
    const chatId = message?.chat?.id || cb?.message?.chat?.id;
    const cbMessageId = cb?.message?.message_id || null;
    if (!from || !chatId) {
      await appendWebhookLog(env, {
        ok: false,
        event: "missing_from_or_chat",
        detail: JSON.stringify(update).slice(0, 300)
      });
      return new Response("OK", { status: 200 });
    }

    const tgId = from.id;
    const username = from.username ? `@${from.username}` : "";
    const displayName = from.first_name || username || `User ${tgId}`;
    const subs = await getSubscriptions(env);
    const userSub = findSubByTgUser(subs, from.username, tgId);

    // 1. Текстовый ввод (переименование устройства)
    if (message?.text && !message.text.startsWith("/start")) {
      const state = await getUserState(env, tgId);
      if (state?.action === "rename_device" && userSub) {
        const newLabel = message.text.trim().slice(0, 32);
        const devices = normalizeSubDevices(userSub);
        const dev = devices[state.deviceIndex];
        if (dev && newLabel) {
          dev.label = newLabel;
          await saveSubscriptions(env, subs);
          await clearUserState(env, tgId);
          await renderScreen(
            token,
            chatId,
            state.messageId || null,
            `✅ Устройство переименовано в *${escapeTgMarkdown(newLabel)}*.`,
            getDeviceActionKeyboard(state.deviceIndex, dev.enabled !== false)
          );
          return new Response("OK", { status: 200 });
        }
      }
    }

    // 2. Команда /start и /admin
    if (message?.text && message.text.startsWith("/admin")) {
      if (!isBotAdmin(from)) {
        await appendWebhookLog(env, {
          ok: false,
          event: "admin_denied",
          detail: `chatId=${chatId} user=${username || tgId}`
        });
        return new Response("OK", { status: 200 });
      }
      await clearUserState(env, tgId);
      const view = buildAdminDashboardView(subs, settings, 0);
      await renderScreen(token, chatId, null, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
      return new Response("OK", { status: 200 });
    }

    if (message?.text && message.text.startsWith("/start")) {
      await clearUserState(env, tgId);
      const parts = message.text.trim().split(/\s+/);
      const payload = parts[1] || "";
      if (payload.startsWith("ref_") && !userSub) {
        const refId = payload.replace(/^ref_/, "");
        if (refId && String(refId) !== String(tgId)) {
          await setUserState(env, tgId, { pending_referrer: refId });
        }
      }

      const text = !userSub
        ? `🚀 *${BRAND_NAME} — быстрый и безопасный VPN*\n\n` +
          `• Высокая скорость без лишних настроек\n` +
          `• До 5 устройств на одной подписке\n` +
          `• Бонусные дни за приглашение друзей\n\n` +
          `Нажмите *«Попробовать бесплатно»*, чтобы получить 3 дня:`
        : `🚀 *${BRAND_NAME} — главное меню*\n\n` +
          `Статус: *${userSub.enabled ? "Активна ✅" : "Отключена 🔒"}*\n` +
          `Действует до: *${formatExpire(userSub.expire_at)}*`;

      const sent = await renderScreen(
        token,
        chatId,
        null,
        text,
        getMainKeyboard(Boolean(userSub)),
        "Markdown",
        MENU_IMAGES.home,
        env,
        appendWebhookLog
      );
      await appendWebhookLog(env, {
        ok: Boolean(sent?.ok),
        event: userSub ? "start_existing_user" : "start_new_user",
        detail: `chatId=${chatId} user=${username || tgId}`
      });
      return new Response("OK", { status: 200 });
    }

    // 3. Inline-кнопки
    if (cb?.data) {
      await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id });
      const data = cb.data;

      if (data.startsWith("adm_")) {
        if (!isBotAdmin(from)) {
          return new Response("OK", { status: 200 });
        }

        if (data === "adm_toggle_global") {
          settings.global_enabled = settings.global_enabled === false;
          if (typeof deps.saveSettings === "function") {
            await deps.saveSettings(env, settings);
          } else if (env?.DB && deps.settingsKey) {
            await env.DB.put(deps.settingsKey, JSON.stringify(settings));
          }
          const view = buildAdminDashboardView(subs, settings, 0);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data === "adm_clear_cache") {
          if (env?.DB && deps.cacheKey) {
            await env.DB.delete(deps.cacheKey);
          }
          await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id, text: "Кэш очищен", show_alert: false });
          const view = buildAdminDashboardView(subs, settings, 0);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data.startsWith("adm_users_")) {
          const page = Number(data.replace("adm_users_", "")) || 0;
          const view = buildAdminDashboardView(subs, settings, page);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data.startsWith("adm_sub_")) {
          const prefix = data.replace("adm_sub_", "");
          const target = Object.values(subs || {}).find(s => String(s.id).startsWith(prefix));
          if (!target) {
            const view = buildAdminDashboardView(subs, settings, 0);
            await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
          } else {
            const view = buildAdminSubView(target, 0);
            await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
          }
        } else if (data.startsWith("adm_exp_")) {
          const rest = data.replace("adm_exp_", "");
          const lastUnderscore = rest.lastIndexOf("_");
          const prefix = rest.slice(0, lastUnderscore);
          const days = Number(rest.slice(lastUnderscore + 1)) || 0;
          const target = Object.values(subs || {}).find(s => String(s.id).startsWith(prefix));
          if (target) {
            const now = Date.now();
            const base = target.expire_at && Number(target.expire_at) > now ? Number(target.expire_at) : now;
            const next = base + days * 24 * 60 * 60 * 1000;
            target.expire_at = next <= now ? now : next;
            await saveSubscriptions(env, subs);
            const view = buildAdminSubView(target, 0);
            await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
          }
        } else if (data.startsWith("adm_tog_")) {
          const prefix = data.replace("adm_tog_", "");
          const target = Object.values(subs || {}).find(s => String(s.id).startsWith(prefix));
          if (target) {
            target.enabled = target.enabled === false;
            await saveSubscriptions(env, subs);
            const view = buildAdminSubView(target, 0);
            await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
          }
        } else if (data.startsWith("adm_rst_")) {
          const prefix = data.replace("adm_rst_", "");
          const target = Object.values(subs || {}).find(s => String(s.id).startsWith(prefix));
          if (target) {
            target.devices = [];
            await saveSubscriptions(env, subs);
            const view = buildAdminSubView(target, 0);
            await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
          }
        } else if (data.startsWith("adm_del_")) {
          const prefix = data.replace("adm_del_", "");
          const target = Object.values(subs || {}).find(s => String(s.id).startsWith(prefix));
          if (target) {
            delete subs[target.id];
            await saveSubscriptions(env, subs);
          }
          const view = buildAdminDashboardView(subs, settings, 0);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        }

        await appendWebhookLog(env, {
          ok: true,
          event: "bot_admin",
          detail: `chatId=${chatId} user=${username || tgId} data=${data}`
        });
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_home") {
        await clearUserState(env, tgId);
        const text = !userSub
          ? `🚀 *${BRAND_NAME} — быстрый и безопасный VPN*\n\n` +
            `• Высокая скорость без лишних настроек\n` +
            `• До 5 устройств на одной подписке\n` +
            `• Бонусные дни за приглашение друзей\n\n` +
            `Выберите раздел:`
          : `🚀 *${BRAND_NAME} — главное меню*\n\n` +
            `Статус: *${userSub.enabled ? "Активна ✅" : "Отключена 🔒"}*\n` +
            `Действует до: *${formatExpire(userSub.expire_at)}*`;
        await renderScreen(token, chatId, cbMessageId, text, getMainKeyboard(Boolean(userSub)), "Markdown", MENU_IMAGES.home, env, appendWebhookLog);
      } else if (data === "menu_ref") {
        await clearUserState(env, tgId);
        const refCount = Number(userSub?.referrals_count || 0);
        const bonusDays = Number(userSub?.referral_bonus_days || 0);
        const botName = settings.tg_bot_username || BOT_USERNAME;
        const refLink = `https://t.me/${botName}?start=ref_${tgId}`;
        const text =
          `👥 *Реферальная система ${BRAND_NAME}*\n\n` +
          `Приглашай друзей по своей ссылке и получай *+${REFERRAL_BONUS_DAYS} дн.* к подписке за каждого нового пользователя! 🎁\n\n` +
          `🔗 Твоя ссылка:\n\`${refLink}\`\n\n` +
          `📊 Приглашено друзей: *${refCount}*\n` +
          `🎉 Получено бонусных дней: *${bonusDays}*`;
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          text,
          {
            inline_keyboard: [
              [{ text: "📨 Поделиться ссылкой", url: `https://t.me/share/url?url=${encodeURIComponent(refLink)}&text=${encodeURIComponent(`Попробуй ${BRAND_NAME} — быстрый VPN с 3 днями бесплатно!`)}` }],
              [{ text: "⬅️ Назад в меню", callback_data: "menu_home" }]
            ]
          },
          "Markdown",
          MENU_IMAGES.ref,
          env,
          appendWebhookLog
        );
      } else if (data === "menu_buy") {
        await clearUserState(env, tgId);
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          `🛒 *Тарифы ${BRAND_NAME}*\n\nВыберите подходящий период:`,
          getPlansKeyboard(),
          "Markdown",
          MENU_IMAGES.buy,
          env,
          appendWebhookLog
        );
      } else if (data === "menu_terms") {
        await clearUserState(env, tgId);
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          `📄 *Пользовательское соглашение ${BRAND_NAME}*\n\nРаздел скоро будет добавлен.`,
          {
            inline_keyboard: [
              [{ text: "⬅️ Назад в меню", callback_data: "menu_home" }]
            ]
          },
          "Markdown",
          MENU_IMAGES.terms,
          env,
          appendWebhookLog
        );
      } else if (data.startsWith("buy_")) {
        const planId = data.replace(/^buy_/, "");
        const plan = BOT_PLANS.find(p => p.id === planId) || BOT_PLANS[0];
        const msgText = `Хочу купить подписку ${BRAND_NAME} на "${plan.period}" "${plan.price} ₽"`;
        const buyUrl = `https://t.me/${TG_SUPPORT_USERNAME}?text=${encodeURIComponent(msgText)}`;
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          `💳 Тариф: *${plan.label}*\n\n` +
          `Для оформления отправьте сообщение в ЛС @${TG_SUPPORT_USERNAME}:\n\`${msgText}\``,
          {
            inline_keyboard: [
              [{ text: `✉️ Написать @${TG_SUPPORT_USERNAME}`, url: buyUrl }],
              [
                { text: "⬅️ Назад к тарифам", callback_data: "menu_buy" },
                { text: "🏠 В меню", callback_data: "menu_home" }
              ]
            ]
          }
        );
      } else if (data === "activate_trial") {
        if (!userSub) {
          const state = await getUserState(env, tgId);
          const pendingRef = state?.pending_referrer || null;

          if (pendingRef && String(pendingRef) !== String(tgId)) {
            const refSub = findSubByTgUser(subs, "", pendingRef);
            if (refSub) {
              const now = Date.now();
              const baseExpire = refSub.expire_at && Number(refSub.expire_at) > now ? Number(refSub.expire_at) : now;
              refSub.expire_at = baseExpire + REFERRAL_BONUS_DAYS * 24 * 60 * 60 * 1000;
              refSub.referrals_count = Number(refSub.referrals_count || 0) + 1;
              refSub.referral_bonus_days = Number(refSub.referral_bonus_days || 0) + REFERRAL_BONUS_DAYS;
            }
          }

          const subId = "tg_" + tgId + "_" + Math.random().toString(36).slice(2, 6);
          subs[subId] = {
            id: subId,
            name: displayName,
            plan: "Пробный (3 дня)",
            tg_id: tgId,
            tg_username: username,
            referred_by: pendingRef,
            referrals_count: 0,
            referral_bonus_days: 0,
            enabled: true,
            max_devices: 5,
            devices: [],
            expire_at: Date.now() + 3 * 24 * 60 * 60 * 1000,
            created_at: Date.now()
          };
          await saveSubscriptions(env, subs);
          await clearUserState(env, tgId);
        }
        const activeSub = findSubByTgUser(subs, from.username, tgId);
        const subUrl = activeSub.id === defaultSubId ? `${origin}/` : `${origin}/${activeSub.id}`;
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          `🎁 *Пробный доступ ${BRAND_NAME} активирован!*\n\n` +
          `Ссылка: \`${subUrl}\`\n` +
          `Действует до: *${formatExpire(activeSub.expire_at)}*`,
          getMySubKeyboard()
        );
      } else if (data === "menu_my_sub") {
        await clearUserState(env, tgId);
        if (!userSub) {
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            "Подписка не найдена. Активируйте пробный доступ или выберите тариф.",
            {
              inline_keyboard: [
                [{ text: "🎁 Пробный доступ (3 дня)", callback_data: "activate_trial" }],
                [{ text: "🛒 Купить подписку", callback_data: "menu_buy" }],
                [{ text: "⬅️ Назад", callback_data: "menu_home" }]
              ]
            }
          );
        } else {
          const devices = normalizeSubDevices(userSub);
          const activeCount = devices.filter(d => d.enabled !== false).length;
          const maxDevices = Number(userSub.max_devices) || 5;
          const subUrl = userSub.id === defaultSubId ? `${origin}/` : `${origin}/${userSub.id}`;
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            `📋 *Моя подписка*\n` +
            `Тариф: *${escapeTgMarkdown(userSub.plan || userSub.name || "Основной")}*\n` +
            `Статус: *${userSub.enabled ? "Активна ✅" : "Отключена 🔒"}*\n` +
            `Срок: *${formatExpire(userSub.expire_at)}*\n` +
            `Устройства: *${activeCount} / ${maxDevices}*\n` +
            `Ссылка: \`${subUrl}\``,
            getMySubKeyboard()
          );
        }
      } else if (data === "my_devices") {
        await clearUserState(env, tgId);
        if (!userSub) {
          await renderScreen(token, chatId, cbMessageId, "Подписка не найдена.", getMainKeyboard(false));
        } else {
          const devices = normalizeSubDevices(userSub);
          const text = devices.length
            ? `📱 *Все твои устройства (${devices.length})*\nВыберите устройство ниже для управления:`
            : "📱 *Устройств пока нет*\nПодключите ссылку подписки в клиенте — устройство появится здесь.";
          await renderScreen(token, chatId, cbMessageId, text, getDevicesListKeyboard(devices));
        }
      } else if (data.startsWith("dev_view_")) {
        const idx = Number(data.replace("dev_view_", ""));
        const devices = normalizeSubDevices(userSub);
        const dev = devices[idx];
        if (!dev) {
          await renderScreen(token, chatId, cbMessageId, "Устройство не найдено.", getDevicesListKeyboard(devices));
        } else {
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            `📱 *${escapeTgMarkdown(dev.label)}*\n` +
            `Статус: *${dev.enabled === false ? "Заблокировано 🔒" : "Активно ✅"}*\n` +
            `Клиент: \`${escapeTgMarkdown(dev.ua || "—")}\``,
            getDeviceActionKeyboard(idx, dev.enabled !== false)
          );
        }
      } else if (data.startsWith("dev_toggle_")) {
        const idx = Number(data.replace("dev_toggle_", ""));
        const devices = normalizeSubDevices(userSub);
        const dev = devices[idx];
        if (dev) {
          dev.enabled = dev.enabled === false;
          await saveSubscriptions(env, subs);
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            `📱 *${escapeTgMarkdown(dev.label)}*\n` +
            `Статус: *${dev.enabled === false ? "Заблокировано 🔒" : "Активно ✅"}*\n` +
            `Клиент: \`${escapeTgMarkdown(dev.ua || "—")}\``,
            getDeviceActionKeyboard(idx, dev.enabled !== false)
          );
        }
      } else if (data.startsWith("dev_delete_")) {
        const idx = Number(data.replace("dev_delete_", ""));
        const devices = normalizeSubDevices(userSub);
        if (devices[idx]) {
          devices.splice(idx, 1);
          await saveSubscriptions(env, subs);
        }
        const text = devices.length
          ? `🗑 Устройство удалено.\n\n📱 *Все твои устройства (${devices.length}):*`
          : "🗑 Устройство удалено. Список устройств пуст.";
        await renderScreen(token, chatId, cbMessageId, text, getDevicesListKeyboard(devices));
      } else if (data.startsWith("dev_rename_")) {
        const idx = Number(data.replace("dev_rename_", ""));
        const devices = normalizeSubDevices(userSub);
        const dev = devices[idx];
        if (dev) {
          await setUserState(env, tgId, {
            action: "rename_device",
            deviceIndex: idx,
            messageId: cbMessageId
          });
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            `✏️ *Переименование: ${escapeTgMarkdown(dev.label)}*\n\n` +
            `Отправьте новое название одним сообщением (например: \`iQOO 12\`, \`iPhone 16\`, \`Samsung S24\`).`,
            {
              inline_keyboard: [
                [
                  { text: "⬅️ Назад", callback_data: `dev_view_${idx}` },
                  { text: "🏠 В меню", callback_data: "menu_home" }
                ]
              ]
            }
          );
        }
      }

      await appendWebhookLog(env, {
        ok: true,
        event: "callback_query",
        detail: `chatId=${chatId} user=${username || tgId} data=${data}`
      });
    }

    return new Response("OK", { status: 200 });
  } catch (e) {
    await appendWebhookLog(env, {
      ok: false,
      event: "exception",
      detail: e && e.stack ? e.stack.slice(0, 400) : String(e)
    });
    return new Response("OK", { status: 200 });
  }
}
