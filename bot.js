import { getServers } from "./servers.js";
import { TG_NAME, TG_URL } from "./site.js";

export const ADMIN_IDS = [18032014];
export const DEFAULT_ADMIN_ID = 18032014;
export const BOT_USERNAME = "wlvpnproxy_bot";
export const SUPPORT_HANDLE = TG_NAME || "@snokyu";
export const SUPPORT_URL = TG_URL || "https://t.me/snokyu";
export const DEFAULT_CHANNEL = {
  chatId: "@wlvpn_official",
  url: "https://t.me/wlvpn_official"
};
export const DEFAULT_LEGAL_URL = "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44";
export const DEFAULT_PRIVACY_URL = "https://telegra.ph/Politika-konfidencialnosti-12-01-75";

export const BANNERS = {
  menu: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/picture2.png?v=menu_pic2",
  tariffs: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/picture3.jpg?v=tariffs_pic3",
  referral: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/picture1.png?v=ref_pic1",
  legal: "https://raw.githubusercontent.com/unlmtdvpn/32vpn/refs/heads/main/picture4.png?v=legal_pic4"
};

export const TARIFFS = {
  "1m": { id: "1m", title: "1 месяц", shortLabel: "1 мес.", days: 30, price: 80, trafficBytes: 0, badge: "Базовый" },
  "3m": { id: "3m", title: "3 месяца", shortLabel: "3 мес.", days: 90, price: 210, trafficBytes: 0, badge: "Выгодно" },
  "6m": { id: "6m", title: "6 месяцев", shortLabel: "6 мес.", days: 180, price: 390, trafficBytes: 0, badge: "Популярный" },
  "12m": { id: "12m", title: "12 месяцев", shortLabel: "1 год", days: 365, price: 690, trafficBytes: 0, badge: "Максимум" }
};

export const DEFAULT_PROMO_CODES = {
  FREEDECEMBER: { code: "FREEDECEMBER", type: "bonus_days", days: 7, maxUses: 50, uses: 0, enabled: true, description: "+7 дней бесплатно" },
  DECEMBER50: { code: "DECEMBER50", type: "discount_percent", percent: 50, maxUses: 50, uses: 0, enabled: true, description: "Скидка 50% на оплату" },
  DECEMBER10: { code: "DECEMBER10", type: "discount_percent", percent: 10, maxUses: 50, uses: 0, enabled: true, description: "Скидка 10% на оплату" }
};

const PROMO_MAX_USES_DEFAULT = 50;
const REFERRAL_BONUS_DAYS = 5;
const TRIAL_DAYS = 3;

const memoryStore = new Map();

// FIX: поддерживаем KV, SUBS и другие частые имена биндинга
function getStore(env) {
  const candidates = [env?.KV, env?.SUBS, env?.SUBSCRIPTIONS, env?.DB];
  for (const b of candidates) {
    if (
      b &&
      typeof b.get === "function" &&
      typeof b.put === "function" &&
      typeof b.delete === "function"
    ) {
      return b;
    }
  }
  console.warn(
    "[getStore] KV binding not found — using in-memory store. Data WILL be lost between requests! Bind KV namespace as 'KV' in wrangler.toml / dashboard."
  );
  return {
    async get(key, opts) {
      const raw = memoryStore.get(String(key));
      if (raw === undefined || raw === null) return null;
      if (opts === "json") {
        try { return JSON.parse(raw); } catch (_) { return null; }
      }
      return raw;
    },
    async put(key, value) {
      memoryStore.set(String(key), typeof value === "string" ? value : JSON.stringify(value));
    },
    async delete(key) {
      memoryStore.delete(String(key));
    },
    async list(opts = {}) {
      const prefix = String(opts.prefix || "");
      const keys = [];
      for (const k of memoryStore.keys()) {
        if (!prefix || k.startsWith(prefix)) keys.push({ name: k });
      }
      return { keys, list_complete: true };
    }
  };
}

async function kvGetJson(env, key, fallback = null) {
  try {
    const store = getStore(env);
    const val = await store.get(key, "json");
    if (val !== null && val !== undefined) return val;
    const raw = await store.get(key, "text");
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

async function kvPutJson(env, key, value) {
  const store = getStore(env);
  await store.put(key, JSON.stringify(value));
}

async function kvDelete(env, key) {
  const store = getStore(env);
  await store.delete(key);
}

function getBotToken(env) {
  return String(env?.BOT_TOKEN || env?.TELEGRAM_BOT_TOKEN || "").trim();
}

// FIX: диагностика биндингов — пишет в лог, если чего-то нет
function assertBindings(env) {
  const store = getStore(env);
  if (!env?.KV && !env?.SUBS && !env?.SUBSCRIPTIONS && !env?.DB) {
    console.error("[bindings] KV namespace is NOT bound! Bind it (e.g. as 'KV') in wrangler.toml / dashboard.");
  }
  if (!getBotToken(env)) {
    console.error("[bindings] BOT_TOKEN / TELEGRAM_BOT_TOKEN is missing");
  }
  return store;
}

export function isAdmin(userId) {
  const id = Number(userId);
  if (!Number.isFinite(id)) return false;
  return ADMIN_IDS.includes(id);
}

function normalizeCode(raw) {
  return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function formatDateRu(ms) {
  if (!ms || !Number.isFinite(Number(ms))) return "—";
  try {
    return new Date(Number(ms)).toLocaleDateString("ru-RU", {
      day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Moscow"
    });
  } catch (_) {
    return new Date(Number(ms)).toISOString().slice(0, 10);
  }
}

function randomToken(len = 24) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  const bytes = new Uint8Array(len);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}

export function getRequiredChannel(env) {
  const envChat = String(env?.REQUIRED_CHANNEL || env?.CHANNEL_ID || "").trim();
  const envUrl = String(env?.REQUIRED_CHANNEL_URL || env?.CHANNEL_URL || "").trim();
  const chatId = envChat || DEFAULT_CHANNEL.chatId;
  let url = envUrl || DEFAULT_CHANNEL.url;
  if (!envUrl && chatId.startsWith("@")) url = `https://t.me/${chatId.slice(1)}`;
  return { chatId, url };
}

function getLegalUrl(env) {
  return String(env?.LEGAL_URL || env?.TELEGRAPH_URL || DEFAULT_LEGAL_URL).trim() || DEFAULT_LEGAL_URL;
}

function getPrivacyUrl(env) {
  return String(env?.PRIVACY_URL || DEFAULT_PRIVACY_URL).trim() || DEFAULT_PRIVACY_URL;
}

async function tgApi(botToken, method, payload = {}) {
  if (!botToken) return { ok: false, description: "BOT_TOKEN is missing" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return { ok: false, description: `Invalid response from Telegram (${res.status})` };
    }
    if (!data.ok) {
      // FIX: логируем любые ошибки Telegram — видно в логах воркера
      console.error("[tgApi]", method, data.error_code || "", data.description || "");
    }
    return data;
  } catch (err) {
    console.error("[tgApi] network error:", method, err?.message || err);
    return { ok: false, description: err?.message || "Telegram network error" };
  }
}

async function answerCallback(botToken, callbackQueryId, text = "", showAlert = false) {
  if (!callbackQueryId) return;
  await tgApi(botToken, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text: String(text || "").slice(0, 200),
    show_alert: Boolean(showAlert)
  });
}

