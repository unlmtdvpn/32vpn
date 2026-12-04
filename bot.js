const DEFAULT_AGREEMENT_PHOTO = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture4.png";
const DEFAULT_TERMS_URL = "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44";
const DEFAULT_PRIVACY_URL = "https://telegra.ph/Politika-konfidencialnosti-12-01-75";
const DEFAULT_MENU_PHOTO = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture2.png";
const DEFAULT_PLANS_PHOTO = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture3.jpg";
const DEFAULT_SUPPORT_USERNAME = "snokyu";
const DEFAULT_REQUIRED_CHANNEL = "@wlvpn_official";
const TRIAL_DAYS = 3;

const ACCEPT_CALLBACK_DATA = "wlvpn:accept_agreement";
const CHECK_CHANNEL_CALLBACK = "wlvpn:check_channel";
const BACK_MENU_CALLBACK = "wlvpn:menu";
const TRIAL_CALLBACK = "wlvpn:trial";
const BUY_LIST_CALLBACK = "wlvpn:buy_list";
const MY_SUB_CALLBACK = "wlvpn:my_sub";
const MY_DEVICES_CALLBACK = "wlvpn:my_devices";
const ROTATE_TOKEN_CALLBACK = "wlvpn:rotate_token";

const PLANS = [
  { id: "1m", months: 1, price: 120, label: "1 месяц" },
  { id: "3m", months: 3, price: 320, label: "3 месяца" },
  { id: "6m", months: 6, price: 540, label: "6 месяцев" },
  { id: "12m", months: 12, price: 740, label: "12 месяцев" },
];

function getKv(env) {
  if (!env || typeof env !== "object") return null;
  if (env.KV && typeof env.KV.get === "function") return env.KV;
  if (env.SUBS_KV && typeof env.SUBS_KV.get === "function") return env.SUBS_KV;
  return null;
}

function getBotToken(env) {
  return String(env?.BOT_TOKEN || env?.TG_BOT_TOKEN || env?.TELEGRAM_BOT_TOKEN || "").trim();
}

function getSupportUsername(env) {
  const raw = String(env?.CARD_ADMIN_USERNAME || env?.SUPPORT_USERNAME || DEFAULT_SUPPORT_USERNAME).trim();
  return raw.replace(/^@+/, "") || DEFAULT_SUPPORT_USERNAME;
}

function getDefaultDeviceLimit(env) {
  const n = Number(env?.DEFAULT_DEVICE_LIMIT);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 3;
}

function getRequiredChannel(env) {
  const raw = String(
    env?.REQUIRED_CHANNEL ||
      env?.CHANNEL_USERNAME ||
      env?.CHANNEL_ID ||
      env?.TG_CHANNEL ||
      DEFAULT_REQUIRED_CHANNEL
  ).trim();
  if (!raw) return DEFAULT_REQUIRED_CHANNEL;
  if (/^-?\d+$/.test(raw)) return raw;
  const cleaned = raw
    .replace(/^https?:\/\/t\.me\/(?:s\/)?/i, "")
    .replace(/^@+/, "")
    .split("/")[0]
    .trim();
  return cleaned ? `@${cleaned}` : DEFAULT_REQUIRED_CHANNEL;
}

function getChannelUrl(channelRef, env) {
  const explicitUrl = String(env?.CHANNEL_URL || env?.REQUIRED_CHANNEL_URL || "").trim();
  if (explicitUrl) return explicitUrl;
  if (!channelRef) return "";
  if (channelRef.startsWith("@")) {
    return `https://t.me/${channelRef.slice(1)}`;
  }
  const cleanInvite = String(env?.CHANNEL_INVITE_URL || "").trim();
  if (cleanInvite) return cleanInvite;
  const numericId = channelRef.replace(/^-100/, "");
  return `https://t.me/c/${numericId}/1`;
}

function getPublicOrigin(request, env) {
  if (env?.PUBLIC_ORIGIN && String(env.PUBLIC_ORIGIN).trim()) {
    return String(env.PUBLIC_ORIGIN).trim().replace(/\/+$/, "");
  }
  if (request && request.url) {
    try {
      return new URL(request.url).origin;
    } catch (_) {}
  }
  return "https://wlvpn.example.com";
}

function normalizeImageUrl(raw, fallback) {
  const val = String(raw || "").trim() || fallback;
  const ghMatch = val.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (ghMatch) {
    return `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/${ghMatch[3]}`;
  }
  return val;
}

function sanitizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/^sub:/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function generateToken(len = 16) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < buf.length; i++) out += chars[buf[i] % chars.length];
  return out;
}

function supportButtonRow(env) {
  const username = getSupportUsername(env);
  return [
    { text: "💬 Поддержка (@" + username + ")", url: `https://t.me/${username}` },
  ];
}

async function callTelegram(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    console.error(`Telegram API ${method} failed:`, data || res.status);
  }
  return data;
}

async function deletePreviousBotMessage(token, kv, chatId, excludeMessageId = null) {
  if (!chatId) return;
  let lastMsgId = null;

  if (kv && typeof kv.get === "function") {
    try {
      const raw = await kv.get(`tg:last_bot_msg:${chatId}`);
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        lastMsgId = parsed;
      }
    } catch (_) {}
  }

  const idsToDelete = new Set();
  if (lastMsgId) idsToDelete.add(lastMsgId);
  if (excludeMessageId && Number(excludeMessageId) > 0) {
    idsToDelete.add(Number(excludeMessageId));
  }

  for (const msgId of idsToDelete) {
    try {
      await callTelegram(token, "deleteMessage", {
        chat_id: chatId,
        message_id: msgId,
      });
    } catch (_) {}
  }
}

async function saveLastBotMessageId(kv, chatId, sentData) {
  const msgId = Number(sentData?.result?.message_id);
  if (!chatId || !Number.isFinite(msgId) || msgId <= 0) return;
  if (kv && typeof kv.put === "function") {
    try {
      await kv.put(`tg:last_bot_msg:${chatId}`, String(msgId));
    } catch (_) {}
  }
}

async function sendScreen(token, kv, chatId, { photo, text, caption, replyMarkup }, triggerMessageId = null) {
  await deletePreviousBotMessage(token, kv, chatId, triggerMessageId);

  const cleanPhoto = String(photo || "").trim();
  const isPlaceholder = !cleanPhoto || cleanPhoto.includes("placeholder-");
  let sent = null;

  if (!isPlaceholder) {
    sent = await callTelegram(token, "sendPhoto", {
      chat_id: chatId,
      photo: cleanPhoto,
      caption: caption ?? text ?? "",
      parse_mode: "HTML",
      reply_markup: replyMarkup,
    });
  } else {
    sent = await callTelegram(token, "sendMessage", {
      chat_id: chatId,
      text: text ?? caption ?? "",
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: replyMarkup,
    });
  }

  await saveLastBotMessageId(kv, chatId, sent);
  return sent;
}

function buildAgreementMessage(env) {
  const photo = normalizeImageUrl(
    env?.AGREEMENT_PHOTO_URL || env?.WELCOME_PHOTO_URL,
    DEFAULT_AGREEMENT_PHOTO
  );
  const termsUrl = String(env?.TERMS_URL || env?.AGREEMENT_URL || DEFAULT_TERMS_URL).trim();
  const privacyUrl = String(env?.PRIVACY_URL || DEFAULT_PRIVACY_URL).trim();

  const text =
    "<b>Пользовательское соглашение WLVPN</b>\n\n" +
    "Перед началом работы ознакомьтесь с документами по ссылкам ниже и нажмите <b>«Принять»</b>:";

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "📄 Пользовательское соглашение", url: termsUrl },
        { text: "🔒 Политика конфиденциальности", url: privacyUrl },
      ],
      [
        { text: "✅ Принять", callback_data: ACCEPT_CALLBACK_DATA },
      ],
      supportButtonRow(env),
    ],
  };

  return { photo, text, replyMarkup };
}

async function sendAgreementScreen(token, kv, chatId, env, triggerMessageId = null) {
  const screen = buildAgreementMessage(env);
  return await sendScreen(token, kv, chatId, screen, triggerMessageId);
}

async function hasAcceptedAgreement(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  const raw = await kv.get(`tg:agreed:${userId}`);
  return Boolean(raw);
}

async function isUserSubscribedToChannel(token, userId, env) {
  const channel = getRequiredChannel(env);
  if (!channel) return true;
  if (!userId) return false;

  const data = await callTelegram(token, "getChatMember", {
    chat_id: channel,
    user_id: userId,
  });
  const status = String(data?.result?.status || "").toLowerCase();
  if (!data?.ok || !status) return false;

  if (status === "creator" || status === "administrator" || status === "member") {
    return true;
  }
  if (status === "restricted") {
    return data.result?.is_member !== false;
  }
  return false;
}

