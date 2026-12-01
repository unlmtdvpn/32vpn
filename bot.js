const DEFAULT_DEVICE_LIMIT = 6;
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

function store(env) {
  return env?.SUBS || env?.KV;
}

function getBotToken(env) {
  return env?.BOT_TOKEN || "9015410034:AAFrVSNV2Mi_RDhEq-FXDRPFk0g7dLjDuUE";
}

function getAdminUsername(env) {
  return env?.CARD_ADMIN_USERNAME || "snokyu";
}

function getDeviceLimit(env) {
  const n = Number(env?.DEFAULT_DEVICE_LIMIT);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_DEVICE_LIMIT;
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
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, len);
}

export async function getUserSubByUserId(env, userId) {
  const kv = store(env);
  const token = await kv.get(`tg:${userId}`);
  if (!token) {
    return {
      token: null,
      name: `TG #${userId}`,
      enabled: false,
      total: 0,
      used: 0,
      expire: 0,
      deviceLimit: getDeviceLimit(env),
      devices: [],
      blockedHwids: [],
      planType: null
    };
  }

  const sub = await kv.get(`sub:${token}`, "json");
  if (!sub) {
    return {
      token: null,
      name: `TG #${userId}`,
      enabled: false,
      total: 0,
      used: 0,
      expire: 0,
      deviceLimit: getDeviceLimit(env),
      devices: [],
      blockedHwids: [],
      planType: null
    };
  }

  return {
    token,
    name: sub.name || `TG #${userId}`,
    enabled: Boolean(sub.enabled),
    total: Number(sub.total || 0),
    used: Number(sub.used || 0),
    expire: Number(sub.expire || 0),
    deviceLimit: Number.isFinite(Number(sub.deviceLimit)) ? Number(sub.deviceLimit) : getDeviceLimit(env),
    devices: Array.isArray(sub.devices) ? sub.devices : [],
    blockedHwids: Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [],
    planType: sub.planType || null,
    created: sub.created || Date.now()
  };
}

export async function saveSubRecord(env, token, userId, sub) {
  const kv = store(env);
  const payload = {
    name: sub.name || `TG #${userId}`,
    enabled: Boolean(sub.enabled),
    total: Number(sub.total || 0),
    used: Number(sub.used || 0),
    expire: Number(sub.expire || 0),
    deviceLimit: Number.isFinite(Number(sub.deviceLimit)) ? Number(sub.deviceLimit) : getDeviceLimit(env),
    devices: Array.isArray(sub.devices) ? sub.devices : [],
    blockedHwids: Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [],
    planType: sub.planType || null,
    tgUserId: String(userId),
    created: sub.created || Date.now()
  };
  await kv.put(`sub:${token}`, JSON.stringify(payload));
  await kv.put(`tg:${userId}`, token);
  return payload;
}

export async function issueSubscription(env, userId, days, origin, planType = "paid") {
  const nowSec = Math.floor(Date.now() / 1000);
  const current = await getUserSubByUserId(env, userId);
  const token = current.token || randomToken(24);
  const baseTs = current.expire > nowSec ? current.expire : nowSec;

  const updated = await saveSubRecord(env, token, userId, {
    ...current,
    enabled: true,
    total: 0,
    used: 0,
    expire: baseTs + Number(days) * 86400,
    planType
  });

  return {
    sub: { ...updated, token },
    subUrl: `${origin}/sub/${token}`
  };
}

function buildIncyAddUrl(subUrl) {
  return `incy://add/${encodeURIComponent(subUrl)}`;
}

function buildHappAddUrl(subUrl) {
  return `happ://add/${encodeURIComponent(subUrl)}`;
}

function buildConnectBrowserUrl(origin, token, app) {
  if (!token) return `${origin}`;
  return `${origin}/connect/${app}/${encodeURIComponent(token)}`;
}

async function resolveBannerPhoto(env, kind) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const cached = await store(env).get(cfg.kvKey);
  return cached || cfg.url;
}

