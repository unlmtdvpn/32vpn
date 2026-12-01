const DEFAULT_DEVICE_LIMIT = 6;
const TRIAL_DAYS = 7;

const TARIFFS = {
  "1m": { code: "1m", title: "1 мес", days: 30, totalRub: 80 },
  "3m": { code: "3m", title: "3 мес", days: 90, totalRub: 230 },
  "6m": { code: "6m", title: "6 мес", days: 180, totalRub: 430 },
  "12m": { code: "12m", title: "12 мес", days: 365, totalRub: 820 }
};

const LEGAL_URLS = {
  terms: "https://telegra.ph/Polzovatelskoe-soglashenie-08-01-39",
  privacy: "https://telegra.ph/Politika-konfidencialnosti-08-01-83"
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
  return (env?.CARD_ADMIN_USERNAME || "snokyu").replace(/^@/, "");
}

function getDeviceLimit(env) {
  const n = Number(env?.DEFAULT_DEVICE_LIMIT);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_DEVICE_LIMIT;
}

function isBotAdmin(env, from) {
  if (!from) return false;
  const adminIdsRaw = String(env?.ADMIN_IDS || "");
  const adminIds = adminIdsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (adminIds.length > 0 && adminIds.includes(String(from.id))) {
    return true;
  }
  const adminUser = getAdminUsername(env).toLowerCase();
  if (from.username && from.username.toLowerCase() === adminUser) {
    return true;
  }
  return false;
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

function normalizeUsername(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim().replace(/^@+/, "").toLowerCase();
  return /^[a-z0-9_]{3,32}$/.test(cleaned) ? cleaned : null;
}

function parseTargetInput(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^-?\d{4,20}$/.test(s)) {
    return { kind: "id", value: s, label: `ID ${s}` };
  }
  const uname = normalizeUsername(s);
  if (uname) {
    return { kind: "username", value: uname, label: `@${uname}` };
  }
  return null;
}

export async function syncTelegramUser(env, from) {
  if (!from?.id) return null;
  const kv = store(env);
  const uid = String(from.id);
  const uname = normalizeUsername(from.username);

  const prevProfile = (await kv.get(`tg_user:${uid}`, "json")) || {};
  const oldUname = normalizeUsername(prevProfile.username);

  if (oldUname && oldUname !== uname) {
    const mappedId = await kv.get(`tg_username:${oldUname}`);
    if (mappedId === uid) {
      await kv.delete(`tg_username:${oldUname}`);
    }
  }

  const profile = {
    id: uid,
    username: uname || null,
    first_name: from.first_name || "",
    updatedAt: Date.now()
  };
  await kv.put(`tg_user:${uid}`, JSON.stringify(profile));

  if (uname) {
    await kv.put(`tg_username:${uname}`, uid);

    const pendingToken = await kv.get(`tg:user:${uname}`);
    const currentIdToken = await kv.get(`tg:${uid}`);
    if (pendingToken) {
      if (!currentIdToken) {
        await kv.put(`tg:${uid}`, pendingToken);
        const sub = await kv.get(`sub:${pendingToken}`, "json");
        if (sub) {
          sub.tgUserId = uid;
          sub.username = uname;
          await kv.put(`sub:${pendingToken}`, JSON.stringify(sub));
        }
      }
      await kv.delete(`tg:user:${uname}`);
    }
  }

  return profile;
}

async function resolveStorageKey(env, targetStr) {
  const parsed = parseTargetInput(targetStr);
  if (!parsed) return null;

  const kv = store(env);
  if (parsed.kind === "id") {
    const profile = await kv.get(`tg_user:${parsed.value}`, "json");
    return {
      key: parsed.value,
      tgUserId: parsed.value,
      username: profile?.username || null,
      displayLabel: profile?.username ? `@${profile.username} (ID ${parsed.value})` : `ID ${parsed.value}`
    };
  }

  const mappedId = await kv.get(`tg_username:${parsed.value}`);
  if (mappedId) {
    return {
      key: mappedId,
      tgUserId: mappedId,
      username: parsed.value,
      displayLabel: `@${parsed.value} (ID ${mappedId})`
    };
  }

  await kv.get(`tg:user:${parsed.value}`);
  return {
    key: `user:${parsed.value}`,
    tgUserId: null,
    username: parsed.value,
    displayLabel: `@${parsed.value}`
  };
}

