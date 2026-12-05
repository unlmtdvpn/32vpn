const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION =
  "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const REQUIRED_CHANNEL = "@wlvpn_official";
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const TRIAL_DAYS = 3;
const REFERRAL_BONUS_DAYS = 14;

const TARIFFS = {
  "1m": { id: "1m", label: "1 месяц — 120 ₽", months: 1, days: 30, price: 120 },
  "3m": { id: "3m", label: "3 месяца — 324 ₽ (-10%)", months: 3, days: 90, price: 324 },
  "6m": { id: "6m", label: "6 месяцев — 576 ₽ (-20%)", months: 6, days: 180, price: 576 },
  "9m": { id: "9m", label: "9 месяцев — 702 ₽ (-35%)", months: 9, days: 270, price: 702 },
  "12m": { id: "12m", label: "12 месяцев — 740 ₽ (-49%)", months: 12, days: 365, price: 740 },
};

const PROMOCODES = {
  WINTER2027: {
    discountPercent: 20,
    bonusDays: 0,
    label: "Скидка 20% по промокоду WINTER2027",
  },
  WLVPN: {
    discountPercent: 10,
    bonusDays: 3,
    label: "Скидка 10% + 3 дня по промокоду WLVPN",
  },
};

const memoryStore = new Map();

function resolveKv(env) {
  try {
    if (env && env.KV && typeof env.KV.get === "function") return env.KV;
    if (env && env.SUBS_KV && typeof env.SUBS_KV.get === "function") return env.SUBS_KV;
    if (!env || typeof env !== "object") return null;
    for (const val of Object.values(env)) {
      if (val && typeof val.get === "function" && typeof val.put === "function") {
        return val;
      }
    }
  } catch (e) {
    console.error("resolveKv error:", e);
  }
  return null;
}

async function readJson(kv, key) {
  try {
    if (kv) {
      const data = await kv.get(key, { type: "json" });
      if (data !== null && data !== undefined) return data;
    }
  } catch (e) {
    console.error("kv.get error:", key, e);
  }

  const raw = memoryStore.get(key);
  if (!raw) return null;
  try {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (e) {
    return null;
  }
}

async function writeJson(kv, key, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  memoryStore.set(key, serialized);
  try {
    if (kv && typeof kv.put === "function") {
      await kv.put(key, serialized);
    }
  } catch (e) {
    console.error("kv.put error:", key, e);
  }
}

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function generateToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function formatDateMoscow(unixSec) {
  if (!unixSec || unixSec <= 0) return "Не активна";
  return new Date(unixSec * 1000).toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function callTelegram(botToken, method, payload) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    console.error("Telegram API error:", method, e);
    return null;
  }
}

async function sendOrEdit(botToken, chatId, messageId, text, replyMarkup) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;

  if (messageId) {
    const edited = await callTelegram(botToken, "editMessageText", {
      ...payload,
      message_id: messageId,
    });
    if (edited && edited.ok) return edited;
  }
  return callTelegram(botToken, "sendMessage", payload);
}

async function isChannelMember(botToken, userId) {
  const res = await callTelegram(botToken, "getChatMember", {
    chat_id: REQUIRED_CHANNEL,
    user_id: userId,
  });
  if (!res || !res.ok || !res.result) return true;
  return ["creator", "administrator", "member", "restricted"].includes(res.result.status);
}

