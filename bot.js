const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION = "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const REQUIRED_CHANNEL = "@wlvpn_official";
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const TRIAL_DAYS = 3;
const REFERRAL_BONUS_DAYS = 14;

const TARIFFS = {
  "1m": { id: "1m", label: "1 месяц — 120 ₽", months: 1, days: 30, price: 120, discountText: "" },
  "3m": { id: "3m", label: "3 месяца — 324 ₽ (-10%)", months: 3, days: 90, price: 324, discountText: "скидка 10%" },
  "6m": { id: "6m", label: "6 месяцев — 576 ₽ (-20%)", months: 6, days: 180, price: 576, discountText: "скидка 20%" },
  "9m": { id: "9m", label: "9 месяцев — 702 ₽ (-35%)", months: 9, days: 270, price: 702, discountText: "скидка 35%" },
  "12m": { id: "12m", label: "12 месяцев — 740 ₽ (-49%)", months: 12, days: 365, price: 740, discountText: "скидка 49%" },
};

const PROMOCODES = {
  WINTER2027: { discountPercent: 20, bonusDays: 0, label: "Скидка 20% по промокоду WINTER2027" },
  WLVPN: { discountPercent: 10, bonusDays: 3, label: "Скидка 10% + 3 дня по промокоду WLVPN" },
};

const memoryStore = new Map();

function getKv(env) {
  if (env && env.KV) return env.KV;
  if (env && env.SUBS_KV) return env.SUBS_KV;
  if (!env || typeof env !== "object") return null;
  for (const val of Object.values(env)) {
    if (val && typeof val.get === "function" && typeof val.put === "function") {
      return val;
    }
  }
  return null;
}

async function storeGet(kv, key, type) {
  try {
    if (kv && typeof kv.get === "function") {
      return await kv.get(key, type ? { type } : undefined);
    }
  } catch (e) {}
  const raw = memoryStore.get(key);
  if (raw === undefined) return null;
  if (type === "json") {
    try {
      return typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      return null;
    }
  }
  return raw;
}

async function storePut(kv, key, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  memoryStore.set(key, serialized);
  try {
    if (kv && typeof kv.put === "function") {
      await kv.put(key, serialized);
    }
  } catch (e) {}
}

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function createToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function formatDateRu(unixSec) {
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

async function tgApi(botToken, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => null);
}

async function sendOrEditMessage(botToken, chatId, messageId, text, replyMarkup) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageText", {
      ...payload,
      message_id: messageId,
    });
    if (edited && edited.ok) return edited;
  }
  return tgApi(botToken, "sendMessage", payload);
}

async function checkChannelSubscription(botToken, userId, channel) {
  const target = channel || REQUIRED_CHANNEL;
  const res = await tgApi(botToken, "getChatMember", {
    chat_id: target,
    user_id: userId,
  });
  if (!res || !res.ok || !res.result) {
    // Если бот не админ в канале или канал недоступен, не блокируем пользователя намертво
    return true;
  }
  const status = res.result.status;
  return ["creator", "administrator", "member", "restricted"].includes(status);
}

async function getOrCreateUserProfile(kv, tgUser, refParam) {
  const userId = tgUser.id;
  const profileKey = `user_profile:${userId}`;
  let profile = await storeGet(kv, profileKey, "json");

  if (!profile) {
    const token = createToken();
    const nowSec = Math.floor(Date.now() / 1000);
    const trialExpires = nowSec + TRIAL_DAYS * 86400;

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
      expiresAt: trialExpires,
      maxDevices: DEFAULT_DEVICE_LIMIT,
      devices: [],
      hwidList: [],
      configs: [],
      createdAt: new Date().toISOString(),
    };

    // Начисляем бонус пригласившему, если передан реферальный ID
    const inviterId = Number(refParam);
    if (Number.isFinite(inviterId) && inviterId > 0 && inviterId !== userId) {
      const inviterProfile = await storeGet(kv, `user_profile:${inviterId}`, "json");
      if (inviterProfile && inviterProfile.token) {
        profile.invitedBy = inviterId;
        inviterProfile.referralsCount = Number(inviterProfile.referralsCount || 0) + 1;
        await storePut(kv, `user_profile:${inviterId}`, inviterProfile);

        const inviterSub = await storeGet(kv, `sub:${inviterProfile.token}`, "json");
        if (inviterSub) {
          const baseExp = Math.max(nowSec, Number(inviterSub.expiresAt || 0));
          inviterSub.expiresAt = baseExp + REFERRAL_BONUS_DAYS * 86400;
          await storePut(kv, `sub:${inviterProfile.token}`, inviterSub);
        }
      }
    }

    await storePut(kv, `sub:${token}`, subData);
    await storePut(kv, `user_sub:${userId}`, token);
    await storePut(kv, profileKey, profile);
  }

  let subData = await storeGet(kv, `sub:${profile.token}`, "json");
  if (!subData) {
    subData = {
      token: profile.token,
      userId,
      brand: BRAND_NAME,
      description: SERVICE_DESCRIPTION,
      channel: REQUIRED_CHANNEL,
      expiresAt: Math.floor(Date.now() / 1000) + TRIAL_DAYS * 86400,
      maxDevices: DEFAULT_DEVICE_LIMIT,
      devices: [],
      hwidList: [],
      configs: [],
      createdAt: new Date().toISOString(),
    };
    await storePut(kv, `sub:${profile.token}`, subData);
  }

  return { profile, subData };
}