async function sendChannelRequiredScreen(token, kv, chatId, env, triggerMessageId = null) {
  const channel = getRequiredChannel(env);
  const channelUrl = getChannelUrl(channel, env);
  const channelLabel = channel.startsWith("@") ? channel : "наш Telegram-канал";

  const text =
    "<b>Подпишитесь на канал</b>\n\n" +
    `Для доступа к боту подпишитесь на канал <b>${channelLabel}</b> и нажмите <b>«Проверить»</b>.`;

  const rows = [];
  if (channelUrl) {
    rows.push([{ text: "📢 Канал", url: channelUrl }]);
  }
  rows.push([{ text: "✅ Проверить", callback_data: CHECK_CHANNEL_CALLBACK }]);
  rows.push(supportButtonRow(env));

  return await sendScreen(
    token,
    kv,
    chatId,
    {
      text,
      replyMarkup: { inline_keyboard: rows },
    },
    triggerMessageId
  );
}

async function ensureChannelOrMenu(token, kv, chatId, fromUser, env, noticeText = "", triggerMessageId = null) {
  const userId = fromUser?.id;
  const subscribed = await isUserSubscribedToChannel(token, userId, env);
  if (!subscribed) {
    if (chatId) {
      await sendChannelRequiredScreen(token, kv, chatId, env, triggerMessageId);
    }
    return false;
  }
  if (chatId) {
    await sendMainMenu(token, kv, chatId, fromUser, env, noticeText, triggerMessageId);
  }
  return true;
}

async function markAgreementAccepted(kv, userId, fromUser) {
  if (!kv || typeof kv.put !== "function" || !userId) return;
  const record = {
    userId: String(userId),
    username: fromUser?.username || "",
    firstName: fromUser?.first_name || "",
    acceptedAt: Math.floor(Date.now() / 1000),
  };
  await kv.put(`tg:agreed:${userId}`, JSON.stringify(record));
}

function parseSubRecord(raw, fallbackToken = "") {
  if (!raw) return null;
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== "object") return null;
    const token = sanitizeToken(obj.token || fallbackToken);
    if (!token) return null;
    const expireRaw = Number(obj.expire ?? obj.expiresAt ?? 0);
    const expire = Number.isFinite(expireRaw) && expireRaw > 0
      ? (expireRaw > 1e12 ? Math.floor(expireRaw / 1000) : Math.floor(expireRaw))
      : 0;
    const limitRaw = Number(obj.deviceLimit ?? 3);
    return {
      token,
      name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : token,
      enabled: obj.enabled !== false,
      expire,
      total: Number(obj.total) > 0 ? Math.floor(Number(obj.total)) : 0,
      used: Number(obj.used ?? obj.download ?? 0) > 0 ? Math.floor(Number(obj.used ?? obj.download ?? 0)) : 0,
      deviceLimit: Number.isFinite(limitRaw) && limitRaw >= 0 ? Math.floor(limitRaw) : 3,
      devices: Array.isArray(obj.devices) ? obj.devices : [],
      tgUserId: obj.tgUserId ?? null,
      username: typeof obj.username === "string" ? obj.username.replace(/^@/, "") : "",
      planType: typeof obj.planType === "string" ? obj.planType : "paid",
      updatedAt: Number(obj.updatedAt) || Math.floor(Date.now() / 1000),
    };
  } catch (_) {
    return null;
  }
}