async function getOrCreateProfile(kv, tgUser, refParam) {
  const userId = tgUser.id;
  const profileKey = `user_profile:${userId}`;
  const nowSec = Math.floor(Date.now() / 1000);
  let profile = await readJson(kv, profileKey);

  if (!profile) {
    const token = generateToken();
    profile = {
      userId,
      username: tgUser.username || "",
      firstName: tgUser.first_name || "",
      token,
      trialUsed: true,
      invitedBy: null,
      referralsCount: 0,
      activePromo: null,
      awaitingPromo: false,
      createdAt: new Date().toISOString(),
    };

    const subData = {
      token,
      userId,
      brand: BRAND_NAME,
      description: SERVICE_DESCRIPTION,
      channel: REQUIRED_CHANNEL,
      expiresAt: nowSec + TRIAL_DAYS * 86400,
      maxDevices: DEFAULT_DEVICE_LIMIT,
      devices: [],
      hwidList: [],
      configs: [],
      createdAt: new Date().toISOString(),
    };

    const inviterId = Number(refParam);
    if (Number.isFinite(inviterId) && inviterId > 0 && inviterId !== userId) {
      const inviterProfile = await readJson(kv, `user_profile:${inviterId}`);
      if (inviterProfile && inviterProfile.token) {
        profile.invitedBy = inviterId;
        inviterProfile.referralsCount = Number(inviterProfile.referralsCount || 0) + 1;
        await writeJson(kv, `user_profile:${inviterId}`, inviterProfile);

        const inviterSub = await readJson(kv, `sub:${inviterProfile.token}`);
        if (inviterSub) {
          const baseExp = Math.max(nowSec, Number(inviterSub.expiresAt || 0));
          inviterSub.expiresAt = baseExp + REFERRAL_BONUS_DAYS * 86400;
          await writeJson(kv, `sub:${inviterProfile.token}`, inviterSub);
        }
      }
    }

    await writeJson(kv, `sub:${token}`, subData);
    await writeJson(kv, `user_sub:${userId}`, token);
    await writeJson(kv, profileKey, profile);
  }

  let subData = await readJson(kv, `sub:${profile.token}`);
  if (!subData) {
    subData = {
      token: profile.token,
      userId,
      brand: BRAND_NAME,
      description: SERVICE_DESCRIPTION,
      channel: REQUIRED_CHANNEL,
      expiresAt: nowSec + TRIAL_DAYS * 86400,
      maxDevices: DEFAULT_DEVICE_LIMIT,
      devices: [],
      hwidList: [],
      configs: [],
      createdAt: new Date().toISOString(),
    };
    await writeJson(kv, `sub:${profile.token}`, subData);
  }

  return { profile, subData };
}

function mainKeyboard(baseUrl) {
  return {
    inline_keyboard: [
      [{ text: "🔑 Моя подписка и ссылка", callback_data: "menu:sub" }],
      [
        { text: "💳 Купить / Продлить", callback_data: "menu:tariffs" },
        { text: "🎟 Промокод", callback_data: "menu:promo" },
      ],
      [
        { text: "📱 Устройства", callback_data: "menu:devices" },
        { text: "📖 Инструкция", callback_data: "menu:guide" },
      ],
      [{ text: "👥 Пригласить друга (+14 дней)", callback_data: "menu:ref" }],
      [
        { text: "Соглашение", url: `${baseUrl}/terms` },
        { text: "Конфиденциальность", url: `${baseUrl}/privacy` },
      ],
    ],
  };
}

function backKeyboard() {
  return {
    inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu:main" }]],
  };
}

function gateKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📢 Подписаться на канал", url: "https://t.me/wlvpn_official" }],
      [{ text: "✅ Проверить подписку", callback_data: "check_sub" }],
    ],
  };
}

function mainMenuText(profile, subData, baseUrl) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = Number(subData.expiresAt || 0);
  const active = expSec > nowSec;
  const maxDevices = normalizeDeviceLimit(subData.maxDevices);
  const devicesCount = Array.isArray(subData.devices) ? subData.devices.length : 0;

  return (
    `<b>${BRAND_TITLE}</b>\n` +
    `${SERVICE_DESCRIPTION}\n\n` +
    `Статус: <b>${active ? "🟢 Активна" : "🔴 Истекла"}</b>\n` +
    `Действует до: <b>${formatDateMoscow(expSec)} (МСК)</b>\n` +
    `Устройства: <b>${devicesCount} / ${maxDevices}</b>\n` +
    (profile.activePromo
      ? `Активный промокод: <code>${profile.activePromo}</code> (-${PROMOCODES[profile.activePromo]?.discountPercent || 0}%)\n`
      : "") +
    `\nВаша ссылка подписки:\n<code>${baseUrl}/sub/${profile.token}</code>`
  );
}

function tariffsKeyboard(activePromo) {
  const promoObj = activePromo ? PROMOCODES[activePromo] : null;
  const discount = promoObj ? promoObj.discountPercent : 0;

  const rows = Object.values(TARIFFS).map((t) => {
    const finalPrice =
      discount > 0 ? Math.max(1, Math.round(t.price * (1 - discount / 100))) : t.price;
    const label =
      discount > 0 ? `${t.months} мес. — ${finalPrice} ₽ (вместо ${t.price} ₽)` : t.label;
    return [{ text: label, callback_data: `buy:${t.id}` }];
  });

  rows.push([{ text: "🎟 Ввести промокод", callback_data: "menu:promo" }]);
  rows.push([{ text: "⬅️ В главное меню", callback_data: "menu:main" }]);
  return { inline_keyboard: rows };
}

