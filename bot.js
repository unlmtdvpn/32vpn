const DEFAULT_DEVICE_LIMIT = 3;
const TRIAL_DAYS = 7;

const TARIFFS = {
  "1m": { code: "1m", title: "1 мес", days: 30, totalRub: 80 },
  "3m": { code: "3m", title: "3 мес", days: 90, totalRub: 230 },
  "6m": { code: "6m", title: "6 мес", days: 180, totalRub: 430 },
  "12m": { code: "12m", title: "12 мес", days: 365, totalRub: 820 }
};

const BANNERS = {
  menu: {
    url: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/file_00000000ab1082438e63e0c87cdbb97f.png",
    kvKey: "config:menu_banner_file_id"
  },
  tariffs: {
    url: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/file_00000000a8c08243bed8d6a1427a525b.png",
    kvKey: "config:tariffs_banner_file_id"
  }
};

function getBotToken(env) {
  return env?.BOT_TOKEN || "9015410034:AAFrVSNV2Mi_RDhEq-FXDRPFk0g7dLjDuUE";
}

function getAdminUsername(env) {
  return env?.CARD_ADMIN_USERNAME || "snokyu";
}

function getDeviceLimit(env) {
  const n = Number(env?.DEFAULT_DEVICE_LIMIT);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DEVICE_LIMIT;
}

export async function tgApi(botToken, method, payload = {}) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json().catch(() => ({ ok: false }));
}

function formatDateRu(tsSec) {
  return new Date(Number(tsSec) * 1000).toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow"
  });
}

function randomToken(len = 24) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function getUserSub(env, userId) {
  const raw = await env.KV.get(`sub:${userId}`);
  if (!raw) {
    return {
      userId: String(userId),
      token: null,
      expire: 0,
      deviceLimit: getDeviceLimit(env),
      planType: null,
      devices: [],
      blockedDevices: []
    };
  }
  const parsed = JSON.parse(raw);
  return {
    userId: String(userId),
    token: parsed.token || null,
    expire: Number(parsed.expire || 0),
    deviceLimit: Number(parsed.deviceLimit || getDeviceLimit(env)),
    planType: parsed.planType || null,
    devices: Array.isArray(parsed.devices) ? parsed.devices : [],
    blockedDevices: Array.isArray(parsed.blockedDevices) ? parsed.blockedDevices : []
  };
}

export async function saveUserSub(env, sub) {
  await env.KV.put(`sub:${sub.userId}`, JSON.stringify(sub));
  if (sub.token) {
    await env.KV.put(`token:${sub.token}`, String(sub.userId));
  }
}

export async function issueSubscription(env, userId, days, origin, planType = "paid") {
  const nowSec = Math.floor(Date.now() / 1000);
  const sub = await getUserSub(env, userId);
  const baseTs = sub.expire > nowSec ? sub.expire : nowSec;
  sub.expire = baseTs + Number(days) * 86400;
  sub.planType = planType;
  sub.deviceLimit = sub.deviceLimit || getDeviceLimit(env);
  if (!sub.token) {
    sub.token = randomToken(24);
  }
  await saveUserSub(env, sub);
  return {
    sub,
    subUrl: `${origin}/sub/${sub.token}`
  };
}

async function resolveBannerPhoto(env, kind) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const cached = await env.KV.get(cfg.kvKey);
  if (cached) return cached;
  return cfg.url;
}

async function cacheBannerFileId(env, kind, tgResponse) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const photos = tgResponse?.result?.photo;
  if (!Array.isArray(photos) || photos.length === 0) return;
  const bestPhoto = photos[photos.length - 1];
  if (bestPhoto?.file_id) {
    await env.KV.put(cfg.kvKey, bestPhoto.file_id);
  }
}

async function sendBannerScreen(botToken, env, chatId, kind, caption, replyMarkup, messageId = null) {
  const photo = await resolveBannerPhoto(env, kind);

  if (messageId) {
    const editRes = await tgApi(botToken, "editMessageMedia", {
      chat_id: chatId,
      message_id: messageId,
      media: {
        type: "photo",
        media: photo,
        caption,
        parse_mode: "HTML"
      },
      reply_markup: replyMarkup
    });
    if (editRes?.ok) {
      await cacheBannerFileId(env, kind, editRes);
      return editRes;
    }
  }

  const sendRes = await tgApi(botToken, "sendPhoto", {
    chat_id: chatId,
    photo,
    caption,
    parse_mode: "HTML",
    reply_markup: replyMarkup
  });
  await cacheBannerFileId(env, kind, sendRes);
  return sendRes;
}