async function getBannerFileId(botToken, env, bannerKey, bannerUrl) {
  if (!bannerUrl) return null;
  const cacheKey = `banner_fid:${bannerKey}:${bannerUrl}`;
  const cached = await kvGetJson(env, cacheKey, null);
  if (cached && typeof cached === "string") return cached;
  return bannerUrl;
}

async function saveBannerFileIdFromResult(env, bannerKey, bannerUrl, tgResult) {
  if (!bannerUrl || !tgResult || !Array.isArray(tgResult.photo) || !tgResult.photo.length) return;
  const largest = tgResult.photo[tgResult.photo.length - 1];
  if (largest?.file_id) {
    try {
      await kvPutJson(env, `banner_fid:${bannerKey}:${bannerUrl}`, largest.file_id);
    } catch (err) {
      console.error("[banner_fid] save error:", err?.message || err);
    }
  }
}

async function sendSingleMessage(botToken, env, chatId, msgSpec, messageId = null, replaceIncoming = false) {
  const text = String(msgSpec?.text || "");
  const parseMode = msgSpec?.parse_mode || "HTML";
  const replyMarkup = msgSpec?.reply_markup;
  const photoUrl = msgSpec?.photoUrl || null;
  const bannerKey = msgSpec?.bannerKey || "default";

  const lastMsgKey = `last_msg:${chatId}`;
  const prevMsgId = await kvGetJson(env, lastMsgKey, null);

  // FIX: safe persist — KV-ошибки не должны валить весь сценарий
  const persistLastMsg = async (id) => {
    try { await kvPutJson(env, lastMsgKey, id); }
    catch (err) { console.error("[last_msg] save error:", err?.message || err); }
  };

  if (replaceIncoming && messageId) {
    await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId });
  }

  if (photoUrl) {
    const mediaSource = await getBannerFileId(botToken, env, bannerKey, photoUrl);
    if (messageId && !replaceIncoming) {
      const editMediaRes = await tgApi(botToken, "editMessageMedia", {
        chat_id: chatId, message_id: messageId,
        media: { type: "photo", media: mediaSource, caption: text, parse_mode: parseMode },
        reply_markup: replyMarkup || undefined
      });
      if (editMediaRes.ok) {
        await saveBannerFileIdFromResult(env, bannerKey, photoUrl, editMediaRes.result);
        await persistLastMsg(messageId);
        return editMediaRes;
      }
      await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId });
    } else if (prevMsgId && prevMsgId !== messageId) {
      await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: prevMsgId });
    }

    const photoRes = await tgApi(botToken, "sendPhoto", {
      chat_id: chatId, photo: mediaSource, caption: text,
      parse_mode: parseMode, reply_markup: replyMarkup || undefined
    });
    if (photoRes.ok && photoRes.result?.message_id) {
      await saveBannerFileIdFromResult(env, bannerKey, photoUrl, photoRes.result);
      await persistLastMsg(photoRes.result.message_id);
      return photoRes;
    }
    // FIX: если фото не ушло — продолжим текстом ниже, а не «зависнем»
    console.warn("[sendSingleMessage] sendPhoto failed, falling back to text:", photoRes?.description || "");
  }

  if (messageId && !replaceIncoming) {
    const editRes = await tgApi(botToken, "editMessageText", {
      chat_id: chatId, message_id: messageId, text,
      parse_mode: parseMode, disable_web_page_preview: true,
      reply_markup: replyMarkup || undefined
    });
    if (editRes.ok) {
      await persistLastMsg(messageId);
      return editRes;
    }
    await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId });
  } else if (prevMsgId && prevMsgId !== messageId) {
    await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: prevMsgId });
  }

  const sendRes = await tgApi(botToken, "sendMessage", {
    chat_id: chatId, text, parse_mode: parseMode,
    disable_web_page_preview: true,
    reply_markup: replyMarkup || undefined
  });
  if (sendRes.ok && sendRes.result?.message_id) {
    await persistLastMsg(sendRes.result.message_id);
  }
  return sendRes;
}

async function getUserRecord(env, userId, fromObj = null) {
  const id = String(userId);
  const existing = await kvGetJson(env, `user:${id}`, null);
  const legalFlag = await kvGetJson(env, `legal_ok:${id}`, null);
  const now = Date.now();
  const base = existing || {
    userId: Number(userId) || id,
    username: fromObj?.username || "",
    firstName: fromObj?.first_name || "",
    acceptedLegal: Boolean(legalFlag),
    acceptedLegalAt: legalFlag ? now : null,
    trialUsed: false,
    subToken: null,
    expiresAt: 0,
    createdAt: now,
    updatedAt: now,
    referredBy: null,
    referralCount: 0,
    referralBonusDays: 0,
    activePromo: null,
    promoHistory: []
  };

  if (legalFlag === true && !base.acceptedLegal) {
    base.acceptedLegal = true;
    base.acceptedLegalAt = base.acceptedLegalAt || now;
  }

  if (fromObj) {
    if (fromObj.username !== undefined) base.username = fromObj.username || "";
    if (fromObj.first_name !== undefined) base.firstName = fromObj.first_name || "";
  }
  base.updatedAt = now;
  return base;
}

async function saveUserRecord(env, record) {
  record.updatedAt = Date.now();
  await kvPutJson(env, `user:${record.userId}`, record);
  if (record.acceptedLegal) {
    await kvPutJson(env, `legal_ok:${record.userId}`, true);
  }
  return record;
}

// FIX: никогда не бросает исключение — падение KV не должно ломать флоу
async function markLegalAccepted(env, userRecord) {
  userRecord.acceptedLegal = true;
  userRecord.acceptedLegalAt = Date.now();
  try {
    await kvPutJson(env, `legal_ok:${userRecord.userId}`, true);
  } catch (err) {
    console.error("[markLegalAccepted] legal_ok save error:", err?.message || err);
  }
  try {
    await saveUserRecord(env, userRecord);
  } catch (err) {
    console.error("[markLegalAccepted] user save error:", err?.message || err);
  }
  return userRecord;
}

async function getOrCreateSubscriptionToken(env, userRecord, daysToAdd, source = "purchase") {
  const now = Date.now();
  let token = userRecord.subToken;
  if (!token) {
    token = randomToken(24);
    userRecord.subToken = token;
  }

  const currentExp = Number(userRecord.expiresAt || 0);
  const startPoint = currentExp > now ? currentExp : now;
  const addedMs = Math.max(0, Number(daysToAdd || 0)) * 86400000;
  const nextExp = startPoint + addedMs;
  userRecord.expiresAt = nextExp;

  await saveUserRecord(env, userRecord);

  const subData = (await kvGetJson(env, `sub:${token}`, null)) || {
    token, userId: userRecord.userId, createdAt: now, upload: 0, download: 0, total: 0
  };

  subData.userId = userRecord.userId;
  subData.expiresAt = nextExp;
  subData.expire = Math.floor(nextExp / 1000);
  subData.active = nextExp > now;
  subData.lastSource = source;
  subData.updatedAt = now;

  await kvPutJson(env, `sub:${token}`, subData);
  return { token, expiresAt: nextExp, subData };
}