export async function getUserSubByKey(env, accountKey, meta = {}) {
  const kv = store(env);
  let token = await kv.get(`tg:${accountKey}`);
  if (!token && !String(accountKey).startsWith("user:") && meta.username) {
    token = await kv.get(`tg:user:${meta.username}`);
  }

  const fallbackName = meta.username ? `@${meta.username}` : `ID ${accountKey}`;
  if (!token) {
    return {
      token: null,
      name: fallbackName,
      enabled: false,
      total: 0,
      used: 0,
      expire: 0,
      deviceLimit: getDeviceLimit(env),
      devices: [],
      blockedHwids: [],
      planType: null,
      username: meta.username || null
    };
  }

  const sub = await kv.get(`sub:${token}`, "json");
  if (!sub) {
    return {
      token: null,
      name: fallbackName,
      enabled: false,
      total: 0,
      used: 0,
      expire: 0,
      deviceLimit: getDeviceLimit(env),
      devices: [],
      blockedHwids: [],
      planType: null,
      username: meta.username || null
    };
  }

  return {
    token,
    name: sub.name || fallbackName,
    enabled: Boolean(sub.enabled),
    total: Number(sub.total || 0),
    used: Number(sub.used || 0),
    expire: Number(sub.expire || 0),
    deviceLimit: Number.isFinite(Number(sub.deviceLimit)) ? Number(sub.deviceLimit) : getDeviceLimit(env),
    devices: Array.isArray(sub.devices) ? sub.devices : [],
    blockedHwids: Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [],
    planType: sub.planType || null,
    username: sub.username || meta.username || null,
    created: sub.created || Date.now()
  };
}

export async function getUserSubByUserId(env, userId) {
  return getUserSubByKey(env, String(userId));
}

export async function saveSubRecord(env, token, accountKey, sub, meta = {}) {
  const kv = store(env);
  const isUserOnly = String(accountKey).startsWith("user:");
  const tgUserId = !isUserOnly ? String(accountKey) : (meta.tgUserId || sub.tgUserId || null);
  const username = meta.username || sub.username || (isUserOnly ? String(accountKey).slice(5) : null);

  const payload = {
    name: sub.name || (username ? `@${username}` : `ID ${accountKey}`),
    enabled: Boolean(sub.enabled),
    total: Number(sub.total || 0),
    used: Number(sub.used || 0),
    expire: Number(sub.expire || 0),
    deviceLimit: Number.isFinite(Number(sub.deviceLimit)) ? Number(sub.deviceLimit) : getDeviceLimit(env),
    devices: Array.isArray(sub.devices) ? sub.devices : [],
    blockedHwids: Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [],
    planType: sub.planType || null,
    tgUserId,
    username,
    created: sub.created || Date.now()
  };

  await kv.put(`sub:${token}`, JSON.stringify(payload));
  await kv.put(`tg:${accountKey}`, token);
  if (tgUserId) {
    await kv.put(`tg:${tgUserId}`, token);
  }
  if (username && !tgUserId) {
    await kv.put(`tg:user:${username}`, token);
  }
  return payload;
}

export async function issueSubscriptionToKey(env, accountKey, days, origin, planType = "paid", meta = {}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const current = await getUserSubByKey(env, accountKey, meta);
  const token = current.token || randomToken(24);
  const baseTs = current.expire > nowSec ? current.expire : nowSec;

  const updated = await saveSubRecord(
    env,
    token,
    accountKey,
    {
      ...current,
      enabled: true,
      total: 0,
      used: 0,
      expire: baseTs + Number(days) * 86400,
      planType
    },
    meta
  );

  return {
    sub: { ...updated, token },
    subUrl: `${origin}/sub/${token}`
  };
}

export async function issueSubscription(env, userId, days, origin, planType = "paid") {
  return issueSubscriptionToKey(env, String(userId), days, origin, planType);
}