function buildMainMenuKeyboard(baseUrl) {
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

function buildBackKeyboard() {
  return {
    inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu:main" }]],
  };
}

function buildSubscribeGateKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📢 Подписаться на канал", url: "https://t.me/wlvpn_official" }],
      [{ text: "✅ Проверить подписку", callback_data: "check_sub" }],
    ],
  };
}

function renderMainText(profile, subData, baseUrl) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = Number(subData.expiresAt || 0);
  const active = expSec > nowSec;
  const maxDevices = normalizeDeviceLimit(subData.maxDevices);
  const devicesCount = Array.isArray(subData.devices) ? subData.devices.length : 0;

  return (
    `<b>${BRAND_TITLE}</b>\n` +
    `${SERVICE_DESCRIPTION}\n\n` +
    `Статус: <b>${active ? "🟢 Активна" : "🔴 Истекла"}</b>\n` +
    `Действует до: <b>${formatDateRu(expSec)} (МСК)</b>\n` +
    `Устройства: <b>${devicesCount} / ${maxDevices}</b>\n` +
    (profile.activePromo
      ? `Активный промокод: <code>${profile.activePromo}</code> (-${PROMOCODES[profile.activePromo]?.discountPercent || 0}%)\n`
      : "") +
    `\nВаша ссылка подписки:\n<code>${baseUrl}/sub/${profile.token}</code>`
  );
}

function renderTariffsKeyboard(activePromo) {
  const promoObj = activePromo ? PROMOCODES[activePromo] : null;
  const discount = promoObj ? promoObj.discountPercent : 0;

  const rows = Object.values(TARIFFS).map((t) => {
    const finalPrice = discount > 0 ? Math.max(1, Math.round(t.price * (1 - discount / 100))) : t.price;
    const label =
      discount > 0
        ? `${t.months} мес. — ${finalPrice} ₽ (вместо ${t.price} ₽)`
        : t.label;
    return [{ text: label, callback_data: `buy:${t.id}` }];
  });

  rows.push([{ text: "🎟 Ввести промокод", callback_data: "menu:promo" }]);
  rows.push([{ text: "⬅️ В главное меню", callback_data: "menu:main" }]);
  return { inline_keyboard: rows };
}