async function getUserSubscription(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return null;
  const targetId = String(userId).trim();

  const mappedToken = sanitizeToken(await kv.get(`tg:user_sub:${targetId}`));
  if (mappedToken) {
    const sub = parseSubRecord(await kv.get(`sub:${mappedToken}`), mappedToken);
    if (sub) return sub;
  }

  if (typeof kv.list === "function") {
    let cursor = undefined;
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (sub && sub.tgUserId !== null && String(sub.tgUserId).trim() === targetId) {
          if (typeof kv.put === "function") {
            try {
              await kv.put(`tg:user_sub:${targetId}`, sub.token);
            } catch (_) {}
          }
          return sub;
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }

  return null;
}

async function hasUsedTrial(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  const targetId = String(userId).trim();
  if (await kv.get(`tg:trial_used:${targetId}`)) {
    return true;
  }

  const mappedSub = await getUserSubscription(kv, targetId);
  if (mappedSub && mappedSub.planType === "trial") {
    return true;
  }

  if (typeof kv.list === "function") {
    let cursor = undefined;
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (sub && sub.planType === "trial" && String(sub.tgUserId || "").trim() === targetId) {
          if (typeof kv.put === "function") {
            try {
              await kv.put(`tg:trial_used:${targetId}`, String(sub.updatedAt || Math.floor(Date.now() / 1000)));
              await kv.put(`tg:user_sub:${targetId}`, sub.token);
            } catch (_) {}
          }
          return true;
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }

  return false;
}

async function createTrialSubscription(kv, fromUser, env) {
  const userId = fromUser?.id;
  if (!kv || typeof kv.put !== "function" || !userId) return null;
  const targetId = String(userId).trim();

  const usedTrial = await hasUsedTrial(kv, targetId);
  if (usedTrial) {
    const existing = await getUserSubscription(kv, targetId);
    return { trialAlreadyUsed: true, sub: existing };
  }

  const existing = await getUserSubscription(kv, targetId);
  if (existing && existing.expire > Math.floor(Date.now() / 1000)) {
    return { alreadyActive: true, sub: existing };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expire = nowSec + TRIAL_DAYS * 86400;
  const token = generateToken(16);
  const username = String(fromUser?.username || "").replace(/^@/, "");
  const displayName = username
    ? `@${username}`
    : (fromUser?.first_name ? `${fromUser.first_name} (${userId})` : `TG ${userId}`);

  const record = {
    token,
    name: displayName,
    enabled: true,
    expire,
    total: 0,
    used: 0,
    deviceLimit: getDefaultDeviceLimit(env),
    devices: [],
    tgUserId: userId,
    username,
    planType: "trial",
    updatedAt: nowSec,
  };

  await kv.put(`sub:${token}`, JSON.stringify(record));
  await kv.put(`tg:user_sub:${targetId}`, token);
  await kv.put(`tg:trial_used:${targetId}`, String(nowSec));

  return { created: true, sub: record };
}

function formatDeviceTitle(dev, index) {
  const os = String(dev?.os || "").trim();
  const model = String(dev?.model || "").trim();
  const app = String(dev?.app || dev?.client || "").trim();

  if (model && os) return `${model} (${os})`;
  if (model) return model;
  if (os && app) return `${os} — ${app}`;
  if (os) return os;
  if (app) return app;
  return `Устройство #${index + 1}`;
}

function formatExpireDate(expireSec) {
  if (!expireSec) return "Бессрочно";
  return new Date(expireSec * 1000).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  }) + " МСК";
}

function formatPlanLabel(sub) {
  return sub?.planType === "trial" ? "Пробный период (3 дня)" : "Платная подписка";
}

async function sendMainMenu(token, kv, chatId, fromUser, env, noticeText = "", triggerMessageId = null) {
  const photo = normalizeImageUrl(env?.MENU_PHOTO_URL, DEFAULT_MENU_PHOTO);
  const name = fromUser?.first_name ? `, ${fromUser.first_name}` : "";
  const prefix = noticeText ? `${noticeText}\n\n` : "";
  const text =
    `${prefix}<b>WLVPN — Главное меню</b>\n` +
    `Привет${name}! Выбери нужное действие:`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "🎁 Пробный период (3 дня)", callback_data: TRIAL_CALLBACK }],
      [{ text: "💳 Купить подписку", callback_data: BUY_LIST_CALLBACK }],
      [{ text: "👤 Моя подписка", callback_data: MY_SUB_CALLBACK }],
      supportButtonRow(env),
    ],
  };

  return await sendScreen(token, kv, chatId, { photo, text, replyMarkup }, triggerMessageId);
}

async function sendBuyPlansScreen(token, kv, chatId, env, triggerMessageId = null) {
  const photo = normalizeImageUrl(env?.PLANS_PHOTO_URL, DEFAULT_PLANS_PHOTO);
  const text =
    "<b>Выбор тарифа подписки</b>\n\n" +
    "Выберите срок действия подписки (чем больше срок, тем ниже цена за месяц):";

  const planButtons = PLANS.map((p) => [
    {
      text: `${p.label} — ${p.price} ₽`,
      callback_data: `wlvpn:plan:${p.id}`,
    },
  ]);

  const replyMarkup = {
    inline_keyboard: [
      ...planButtons,
      [{ text: "⬅️ Назад в меню", callback_data: BACK_MENU_CALLBACK }],
      supportButtonRow(env),
    ],
  };

  return await sendScreen(token, kv, chatId, { photo, text, replyMarkup }, triggerMessageId);
}