export async function issueSubscriptionByTarget(env, targetStr, days, origin, planType = "paid") {
  const resolved = await resolveStorageKey(env, targetStr);
  if (!resolved) {
    return { error: "Укажите корректный @username или числовой ID." };
  }
  const result = await issueSubscriptionToKey(env, resolved.key, days, origin, planType, {
    tgUserId: resolved.tgUserId,
    username: resolved.username
  });
  return { ...result, target: resolved };
}

function lastWindowKey(chatId) {
  return `bot_last_msg:${chatId}`;
}

async function cleanupDuplicateWindows(botToken, env, chatId, keepMessageId = null, extraMessageIds = []) {
  const kv = store(env);
  const prevRaw = await kv.get(lastWindowKey(chatId));
  const prevId = prevRaw ? Number(prevRaw) : null;

  const idsToDelete = new Set(
    [prevId, ...extraMessageIds]
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id) && id > 0 && id !== Number(keepMessageId))
  );

  for (const msgId of idsToDelete) {
    await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: msgId }).catch(() => {});
  }
}

async function rememberWindowMessage(env, chatId, tgResponse, fallbackMessageId = null) {
  const sentId = Number(tgResponse?.result?.message_id || fallbackMessageId || 0);
  if (sentId > 0) {
    await store(env).put(lastWindowKey(chatId), String(sentId));
  }
}

async function sendSingleMessage(botToken, env, chatId, payload, triggerMessageId = null) {
  const res = await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    ...payload
  });
  if (res?.ok) {
    await cleanupDuplicateWindows(botToken, env, chatId, res.result?.message_id, [triggerMessageId]);
    await rememberWindowMessage(env, chatId, res);
  }
  return res;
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
      await cleanupDuplicateWindows(botToken, env, chatId, messageId);
      await rememberWindowMessage(env, chatId, editRes, messageId);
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
  if (sendRes?.ok) {
    await cacheBannerFileId(env, kind, sendRes);
    await cleanupDuplicateWindows(botToken, env, chatId, sendRes.result?.message_id, [messageId]);
    await rememberWindowMessage(env, chatId, sendRes);
  }
  return sendRes;
}