function mainMenuKeyboard(trialUsed) {
  const rows = [
    [{ text: "💎 Купить подписку", callback_data: "tariffs" }],
    [
      { text: "📄 Моя подписка", callback_data: "status" },
      { text: "📱 Устройства", callback_data: "devices" }
    ]
  ];
  if (!trialUsed) {
    rows.splice(1, 0, [{ text: "🎁 Пробный период (7 дней)", callback_data: "trial" }]);
  }
  return { inline_keyboard: rows };
}

function tariffsKeyboard(adminUsername) {
  const rows = [];
  ["1m", "3m", "6m", "12m"].forEach((code) => {
    const t = TARIFFS[code];
    rows.push([{ text: `${t.title} — ${t.totalRub} ₽`, callback_data: `buy:${t.code}` }]);
  });
  rows.push([{ text: `💬 Оплата картой РФ (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);
  return { inline_keyboard: rows };
}

function buildCardPayUrl(tariff, adminUsername) {
  const nowSec = Math.floor(Date.now() / 1000);
  const dateStr = formatDateRu(nowSec + Number(tariff.days) * 86400);
  const sumStr = `${tariff.totalRub} ₽`;
  const text = `Хочу оплатить подписку WLVPN "${dateStr}" "${sumStr}"`;
  return `https://t.me/${adminUsername}?text=${encodeURIComponent(text)}`;
}

async function showMainMenu(botToken, env, chatId, userId, messageId = null) {
  const trialUsed = Boolean(await env.KV.get(`trial_used:${userId}`));
  const sub = await getUserSub(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.expire > nowSec;

  const caption =
    `<b>WLVPN</b> — быстрый доступ к сети\n\n` +
    `• Трафик: <b>безлимитный</b>\n` +
    `• Статус: <b>${active ? `активна до ${formatDateRu(sub.expire)}` : "не активна"}</b>\n` +
    `• Устройств: <b>${sub.devices.length} / ${sub.deviceLimit}</b>`;

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "menu",
    caption,
    mainMenuKeyboard(trialUsed),
    messageId
  );
}

async function showTariffs(botToken, env, chatId, messageId = null) {
  const adminUsername = getAdminUsername(env);
  const caption =
    `<b>Тарифы WLVPN</b>\n\n` +
    `• 1 мес — <b>80 ₽</b>\n` +
    `• 3 мес — <b>230 ₽</b>\n` +
    `• 6 мес — <b>430 ₽</b>\n` +
    `• 12 мес — <b>820 ₽</b>\n\n` +
    `Безлимитный трафик. Оплата — только банковской картой РФ через <b>@${adminUsername}</b>.`;

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "tariffs",
    caption,
    tariffsKeyboard(adminUsername),
    messageId
  );
}

async function showStatus(botToken, env, chatId, userId, origin, messageId = null) {
  const trialUsed = Boolean(await env.KV.get(`trial_used:${userId}`));
  const sub = await getUserSub(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.expire > nowSec;
  const subUrl = sub.token ? `${origin}/sub/${sub.token}` : "ещё не выдана";

  const text =
    `<b>Моя подписка WLVPN</b>\n\n` +
    `• Статус: <b>${active ? "активна" : "не активна"}</b>\n` +
    `• Действует до: <b>${active ? formatDateRu(sub.expire) : "—"}</b>\n` +
    `• Пробный период (7 дней): <b>${trialUsed ? "использован" : "доступен"}</b>\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b> (заблокировано: <b>${sub.blockedDevices.length}</b>)\n` +
    `• Ссылка подписки: <code>${subUrl}</code>`;

  const markup = {
    inline_keyboard: [
      [{ text: "💎 Продлить / купить", callback_data: "tariffs" }],
      [{ text: "📱 Устройства", callback_data: "devices" }],
      [{ text: "⬅️ Главное меню", callback_data: "menu" }]
    ]
  };

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageCaption", {
      chat_id: chatId,
      message_id: messageId,
      caption: text,
      parse_mode: "HTML",
      reply_markup: markup
    });
    if (edited?.ok) return edited;
  }

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: markup
  });
}

async function showDevices(botToken, env, chatId, userId) {
  const sub = await getUserSub(env, userId);
  const allHwids = Array.from(new Set([...sub.devices, ...sub.blockedDevices]));

  let body = `<b>Устройства (${sub.devices.length} / ${sub.deviceLimit})</b>\n\n`;
  const rows = [];

  if (allHwids.length === 0) {
    body += `Подключённых устройств пока нет. Они появятся при обращении клиента по ссылке подписки.`;
  } else {
    allHwids.forEach((hwid, idx) => {
      const isBlocked = sub.blockedDevices.includes(hwid);
      body += `${idx + 1}. <code>${hwid}</code> — <b>${isBlocked ? "🔒 заблокировано" : "✅ активно"}</b>\n`;
      rows.push([
        {
          text: isBlocked ? `🔓 Разблокировать #${idx + 1}` : `🔒 Заблокировать #${idx + 1}`,
          callback_data: `${isBlocked ? "unblock" : "block"}:${encodeURIComponent(hwid)}`
        }
      ]);
    });
  }

  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: body,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  });
}