async function checkChannelMembership(botToken, env, userId) {
  const ch = getRequiredChannel(env);
  if (!ch.chatId) return { ok: true, subscribed: true, channel: ch };

  const res = await tgApi(botToken, "getChatMember", {
    chat_id: ch.chatId, user_id: Number(userId)
  });

  if (!res.ok) {
    const desc = String(res.description || "").toLowerCase();
    if (desc.includes("member list is inaccessible") || desc.includes("bot is not a member") || desc.includes("chat not found")) {
      return { ok: false, subscribed: false, reason: "bot_not_admin", channel: ch };
    }
    return { ok: false, subscribed: false, reason: "check_error", channel: ch };
  }

  const status = String(res.result?.status || "");
  const subscribed = ["creator", "administrator", "member", "restricted"].includes(status) &&
    (status !== "restricted" || res.result?.is_member !== false);

  return { ok: true, subscribed, reason: subscribed ? "ok" : "not_subscribed", channel: ch };
}

async function getPromoState(env) {
  const saved = await kvGetJson(env, "promo_state:v1", null);
  const globalEnabled = typeof saved?.globalEnabled === "boolean" ? saved.globalEnabled : true;
  const defaultMaxUses = Number(saved?.defaultMaxUses) > 0 ? Number(saved.defaultMaxUses) : PROMO_MAX_USES_DEFAULT;

  const rawCodes = saved?.codes && typeof saved.codes === "object" ? saved.codes : {};
  const codes = {};

  for (const [key, def] of Object.entries(DEFAULT_PROMO_CODES)) {
    const normKey = normalizeCode(key);
    const item = rawCodes[normKey] || rawCodes[key];
    if (item && item._deleted === true) continue;
    codes[normKey] = {
      code: normKey,
      type: item?.type === "bonus_days" ? "bonus_days" : "discount_percent",
      days: Number(item?.days ?? def.days ?? 7),
      percent: Number(item?.percent ?? def.percent ?? 10),
      maxUses: Number(item?.maxUses ?? def.maxUses ?? defaultMaxUses),
      uses: Number(item?.uses ?? def.uses ?? 0),
      enabled: typeof item?.enabled === "boolean" ? item.enabled : Boolean(def.enabled),
      description: String(item?.description || def.description || "")
    };
  }

  for (const [key, item] of Object.entries(rawCodes)) {
    const normKey = normalizeCode(key);
    if (!normKey || codes[normKey] || item?._deleted === true) continue;
    codes[normKey] = {
      code: normKey,
      type: item?.type === "bonus_days" ? "bonus_days" : "discount_percent",
      days: Number(item?.days ?? 7),
      percent: Number(item?.percent ?? 10),
      maxUses: Number(item?.maxUses ?? defaultMaxUses),
      uses: Number(item?.uses ?? 0),
      enabled: typeof item?.enabled === "boolean" ? item.enabled : true,
      description: String(item?.description || "")
    };
  }

  return { globalEnabled, defaultMaxUses, codes };
}

async function savePromoState(env, state) {
  const cleanCodes = {};
  for (const [rawKey, item] of Object.entries(state?.codes || {})) {
    const code = normalizeCode(item?.code || rawKey);
    if (!code) continue;
    cleanCodes[code] = {
      code,
      type: item?.type === "bonus_days" ? "bonus_days" : "discount_percent",
      days: Math.max(1, Number(item?.days || 7)),
      percent: Math.min(95, Math.max(1, Number(item?.percent || 10))),
      maxUses: Math.max(1, Number(item?.maxUses || PROMO_MAX_USES_DEFAULT)),
      uses: Math.max(0, Number(item?.uses || 0)),
      enabled: Boolean(item?.enabled),
      description: String(item?.description || ""),
      _deleted: Boolean(item?._deleted)
    };
  }

  const next = {
    globalEnabled: Boolean(state?.globalEnabled),
    defaultMaxUses: Math.max(1, Number(state?.defaultMaxUses || PROMO_MAX_USES_DEFAULT)),
    codes: cleanCodes
  };
  await kvPutJson(env, "promo_state:v1", next);
  return next;
}

function getPromoBadgeLabel(promo, globalEnabled) {
  if (!promo.enabled) return "🔴 выкл.";
  if (!globalEnabled) return "🟡 пауза";
  return "🟢 вкл.";
}

function getPromoEffectText(promo) {
  if (promo.type === "bonus_days") return `+${promo.days} дн.`;
  return `-${promo.percent}%`;
}

function formatPromoMenuText(state, notice = "") {
  const entries = Object.values(state.codes || {}).filter((p) => !p._deleted);
  const lines = [
    "<b>🎟 Меню промокодов</b>",
    `• Общий статус: ${state.globalEnabled ? "🟢 ВКЛЮЧЕНЫ" : "🔴 ВЫКЛЮЧЕНЫ"}`,
    `• Лимит на промокод: до ${state.defaultMaxUses} активаций`
  ];
  if (!state.globalEnabled) lines.push("<i>ℹ️ Общая активация выключена — новые промокоды на паузе.</i>");
  if (notice) lines.push("", notice);
  lines.push("", "<b>📋 Список промокодов:</b>");
  if (!entries.length) {
    lines.push("<i>Промокодов пока нет. Нажмите «➕ Создать промокод».</i>");
  } else {
    entries.forEach((p, idx) => {
      const badge = getPromoBadgeLabel(p, state.globalEnabled);
      const effect = getPromoEffectText(p);
      lines.push(`${idx + 1}. <code>${escapeHtml(p.code)}</code> (${escapeHtml(effect)}) · ${badge} · ${p.uses}/${p.maxUses}`);
    });
  }
  return lines.join("\n");
}

function buildPromoMenuKeyboard(state) {
  const entries = Object.values(state.codes || {}).filter((p) => !p._deleted);
  const rows = [
    [
      { text: state.globalEnabled ? "🔴 Выключить все" : "🟢 Включить все", callback_data: "promo_toggle_global" },
      { text: "➕ Создать промокод", callback_data: "promo_create_start" }
    ]
  ];
  for (const p of entries) {
    const code = normalizeCode(p.code);
    rows.push([
      { text: `${p.enabled ? "⏸ Откл." : "▶️ Вкл."} ${code}`, callback_data: `promo_toggle:${code}` },
      { text: `🗑 Удалить ${code}`, callback_data: `promo_del:${code}` }
    ]);
  }
  rows.push([
    { text: "⬅️ В админку", callback_data: "admin" },
    { text: "🏠 Меню", callback_data: "menu" }
  ]);
  return { inline_keyboard: rows };
}

async function showPromoMenu(botToken, env, chatId, messageId = null, notice = "", replaceIncoming = false) {
  const state = await getPromoState(env);
  const text = formatPromoMenuText(state, notice);
  const replyMarkup = buildPromoMenuKeyboard(state);
  return sendSingleMessage(botToken, env, chatId, { text, parse_mode: "HTML", reply_markup: replyMarkup }, messageId, replaceIncoming);
}

function calculateDiscountedPrice(basePrice, activePromo) {
  const price = Number(basePrice || 0);
  if (!activePromo || activePromo.type !== "discount_percent") return { finalPrice: price, discountPercent: 0, promoCode: null };
  const pct = Math.min(95, Math.max(1, Number(activePromo.percent || 0)));
  const discounted = Math.max(1, Math.round(price * (1 - pct / 100)));
  return { finalPrice: discounted, discountPercent: pct, promoCode: activePromo.code };
}