function mainMenuKeyboard(trialUsed, adminUsername) {
  const rows = [
    [{ text: "⚡ Купить подписку", callback_data: "tariffs" }],
    [
      { text: "📄 Моя подписка", callback_data: "status" },
      { text: "📱 Устройства", callback_data: "devices" }
    ],
    [{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
    [
      { text: "📜 Соглашение", url: LEGAL_URLS.terms },
      { text: "🔒 Конфиденциальность", url: LEGAL_URLS.privacy }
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
  rows.push([{ text: `💬 Поддержка / Оплата (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]);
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

async function showLegalConsent(botToken, env, chatId, messageId = null) {
  const caption =
    `<b>⚡ Добро пожаловать в WLVPN!</b>\n\n` +
    `Перед началом работы ознакомьтесь с правовыми документами нашего сервиса:\n\n` +
    `• <a href="${LEGAL_URLS.terms}">Пользовательское соглашение</a>\n` +
    `• <a href="${LEGAL_URLS.privacy}">Политика конфиденциальности</a>\n\n` +
    `Нажимая кнопку <b>«Продолжить»</b>, вы подтверждаете своё согласие с условиями использования сервиса.`;

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "📜 Соглашение", url: LEGAL_URLS.terms },
        { text: "🔒 Конфиденциальность", url: LEGAL_URLS.privacy }
      ],
      [{ text: "✅ Продолжить", callback_data: "accept_terms" }]
    ]
  };

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "menu",
    caption,
    replyMarkup,
    messageId
  );
}

async function showMainMenu(botToken, env, chatId, userId, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = Boolean(await kv.get(`trial_used:${userId}`));
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.enabled && sub.expire > nowSec;

  const caption =
    `<b>⚡ WLVPN — быстрый доступ к сети</b>\n\n` +
    `• Трафик: <b>безлимитный</b>\n` +
    `• Статус: <b>${active ? `активна до ${formatDateRu(sub.expire)}` : "не активна"}</b>\n` +
    `• Устройств: <b>${sub.devices.length} / ${sub.deviceLimit}</b>`;

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "menu",
    caption,
    mainMenuKeyboard(trialUsed, adminUsername),
    messageId
  );
}

async function showTariffs(botToken, env, chatId, messageId = null) {
  const adminUsername = getAdminUsername(env);
  const caption =
    `<b>⚡ Тарифы WLVPN</b>\n\n` +
    `• 1 мес — <b>80 ₽</b>\n` +
    `• 3 мес — <b>230 ₽</b>\n` +
    `• 6 мес — <b>430 ₽</b>\n` +
    `• 12 мес — <b>820 ₽</b>\n\n` +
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

  const text =
    `<b>Моя подписка WLVPN</b>\n\n` +
    `• Статус: <b>${active ? "активна" : "не активна"}</b>\n` +
    `• Действует до: <b>${active ? formatDateRu(sub.expire) : "—"}</b>\n` +
    `• Пробный период (7 дней): <b>${trialUsed ? "использован" : "доступен"}</b>\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b> (заблокировано: <b>${sub.blockedHwids.length}</b>)\n` +
    `• Ссылка подписки: <code>${subUrl}</code>`;

  const markup = {
    inline_keyboard: [
      [{ text: "⚡ Купить подписку", callback_data: "tariffs" }],
      [{ text: "📱 Устройства", callback_data: "devices" }],
      [{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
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
    if (edited?.ok) {
      await cleanupDuplicateWindows(botToken, env, chatId, messageId);
      await rememberWindowMessage(env, chatId, edited, messageId);
      return edited;
    }
  }

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: markup
  }, messageId);
}

async function showDevices(botToken, env, chatId, userId, messageId = null) {
  const adminUsername = getAdminUsername(env);
  const sub = await getUserSubByUserId(env, userId);
  const activeHwids = sub.devices.map((d) => (typeof d === "string" ? d : d.hwid)).filter(Boolean);
  const allHwids = Array.from(new Set([...activeHwids, ...sub.blockedHwids]));

  let body = `<b>Устройства (${activeHwids.length} / ${sub.deviceLimit})</b>\n\n`;
  const rows = [];

  if (allHwids.length === 0) {
    body += `Подключённых устройств пока нет. Они появятся после первого обращения клиента по ссылке подписки.`;
  } else {
    allHwids.forEach((hwid, idx) => {
      const isBlocked = sub.blockedHwids.includes(hwid);
      body += `${idx + 1}. <code>${hwid}</code> — <b>${isBlocked ? "🔒 заблокировано" : "активно"}</b>\n`;
      rows.push([
        {
          text: isBlocked ? `🔓 Разблокировать #${idx + 1}` : `🔒 Заблокировать #${idx + 1}`,
          callback_data: `${isBlocked ? "unblock" : "block"}:${encodeURIComponent(hwid)}`
        }
      ]);
    });
  }

  rows.push([{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, chatId, {
    text: body,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  }, messageId);
}

async function activateTrial(botToken, env, chatId, userId, origin, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialKey = `trial_used:${userId}`;
  const alreadyUsed = await kv.get(trialKey);
  if (alreadyUsed) {
    await sendSingleMessage(botToken, env, chatId, {
      text: "Пробный период на 7 дней уже был использован для этого аккаунта.",
      reply_markup: {
        inline_keyboard: [[{ text: "⚡ Купить подписку", callback_data: "tariffs" }]]
      }
    }, messageId);
    return;
  }

  await kv.put(trialKey, "1");
  const { sub, subUrl } = await issueSubscription(env, userId, TRIAL_DAYS, origin, "trial");

  await sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>⚡ Пробный период (7 дней) активирован</b>\n\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
      `• Трафик: <b>безлимитный</b>\n` +
      `• Ссылка подписки:\n<code>${subUrl}</code>`,
    reply_markup: {
      inline_keyboard: [
        [{ text: "⚡ Купить подписку", callback_data: "tariffs" }],
        [{ text: "📄 Моя подписка", callback_data: "status" }],
        [{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function sendCardPaymentOption(botToken, env, chatId, tariffCode, messageId = null) {
  const tariff = TARIFFS[tariffCode] || TARIFFS["1m"];
  const adminUsername = getAdminUsername(env);
  const payUrl = buildCardPayUrl(tariff, adminUsername);

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>Оплата тарифа «${tariff.title}» — ${tariff.totalRub} ₽</b>\n\n` +
      `Способ оплаты: <b>Банковская карта (только РФ)</b>\n` +
      `Нажмите кнопку ниже, чтобы открыть чат с <b>@${adminUsername}</b> с готовым сообщением:`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оплатить картой (РФ) · ${tariff.totalRub} ₽`, url: payUrl }],
        [{ text: `💬 Поддержка (@${adminUsername})`, url: `https://t.me/${adminUsername}` }],
        [{ text: "⬅️ Другой тариф", callback_data: "tariffs" }],
        [{ text: "❌ Отмена", callback_data: "cancel_pay" }]
      ]
    }
  }, messageId);
}

export async function handleTelegramUpdate(env, update, origin) {
  const botToken = getBotToken(env);

  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    const text = (msg.text || "").trim();

    if (!userId) return;
    await syncTelegramUser(env, msg.from);

    if (text === "/start") {
      await showLegalConsent(botToken, env, chatId);
      return;
    }
    if (text === "/menu") {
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

    if (isBotAdmin(env, msg.from)) {
      if (text.startsWith("/addsub")) {
        const parts = text.split(/\s+/);
        const targetRaw = parts[1];
        const days = Number(parts[2] || 30);
        if (!targetRaw || !Number.isFinite(days) || days <= 0) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "Формат: <code>/addsub @username 30</code> или <code>/addsub 123456789 30</code>"
          });
          return;
        }
        const res = await issueSubscriptionByTarget(env, targetRaw, days, origin, "paid");
        if (res.error) {
          await tgApi(botToken, "sendMessage", { chat_id: chatId, text: res.error });
          return;
        }
        await tgApi(botToken, "sendMessage", {
          chat_id: chatId,
          parse_mode: "HTML",
          text:
            `<b>⚡ Подписка выдана / продлена</b>\n\n` +
            `• Получатель: <b>${res.target.displayLabel}</b>\n` +
            `• Действует до: <b>${formatDateRu(res.sub.expire)}</b>\n` +
            `• Ссылка: <code>${res.subUrl}</code>`
        });
        return;
      }

      if (text.startsWith("/subinfo")) {
        const parts = text.split(/\s+/);
        const targetRaw = parts[1];
        const resolved = targetRaw ? await resolveStorageKey(env, targetRaw) : null;
        if (!resolved) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "Формат: <code>/subinfo @username</code> или <code>/subinfo 123456789</code>"
          });
          return;
        }
        const sub = await getUserSubByKey(env, resolved.key, {
          tgUserId: resolved.tgUserId,
          username: resolved.username
        });
        const nowSec = Math.floor(Date.now() / 1000);
        const active = sub.enabled && sub.expire > nowSec;
        await tgApi(botToken, "sendMessage", {
          chat_id: chatId,
          parse_mode: "HTML",
          text:
            `<b>Информация о подписке</b>\n\n` +
            `• Пользователь: <b>${resolved.displayLabel}</b>\n` +
            `• Статус: <b>${active ? "активна" : "не активна"}</b>\n` +
            `• Действует до: <b>${sub.expire ? formatDateRu(sub.expire) : "—"}</b>\n` +
            `• Ссылка: <code>${sub.token ? `${origin}/sub/${sub.token}` : "нет"}</code>`
        });
        return;
      }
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
    await syncTelegramUser(env, cq.from);

    if (data === "accept_terms") {
      await store(env).put(`terms_accepted:${userId}`, "1");
      await showMainMenu(botToken, env, chatId, userId, messageId);
      return;
    }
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
      await showDevices(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data === "trial") {
      await activateTrial(botToken, env, chatId, userId, origin, messageId);
      return;
    }
    if (data.startsWith("buy:")) {
      const code = data.slice(4);
      await sendCardPaymentOption(botToken, env, chatId, code, messageId);
      return;
    }
    if (data === "cancel_pay") {
      if (messageId) {
        await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => {});
      }
      await cleanupDuplicateWindows(botToken, env, chatId, null, [messageId]);
      await store(env).delete(lastWindowKey(chatId));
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
      await showDevices(botToken, env, chatId, userId, messageId);
      return;
    }
  }
}