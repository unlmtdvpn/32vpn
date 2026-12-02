const DEFAULT_DEVICE_LIMIT = 6;
const TRIAL_DAYS = 7;

const TARIFFS = {
  "1m": { code: "1m", title: "1 мес", days: 30, totalRub: 80 },
  "3m": { code: "3m", title: "3 мес", days: 90, totalRub: 230 },
  "6m": { code: "6m", title: "6 мес", days: 180, totalRub: 430 },
  "12m": { code: "12m", title: "12 мес", days: 365, totalRub: 820 }
};

const PROMOS = {
  FREEDECEMBER: {
    code: "FREEDECEMBER",
    minDays: 14,
    maxDays: 30,
    // Действует до конца 3 декабря 2026 года (23:59:59 МСК)
    expiresAt: Math.floor(new Date("2026-12-03T23:59:59+03:00").getTime() / 1000),
    description: "бесплатная подписка от 14 до 30 дней"
  }
};

const LEGAL_URLS = {
  terms: "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44",
  privacy: "https://telegra.ph/Politika-konfidencialnosti-12-01-75"
};

const DEFAULT_CHANNEL = {
  chatId: "@wlvpn_official",
  url: "https://t.me/wlvpn_official"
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

const SERVER_STATUS_ITEMS = [
  { label: "🚀 Авто-выбор", minMs: 20, maxMs: 90 },
  { label: "🇫🇮 Финляндия", minMs: 20, maxMs: 90 },
  { label: "🇳🇱 Нидерланды", minMs: 20, maxMs: 90 },
  { label: "🇩🇪 Германия", minMs: 20, maxMs: 90 },
  { label: "🇵🇱 Польша", minMs: 20, maxMs: 90 },
  { label: "🇪🇸 Испания", minMs: 20, maxMs: 90 },
  { label: "▶️ YouTube без рекламы", minMs: 20, maxMs: 90 },
  { label: "⚪ Белый список №1", minMs: 20, maxMs: 90 },
  { label: "⚪ Белый список №2", minMs: 20, maxMs: 90 }
];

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

// Обязательная подписка на канал @wlvpn_official (можно переопределить через env.REQUIRED_CHANNEL_ID / env.REQUIRED_CHANNEL_URL)
function getRequiredChannel(env) {
  const hasCustomId = Boolean(String(env?.REQUIRED_CHANNEL_ID || env?.CHANNEL_ID || "").trim());
  const hasCustomUrl = Boolean(String(env?.REQUIRED_CHANNEL_URL || env?.CHANNEL_URL || "").trim());

  if (!hasCustomId && !hasCustomUrl) {
    return { ...DEFAULT_CHANNEL };
  }

  const rawId = String(env?.REQUIRED_CHANNEL_ID || env?.CHANNEL_ID || "").trim();
  const rawUrl = String(env?.REQUIRED_CHANNEL_URL || env?.CHANNEL_URL || "").trim();

  let chatId = rawId;
  let url = rawUrl;

  if (!chatId && url) {
    const m = url.match(/t\.me\/([a-zA-Z0-9_]{3,32})$/i);
    if (m && !m[1].startsWith("+")) {
      chatId = `@${m[1]}`;
    }
  } else if (chatId && !chatId.startsWith("-") && !chatId.startsWith("@")) {
    chatId = `@${chatId}`;
  }

  if (!url && chatId && chatId.startsWith("@")) {
    url = `https://t.me/${chatId.slice(1)}`;
  }

  return {
    chatId: chatId || DEFAULT_CHANNEL.chatId,
    url: url || DEFAULT_CHANNEL.url
  };
}

function isMemberStatus(status, userObj) {
  const allowedStatuses = ["creator", "administrator", "member", "restricted"];
  if (allowedStatuses.includes(status)) {
    return true;
  }
  if (userObj && userObj.is_bot && status !== "left" && status !== "kicked" && status !== "banned") {
    return true;
  }
  return false;
}

async function checkBotIsChannelAdmin(botToken, channelChatId) {
  const meRes = await tgApi(botToken, "getMe", {});
  const botId = meRes?.result?.id;
  if (!botId) return false;

  const botMemberRes = await tgApi(botToken, "getChatMember", {
    chat_id: channelChatId,
    user_id: Number(botId)
  });
  if (!botMemberRes?.ok) return false;

  const botStatus = botMemberRes.result?.status;
  return botStatus === "administrator" || botStatus === "creator";
}

async function checkChannelSubscribed(botToken, env, userId) {
  const channel = getRequiredChannel(env);
  if (!channel) return { ok: true, channel: null, botAdmin: true };

  const botAdmin = await checkBotIsChannelAdmin(botToken, channel.chatId);
  if (!botAdmin) {
    return {
      ok: false,
      channel,
      botAdmin: false,
      reason: "bot_not_admin"
    };
  }

  const res = await tgApi(botToken, "getChatMember", {
    chat_id: channel.chatId,
    user_id: Number(userId)
  });

  if (!res?.ok) {
    return {
      ok: false,
      channel,
      botAdmin: true,
      reason: "member_not_found"
    };
  }

  const status = res.result?.status;
  const userObj = res.result?.user;
  const subscribed = isMemberStatus(status, userObj);

  return {
    ok: subscribed,
    channel,
    botAdmin: true,
    isBotMember: Boolean(userObj?.is_bot && subscribed),
    status,
    reason: subscribed ? "subscribed" : "not_subscribed"
  };
}

async function runChannelTest(botToken, env, chatId, fromUser, targetArg = "") {
  const channel = getRequiredChannel(env);
  if (!channel) {
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: "<b>🧪 Тест канала</b>\n\nПроверка канала не настроена."
    });
    return;
  }

  const chatRes = await tgApi(botToken, "getChat", { chat_id: channel.chatId });
  const meRes = await tgApi(botToken, "getMe", {});
  const botId = meRes?.result?.id;

  let botStatusText = "неизвестно";
  let botIsAdmin = false;
  if (botId) {
    const botMemberRes = await tgApi(botToken, "getChatMember", {
      chat_id: channel.chatId,
      user_id: Number(botId)
    });
    if (botMemberRes?.ok) {
      botStatusText = botMemberRes.result?.status || "unknown";
      botIsAdmin = botStatusText === "administrator" || botStatusText === "creator";
    } else {
      botStatusText = `ошибка (${botMemberRes?.description || "нет доступа"})`;
    }
  }

  const countRes = await tgApi(botToken, "getChatMemberCount", { chat_id: channel.chatId });
  const memberCount = countRes?.ok ? countRes.result : "недоступно";

  let checkId = String(fromUser?.id || "");
  let checkLabel = fromUser?.username ? `@${fromUser.username} (ID ${checkId})` : `ID ${checkId}`;

  if (targetArg) {
    const cleaned = targetArg.trim();
    if (/^-?\d{4,20}$/.test(cleaned)) {
      checkId = cleaned;
      checkLabel = `ID ${cleaned}`;
    } else {
      const uname = normalizeUsername(cleaned);
      if (uname) {
        const mappedId = await store(env).get(`tg_username:${uname}`);
        if (mappedId) {
          checkId = mappedId;
          checkLabel = `@${uname} (ID ${mappedId})`;
        } else {
          checkId = "";
          checkLabel = `@${uname} (ID не найден в KV)`;
        }
      }
    }
  }

  let memberLine = "• Проверка участника: <b>пропущена (укажите числовой ID)</b>";
  if (checkId) {
    const mRes = await tgApi(botToken, "getChatMember", {
      chat_id: channel.chatId,
      user_id: Number(checkId)
    });
    if (mRes?.ok) {
      const st = mRes.result?.status || "unknown";
      const uObj = mRes.result?.user;
      const isBotAcc = Boolean(uObj?.is_bot);
      const passed = isMemberStatus(st, uObj);
      memberLine =
        `• Аккаунт: <b>${checkLabel}</b>${isBotAcc ? " [бот]" : ""}\n` +
        `• Статус в канале: <code>${st}</code>\n` +
        `• Итог проверки: <b>${passed ? "✅ подписан / состоит" : "❌ не подписан"}</b>`;
    } else {
      memberLine =
        `• Аккаунт: <b>${checkLabel}</b>\n` +
        `• Статус в канале: <code>не найден / ошибка</code>\n` +
        `• Итог проверки: <b>❌ не подписан</b>`;
    }
  }

  const chatTitle = chatRes?.ok ? (chatRes.result?.title || channel.chatId) : channel.chatId;
  const chatReachable = Boolean(chatRes?.ok);

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text:
      `<b>🧪 Диагностика канала WLVPN</b>\n\n` +
      `• Канал: <a href="${channel.url}">${chatTitle}</a> (<code>${channel.chatId}</code>)\n` +
      `• Доступ к каналу: <b>${chatReachable ? "✅ есть" : "❌ нет"}</b>\n` +
      `• Статус бота: <code>${botStatusText}</code> (${botIsAdmin ? "✅ админ" : "⚠️ не админ"})\n` +
      `• Участников в канале: <b>${memberCount}</b>\n\n` +
      `${memberLine}`
  });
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