async function sendPaymentScreen(token, kv, chatId, fromUser, plan, env, triggerMessageId = null) {
  const supportUsername = getSupportUsername(env);
  const userId = fromUser?.id || "";
  const payMessage =
    `Здравствуйте, я хочу купить тариф на ${plan.label} за ${plan.price} рублей. Мой Telegram ID: ${userId}`;
  const payUrl = `https://t.me/${supportUsername}?text=${encodeURIComponent(payMessage)}`;

  const text =
    `<b>Оплата подписки</b>\n\n` +
    `Тариф: <b>${plan.label}</b>\n` +
    `Сумма к оплате: <b>${plan.price} ₽</b>\n` +
    `Ваш Telegram ID: <code>${userId}</code>\n\n` +
    `Нажмите кнопку ниже, чтобы открыть чат с менеджером и отправить заявку на оплату картой.`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "💳 Оплатить банковской картой", url: payUrl }],
      [{ text: "⬅️ К тарифам", callback_data: BUY_LIST_CALLBACK }],
      [{ text: "🏠 В главное меню", callback_data: BACK_MENU_CALLBACK }],
      supportButtonRow(env),
    ],
  };

  return await sendScreen(token, kv, chatId, { text, replyMarkup }, triggerMessageId);
}

async function sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, triggerMessageId = null) {
  const userId = fromUser?.id;
  const sub = await getUserSubscription(kv, userId);

  if (!sub) {
    const text =
      "<b>Моя подписка</b>\n\n" +
      "У вас пока нет активной или созданной подписки.\n" +
      "Вы можете активировать пробный период на 3 дня или выбрать тариф.";

    const replyMarkup = {
      inline_keyboard: [
        [{ text: "🎁 Пробный период (3 дня)", callback_data: TRIAL_CALLBACK }],
        [{ text: "💳 Купить подписку", callback_data: BUY_LIST_CALLBACK }],
        [{ text: "🏠 В главное меню", callback_data: BACK_MENU_CALLBACK }],
        supportButtonRow(env),
      ],
    };

    return await sendScreen(token, kv, chatId, { text, replyMarkup }, triggerMessageId);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const isExpired = sub.expire > 0 && sub.expire <= nowSec;
  const statusLabel = sub.enabled === false
    ? "Отключена"
    : isExpired
    ? "Истекла"
    : "Активна";

  const origin = getPublicOrigin(request, env);
  const subUrl = `${origin}/sub/${sub.token}`;
  const devices = Array.isArray(sub.devices) ? sub.devices : [];
  const blockedCount = devices.filter((d) => d && d.blocked === true).length;

  const text =
    "<b>Моя подписка</b>\n\n" +
    `Статус: <b>${statusLabel}</b>\n` +
    `Тип подписки: <b>${formatPlanLabel(sub)}</b>\n` +
    `Дата истечения: <b>${formatExpireDate(sub.expire)}</b>\n` +
    `Устройств: <b>${devices.length}</b>` +
    (sub.deviceLimit > 0 ? ` из <b>${sub.deviceLimit}</b>` : " (без лимита)") +
    (blockedCount > 0 ? ` · заблокировано: <b>${blockedCount}</b>` : "") +
    `\n\nСсылка на подписку:\n<code>${subUrl}</code>`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "📱 Мои устройства", callback_data: MY_DEVICES_CALLBACK }],
      [{ text: "🔄 Поменять ссылку на подписку", callback_data: ROTATE_TOKEN_CALLBACK }],
      [{ text: "🏠 В главное меню", callback_data: BACK_MENU_CALLBACK }],
      supportButtonRow(env),
    ],
  };

  return await sendScreen(token, kv, chatId, { text, replyMarkup }, triggerMessageId);
}