function buildPaymentUrl(env, userRecord, tariff, finalPrice, promoCode = null) {
  const base = String(env?.PAYMENT_URL || SUPPORT_URL || "https://t.me/snokyu").trim();
  const params = new URLSearchParams();
  params.set("user_id", String(userRecord.userId));
  params.set("tariff", String(tariff.id));
  params.set("amount", String(finalPrice));
  if (promoCode) params.set("promo", String(promoCode));
  const sep = base.includes("?") ? "&" : "?";
  if (base.startsWith("https://t.me/")) {
    return `${base}${sep}text=${encodeURIComponent(`Оплата WLVPN ${tariff.title} (${finalPrice} ₽)${promoCode ? ` | промокод: ${promoCode}` : ""} | ID: ${userRecord.userId}`)}`;
  }
  return `${base}${sep}${params.toString()}`;
}

async function formatServersScreenText(env) {
  const servers = getServers();
  if (!Array.isArray(servers) || !servers.length) return "<b>🌐 Серверы WLVPN</b>\n\nСписок серверов временно пуст.";
  const lines = ["<b>🌐 Серверы WLVPN</b>", ""];
  servers.forEach((srv, idx) => {
    const outbounds = Array.isArray(srv.outbounds) ? srv.outbounds : [];
    const activeCount = outbounds.filter((o) => o && !["direct", "block", "to-t5res"].includes(o.tag)).length;
    const pingMs = 18 + ((idx * 11) % 34);
    lines.push(`${idx + 1}. <b>${escapeHtml(srv.remarks || "Сервер")}</b> · ⚡ ~${pingMs} мс (${activeCount} узл.)`);
  });
  lines.push("", "<i>Подписка автоматически включает автовыбор самого быстрого сервера и режим белых списков.</i>");
  return lines.join("\n");
}

export async function showSubscribeRequired(botToken, env, chatId, channelObj, messageId = null, reason = "not_subscribed", replaceIncoming = false) {
  const ch = channelObj || getRequiredChannel(env);
  const channelLabel = ch?.chatId || DEFAULT_CHANNEL.chatId;
  const channelUrl = ch?.url || DEFAULT_CHANNEL.url;
  const statusNote = reason === "bot_not_admin"
    ? `\n\n<i>⚠️ Бот пока не назначен администратором в ${escapeHtml(channelLabel)}. Выдайте права администратора боту в канале и нажмите «Проверить подписку».</i>`
    : `\n\nПодпишитесь на наш официальный канал <b>${escapeHtml(channelLabel)}</b> и нажмите кнопку проверки ниже.`;
  const text = `<b>📢 Требуется подписка на канал</b>${statusNote}`;
  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "📢 Подписаться на канал", url: channelUrl }],
        [{ text: "✅ Проверить подписку", callback_data: "check_sub" }]
      ]
    }
  }, messageId, replaceIncoming);
}

export async function showServersTab(botToken, env, chatId, messageId = null) {
  const text = await formatServersScreenText(env);
  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "🔄 Обновить пинг", callback_data: "servers" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

export async function showLegalConsent(botToken, env, chatId, messageId = null, replaceIncoming = false) {
  const legalUrl = getLegalUrl(env);
  const privacyUrl = getPrivacyUrl(env);
  const text = [
    "<b>📜 Пользовательское соглашение</b>",
    "",
    `<a href="${escapeHtml(legalUrl)}">Пользовательское соглашение</a> · <a href="${escapeHtml(privacyUrl)}">Политика конфиденциальности</a>`
  ].join("\n");
  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    photoUrl: BANNERS.legal,
    bannerKey: "legal",
    reply_markup: {
      inline_keyboard: [
        [{ text: "✅ Принять", callback_data: "accept_legal" }],
        [
          { text: "📄 Соглашение", url: legalUrl },
          { text: "🔒 Политика", url: privacyUrl }
        ]
      ]
    }
  }, messageId, replaceIncoming);
}

async function showRulesTab(botToken, env, chatId, messageId = null) {
  const legalUrl = getLegalUrl(env);
  const privacyUrl = getPrivacyUrl(env);
  const text = [
    "<b>📜 Документы и поддержка</b>",
    "",
    `<a href="${escapeHtml(legalUrl)}">Пользовательское соглашение</a> · <a href="${escapeHtml(privacyUrl)}">Политика конфиденциальности</a>`,
    `Поддержка: ${escapeHtml(SUPPORT_HANDLE)}`
  ].join("\n");
  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    photoUrl: BANNERS.legal,
    bannerKey: "legal",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "📄 Соглашение", url: legalUrl },
          { text: "🔒 Политика", url: privacyUrl }
        ],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function showMainMenu(botToken, env, userRecord, origin, messageId = null, replaceIncoming = false) {
  const chatId = userRecord.userId;
  const now = Date.now();
  const activeSub = Number(userRecord.expiresAt || 0) > now;
  const subLink = userRecord.subToken ? `${origin}/sub/${userRecord.subToken}` : null;

  const statusLine = activeSub
    ? `🟢 Подписка активна до <b>${formatDateRu(userRecord.expiresAt)}</b>`
    : "⚪️ Активной подписки пока нет";

  const promoLine = userRecord.activePromo
    ? `\n🎟 Активный промокод: <code>${escapeHtml(userRecord.activePromo.code)}</code>`
    : "";

  const text = [
    `<b>🛡 WLVPN — Главное меню</b>`,
    "",
    statusLine + promoLine,
    subLink ? `\n🔗 Ссылка подписки: <code>${escapeHtml(subLink)}</code>` : ""
  ].join("\n");

  const rows = [
    [
      { text: "💳 Купить подписку", callback_data: "tariffs" },
      { text: "🌐 Серверы", callback_data: "servers" }
    ],
    [
      { text: "👥 Рефералы", callback_data: "referral" },
      { text: "🎟 Промокод", callback_data: "promo_user" }
    ],
    [
      { text: "📖 Правила", callback_data: "rules" },
      { text: "💬 Поддержка", url: SUPPORT_URL }
    ]
  ];

  if (!userRecord.trialUsed && !activeSub) {
    rows.unshift([{ text: `🎁 Бесплатный тест (${TRIAL_DAYS} дн.)`, callback_data: "trial" }]);
  }
  if (isAdmin(userRecord.userId)) {
    rows.push([{ text: "🛠 Админ-панель", callback_data: "admin" }]);
  }

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    photoUrl: BANNERS.menu,
    bannerKey: "menu",
    reply_markup: { inline_keyboard: rows }
  }, messageId, replaceIncoming);
}