export default {
  async fetch(request, env) {
    const botToken = env?.BOT_TOKEN || "";
    const baseUrl = DEFAULT_PUBLIC_URL;

    if (request.method !== "POST") {
      return new Response(`${BRAND_TITLE} bot webhook active`, { status: 200 });
    }

    if (!botToken) {
      return new Response("BOT_TOKEN missing", { status: 500 });
    }

    const update = await request.json().catch(() => null);
    if (!update) {
      return new Response("OK", { status: 200 });
    }

    const kv = getKv(env);

    // Обработка нажатий на inline-кнопки
    if (update.callback_query) {
      const cq = update.callback_query;
      const from = cq.from;
      const chatId = cq.message?.chat?.id || from.id;
      const messageId = cq.message?.message_id;
      const data = cq.data || "";

      await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });

      const isSubscribed = await checkChannelSubscription(botToken, from.id, REQUIRED_CHANNEL);
      if (!isSubscribed) {
        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          `<b>${BRAND_TITLE}</b>\n\nДля использования сервиса подпишитесь на наш официальный канал ${REQUIRED_CHANNEL} и нажмите «Проверить подписку».`,
          buildSubscribeGateKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      const { profile, subData } = await getOrCreateUserProfile(kv, from, null);

      if (data === "check_sub" || data === "menu:main") {
        profile.awaitingPromo = false;
        await storePut(kv, `user_profile:${from.id}`, profile);
        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          renderMainText(profile, subData, baseUrl),
          buildMainMenuKeyboard(baseUrl)
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:sub") {
        const subUrl = `${baseUrl}/sub/${profile.token}`;
        const text =
          `<b>🔑 Ваша подписка ${BRAND_TITLE}</b>\n\n` +
          `Скопируйте ссылку и вставьте её в приложение (<b>Happ</b>, <b>v2RayTun</b>, <b>Incy</b>):\n\n` +
          `<code>${subUrl}</code>\n\n` +
          `• Локации: 🇩🇪 Германия, 🇳🇱 Нидерланды, 🇫🇮 Финляндия, 🇸🇪 Швеция, 🇵🇱 Польша, 🇯🇵 Япония\n` +
          `• Белые списки РФ работают напрямую\n` +
          `• Лимит устройств: <b>${normalizeDeviceLimit(subData.maxDevices)}</b>`;

        await sendOrEditMessage(botToken, chatId, messageId, text, {
          inline_keyboard: [
            [{ text: "🌐 Открыть страницу подписки", url: subUrl }],
            [{ text: "⬅️ В главное меню", callback_data: "menu:main" }],
          ],
        });
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:tariffs") {
        const text =
          `<b>💳 Тарифы ${BRAND_TITLE}</b>\n` +
          `До ${DEFAULT_DEVICE_LIMIT} устройств на 1 подписку, безлимитный трафик:\n\n` +
          `• <b>1 месяц</b> — 120 ₽\n` +
          `• <b>3 месяца</b> — 324 ₽ (скидка 10%)\n` +
          `• <b>6 месяцев</b> — 576 ₽ (скидка 20%)\n` +
          `• <b>9 месяцев</b> — 702 ₽ (скидка 35%)\n` +
          `• <b>12 месяцев</b> — 740 ₽ (скидка 49%)\n` +
          (profile.activePromo
            ? `\n🎟 Применён промокод <code>${profile.activePromo}</code> (-${PROMOCODES[profile.activePromo]?.discountPercent || 0}%)`
            : "");

        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          text,
          renderTariffsKeyboard(profile.activePromo)
        );
        return new Response("OK", { status: 200 });
      }

      if (data.startsWith("buy:")) {
        const tariffId = data.slice(4);
        const tariff = TARIFFS[tariffId];
        if (!tariff) {
          return new Response("OK", { status: 200 });
        }
        const promoObj = profile.activePromo ? PROMOCODES[profile.activePromo] : null;
        const discount = promoObj ? promoObj.discountPercent : 0;
        const finalPrice = discount > 0 ? Math.max(1, Math.round(tariff.price * (1 - discount / 100))) : tariff.price;

        const text =
          `<b>🧾 Оформление тарифа: ${tariff.months} мес.</b>\n\n` +
          `• Срок: <b>${tariff.days} дней</b>\n` +
          `• Устройства: <b>до ${DEFAULT_DEVICE_LIMIT} шт.</b>\n` +
          `• К оплате: <b>${finalPrice} ₽</b>` +
          (discount > 0 ? ` (скидка ${discount}% по промокоду <code>${profile.activePromo}</code>)` : "") +
          `\n\nДля оплаты и мгновенного продления напишите администратору или нажмите кнопку подтверждения ниже.`;

        await sendOrEditMessage(botToken, chatId, messageId, text, {
          inline_keyboard: [
            [{ text: "💬 Оплатить через поддержку", url: "https://t.me/wlvpn_official" }],
            [{ text: "⬅️ Назад к тарифам", callback_data: "menu:tariffs" }],
          ],
        });
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:promo") {
        profile.awaitingPromo = true;
        await storePut(kv, `user_profile:${from.id}`, profile);
        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          `<b>🎟 Активация промокода</b>\n\nОтправьте промокод ответным сообщением в чат (например: <code>WINTER2027</code>).`,
          buildBackKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:devices") {
        const devices = Array.isArray(subData.devices) ? subData.devices : [];
        const maxDevices = normalizeDeviceLimit(subData.maxDevices);
        const listText = devices.length
          ? devices.map((d, idx) => `${idx + 1}. <code>${String(d).slice(0, 48)}</code>`).join("\n")
          : "Пока нет привязанных устройств.";

        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          `<b>📱 Ваши устройства (${devices.length} / ${maxDevices})</b>\n\n${listText}`,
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
        await storePut(kv, `sub:${profile.token}`, subData);
        await sendOrEditMessage(
          botToken,
          chatId,
          messageId,
          `<b>✅ Список устройств очищен</b>\n\nТеперь вы можете заново подключить до <b>${normalizeDeviceLimit(subData.maxDevices)}</b> устройств.`,
          buildBackKeyboard()
        );
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:guide") {
        const subUrl = `${baseUrl}/sub/${profile.token}`;
        const text =
          `<b>📖 Как подключить ${BRAND_TITLE}</b>\n\n` +
          `1. Установите одно из приложений:\n` +
          `• <b>iOS / macOS:</b> Happ, v2RayTun, Streisand\n` +
          `• <b>Android:</b> Happ, v2RayTun, Hiddify\n` +
          `• <b>Windows:</b> Hiddify, v2RayN, Nekoray\n\n` +
          `2. Скопируйте вашу ссылку подписки:\n<code>${subUrl}</code>\n\n` +
          `3. В приложении нажмите <b>«+» → «Импорт из буфера обмена»</b> и включите соединение.`;

        await sendOrEditMessage(botToken, chatId, messageId, text, buildBackKeyboard());
        return new Response("OK", { status: 200 });
      }

      if (data === "menu:ref") {
        const botUsername = env?.BOT_USERNAME || "";
        const refLink = botUsername
          ? `https://t.me/${botUsername.replace(/^@/, "")}?start=${from.id}`
          : `${baseUrl}/?ref=${from.id}`;

        const text =
          `<b>👥 Реферальная программа ${BRAND_TITLE}</b>\n\n` +
          `Приглашайте друзей и получайте <b>+${REFERRAL_BONUS_DAYS} дней</b> подписки за каждого нового пользователя!\n\n` +
          `Приглашено друзей: <b>${profile.referralsCount || 0}</b>\n` +
          `Ваша пригласительная ссылка:\n<code>${refLink}</code>`;

        await sendOrEditMessage(botToken, chatId, messageId, text, buildBackKeyboard());
        return new Response("OK", { status: 200 });
      }

      return new Response("OK", { status: 200 });
    }

    // Обработка текстовых сообщений
    const message = update.message || update.edited_message;
    if (!message || !message.chat || !message.from) {
      return new Response("OK", { status: 200 });
    }

    const chatId = message.chat.id;
    const from = message.from;
    const text = (message.text || "").trim();

    const isSubscribed = await checkChannelSubscription(botToken, from.id, REQUIRED_CHANNEL);
    if (!isSubscribed) {
      await sendOrEditMessage(
        botToken,
        chatId,
        null,
        `<b>${BRAND_TITLE}</b>\n\nДля доступа к боту и получения <b>${TRIAL_DAYS} дней бесплатно</b> подпишитесь на канал ${REQUIRED_CHANNEL}.`,
        buildSubscribeGateKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    const startMatch = text.match(/^\/start(?:\s+(.+))?$/i);
    const refParam = startMatch ? (startMatch[1] || "").trim() : null;
    const { profile, subData } = await getOrCreateUserProfile(kv, from, refParam);

    // Если пользователь вводит промокод
    if (profile.awaitingPromo && !text.startsWith("/")) {
      const code = text.toUpperCase();
      profile.awaitingPromo = false;

      if (PROMOCODES[code]) {
        const promo = PROMOCODES[code];
        profile.activePromo = code;

        if (promo.bonusDays > 0) {
          const nowSec = Math.floor(Date.now() / 1000);
          subData.expiresAt = Math.max(nowSec, Number(subData.expiresAt || 0)) + promo.bonusDays * 86400;
          await storePut(kv, `sub:${profile.token}`, subData);
        }

        await storePut(kv, `user_profile:${from.id}`, profile);
        await sendOrEditMessage(
          botToken,
          chatId,
          null,
          `✅ Промокод <code>${code}</code> активирован!\n${promo.label}.`,
          buildMainMenuKeyboard(baseUrl)
        );
      } else {
        await storePut(kv, `user_profile:${from.id}`, profile);
        await sendOrEditMessage(
          botToken,
          chatId,
          null,
          `❌ Промокод <code>${code}</code> не найден или истёк.`,
          buildMainMenuKeyboard(baseUrl)
        );
      }
      return new Response("OK", { status: 200 });
    }

    if (text === "/promo") {
      profile.awaitingPromo = true;
      await storePut(kv, `user_profile:${from.id}`, profile);
      await sendOrEditMessage(
        botToken,
        chatId,
        null,
        `<b>🎟 Активация промокода</b>\n\nОтправьте промокод в чат (например: <code>WINTER2027</code>).`,
        buildBackKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    // По умолчанию для /start, /status и любых других команд показываем главное меню
    await sendOrEditMessage(
      botToken,
      chatId,
      null,
      renderMainText(profile, subData, baseUrl),
      buildMainMenuKeyboard(baseUrl)
    );
    return new Response("OK", { status: 200 });
  },
};