async function sendMyDevicesScreen(token, kv, chatId, fromUser, env, triggerMessageId = null) {
  const userId = fromUser?.id;
  const sub = await getUserSubscription(kv, userId);

  if (!sub) {
    return await sendScreen(
      token,
      kv,
      chatId,
      {
        text: "<b>Мои устройства</b>\n\nПодписка не найдена.",
        replyMarkup: {
          inline_keyboard: [
            [{ text: "⬅️ Назад к подписке", callback_data: MY_SUB_CALLBACK }],
            supportButtonRow(env),
          ],
        },
      },
      triggerMessageId
    );
  }

  const devices = Array.isArray(sub.devices) ? sub.devices : [];
  let bodyText = "<b>Мои устройства</b>\n\n";

  if (!devices.length) {
    bodyText += "Устройства пока не подключены.";
  } else {
    bodyText += devices
      .map((d, idx) => {
        const title = formatDeviceTitle(d, idx);
        const state = d.blocked === true ? "🔒 Заблокировано" : "🟢 Активно";
        return `${idx + 1}. <b>${title}</b> — ${state}\n<code>${String(d.hwid || "")}</code>`;
      })
      .join("\n\n");
  }

  const deviceButtons = devices.map((d, idx) => {
    const title = formatDeviceTitle(d, idx);
    const isBlocked = d.blocked === true;
    const actionLabel = isBlocked ? `🔓 Разблокировать: ${title}` : `🔒 Заблокировать: ${title}`;
    return [
      {
        text: actionLabel.slice(0, 64),
        callback_data: `wlvpn:dev_toggle:${idx}`,
      },
    ];
  });

  const replyMarkup = {
    inline_keyboard: [
      ...deviceButtons,
      [{ text: "⬅️ Назад к подписке", callback_data: MY_SUB_CALLBACK }],
      [{ text: "🏠 В главное меню", callback_data: BACK_MENU_CALLBACK }],
      supportButtonRow(env),
    ],
  };

  return await sendScreen(token, kv, chatId, { text: bodyText, replyMarkup }, triggerMessageId);
}

async function rotateUserToken(kv, userId, env) {
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function" || !userId) {
    return null;
  }
  const sub = await getUserSubscription(kv, userId);
  if (!sub) return null;

  const oldToken = sub.token;
  const newToken = generateToken(16);
  const nowSec = Math.floor(Date.now() / 1000);

  const updated = {
    ...sub,
    token: newToken,
    updatedAt: nowSec,
  };

  await kv.put(`sub:${newToken}`, JSON.stringify(updated));
  await kv.put(`tg:user_sub:${userId}`, newToken);

  if (oldToken && oldToken !== newToken && typeof kv.delete === "function") {
    try {
      await kv.delete(`sub:${oldToken}`);
    } catch (_) {}
  }

  return updated;
}

async function toggleDeviceBlock(kv, userId, devIndex) {
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function" || !userId) {
    return null;
  }
  const sub = await getUserSubscription(kv, userId);
  if (!sub || !Array.isArray(sub.devices)) return null;
  if (devIndex < 0 || devIndex >= sub.devices.length) return null;

  const nextDevices = sub.devices.map((d, i) => {
    if (i !== devIndex) return d;
    return {
      ...d,
      blocked: d.blocked === true ? false : true,
    };
  });

  const updated = {
    ...sub,
    devices: nextDevices,
    updatedAt: Math.floor(Date.now() / 1000),
  };

  await kv.put(`sub:${sub.token}`, JSON.stringify(updated));
  return updated;
}

