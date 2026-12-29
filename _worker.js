// ====== Тарифы и константы Telegram-бота ======
export const BOT_PLANS = [
  { id: "1m", label: "🔥 1 месяц — 120 ₽", period: "1 месяц", days: 30, price: 120 },
  { id: "3m", label: "⚡️ 3 месяца — 340 ₽", period: "3 месяца", days: 90, price: 340 },
  { id: "6m", label: "💎 6 месяцев — 620 ₽", period: "6 месяцев", days: 180, price: 620 },
  { id: "12m", label: "👑 1 год — 860 ₽", period: "1 год", days: 365, price: 860 }
];

export const TG_SUPPORT_USERNAME = "snokyxyz";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
const TG_STATE_PREFIX = "tg_state_";

// ====== Telegram Bot API Helper ======
export async function tgApi(token, method, payload) {
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch {
    return null;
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
  let changed = false;
  sub.devices = sub.devices.map((d, idx) => {
    if (typeof d === "string") {
      changed = true;
      return {
        hwid: d,
        label: `Устройство ${idx + 1}`,
        enabled: true,
        ua: "—",
        last_seen: Date.now()
      };
    }
    const label = d.label || detectDeviceModel(d.ua) || `Устройство ${idx + 1}`;
    if (!d.label) changed = true;
    return {
      hwid: d.hwid,
      label,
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

// ====== Состояние ожидания ввода (например, переименование устройства) ======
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

// ====== Клавиатуры (на каждом экране есть «Назад» / «В меню») ======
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

// ====== Отправка или редактирование сообщения в одном окне (с поддержкой фото) ======
async function renderScreen(token, chatId, messageId, text, replyMarkup, parseMode = "Markdown", photoUrl = null) {
  if (photoUrl) {
    if (messageId) {
      const editedMedia = await tgApi(token, "editMessageMedia", {
        chat_id: chatId,
        message_id: messageId,
        media: {
          type: "photo",
          media: photoUrl,
          caption: text,
          parse_mode: parseMode
        },
        reply_markup: replyMarkup
      });
      if (editedMedia?.ok) return editedMedia;
      await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId });
    }
    return tgApi(token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption: text,
      parse_mode: parseMode,
      reply_markup: replyMarkup
    });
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

    // 1. Обработка текстовых сообщений (состояние переименования устройства)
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
            `✅ Устройство переименовано в *${escapeTgMarkdown(newLabel)}*\n\n` +
            `Статус: *${dev.enabled === false ? "Заблокировано 🔒" : "Активно ✅"}*\n` +
            `Клиент: \`${escapeTgMarkdown(dev.ua || "—")}\``,
            getDeviceActionKeyboard(state.deviceIndex, dev.enabled !== false)
          );
        }
        return new Response("OK", { status: 200 });
      }
    }

    // 2. Команда /start (поддержка реферальной ссылки /start ref_<id>)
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
        `${origin}/image1.jpeg`
      );
      await appendWebhookLog(env, {
        ok: Boolean(sent?.ok),
        event: userSub ? "start_existing_user" : "start_new_user",
        detail: `chatId=${chatId} user=${username || tgId}`
      });
      return new Response("OK", { status: 200 });
    }

    // 3. Нажатия inline-кнопок (все в одном окне через editMessageText / editMessageMedia)
    if (cb?.data) {
      await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id });
      const data = cb.data;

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
        await renderScreen(token, chatId, cbMessageId, text, getMainKeyboard(Boolean(userSub)), "Markdown", `${origin}/image1.jpeg`);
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
          `${origin}/image2.jpeg`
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
          `${origin}/image3.jpeg`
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
          `${origin}/image4.jpeg`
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
          let bonusForInvitee = 0;

          if (pendingRef && String(pendingRef) !== String(tgId)) {
            const refSub = findSubByTgUser(subs, "", pendingRef);
            if (refSub) {
              const now = Date.now();
              const baseExpire = refSub.expire_at && Number(refSub.expire_at) > now ? Number(refSub.expire_at) : now;
              refSub.expire_at = baseExpire + REFERRAL_BONUS_DAYS * 24 * 60 * 60 * 1000;
              refSub.referrals_count = Number(refSub.referrals_count || 0) + 1;
              refSub.referral_bonus_days = Number(refSub.referral_bonus_days || 0) + REFERRAL_BONUS_DAYS;
              bonusForInvitee = 0;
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
            referral_bonus_days: bonusForInvitee,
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
}// ====== Тарифы и константы Telegram-бота ======
export const BOT_PLANS = [
  { id: "1m", label: "🔥 1 месяц — 120 ₽", period: "1 месяц", days: 30, price: 120 },
  { id: "3m", label: "⚡️ 3 месяца — 340 ₽", period: "3 месяца", days: 90, price: 340 },
  { id: "6m", label: "💎 6 месяцев — 620 ₽", period: "6 месяцев", days: 180, price: 620 },
  { id: "12m", label: "👑 1 год — 860 ₽", period: "1 год", days: 365, price: 860 }
];

export const TG_SUPPORT_USERNAME = "snokyxyz";
export const BOT_USERNAME = "vpnwlproxy_bot";
export const BRAND_NAME = "WLVPN 🎄❄️";
export const REFERRAL_BONUS_DAYS = 3;
const TG_STATE_PREFIX = "tg_state_";

// ====== Telegram Bot API Helper ======
export async function tgApi(token, method, payload) {
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch {
    return null;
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
  let changed = false;
  sub.devices = sub.devices.map((d, idx) => {
    if (typeof d === "string") {
      changed = true;
      return {
        hwid: d,
        label: `Устройство ${idx + 1}`,
        enabled: true,
        ua: "—",
        last_seen: Date.now()
      };
    }
    const label = d.label || detectDeviceModel(d.ua) || `Устройство ${idx + 1}`;
    if (!d.label) changed = true;
    return {
      hwid: d.hwid,
      label,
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

// ====== Состояние ожидания ввода (например, переименование устройства) ======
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

// ====== Клавиатуры (на каждом экране есть «Назад» / «В меню») ======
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

// ====== Отправка или редактирование сообщения в одном окне (с поддержкой фото) ======
async function renderScreen(token, chatId, messageId, text, replyMarkup, parseMode = "Markdown", photoUrl = null) {
  if (photoUrl) {
    if (messageId) {
      const editedMedia = await tgApi(token, "editMessageMedia", {
        chat_id: chatId,
        message_id: messageId,
        media: {
          type: "photo",
          media: photoUrl,
          caption: text,
          parse_mode: parseMode
        },
        reply_markup: replyMarkup
      });
      if (editedMedia?.ok) return editedMedia;
      await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId });
    }
    return tgApi(token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption: text,
      parse_mode: parseMode,
      reply_markup: replyMarkup
    });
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

    // 1. Обработка текстовых сообщений (состояние переименования устройства)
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
            `✅ Устройство переименовано в *${escapeTgMarkdown(newLabel)}*\n\n` +
            `Статус: *${dev.enabled === false ? "Заблокировано 🔒" : "Активно ✅"}*\n` +
            `Клиент: \`${escapeTgMarkdown(dev.ua || "—")}\``,
            getDeviceActionKeyboard(state.deviceIndex, dev.enabled !== false)
          );
        }
        return new Response("OK", { status: 200 });
      }
    }

    // 2. Команда /start (поддержка реферальной ссылки /start ref_<id>)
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
        `${origin}/image1.jpeg`
      );
      await appendWebhookLog(env, {
        ok: Boolean(sent?.ok),
        event: userSub ? "start_existing_user" : "start_new_user",
        detail: `chatId=${chatId} user=${username || tgId}`
      });
      return new Response("OK", { status: 200 });
    }

    // 3. Нажатия inline-кнопок (все в одном окне через editMessageText / editMessageMedia)
    if (cb?.data) {
      await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id });
      const data = cb.data;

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
        await renderScreen(token, chatId, cbMessageId, text, getMainKeyboard(Boolean(userSub)), "Markdown", `${origin}/image1.jpeg`);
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
          `${origin}/image2.jpeg`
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
          `${origin}/image3.jpeg`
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
          `${origin}/image4.jpeg`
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
          let bonusForInvitee = 0;

          if (pendingRef && String(pendingRef) !== String(tgId)) {
            const refSub = findSubByTgUser(subs, "", pendingRef);
            if (refSub) {
              const now = Date.now();
              const baseExpire = refSub.expire_at && Number(refSub.expire_at) > now ? Number(refSub.expire_at) : now;
              refSub.expire_at = baseExpire + REFERRAL_BONUS_DAYS * 24 * 60 * 60 * 1000;
              refSub.referrals_count = Number(refSub.referrals_count || 0) + 1;
              refSub.referral_bonus_days = Number(refSub.referral_bonus_days || 0) + REFERRAL_BONUS_DAYS;
              bonusForInvitee = 0;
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
            referral_bonus_days: bonusForInvitee,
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