async function cacheBannerFileId(env, kind, tgResponse) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const photos = tgResponse?.result?.photo;
  if (!Array.isArray(photos) || photos.length === 0) return;
  const bestPhoto = photos[photos.length - 1];
  if (bestPhoto?.file_id) {
    await store(env).put(cfg.kvKey, bestPhoto.file_id);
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

function mainMenuKeyboard(trialUsed, origin, token, adminUsername) {
  const rows = [
    [{ text: "🔥⚡ Купить подписку", callback_data: "tariffs" }],
    [
      { text: "⚡ Подключиться в INCY", url: buildConnectBrowserUrl(origin, token, "incy") },
      { text: "🔥 Подключиться в Happ", url: buildConnectBrowserUrl(origin, token, "happ") }
    ],
    [
      { text: "📄 Моя подписка", callback_data: "status" },
      { text: "📱 Устройства", callback_data: "devices" }
    ],
    [{ text: `💬⚡ Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]
  ];
  if (!trialUsed) {
    rows.splice(1, 0, [{ text: "🎁⚡ Пробный период (7 дней)", callback_data: "trial" }]);
  }
  return { inline_keyboard: rows };
}

function tariffsKeyboard(adminUsername) {
  const rows = [];
  ["1m", "3m", "6m", "12m"].forEach((code) => {
    const t = TARIFFS[code];
    rows.push([{ text: `⚡ ${t.title} — ${t.totalRub} ₽ 🔥`, callback_data: `buy:${t.code}` }]);
  });
  rows.push([{ text: `💬⚡ Поддержка / Оплата (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]);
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

async function showMainMenu(botToken, env, chatId, userId, origin, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = Boolean(await kv.get(`trial_used:${userId}`));
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.enabled && sub.expire > nowSec;
  const subUrl = sub.token ? `${origin}/sub/${sub.token}` : null;

  const linksBlock = subUrl
    ? `\n• INCY: <code>${buildIncyAddUrl(subUrl)}</code>\n• Happ: <code>${buildHappAddUrl(subUrl)}</code>`
    : "";

  const caption =
    `<b>🔥⚡ WLVPN — МАКСИМАЛЬНАЯ СКОРОСТЬ ⚡🔥</b>\n\n` +
    `• Трафик: <b>🔥 безлимитный</b>\n` +
    `• Статус: <b>${active ? `⚡ активна до ${formatDateRu(sub.expire)}` : "не активна"}</b>\n` +
    `• Устройств: <b>${sub.devices.length} / ${sub.deviceLimit}</b>${linksBlock}`;

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "menu",
    caption,
    mainMenuKeyboard(trialUsed, origin, sub.token, adminUsername),
    messageId
  );
}

async function showTariffs(botToken, env, chatId, messageId = null) {
  const adminUsername = getAdminUsername(env);
  const caption =
    `<b>🔥⚡ ТАРИФЫ WLVPN ⚡🔥</b>\n\n` +
    `• 1 мес — <b>80 ₽</b> ⚡\n` +
    `• 3 мес — <b>230 ₽</b> ⚡\n` +
    `• 6 мес — <b>430 ₽</b> 🔥\n` +
    `• 12 мес — <b>820 ₽</b> 🔥\n\n` +
    `Безлимитный трафик. Оплата — банковской картой РФ через <b>@${adminUsername}</b>.`;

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
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = Boolean(await kv.get(`trial_used:${userId}`));
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.enabled && sub.expire > nowSec;
  const subUrl = sub.token ? `${origin}/sub/${sub.token}` : "ещё не выдана";

  const extraLinks = sub.token
    ? `\n• INCY: <code>${buildIncyAddUrl(subUrl)}</code>\n• Happ: <code>${buildHappAddUrl(subUrl)}</code>`
    : "";

  const text =
    `<b>🔥⚡ МОЯ ПОДПИСКА WLVPN ⚡🔥</b>\n\n` +
    `• Статус: <b>${active ? "⚡ активна" : "не активна"}</b>\n` +
    `• Действует до: <b>${active ? formatDateRu(sub.expire) : "—"}</b>\n` +
    `• Пробный период (7 дней): <b>${trialUsed ? "использован" : "доступен"}</b>\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b> (заблокировано: <b>${sub.blockedHwids.length}</b>)\n` +
    `• Ссылка подписки: <code>${subUrl}</code>${extraLinks}`;

  const connectRow = [
    { text: "⚡ Подключиться в INCY", url: buildConnectBrowserUrl(origin, sub.token, "incy") },
    { text: "🔥 Подключиться в Happ", url: buildConnectBrowserUrl(origin, sub.token, "happ") }
  ];

  const markup = {
    inline_keyboard: [
      connectRow,
      [{ text: "🔥⚡ Продлить / купить", callback_data: "tariffs" }],
      [{ text: "📱 Устройства", callback_data: "devices" }],
      [{ text: `💬⚡ Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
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
  const adminUsername = getAdminUsername(env);
  const sub = await getUserSubByUserId(env, userId);
  const activeHwids = sub.devices.map((d) => (typeof d === "string" ? d : d.hwid)).filter(Boolean);
  const allHwids = Array.from(new Set([...activeHwids, ...sub.blockedHwids]));

  let body = `<b>⚡ Устройства (${activeHwids.length} / ${sub.deviceLimit}) ⚡</b>\n\n`;
  const rows = [];

  if (allHwids.length === 0) {
    body += `Подключённых устройств пока нет. Они появятся после первого обращения клиента по ссылке подписки.`;
  } else {
    allHwids.forEach((hwid, idx) => {
      const isBlocked = sub.blockedHwids.includes(hwid);
      body += `${idx + 1}. <code>${hwid}</code> — <b>${isBlocked ? "🔒 заблокировано" : "⚡ активно"}</b>\n`;
      rows.push([
        {
          text: isBlocked ? `🔓 Разблокировать #${idx + 1}` : `🔒 Заблокировать #${idx + 1}`,
          callback_data: `${isBlocked ? "unblock" : "block"}:${encodeURIComponent(hwid)}`
        }
      ]);
    });
  }

  rows.push([{ text: `💬⚡ Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: body,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  });
}

async function activateTrial(botToken, env, chatId, userId, origin) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialKey = `trial_used:${userId}`;
  const alreadyUsed = await kv.get(trialKey);
  if (alreadyUsed) {
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      text: "Пробный период на 7 дней уже был использован для этого аккаунта.",
      reply_markup: {
        inline_keyboard: [[{ text: "🔥⚡ Выбрать тариф", callback_data: "tariffs" }]]
      }
    });
    return;
  }

  await kv.put(trialKey, "1");
  const { sub, subUrl } = await issueSubscription(env, userId, TRIAL_DAYS, origin, "trial");

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text:
      `<b>🔥⚡ ПРОБНЫЙ ПЕРИОД (7 ДНЕЙ) АКТИВИРОВАН ⚡🔥</b>\n\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
      `• Трафик: <b>🔥 безлимитный</b>\n` +
      `• Ссылка подписки:\n<code>${subUrl}</code>\n` +
      `• INCY: <code>${buildIncyAddUrl(subUrl)}</code>\n` +
      `• Happ: <code>${buildHappAddUrl(subUrl)}</code>`,
    reply_markup: {
      inline_keyboard: [
        [
          { text: "⚡ Подключиться в INCY", url: buildConnectBrowserUrl(origin, sub.token, "incy") },
          { text: "🔥 Подключиться в Happ", url: buildConnectBrowserUrl(origin, sub.token, "happ") }
        ],
        [{ text: "📄 Моя подписка", callback_data: "status" }],
        [{ text: `💬⚡ Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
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
      `<b>🔥⚡ ОПЛАТА ТАРИФА «${tariff.title}» — ${tariff.totalRub} ₽ ⚡🔥</b>\n\n` +
      `Способ оплаты: <b>Банковская карта (только РФ)</b>\n` +
      `Нажмите кнопку ниже, чтобы открыть чат с <b>@${adminUsername}</b> с готовым сообщением:`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳⚡ Оплатить картой (РФ) · ${tariff.totalRub} ₽ 🔥`, url: payUrl }],
        [{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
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
      await showMainMenu(botToken, env, chatId, userId, origin);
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
      await showMainMenu(botToken, env, chatId, userId, origin, messageId);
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
      const sub = await getUserSubByUserId(env, userId);
      if (sub.token) {
        if (isBlock) {
          if (!sub.blockedHwids.includes(hwid)) sub.blockedHwids.push(hwid);
          sub.devices = sub.devices.filter((d) => (typeof d === "string" ? d : d.hwid) !== hwid);
        } else {
          sub.blockedHwids = sub.blockedHwids.filter((d) => d !== hwid);
          const exists = sub.devices.some((d) => (typeof d === "string" ? d : d.hwid) === hwid);
          if (!exists && (!sub.deviceLimit || sub.devices.length < sub.deviceLimit)) {
            sub.devices.push({ hwid, app: "Bot", os: "", model: "", osVer: "", ua: "", first: Date.now(), last: Date.now() });
          }
        }
        await saveSubRecord(env, sub.token, userId, sub);
      }
      await showDevices(botToken, env, chatId, userId);
      return;
    }
  }
}