export async function handleBotUpdate(update, env, request) {
  const token = getBotToken(env);
  if (!token) {
    return { ok: false, error: "BOT_TOKEN is not configured" };
  }

  const kv = getKv(env);

  if (update?.callback_query) {
    const cq = update.callback_query;
    const data = String(cq.data || "");
    const fromUser = cq.from || {};
    const userId = fromUser.id;
    const chatId = cq.message?.chat?.id || userId;
    const msgId = cq.message?.message_id || null;

    if (data === ACCEPT_CALLBACK_DATA && userId) {
      await markAgreementAccepted(kv, userId, fromUser);
      const subscribed = await isUserSubscribedToChannel(token, userId, env);
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: subscribed
          ? "Соглашение принято"
          : "Подпишитесь на канал",
        show_alert: !subscribed,
      });
      if (chatId) {
        await ensureChannelOrMenu(token, kv, chatId, fromUser, env, "", msgId);
      }
      return { ok: true };
    }

    const agreed = await hasAcceptedAgreement(kv, userId);
    if (!agreed) {
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "Сначала примите соглашение",
        show_alert: false,
      });
      if (chatId) {
        await sendAgreementScreen(token, kv, chatId, env, msgId);
      }
      return { ok: true };
    }

    if (data === CHECK_CHANNEL_CALLBACK) {
      const subscribed = await isUserSubscribedToChannel(token, userId, env);
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: subscribed ? "Подписка на канал подтверждена!" : "Подпишитесь на канал",
        show_alert: !subscribed,
      });
      if (chatId) {
        await ensureChannelOrMenu(token, kv, chatId, fromUser, env, "", msgId);
      }
      return { ok: true };
    }

    const subscribed = await isUserSubscribedToChannel(token, userId, env);
    if (!subscribed) {
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "Подпишитесь на канал",
        show_alert: true,
      });
      if (chatId) {
        await sendChannelRequiredScreen(token, kv, chatId, env, msgId);
      }
      return { ok: true };
    }

    if (data === BACK_MENU_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await sendMainMenu(token, kv, chatId, fromUser, env, "", msgId);
      return { ok: true };
    }

    if (data === TRIAL_CALLBACK) {
      const res = await createTrialSubscription(kv, fromUser, env);
      if (res?.trialAlreadyUsed) {
        await callTelegram(token, "answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "Пробный период уже был использован",
          show_alert: true,
        });
        if (chatId) await sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId);
        return { ok: true };
      }
      if (res?.alreadyActive) {
        await callTelegram(token, "answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "У вас уже есть активная подписка",
          show_alert: true,
        });
        if (chatId) await sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId);
        return { ok: true };
      }
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "Пробный период на 3 дня активирован!",
        show_alert: false,
      });
      if (chatId) await sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId);
      return { ok: true };
    }

    if (data === BUY_LIST_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await sendBuyPlansScreen(token, kv, chatId, env, msgId);
      return { ok: true };
    }

    if (data.startsWith("wlvpn:plan:")) {
      const planId = data.replace("wlvpn:plan:", "");
      const plan = PLANS.find((p) => p.id === planId);
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId && plan) {
        await sendPaymentScreen(token, kv, chatId, fromUser, plan, env, msgId);
      }
      return { ok: true };
    }

    if (data === MY_SUB_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId);
      return { ok: true };
    }

    if (data === MY_DEVICES_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await sendMyDevicesScreen(token, kv, chatId, fromUser, env, msgId);
      return { ok: true };
    }

    if (data === ROTATE_TOKEN_CALLBACK) {
      const rotated = await rotateUserToken(kv, userId, env);
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: rotated ? "Ссылка обновлена" : "Подписка не найдена",
        show_alert: false,
      });
      if (chatId) await sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId);
      return { ok: true };
    }

    if (data.startsWith("wlvpn:dev_toggle:")) {
      const idx = Number(data.replace("wlvpn:dev_toggle:", ""));
      const updated = await toggleDeviceBlock(kv, userId, idx);
      const dev = updated?.devices?.[idx];
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: dev ? (dev.blocked ? "Устройство заблокировано" : "Устройство разблокировано") : "Готово",
        show_alert: false,
      });
      if (chatId) await sendMyDevicesScreen(token, kv, chatId, fromUser, env, msgId);
      return { ok: true };
    }

    await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
    return { ok: true };
  }

  const msg = update?.message;
  if (msg && msg.chat?.id) {
    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    const text = String(msg.text || "").trim();
    const msgId = msg.message_id || null;

    if (text.startsWith("/start")) {
      const agreed = await hasAcceptedAgreement(kv, userId);
      if (agreed) {
        await ensureChannelOrMenu(token, kv, chatId, msg.from, env, "", msgId);
      } else {
        await sendAgreementScreen(token, kv, chatId, env, msgId);
      }
      return { ok: true };
    }

    const agreed = await hasAcceptedAgreement(kv, userId);
    if (!agreed) {
      await sendAgreementScreen(token, kv, chatId, env, msgId);
      return { ok: true };
    }

    await ensureChannelOrMenu(token, kv, chatId, msg.from, env, "", msgId);
  }

  return { ok: true };
}

export async function handleTelegramWebhook(request, env) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const secret = String(env?.TG_WEBHOOK_SECRET || "").trim();
  if (secret) {
    const headerSecret = String(request.headers.get("x-telegram-bot-api-secret-token") || "").trim();
    if (headerSecret !== secret) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  let update = null;
  try {
    update = await request.json();
  } catch (_) {
    return new Response("Invalid JSON", { status: 400 });
  }

  const result = await handleBotUpdate(update, env, request);
  if (!result.ok) {
    return new Response(JSON.stringify(result), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}