export async function handleBotRequest(request, env) {
  try {
    const botToken = env?.BOT_TOKEN || "";
    const baseUrl = env?.PUBLIC_URL || DEFAULT_PUBLIC_URL;

    if (request.method !== "POST") {
      return new Response(`${BRAND_TITLE} bot webhook active`, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    if (!botToken) {
      return new Response("BOT_TOKEN missing", { status: 500 });
    }

    const update = await request.json().catch(() => null);
    if (!update) {
      return new Response("OK", { status: 200 });
    }

    const kv = resolveKv(env);

    if (update.callback_query) {
      const cq = update.callback_query;
      const from = cq.from;
      const chatId = cq.message?.chat?.id || from?.id;
      const messageId = cq.message?.message_id;
      const data = cq.data || "";

      if (!from || !chatId) return new Response("OK", { status: 200 });

      await callTelegram(botToken, "answerCallbackQuery", { callback_query_id: cq.id });

      const subscribed = await isChannelMember(botToken, from.id);
      if (!subscribed) {
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>${BRAND_TITLE}</b>\n\nДля использования сервиса подпишитесь на ${REQUIRED_CHANNEL} и нажмите «Проверить подписку».`,
          gateKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      const { profile, subData } = await getOrCreateProfile(kv, from, null);

      if (data === "check_sub" || data === "menu:main") {
        profile.awaitingPromo = false;
        await writeJson(kv, `user_profile:${from.id}`, profile);
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          mainMenuText(profile, subData, baseUrl),
          mainKeyboard(baseUrl)
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:sub") {
        const subUrl = `${baseUrl}/sub/${profile.token}`;
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>🔑 Ваша подписка ${BRAND_TITLE}</b>\n\n` +
            `Скопируйте ссылку и вставьте в приложение (<b>Happ</b>, <b>v2RayTun</b>, <b>Incy</b>):\n\n` +
            `<code>${subUrl}</code>\n\n` +
            `Лимит устройств: <b>${normalizeDeviceLimit(subData.maxDevices)}</b>`,
          {
            inline_keyboard: [
              [{ text: "🌐 Открыть страницу подписки", url: subUrl }],
              [{ text: "⬅️ В главное меню", callback_data: "menu:main" }],
            ],
          }
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:tariffs") {
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>💳 Тарифы ${BRAND_TITLE}</b>\n` +
            `До ${DEFAULT_DEVICE_LIMIT} устройств на 1 подписку, безлимитный трафик:\n\n` +
            `• <b>1 месяц</b> — 120 ₽\n` +
            `• <b>3 месяца</b> — 324 ₽ (-10%)\n` +
            `• <b>6 месяцев</b> — 576 ₽ (-20%)\n` +
            `• <b>9 месяцев</b> — 702 ₽ (-35%)\n` +
            `• <b>12 месяцев</b> — 740 ₽ (-49%)`,
          tariffsKeyboard(profile.activePromo)
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("buy:")) {
        const tariff = TARIFFS[data.slice(4)];
        if (!tariff) return new Response("OK", { status: 200 });

        const promoObj = profile.activePromo ? PROMOCODES[profile.activePromo] : null;
        const discount = promoObj ? promoObj.discountPercent : 0;
        const finalPrice =
          discount > 0 ? Math.max(1, Math.round(tariff.price * (1 - discount / 100))) : tariff.price;

        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>🧾 Тариф: ${tariff.months} мес.</b>\n\n` +
            `• Срок: <b>${tariff.days} дней</b>\n` +
            `• Устройства: <b>до ${DEFAULT_DEVICE_LIMIT} шт.</b>\n` +
            `• К оплате: <b>${finalPrice} ₽</b>\n\n` +
            `Для оплаты свяжитесь с поддержкой через канал ${REQUIRED_CHANNEL}.`,
          {
            inline_keyboard: [
              [{ text: "💬 Перейти в канал", url: "https://t.me/wlvpn_official" }],
              [{ text: "⬅️ Назад к тарифам", callback_data: "menu:tariffs" }],
            ],
          }
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:promo") {
        profile.awaitingPromo = true;
        await writeJson(kv, `user_profile:${from.id}`, profile);
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>🎟 Активация промокода</b>\n\nОтправьте промокод в чат (например: <code>WINTER2027</code>).`,
          backKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:devices") {
        const devices = Array.isArray(subData.devices) ? subData.devices : [];
        const maxDevices = normalizeDeviceLimit(subData.maxDevices);
        const list = devices.length
          ? devices.map((d, idx) => `${idx + 1}. <code>${String(d).slice(0, 48)}</code>`).join("\n")
          : "Пока нет привязанных устройств.";

        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>📱 Устройства (${devices.length} / ${maxDevices})</b>\n\n${list}`,
          {
            inline_keyboard: [
              ...(devices.length
                ? [[{ text: "🗑 Сбросить все устройства", callback_data: "devices:reset" }]]
                : []),
              [{ text: "⬅️ В главное меню", callback_data: "menu:main" }],
            ],
          }
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "devices:reset") {
        subData.devices = [];
        subData.hwidList = [];
        await writeJson(kv, `sub:${profile.token}`, subData);
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>✅ Список устройств очищен</b>\n\nМожно заново подключить до <b>${normalizeDeviceLimit(subData.maxDevices)}</b> устройств.`,
          backKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:guide") {
        const subUrl = `${baseUrl}/sub/${profile.token}`;
        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>📖 Как подключить ${BRAND_TITLE}</b>\n\n` +
            `1. Установите <b>Happ</b>, <b>v2RayTun</b>, <b>Incy</b> или <b>Hiddify</b>.\n` +
            `2. Скопируйте ссылку подписки:\n<code>${subUrl}</code>\n` +
            `3. Импортируйте ссылку в приложении и включите подключение.`,
          backKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:ref") {
        const botUsername = env?.BOT_USERNAME || "";
        const refLink = botUsername
          ? `https://t.me/${botUsername.replace(/^@/, "")}?start=${from.id}`
          : `${baseUrl}/?ref=${from.id}`;

        await sendOrEdit(
          botToken,
          chatId,
          messageId,
          `<b>👥 Реферальная программа ${BRAND_TITLE}</b>\n\n` +
            `Бонус за приглашённого друга: <b>+${REFERRAL_BONUS_DAYS} дней</b>.\n` +
            `Приглашено друзей: <b>${profile.referralsCount || 0}</b>\n\n` +
            `Ваша ссылка:\n<code>${refLink}</code>`,
          backKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      return new Response("OK", { status: 200 });
    }

    const message = update.message || update.edited_message;
    if (!message || !message.chat || !message.from) {
      return new Response("OK", { status: 200 });
    }

    const chatId = message.chat.id;
    const from = message.from;
    const text = (message.text || "").trim();

    const subscribed = await isChannelMember(botToken, from.id);
    if (!subscribed) {
      await sendOrEdit(
        botToken,
        chatId,
        null,
        `<b>${BRAND_TITLE}</b>\n\nДля доступа к боту и получения <b>${TRIAL_DAYS} дней бесплатно</b> подпишитесь на ${REQUIRED_CHANNEL}.`,
        gateKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    const startMatch = text.match(/^\/start(?:\s+(.+))?$/i);
    const refParam = startMatch ? (startMatch[1] || "").trim() : null;
    const { profile, subData } = await getOrCreateProfile(kv, from, refParam);

    if (profile.awaitingPromo && !text.startsWith("/")) {
      const code = text.toUpperCase();
      profile.awaitingPromo = false;

      if (PROMOCODES[code]) {
        const promo = PROMOCODES[code];
        profile.activePromo = code;

        if (promo.bonusDays > 0) {
          const nowSec = Math.floor(Date.now() / 1000);
          subData.expiresAt =
            Math.max(nowSec, Number(subData.expiresAt || 0)) + promo.bonusDays * 86400;
          await writeJson(kv, `sub:${profile.token}`, subData);
        }

        await writeJson(kv, `user_profile:${from.id}`, profile);
        await sendOrEdit(
          botToken,
          chatId,
          null,
          `✅ Промокод <code>${code}</code> активирован!\n${promo.label}.`,
          mainKeyboard(baseUrl)
        );
      } else {
        await writeJson(kv, `user_profile:${from.id}`, profile);
        await sendOrEdit(
          botToken,
          chatId,
          null,
          `❌ Промокод <code>${code}</code> не найден или истёк.`,
          mainKeyboard(baseUrl)
        );
      }
      return new Response("OK", { status: 200 });
    }

    if (text === "/promo") {
      profile.awaitingPromo = true;
      await writeJson(kv, `user_profile:${from.id}`, profile);
      await sendOrEdit(
        botToken,
        chatId,
        null,
        `<b>🎟 Активация промокода</b>\n\nОтправьте промокод в чат (например: <code>WINTER2027</code>).`,
        backKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    await sendOrEdit(
      botToken,
      chatId,
      null,
      mainMenuText(profile, subData, baseUrl),
      mainKeyboard(baseUrl)
    );
    return new Response("OK", { status: 200 });
  } catch (e) {
    console.error("handleBotRequest error:", e);
    return new Response("Bot error", { status: 500 });
  }
}

export default {
  async fetch(request, env) {
    return handleBotRequest(request, env);
  },
};