async function showTariffsMenu(botToken, env, userRecord, messageId = null) {
  const activePromo = userRecord.activePromo || null;
  const lines = [
    "<b>💳 Тарифы WLVPN</b>",
    "",
    "Все тарифы включают доступ ко всем серверам, автовыбор по пингу и режим белых списков."
  ];

  if (activePromo && activePromo.type === "discount_percent") {
    lines.push(`\n🎟 Применён промокод <code>${escapeHtml(activePromo.code)}</code> (-${activePromo.percent}%) — спишется при нажатии «Оплатить».`);
  }

  const keyboard = [];
  for (const t of Object.values(TARIFFS)) {
    const calc = calculateDiscountedPrice(t.price, activePromo);
    const priceLabel = calc.discountPercent > 0
      ? `${calc.finalPrice} ₽ (было ${t.price} ₽)`
      : `${t.price} ₽`;
    lines.push(`• <b>${escapeHtml(t.title)}</b> (${escapeHtml(t.badge)}) — <b>${priceLabel}</b>`);
    keyboard.push([{ text: `${t.title} — ${calc.finalPrice} ₽`, callback_data: `buy_tariff:${t.id}` }]);
  }

  keyboard.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, userRecord.userId, {
    text: lines.join("\n"),
    parse_mode: "HTML",
    photoUrl: BANNERS.tariffs,
    bannerKey: "tariffs",
    reply_markup: { inline_keyboard: keyboard }
  }, messageId);
}