function randomIntInclusive(min, max) {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  if (high <= low) return low;
  const range = high - low + 1;
  const arr = crypto.getRandomValues(new Uint32Array(1));
  return low + (arr[0] % range);
}

function formatServerStatusBlock() {
  const lines = SERVER_STATUS_ITEMS.map((item) => {
    const ping = randomIntInclusive(item.minMs, item.maxMs);
    return `🟢 ${item.label} — <b>${ping} мс</b>`;
  });
  return `<b>📡 Статус серверов:</b>\n` + lines.join("\n");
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
    is_bot: Boolean(from.is_bot),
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
    [{ text: "🎟 Активировать промокод", callback_data: "promo" }],
    [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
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
  rows.push([{ text: "💬 Поддержка / Оплата", url: `https://t.me/${adminUsername}` }]);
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

async function showSubscribeRequired(botToken, env, chatId, channel, messageId = null, reason = "not_subscribed") {
  const details =
    reason === "bot_not_admin"
      ? `Бот ещё не добавлен администратором в канал <a href="${channel.url}">${channel.chatId}</a>, поэтому не может проверить список участников и ботов в канале.`
      : `Для продолжения подпишитесь на наш канал <a href="${channel.url}">${channel.chatId}</a>, затем нажмите <b>«Проверить подписку»</b>.`;

  const text =
    `<b>📢 Подпишитесь на канал</b>\n\n` +
    `${details}`;

  const markup = {
    inline_keyboard: [
      [{ text: "WLVPN | Новости", url: channel.url }],
      [{ text: "Проверить подписку", callback_data: "check_sub" }]
    ]
  };

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: markup
  }, messageId);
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
  const serversBlock = formatServerStatusBlock();

  const caption =
    `<b>⚡ WLVPN — быстрый доступ к сети</b>\n\n` +
    `• Трафик: <b>безлимитный</b>\n` +
    `• Статус: <b>${active ? `активна до ${formatDateRu(sub.expire)}` : "не активна"}</b>\n` +
    `• Устройств: <b>${sub.devices.length} / ${sub.deviceLimit}</b>\n\n` +
    `${serversBlock}`;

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
    `Безлимитный трафик. Оплата — банковской картой РФ через поддержку.`;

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
      [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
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

  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);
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
        [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

function promoStateKey(userId) {
  return `await_promo:${userId}`;
}

async function showPromoPrompt(botToken, env, chatId, userId, messageId = null) {
  await store(env).put(promoStateKey(userId), "1", { expirationTtl: 600 });

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>🎟 Активация промокода</b>\n\n` +
      `Отправьте промокод ответным сообщением в чат (или введите <code>/promo КОД</code>).`,
    reply_markup: {
      inline_keyboard: [
        [{ text: "❌ Отмена", callback_data: "cancel_promo" }]
      ]
    }
  }, messageId);
}

async function redeemPromoCode(botToken, env, chatId, userId, rawCode, origin, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  await kv.delete(promoStateKey(userId));

  const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const promo = PROMOS[code];

  if (!promo) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `❌ Промокод <code>${code || "—"}</code> не найден или недействителен.`,
      reply_markup: {
        inline_keyboard: [
          [{ text: "🎟 Ввести другой код", callback_data: "promo" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (promo.expiresAt && nowSec > promo.expiresAt) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⏳ Срок действия промокода <code>${promo.code}</code> истёк (действовал до ${formatDateRu(promo.expiresAt)}).`,
      reply_markup: {
        inline_keyboard: [
          [{ text: "⚡ Купить подписку", callback_data: "tariffs" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  const usedKey = `promo_used:${promo.code}:${userId}`;
  if (await kv.get(usedKey)) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⚠️ Вы уже активировали промокод <code>${promo.code}</code> ранее.`,
      reply_markup: {
        inline_keyboard: [
          [{ text: "📄 Моя подписка", callback_data: "status" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  const days = randomIntInclusive(promo.minDays, promo.maxDays);
  await kv.put(usedKey, JSON.stringify({ days, at: Date.now() }));

  const { sub, subUrl } = await issueSubscription(env, userId, days, origin, "promo");

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>🎉 Промокод <code>${promo.code}</code> активирован!</b>\n\n` +
      `• Начислено: <b>${days} дн.</b> бесплатной подписки\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
      `• Трафик: <b>безлимитный</b>\n` +
      `• Ссылка подписки:\n<code>${subUrl}</code>`,
    reply_markup: {
      inline_keyboard: [
        [{ text: "📄 Моя подписка", callback_data: "status" }],
        [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function listAllTelegramUserIds(env) {
  const kv = store(env);
  const ids = new Set();

  let cursor;
  do {
    const res = await kv.list({ prefix: "tg_user:", cursor });
    for (const k of res.keys) {
      const id = k.name.slice("tg_user:".length);
      if (/^\d{4,20}$/.test(id)) ids.add(id);
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  cursor = undefined;
  do {
    const res = await kv.list({ prefix: "tg:", cursor });
    for (const k of res.keys) {
      const id = k.name.slice("tg:".length);
      if (/^\d{4,20}$/.test(id)) ids.add(id);
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  return Array.from(ids);
}

async function runOneTimePromoBroadcast(botToken, env, adminChatId, campaignId = "freedecember_2026") {
  const kv = store(env);
  const userIds = await listAllTelegramUserIds(env);

  const text =
    `<b>🎁 Подарок от WLVPN к зиме!</b>\n\n` +
    `Только <b>до 3 декабря</b> (включительно) каждый пользователь может забрать <b>бесплатную подписку от 14 дней до 1 месяца</b>!\n\n` +
    `🎟 Промокод: <code>freedecember</code>\n\n` +
    `Нажмите кнопку ниже, чтобы активировать промокод прямо сейчас 👇`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "🎁 Активировать freedecember", callback_data: "redeem:FREEDECEMBER" }],
      [{ text: "⬅️ Главное меню", callback_data: "menu" }]
    ]
  };

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const uid of userIds) {
    const markerKey = `broadcast_sent:${campaignId}:${uid}`;
    if (await kv.get(markerKey)) {
      skipped++;
      continue;
    }

    const res = await tgApi(botToken, "sendMessage", {
      chat_id: uid,
      text,
      parse_mode: "HTML",
      reply_markup: replyMarkup
    });

    if (res?.ok) {
      await kv.put(markerKey, String(Date.now()));
      sent++;
    } else {
      failed++;
    }

    await new Promise((r) => setTimeout(r, 45));
  }

  await tgApi(botToken, "sendMessage", {
    chat_id: adminChatId,
    parse_mode: "HTML",
    text:
      `<b>📢 Однократная рассылка завершена</b>\n\n` +
      `• Кампания: <code>${campaignId}</code>\n` +
      `• Всего пользователей в базе: <b>${userIds.length}</b>\n` +
      `• Отправлено сейчас: <b>${sent}</b>\n` +
      `• Пропущено (уже получали): <b>${skipped}</b>\n` +
      `• Ошибок (заблокировали бота и т.п.): <b>${failed}</b>`
  });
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
      `Нажмите кнопку ниже, чтобы перейти к оплате:`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оплатить картой (РФ) · ${tariff.totalRub} ₽`, url: payUrl }],
        [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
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

    const isChannelTestCmd = text === "/chanelltest" || text.startsWith("/chanelltest ");

    if (!isChannelTestCmd) {
      const subCheck = await checkChannelSubscribed(botToken, env, userId);
      if (!subCheck.ok) {
        await store(env).delete(promoStateKey(userId));
        await showSubscribeRequired(botToken, env, chatId, subCheck.channel, null, subCheck.reason);
        return;
      }
    }

    if (text === "/start") {
      await store(env).delete(promoStateKey(userId));
      await showLegalConsent(botToken, env, chatId);
      return;
    }
    if (text === "/menu") {
      await store(env).delete(promoStateKey(userId));
      await showMainMenu(botToken, env, chatId, userId);
      return;
    }
    if (text === "/status") {
      await store(env).delete(promoStateKey(userId));
      await showStatus(botToken, env, chatId, userId, origin);
      return;
    }
    if (text === "/devices") {
      await store(env).delete(promoStateKey(userId));
      await showDevices(botToken, env, chatId, userId);
      return;
    }
    if (text === "/tariffs" || text === "/buy") {
      await store(env).delete(promoStateKey(userId));
      await showTariffs(botToken, env, chatId);
      return;
    }
    if (text === "/promo") {
      await showPromoPrompt(botToken, env, chatId, userId);
      return;
    }
    if (text.startsWith("/promo ")) {
      const code = text.slice(7).trim();
      await redeemPromoCode(botToken, env, chatId, userId, code, origin);
      return;
    }
    if (isChannelTestCmd) {
      const arg = text === "/chanelltest" ? "" : text.slice("/chanelltest ".length).trim();
      await runChannelTest(botToken, env, chatId, msg.from, arg);
      return;
    }

    const adminUser = isBotAdmin(env, msg.from);
    if (adminUser) {
      if (text === "/broadcast" || text.startsWith("/broadcast ")) {
        const campaignId = text.split(/\s+/)[1] || "freedecember_2026";
        await tgApi(botToken, "sendMessage", {
          chat_id: chatId,
          parse_mode: "HTML",
          text: `⏳ Запускаю однократную рассылку (кампания <code>${campaignId}</code>)...`
        });
        await runOneTimePromoBroadcast(botToken, env, chatId, campaignId);
        return;
      }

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

    if (text && !text.startsWith("/")) {
      const awaitingPromo = await store(env).get(promoStateKey(userId));
      if (awaitingPromo) {
        await redeemPromoCode(botToken, env, chatId, userId, text, origin);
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

    if (!chatId || !userId) {
      await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
      return;
    }

    await syncTelegramUser(env, cq.from);

    if (data !== "check_sub") {
      const subCheck = await checkChannelSubscribed(botToken, env, userId);
      if (!subCheck.ok) {
        await tgApi(botToken, "answerCallbackQuery", {
          callback_query_id: cq.id,
          text:
            subCheck.reason === "bot_not_admin"
              ? "⚠️ Бот ещё не назначен админом в канале @wlvpn_official!"
              : "❌ Сначала подпишитесь на канал @wlvpn_official!",
          show_alert: true
        });
        await store(env).delete(promoStateKey(userId));
        await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason);
        return;
      }
    }

    await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });

    if (data === "check_sub") {
      const subCheck = await checkChannelSubscribed(botToken, env, userId);
      if (!subCheck.ok) {
        await store(env).delete(promoStateKey(userId));
        await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason);
        return;
      }
      const accepted = await store(env).get(`terms_accepted:${userId}`);
      if (accepted) {
        await showMainMenu(botToken, env, chatId, userId, messageId);
      } else {
        await showLegalConsent(botToken, env, chatId, messageId);
      }
      return;
    }
    if (data === "accept_terms") {
      await store(env).put(`terms_accepted:${userId}`, "1");
      await showMainMenu(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data === "menu") {
      await store(env).delete(promoStateKey(userId));
      await showMainMenu(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data === "promo") {
      await showPromoPrompt(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data === "cancel_promo") {
      await store(env).delete(promoStateKey(userId));
      await showMainMenu(botToken, env, chatId, userId, messageId);
      return;
    }
    if (data.startsWith("redeem:")) {
      const code = data.slice(7);
      await redeemPromoCode(botToken, env, chatId, userId, code, origin, messageId);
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