async function activateTrial(botToken, env, chatId, userId, origin) {
  const trialKey = `trial_used:${userId}`;
  const alreadyUsed = await env.KV.get(trialKey);
  if (alreadyUsed) {
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      text: "Пробный период на 7 дней уже был использован для этого аккаунта.",
      reply_markup: {
        inline_keyboard: [[{ text: "💎 Выбрать тариф", callback_data: "tariffs" }]]
      }
    });
    return;
  }

  await env.KV.put(trialKey, "1");
  const { sub, subUrl } = await issueSubscription(env, userId, TRIAL_DAYS, origin, "trial");

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text:
      `<b>Пробный период на 7 дней активирован</b>\n\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
      `• Трафик: <b>безлимитный</b>\n` +
      `• Ссылка подписки:\n<code>${subUrl}</code>`,
    reply_markup: {
      inline_keyboard: [
        [{ text: "📄 Моя подписка", callback_data: "status" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  });
}

async function sendCardPaymentOption(botToken, env, chatId, tariffCode) {
  const tariff = TARIFFS[tariffCode] || TARIFFS["1m"];
  const adminUsername = getAdminUsername(env);
  const payUrl = buildCardPayUrl(tariff, adminUsername);

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text:
      `<b>Оплата тарифа «${tariff.title}» — ${tariff.totalRub} ₽</b>\n\n` +
      `Способ оплаты: <b>Банковская карта (только РФ)</b>\n` +
      `Нажмите кнопку ниже, чтобы открыть чат с <b>@${adminUsername}</b> с готовым сообщением:`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оплатить картой (РФ) · ${tariff.totalRub} ₽`, url: payUrl }],
        [{ text: "⬅️ Другой тариф", callback_data: "tariffs" }],
        [{ text: "❌ Отмена", callback_data: "cancel_pay" }]
      ]
    }
  });
}

export async function handleTelegramUpdate(env, update, origin) {
  const botToken = getBotToken(env);

  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    const text = (msg.text || "").trim();

    if (!userId) return;

    if (text === "/start" || text === "/menu") {
      await showMainMenu(botToken, env, chatId, userId);
      return;
    }
    if (text === "/status") {
      await showStatus(botToken, env, chatId, userId, origin);
      return;
    }
    if (text === "/devices") {
      await showDevices(botToken, env, chatId, userId);
      return;
    }
    if (text === "/tariffs" || text === "/buy") {
      await showTariffs(botToken, env, chatId);
      return;
    }
  }

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const messageId = cq.message?.message_id || null;
    const userId = cq.from?.id;
    const data = cq.data || "";

    await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
    if (!chatId || !userId) return;

    if (data === "menu") {
      await showMainMenu(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data === "tariffs") {
      await showTariffs(botToken, env, chatId, messageId);
      return;
    }
    if (data === "status") {
      await showStatus(botToken, env, chatId, userId, origin, messageId);
      return;
    }
    if (data === "devices") {
      await showDevices(botToken, env, chatId, userId);
      return;
    }
    if (data === "trial") {
      await activateTrial(botToken, env, chatId, userId, origin);
      return;
    }
    if (data.startsWith("buy:")) {
      const code = data.slice(4);
      await sendCardPaymentOption(botToken, env, chatId, code);
      return;
    }
    if (data === "cancel_pay") {
      if (messageId) {
        await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId });
      }
      return;
    }
    if (data.startsWith("block:") || data.startsWith("unblock:")) {
      const isBlock = data.startsWith("block:");
      const hwid = decodeURIComponent(data.slice(isBlock ? 6 : 8));
      const sub = await getUserSub(env, userId);

      if (isBlock) {
        if (!sub.blockedDevices.includes(hwid)) sub.blockedDevices.push(hwid);
        sub.devices = sub.devices.filter((d) => d !== hwid);
      } else {
        sub.blockedDevices = sub.blockedDevices.filter((d) => d !== hwid);
        if (!sub.devices.includes(hwid) && sub.devices.length < sub.deviceLimit) {
          sub.devices.push(hwid);
        }
      }

      await saveUserSub(env, sub);
      await showDevices(botToken, env, chatId, userId);
      return;
    }
  }
}