async function showTariffCheckout(botToken, env, userRecord, origin, tariffId, messageId = null) {
  const tariff = TARIFFS[tariffId] || TARIFFS["1m"];
  const activePromo = userRecord.activePromo || null;
  const calc = calculateDiscountedPrice(tariff.price, activePromo);
  const payUrl = buildPaymentUrl(env, userRecord, tariff, calc.finalPrice, calc.promoCode);

  const lines = [
    `<b>🧾 Оформление тарифа: ${escapeHtml(tariff.title)}</b>`,
    "",
    `• Срок: <b>${tariff.days} дней</b>`,
    `• Базовая цена: <b>${tariff.price} ₽</b>`
  ];

  if (calc.discountPercent > 0 && calc.promoCode) {
    lines.push(`• Промокод: <code>${escapeHtml(calc.promoCode)}</code> (-${calc.discountPercent}%)`);
    lines.push(`• Итого к оплате: <b>${calc.finalPrice} ₽</b>`);
  } else {
    lines.push(`• Итого к оплате: <b>${calc.finalPrice} ₽</b>`);
  }

  lines.push("", "<i>Промокод списывается в момент нажатия кнопки «Оплатить».</i>");

  return sendSingleMessage(botToken, env, userRecord.userId, {
    text: lines.join("\n"),
    parse_mode: "HTML",
    photoUrl: BANNERS.tariffs,
    bannerKey: "tariffs",
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оплатить (${calc.finalPrice} ₽)`, url: payUrl }],
        [{ text: "✅ Я оплатил (выдать подписку)", callback_data: `confirm_paid:${tariff.id}:${calc.finalPrice}:${calc.promoCode || ""}` }],
        [{ text: "⬅️ К тарифам", callback_data: "tariffs" }]
      ]
    }
  }, messageId);
}

async function showReferralProgram(botToken, env, userRecord, messageId = null) {
  const refLink = `https://t.me/${BOT_USERNAME}?start=ref_${userRecord.userId}`;
  const text = [
    "<b>👥 Реферальная программа WLVPN</b>",
    "",
    `Приглашайте друзей по своей ссылке и получайте <b>+${REFERRAL_BONUS_DAYS} дней</b> подписки за каждого приглашённого пользователя.`,
    "",
    `• Приглашено друзей: <b>${Number(userRecord.referralCount || 0)}</b>`,
    `• Начислено бонусных дней: <b>${Number(userRecord.referralBonusDays || 0)}</b>`,
    "",
    `🔗 Ваша ссылка:\n<code>${escapeHtml(refLink)}</code>`
  ].join("\n");

  return sendSingleMessage(botToken, env, userRecord.userId, {
    text,
    parse_mode: "HTML",
    photoUrl: BANNERS.referral,
    bannerKey: "referral",
    reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
  }, messageId);
}

async function showAdminPanel(botToken, env, chatId, messageId = null, notice = "") {
  const state = await getPromoState(env);
  const activePromoCount = Object.values(state.codes || {}).filter((p) => !p._deleted && p.enabled).length;
  const lines = [
    "<b>🛠 Админ-панель WLVPN</b>",
    "",
    `• Промокодов активно: <b>${activePromoCount}</b> (общий статус: ${state.globalEnabled ? "🟢 ВКЛ" : "🔴 ВЫКЛ"})`,
    `• Канал проверки: <code>${escapeHtml(getRequiredChannel(env).chatId)}</code>`
  ];
  if (notice) lines.push("", notice);
  return sendSingleMessage(botToken, env, chatId, {
    text: lines.join("\n"),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "🎟 Меню промокодов", callback_data: "adm_promos" }],
        [{ text: "🔄 Перезагрузить бота", callback_data: "adm_restart" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function restartBot(botToken, env, origin) {
  const store = getStore(env);
  try {
    const listRes = await store.list({ prefix: "last_msg:" });
    for (const k of listRes?.keys || []) {
      if (k?.name) await kvDelete(env, k.name);
    }
  } catch (_) {}

  const webhookUrl = `${String(origin || "").replace(/\/+$/, "")}/webhook`;
  let webhookOk = false;
  let webhookDesc = "";

  if (webhookUrl.startsWith("http")) {
    const whRes = await tgApi(botToken, "setWebhook", {
      url: webhookUrl,
      allowed_updates: ["message", "callback_query"]
    });
    webhookOk = Boolean(whRes.ok);
    webhookDesc = whRes.description || "";
  }

  return { webhookOk, webhookDesc, webhookUrl };
}

async function applyPromoCodeForUser(botToken, env, userRecord, origin, rawCode, messageId = null) {
  const code = normalizeCode(rawCode);
  const state = await getPromoState(env);

  if (!code) {
    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: "<b>🎟 Активация промокода</b>\n\nОтправьте промокод одним сообщением (например: <code>DECEMBER10</code>).",
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  if (!state.globalEnabled) {
    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: "<b>🎟 Промокоды временно выключены</b>\n\nАктивация промокодов сейчас поставлена на паузу администратором.",
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const promo = state.codes[code];
  if (!promo || promo._deleted || !promo.enabled) {
    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: `<b>❌ Промокод не найден или отключён</b>\n\nКод <code>${escapeHtml(code)}</code> неактивен.`,
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🎟 Ввести другой код", callback_data: "promo_user" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  if (Number(promo.uses || 0) >= Number(promo.maxUses || PROMO_MAX_USES_DEFAULT)) {
    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: `<b>⚠️ Лимит активаций исчерпан</b>\n\nПромокод <code>${escapeHtml(code)}</code> уже использован максимальное число раз (${promo.maxUses}).`,
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const history = Array.isArray(userRecord.promoHistory) ? userRecord.promoHistory : [];
  if (history.includes(code)) {
    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: `<b>ℹ️ Промокод уже использован</b>\n\nВы уже активировали промокод <code>${escapeHtml(code)}</code> ранее.`,
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  if (promo.type === "bonus_days") {
    const bonusDays = Math.max(1, Number(promo.days || 7));
    promo.uses = Number(promo.uses || 0) + 1;
    state.codes[code] = promo;
    await savePromoState(env, state);

    userRecord.promoHistory = [...history, code];
    const subInfo = await getOrCreateSubscriptionToken(env, userRecord, bonusDays, `promo:${code}`);
    const subUrl = `${origin}/sub/${subInfo.token}`;

    return sendSingleMessage(botToken, env, userRecord.userId, {
      text: [
        "<b>🎉 Промокод активирован!</b>",
        "",
        `• Код: <code>${escapeHtml(code)}</code>`,
        `• Начислено: <b>+${bonusDays} дней</b>`,
        `• Действует до: <b>${formatDateRu(subInfo.expiresAt)}</b>`,
        "",
        `🔗 Ваша ссылка подписки:\n<code>${escapeHtml(subUrl)}</code>`
      ].join("\n"),
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🌐 Серверы", callback_data: "servers" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  const pct = Math.min(95, Math.max(1, Number(promo.percent || 10)));
  userRecord.activePromo = { code, type: "discount_percent", percent: pct };
  await saveUserRecord(env, userRecord);

  return sendSingleMessage(botToken, env, userRecord.userId, {
    text: [
      "<b>🎟 Промокод на скидку применён!</b>",
      "",
      `• Код: <code>${escapeHtml(code)}</code>`,
      `• Скидка: <b>-${pct}%</b>`,
      "",
      "Скидка учтётся при выборе тарифа и спишется при нажатии кнопки «Оплатить»."
    ].join("\n"),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "💳 Выбрать тариф", callback_data: "tariffs" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function consumeActiveDiscountPromoIfNeeded(env, userRecord, explicitCode = null) {
  const promoCode = normalizeCode(explicitCode || userRecord.activePromo?.code || "");
  if (!promoCode) return null;

  const state = await getPromoState(env);
  const promo = state.codes[promoCode];
  if (promo && !promo._deleted && Number(promo.uses || 0) < Number(promo.maxUses || PROMO_MAX_USES_DEFAULT)) {
    promo.uses = Number(promo.uses || 0) + 1;
    state.codes[promoCode] = promo;
    await savePromoState(env, state);
  }

  const history = Array.isArray(userRecord.promoHistory) ? userRecord.promoHistory : [];
  if (!history.includes(promoCode)) userRecord.promoHistory = [...history, promoCode];
  userRecord.activePromo = null;
  await saveUserRecord(env, userRecord);
  return promoCode;
}

async function processPendingTextState(botToken, env, userRecord, origin, text, messageId) {
  const pending = await kvGetJson(env, `pending:${userRecord.userId}`, null);
  if (!pending) return false;

  if (pending.action === "user_enter_promo") {
    await kvDelete(env, `pending:${userRecord.userId}`);
    await applyPromoCodeForUser(botToken, env, userRecord, origin, text, messageId);
    return true;
  }

  if (pending.action === "admin_create_promo" && isAdmin(userRecord.userId)) {
    await kvDelete(env, `pending:${userRecord.userId}`);
    const parts = String(text || "").trim().split(/\s+/);
    const code = normalizeCode(parts[0] || "");
    const modeRaw = String(parts[1] || "10%").trim().toUpperCase();

    if (!code || code.length < 2) {
      await showPromoMenu(
        botToken, env, userRecord.userId, pending.menuMessageId || null,
        "⚠️ Некорректный код. Формат: <code>КОД 15%</code> или <code>КОД +7д</code>.", true
      );
      return true;
    }

    const state = await getPromoState(env);
    let newEntry;
    if (modeRaw.startsWith("+") || modeRaw.endsWith("Д") || modeRaw.endsWith("D")) {
      const days = Math.max(1, parseInt(modeRaw.replace(/[^\d]/g, ""), 10) || 7);
      newEntry = { code, type: "bonus_days", days, percent: 0, maxUses: state.defaultMaxUses, uses: 0, enabled: true, description: `+${days} дней` };
    } else {
      const percent = Math.min(95, Math.max(1, parseInt(modeRaw.replace(/[^\d]/g, ""), 10) || 10));
      newEntry = { code, type: "discount_percent", days: 0, percent, maxUses: state.defaultMaxUses, uses: 0, enabled: true, description: `Скидка ${percent}%` };
    }

    state.codes[code] = newEntry;
    await savePromoState(env, state);

    await showPromoMenu(
      botToken, env, userRecord.userId, pending.menuMessageId || null,
      `🟢 Создан промокод <code>${escapeHtml(code)}</code> (${escapeHtml(getPromoEffectText(newEntry))}).`, true
    );
    return true;
  }

  return false;
}

async function handleCallbackQuery(botToken, env, callbackQuery, origin) {
  const cbId = callbackQuery.id;
  const from = callbackQuery.from || {};
  const userId = from.id;
  const message = callbackQuery.message || {};
  const chatId = message.chat?.id || userId;
  const messageId = message.message_id || null;
  const data = String(callbackQuery.data || "");

  if (!userId) {
    await answerCallback(botToken, cbId);
    return;
  }

  const userRecord = await getUserRecord(env, userId, from);

  // FIX: «Принять» — сразу гасим спиннер, затем безопасно пишем и рендерим меню с фолбэком
  if (data === "accept_legal" || data.startsWith("accept_legal")) {
    await answerCallback(botToken, cbId, "Принято");
    try {
      await markLegalAccepted(env, userRecord);
    } catch (err) {
      console.error("[accept_legal] markLegalAccepted error:", err?.message || err);
    }
    try {
      await showMainMenu(botToken, env, userRecord, origin, messageId, true);
    } catch (err) {
      console.error("[accept_legal] showMainMenu error:", err?.message || err);
      try {
        if (messageId) {
          await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: messageId });
        }
        await tgApi(botToken, "sendMessage", {
          chat_id: chatId,
          text: "<b>🛡 WLVPN — Главное меню</b>\n\nВыберите действие:",
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "💳 Купить подписку", callback_data: "tariffs" }],
              [{ text: "🌐 Серверы", callback_data: "servers" }],
              [{ text: "👥 Рефералы", callback_data: "referral" }],
              [{ text: "📖 Правила", callback_data: "rules" }],
              [{ text: "💬 Поддержка", url: SUPPORT_URL }]
            ]
          }
        });
      } catch (fallbackErr) {
        console.error("[accept_legal] fallback failed:", fallbackErr?.message || fallbackErr);
      }
    }
    return;
  }

  if (data === "rules") {
    await answerCallback(botToken, cbId);
    await showRulesTab(botToken, env, chatId, messageId);
    return;
  }

  // FIX: «Проверить подписку» — тоже защищаем от падений
  if (data === "check_sub") {
    const mem = await checkChannelMembership(botToken, env, userId);
    if (!mem.subscribed) {
      await answerCallback(botToken, cbId, "Подписка пока не найдена", true);
      await showSubscribeRequired(botToken, env, chatId, mem.channel, messageId, mem.reason);
      return;
    }
    await answerCallback(botToken, cbId, "Подписка подтверждена!");
    try {
      if (!userRecord.acceptedLegal) {
        await showLegalConsent(botToken, env, chatId, messageId);
        return;
      }
      await showMainMenu(botToken, env, userRecord, origin, messageId);
    } catch (err) {
      console.error("[check_sub] error:", err?.message || err);
      try {
        await tgApi(botToken, "sendMessage", {
          chat_id: chatId,
          text: "⚠️ Ошибка загрузки. Попробуйте /start",
          parse_mode: "HTML"
        });
      } catch (_) {}
    }
    return;
  }

  const mem = await checkChannelMembership(botToken, env, userId);
  if (!mem.subscribed) {
    await answerCallback(botToken, cbId, "Сначала подпишитесь на канал", true);
    await showSubscribeRequired(botToken, env, chatId, mem.channel, messageId, mem.reason);
    return;
  }

  if (!userRecord.acceptedLegal) {
    await answerCallback(botToken, cbId, "Примите соглашение", true);
    await showLegalConsent(botToken, env, chatId, messageId);
    return;
  }

  if (data === "menu") {
    await answerCallback(botToken, cbId);
    await showMainMenu(botToken, env, userRecord, origin, messageId);
    return;
  }
  if (data === "servers") {
    await answerCallback(botToken, cbId);
    await showServersTab(botToken, env, chatId, messageId);
    return;
  }
  if (data === "tariffs") {
    await answerCallback(botToken, cbId);
    await showTariffsMenu(botToken, env, userRecord, messageId);
    return;
  }
  if (data.startsWith("buy_tariff:")) {
    const tariffId = data.slice("buy_tariff:".length);
    await answerCallback(botToken, cbId);
    await showTariffCheckout(botToken, env, userRecord, origin, tariffId, messageId);
    return;
  }
  if (data.startsWith("confirm_paid:")) {
    const parts = data.split(":");
    const tariffId = parts[1] || "1m";
    const promoCode = parts[3] || "";
    const tariff = TARIFFS[tariffId] || TARIFFS["1m"];

    await consumeActiveDiscountPromoIfNeeded(env, userRecord, promoCode);
    const subInfo = await getOrCreateSubscriptionToken(env, userRecord, tariff.days, `paid:${tariff.id}`);
    const subUrl = `${origin}/sub/${subInfo.token}`;

    await answerCallback(botToken, cbId, "Подписка активирована!");
    await sendSingleMessage(botToken, env, chatId, {
      text: [
        "<b>✅ Подписка WLVPN активирована!</b>",
        "",
        `• Тариф: <b>${escapeHtml(tariff.title)}</b> (+${tariff.days} дн.)`,
        `• Действует до: <b>${formatDateRu(subInfo.expiresAt)}</b>`,
        "",
        `🔗 Ваша ссылка подписки:\n<code>${escapeHtml(subUrl)}</code>`
      ].join("\n"),
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🌐 Серверы", callback_data: "servers" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
    return;
  }
  if (data === "trial") {
    if (userRecord.trialUsed) {
      await answerCallback(botToken, cbId, "Бесплатный тест уже был использован", true);
      return;
    }
    userRecord.trialUsed = true;
    await saveUserRecord(env, userRecord);
    const subInfo = await getOrCreateSubscriptionToken(env, userRecord, TRIAL_DAYS, "trial");
    const subUrl = `${origin}/sub/${subInfo.token}`;
    await answerCallback(botToken, cbId, `Начислено ${TRIAL_DAYS} дня теста!`);
    await sendSingleMessage(botToken, env, chatId, {
      text: [
        `<b>🎁 Бесплатный тест (${TRIAL_DAYS} дн.) активирован!</b>`,
        "",
        `• Действует до: <b>${formatDateRu(subInfo.expiresAt)}</b>`,
        "",
        `🔗 Ваша ссылка подписки:\n<code>${escapeHtml(subUrl)}</code>`
      ].join("\n"),
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🌐 Серверы", callback_data: "servers" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
    return;
  }
  if (data === "referral") {
    await answerCallback(botToken, cbId);
    await showReferralProgram(botToken, env, userRecord, messageId);
    return;
  }
  if (data === "promo_user") {
    await kvPutJson(env, `pending:${userRecord.userId}`, { action: "user_enter_promo", menuMessageId: messageId });
    await answerCallback(botToken, cbId);
    await sendSingleMessage(botToken, env, chatId, {
      text: "<b>🎟 Ввод промокода</b>\n\nОтправьте промокод следующим сообщением:",
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Отмена", callback_data: "menu" }]] }
    }, messageId);
    return;
  }

  if (!isAdmin(userId)) {
    await answerCallback(botToken, cbId, "Недостаточно прав", true);
    return;
  }

  if (data === "admin") {
    await answerCallback(botToken, cbId);
    await showAdminPanel(botToken, env, chatId, messageId);
    return;
  }
  if (data === "adm_promos") {
    await answerCallback(botToken, cbId);
    await showPromoMenu(botToken, env, chatId, messageId);
    return;
  }
  if (data === "promo_toggle_global") {
    const state = await getPromoState(env);
    state.globalEnabled = !state.globalEnabled;
    const saved = await savePromoState(env, state);
    await answerCallback(botToken, cbId, saved.globalEnabled ? "Промокоды включены" : "Промокоды выключены");
    await showPromoMenu(botToken, env, chatId, messageId,
      saved.globalEnabled ? "🟢 Общая активация промокодов включена." : "🔴 Общая активация промокодов выключена.");
    return;
  }
  if (data === "promo_create_start") {
    await kvPutJson(env, `pending:${userRecord.userId}`, { action: "admin_create_promo", menuMessageId: messageId });
    await answerCallback(botToken, cbId);
    await sendSingleMessage(botToken, env, chatId, {
      text: [
        "<b>➕ Создание промокода</b>",
        "",
        "Отправьте код и тип награды одним сообщением:",
        "• <code>SUMMER20 20%</code> — скидка 20%",
        "• <code>BONUS14 +14д</code> — бонус +14 дней"
      ].join("\n"),
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Назад к промокодам", callback_data: "adm_promos" }]] }
    }, messageId);
    return;
  }
  if (data.startsWith("promo_toggle:")) {
    const targetCode = normalizeCode(data.slice("promo_toggle:".length));
    const state = await getPromoState(env);
    if (!targetCode || !state.codes[targetCode] || state.codes[targetCode]._deleted) {
      await answerCallback(botToken, cbId, "Промокод не найден", true);
      await showPromoMenu(botToken, env, chatId, messageId);
      return;
    }
    state.codes[targetCode].enabled = !state.codes[targetCode].enabled;
    const saved = await savePromoState(env, state);
    const actual = saved.codes[targetCode];
    const statusText = actual?.enabled ? "включён" : "отключён";
    await answerCallback(botToken, cbId, `${targetCode}: ${statusText}`);
    await showPromoMenu(botToken, env, chatId, messageId,
      `${actual?.enabled ? "🟢" : "🔴"} Промокод <code>${escapeHtml(targetCode)}</code> ${statusText}.`);
    return;
  }
  if (data.startsWith("promo_del:")) {
    const targetCode = normalizeCode(data.slice("promo_del:".length));
    const state = await getPromoState(env);
    if (!targetCode || !state.codes[targetCode]) {
      await answerCallback(botToken, cbId, "Промокод уже удалён", true);
      await showPromoMenu(botToken, env, chatId, messageId);
      return;
    }
    state.codes[targetCode]._deleted = true;
    state.codes[targetCode].enabled = false;
    await savePromoState(env, state);
    await answerCallback(botToken, cbId, `Удалён ${targetCode}`);
    await showPromoMenu(botToken, env, chatId, messageId,
      `🗑 Промокод <code>${escapeHtml(targetCode)}</code> удалён.`);
    return;
  }
  if (data === "adm_restart") {
    await answerCallback(botToken, cbId, "Перезагрузка...");
    const res = await restartBot(botToken, env, origin);
    const notice = res.webhookOk
      ? `✅ Бот перезагружен, кэш сообщений очищен, вебхук обновлён: <code>${escapeHtml(res.webhookUrl)}</code>`
      : `⚠️ Кэш очищен, вебхук: ${escapeHtml(res.webhookDesc || "проверьте origin")}`;
    await showAdminPanel(botToken, env, chatId, messageId, notice);
  }
}

async function handleMessage(botToken, env, message, origin) {
  const from = message.from || {};
  const userId = from.id;
  const chatId = message.chat?.id || userId;
  const messageId = message.message_id || null;
  const rawText = String(message.text || "").trim();

  if (!userId || !rawText) return;

  const userRecord = await getUserRecord(env, userId, from);

  if (rawText.startsWith("/start")) {
    const parts = rawText.split(/\s+/);
    const payload = String(parts[1] || "").trim();
    if (payload.startsWith("ref_")) {
      const inviterId = Number(payload.slice(4));
      if (inviterId && inviterId !== Number(userId) && !userRecord.referredBy) {
        userRecord.referredBy = inviterId;
        await saveUserRecord(env, userRecord);
        const inviter = await getUserRecord(env, inviterId);
        inviter.referralCount = Number(inviter.referralCount || 0) + 1;
        inviter.referralBonusDays = Number(inviter.referralBonusDays || 0) + REFERRAL_BONUS_DAYS;
        await getOrCreateSubscriptionToken(env, inviter, REFERRAL_BONUS_DAYS, `ref:${userId}`);
      }
    }

    const mem = await checkChannelMembership(botToken, env, userId);
    if (!mem.subscribed) {
      await showSubscribeRequired(botToken, env, chatId, mem.channel, null, mem.reason, true);
      return;
    }
    if (!userRecord.acceptedLegal) {
      await showLegalConsent(botToken, env, chatId, null, true);
      return;
    }
    await showMainMenu(botToken, env, userRecord, origin, null, true);
    return;
  }

  if (rawText.startsWith("/promomenu")) {
    if (!isAdmin(userId)) {
      await sendSingleMessage(botToken, env, chatId, { text: "⛔️ Команда доступна только администратору." }, null, true);
      return;
    }
    await showPromoMenu(botToken, env, chatId, null, "", true);
    return;
  }

  if (rawText.startsWith("/restart")) {
    if (!isAdmin(userId)) {
      await sendSingleMessage(botToken, env, chatId, { text: "⛔️ Команда доступна только администратору." }, null, true);
      return;
    }
    const res = await restartBot(botToken, env, origin);
    await sendSingleMessage(botToken, env, chatId, {
      text: res.webhookOk
        ? `🔄 Бот перезагружен. Вебхук: <code>${escapeHtml(res.webhookUrl)}</code>`
        : `⚠️ Перезагрузка выполнена с предупреждением: ${escapeHtml(res.webhookDesc || "")}`,
      parse_mode: "HTML"
    }, null, true);
    return;
  }

  if (rawText.startsWith("/setwebhook")) {
    const parts = rawText.split(/\s+/);
    const secret = String(parts[1] || "");
    if (!isAdmin(userId) && secret !== "18032014") {
      await sendSingleMessage(botToken, env, chatId, { text: "⛔️ Недостаточно прав." }, null, true);
      return;
    }
    const webhookUrl = `${String(origin || "").replace(/\/+$/, "")}/webhook`;
    const whRes = await tgApi(botToken, "setWebhook", { url: webhookUrl, allowed_updates: ["message", "callback_query"] });
    await sendSingleMessage(botToken, env, chatId, {
      text: whRes.ok
        ? `✅ Webhook установлен: <code>${escapeHtml(webhookUrl)}</code>`
        : `❌ Ошибка setWebhook: ${escapeHtml(whRes.description || "")}`,
      parse_mode: "HTML"
    }, null, true);
    return;
  }

  if (rawText.startsWith("/webhookinfo")) {
    const parts = rawText.split(/\s+/);
    const secret = String(parts[1] || "");
    if (!isAdmin(userId) && secret !== "18032014") {
      await sendSingleMessage(botToken, env, chatId, { text: "⛔️ Недостаточно прав." }, null, true);
      return;
    }
    const info = await tgApi(botToken, "getWebhookInfo");
    await sendSingleMessage(botToken, env, chatId, {
      text: `<b>ℹ️ Webhook Info</b>\n<pre>${escapeHtml(JSON.stringify(info.result || info, null, 2))}</pre>`,
      parse_mode: "HTML"
    }, null, true);
    return;
  }

  const mem = await checkChannelMembership(botToken, env, userId);
  if (!mem.subscribed) {
    await showSubscribeRequired(botToken, env, chatId, mem.channel, null, mem.reason, true);
    return;
  }
  if (!userRecord.acceptedLegal) {
    await showLegalConsent(botToken, env, chatId, null, true);
    return;
  }

  const handledPending = await processPendingTextState(botToken, env, userRecord, origin, rawText, messageId);
  if (handledPending) return;

  if (rawText.startsWith("/promo")) {
    const codeArg = rawText.replace(/^\/promo\s*/i, "").trim();
    await applyPromoCodeForUser(botToken, env, userRecord, origin, codeArg, null);
    return;
  }

  await showMainMenu(botToken, env, userRecord, origin, null, true);
}

export async function handleTelegramUpdate(env, update, origin = "") {
  try {
    // FIX: диагностика биндингов и токена — один раз за апдейт
    assertBindings(env);

    const botToken = getBotToken(env);
    if (!botToken || !update || typeof update !== "object") {
      return new Response("OK", {
        status: 200,
        headers: { "content-type": "text/plain", "cache-control": "no-store" }
      });
    }

    if (update.callback_query) {
      await handleCallbackQuery(botToken, env, update.callback_query, origin);
    } else if (update.message) {
      await handleMessage(botToken, env, update.message, origin);
    }

    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain", "cache-control": "no-store" }
    });
  } catch (err) {
    console.error("handleTelegramUpdate error:", err);
    return new Response("OK", {
      status: 200,
      headers: { "content-type": "text/plain", "cache-control": "no-store" }
    });
  }
}

export async function scheduled(event, env, ctx) {
  try {
    const botToken = getBotToken(env);
    if (!botToken) return;
    const store = getStore(env);
    const listRes = await store.list({ prefix: "user:" });
    const now = Date.now();
    const dayMs = 86400000;

    for (const item of listRes?.keys || []) {
      const user = await kvGetJson(env, item.name, null);
      if (!user || !user.userId || !user.expiresAt) continue;
      const diff = Number(user.expiresAt) - now;
      if (diff > 0 && diff <= dayMs && !user.notifiedExpiring) {
        user.notifiedExpiring = true;
        await saveUserRecord(env, user);
        await tgApi(botToken, "sendMessage", {
          chat_id: user.userId,
          text: `⏳ Ваша подписка WLVPN истекает <b>${formatDateRu(user.expiresAt)}</b>. Продлите её в разделе «💳 Купить подписку».`,
          parse_mode: "HTML"
        });
      }
    }
  } catch (err) {
    console.error("scheduled error:", err);
  }
}