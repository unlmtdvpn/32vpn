import { handleBuildCloudflareRequest } from "./build.js";
import { SERVERS, getExpiredServerArray } from "./servers.js";
import { handleSiteRequest } from "./site.js";
import { handleBotRequest } from "./bot.js";

const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION = "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const REQUIRED_CHANNEL = "@wlvpn_official";
const TRIAL_DAYS = 3;
const REFERRAL_BONUS_DAYS = 14;
const FALLBACK_SERVERS = [];
const fallbackBotStore = new Map();

const FALLBACK_TARIFFS = {
  "1m": { id: "1m", label: "1 месяц — 120 ₽", months: 1, days: 30, price: 120 },
  "3m": { id: "3m", label: "3 месяца — 324 ₽ (-10%)", months: 3, days: 90, price: 324 },
  "6m": { id: "6m", label: "6 месяцев — 576 ₽ (-20%)", months: 6, days: 180, price: 576 },
  "9m": { id: "9m", label: "9 месяцев — 702 ₽ (-35%)", months: 9, days: 270, price: 702 },
  "12m": { id: "12m", label: "12 месяцев — 740 ₽ (-49%)", months: 12, days: 365, price: 740 },
};

const FALLBACK_PROMOS = {
  WINTER2027: { discountPercent: 20, bonusDays: 0, label: "Скидка 20% по промокоду WINTER2027" },
  WLVPN: { discountPercent: 10, bonusDays: 3, label: "Скидка 10% + 3 дня по промокоду WLVPN" },
};

const BOT_MODULE_PATHS = ["./bot.js", "./Bot.js"];

function pickWorkerHandler(mod) {
  if (!mod || typeof mod !== "object") return null;
  if (mod.default && typeof mod.default.fetch === "function") {
    return mod.default;
  }
  if (typeof mod.fetch === "function") {
    return { fetch: mod.fetch };
  }
  return null;
}

async function loadOptionalModule(specifier) {
  try {
    return await import(specifier);
  } catch (e) {
    return null;
  }
}

async function loadOptionalModuleWithError(specifier) {
  try {
    const mod = await import(specifier);
    return { mod, error: null };
  } catch (e) {
    return { mod: null, error: e && e.message ? e.message : String(e) };
  }
}

async function resolveBotHandler() {
  for (const path of BOT_MODULE_PATHS) {
    const { mod } = await loadOptionalModuleWithError(path);
    const handler = pickWorkerHandler(mod);
    if (handler) {
      return { handler, path };
    }
  }
  return { handler: null, path: null };
}

async function getKv(env) {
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

async function kvReadJson(kv, key) {
  try {
    if (kv && typeof kv.get === "function") {
      const fromKv = await kv.get(key, { type: "json" });
      if (fromKv !== null && fromKv !== undefined) return fromKv;
    }
  } catch (e) {}
  const mem = fallbackBotStore.get(key);
  if (!mem) return null;
  try {
    return typeof mem === "string" ? JSON.parse(mem) : mem;
  } catch (e) {
    return null;
  }
}

async function kvWriteJson(kv, key, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  fallbackBotStore.set(key, serialized);
  try {
    if (kv && typeof kv.put === "function") {
      await kv.put(key, serialized);
    }
  } catch (e) {}
}

function generateSubToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function formatMoscowDate(unixSec) {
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

async function callTelegramApi(botToken, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => null);
}

async function sendTelegramMessage(botToken, chatId, messageId, text, replyMarkup) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;

  if (messageId) {
    const edited = await callTelegramApi(botToken, "editMessageText", {
      ...payload,
      message_id: messageId,
    });
    if (edited && edited.ok) return edited;
  }
  return callTelegramApi(botToken, "sendMessage", payload);
}

async function checkRequiredSubscription(botToken, userId) {
  const res = await callTelegramApi(botToken, "getChatMember", {
    chat_id: REQUIRED_CHANNEL,
    user_id: userId,
  });
  if (!res || !res.ok || !res.result) return true;
  return ["creator", "administrator", "member", "restricted"].includes(res.result.status);
}

async function ensureUserAndSubscription(kv, tgUser, refParam) {
  const userId = tgUser.id;
  const profileKey = `user_profile:${userId}`;
  let profile = await kvReadJson(kv, profileKey);
  const nowSec = Math.floor(Date.now() / 1000);

  if (!profile) {
    const token = generateSubToken();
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
      const inviterProfile = await kvReadJson(kv, `user_profile:${inviterId}`);
      if (inviterProfile && inviterProfile.token) {
        profile.invitedBy = inviterId;
        inviterProfile.referralsCount = Number(inviterProfile.referralsCount || 0) + 1;
        await kvWriteJson(kv, `user_profile:${inviterId}`, inviterProfile);

        const inviterSub = await kvReadJson(kv, `sub:${inviterProfile.token}`);
        if (inviterSub) {
          const baseExp = Math.max(nowSec, Number(inviterSub.expiresAt || 0));
          inviterSub.expiresAt = baseExp + REFERRAL_BONUS_DAYS * 86400;
          await kvWriteJson(kv, `sub:${inviterProfile.token}`, inviterSub);
        }
      }
    }

    await kvWriteJson(kv, `sub:${token}`, subData);
    await kvWriteJson(kv, `user_sub:${userId}`, token);
    await kvWriteJson(kv, profileKey, profile);
  }

  let subData = await kvReadJson(kv, `sub:${profile.token}`);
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
    await kvWriteJson(kv, `sub:${profile.token}`, subData);
  }

  return { profile, subData };
}

function fallbackMainKeyboard(baseUrl) {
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

function fallbackBackKeyboard() {
  return {
    inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu:main" }]],
  };
}

function fallbackGateKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📢 Подписаться на канал", url: "https://t.me/wlvpn_official" }],
      [{ text: "✅ Проверить подписку", callback_data: "check_sub" }],
    ],
  };
}

function fallbackMainText(profile, subData, baseUrl) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = Number(subData.expiresAt || 0);
  const active = expSec > nowSec;
  const maxDevices = normalizeDeviceLimit(subData.maxDevices);
  const devicesCount = Array.isArray(subData.devices) ? subData.devices.length : 0;

  return (
    `<b>${BRAND_TITLE}</b>\n` +
    `${SERVICE_DESCRIPTION}\n\n` +
    `Статус: <b>${active ? "🟢 Активна" : "🔴 Истекла"}</b>\n` +
    `Действует до: <b>${formatMoscowDate(expSec)} (МСК)</b>\n` +
    `Устройства: <b>${devicesCount} / ${maxDevices}</b>\n` +
    (profile.activePromo
      ? `Активный промокод: <code>${profile.activePromo}</code> (-${FALLBACK_PROMOS[profile.activePromo]?.discountPercent || 0}%)\n`
      : "") +
    `\nВаша ссылка подписки:\n<code>${baseUrl}/sub/${profile.token}</code>`
  );
}

function fallbackTariffsKeyboard(activePromo) {
  const promoObj = activePromo ? FALLBACK_PROMOS[activePromo] : null;
  const discount = promoObj ? promoObj.discountPercent : 0;

  const rows = Object.values(FALLBACK_TARIFFS).map((t) => {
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

async function handleFallbackBotRequest(request, env) {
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

  const kv = await getKv(env);

  if (update.callback_query) {
    const cq = update.callback_query;
    const from = cq.from;
    const chatId = cq.message?.chat?.id || from.id;
    const messageId = cq.message?.message_id;
    const data = cq.data || "";

    await callTelegramApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });

    const subscribed = await checkRequiredSubscription(botToken, from.id);
    if (!subscribed) {
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>${BRAND_TITLE}</b>\n\nДля использования сервиса подпишитесь на ${REQUIRED_CHANNEL} и нажмите «Проверить подписку».`,
        fallbackGateKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    const { profile, subData } = await ensureUserAndSubscription(kv, from, null);

    if (data === "check_sub" || data === "menu:main") {
      profile.awaitingPromo = false;
      await kvWriteJson(kv, `user_profile:${from.id}`, profile);
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        fallbackMainText(profile, subData, baseUrl),
        fallbackMainKeyboard(baseUrl)
      );
      return new Response("OK", { status: 200 });
    }

    if (data === "menu:sub") {
      const subUrl = `${baseUrl}/sub/${profile.token}`;
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>🔑 Ваша подписка ${BRAND_TITLE}</b>\n\n<code>${subUrl}</code>\n\nЛимит устройств: <b>${normalizeDeviceLimit(subData.maxDevices)}</b>`,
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
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>💳 Тарифы ${BRAND_TITLE}</b>\nДо ${DEFAULT_DEVICE_LIMIT} устройств на 1 подписку, безлимитный трафик.`,
        fallbackTariffsKeyboard(profile.activePromo)
      );
      return new Response("OK", { status: 200 });
    }

    if (data.startsWith("buy:")) {
      const tariff = FALLBACK_TARIFFS[data.slice(4)];
      if (!tariff) return new Response("OK", { status: 200 });
      const promoObj = profile.activePromo ? FALLBACK_PROMOS[profile.activePromo] : null;
      const discount = promoObj ? promoObj.discountPercent : 0;
      const finalPrice = discount > 0 ? Math.max(1, Math.round(tariff.price * (1 - discount / 100))) : tariff.price;

      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>🧾 Тариф: ${tariff.months} мес.</b>\nСрок: <b>${tariff.days} дней</b>\nК оплате: <b>${finalPrice} ₽</b>\n\nДля оплаты напишите в ${REQUIRED_CHANNEL}.`,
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
      await kvWriteJson(kv, `user_profile:${from.id}`, profile);
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>🎟 Активация промокода</b>\n\nОтправьте промокод в чат (например: <code>WINTER2027</code>).`,
        fallbackBackKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    if (data === "menu:devices") {
      const devices = Array.isArray(subData.devices) ? subData.devices : [];
      const maxDevices = normalizeDeviceLimit(subData.maxDevices);
      const list = devices.length
        ? devices.map((d, i) => `${i + 1}. <code>${String(d).slice(0, 48)}</code>`).join("\n")
        : "Пока нет привязанных устройств.";

      await sendTelegramMessage(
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
      await kvWriteJson(kv, `sub:${profile.token}`, subData);
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>✅ Список устройств очищен</b>`,
        fallbackBackKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    if (data === "menu:guide") {
      const subUrl = `${baseUrl}/sub/${profile.token}`;
      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>📖 Подключение ${BRAND_TITLE}</b>\n\nПриложения: <b>Happ</b>, <b>v2RayTun</b>, <b>Incy</b>, <b>Hiddify</b>.\nСсылка подписки:\n<code>${subUrl}</code>`,
        fallbackBackKeyboard()
      );
      return new Response("OK", { status: 200 });
    }

    if (data === "menu:ref") {
      const botUsername = env?.BOT_USERNAME || "";
      const refLink = botUsername
        ? `https://t.me/${botUsername.replace(/^@/, "")}?start=${from.id}`
        : `${baseUrl}/?ref=${from.id}`;

      await sendTelegramMessage(
        botToken,
        chatId,
        messageId,
        `<b>👥 Реферальная программа</b>\nБонус: <b>+${REFERRAL_BONUS_DAYS} дней</b> за друга.\nПриглашено: <b>${profile.referralsCount || 0}</b>\n\n<code>${refLink}</code>`,
        fallbackBackKeyboard()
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

  const subscribed = await checkRequiredSubscription(botToken, from.id);
  if (!subscribed) {
    await sendTelegramMessage(
      botToken,
      chatId,
      null,
      `<b>${BRAND_TITLE}</b>\n\nДля получения <b>${TRIAL_DAYS} дней бесплатно</b> подпишитесь на ${REQUIRED_CHANNEL}.`,
      fallbackGateKeyboard()
    );
    return new Response("OK", { status: 200 });
  }

  const startMatch = text.match(/^\/start(?:\s+(.+))?$/i);
  const refParam = startMatch ? (startMatch[1] || "").trim() : null;
  const { profile, subData } = await ensureUserAndSubscription(kv, from, refParam);

  if (profile.awaitingPromo && !text.startsWith("/")) {
    const code = text.toUpperCase();
    profile.awaitingPromo = false;
    const promo = FALLBACK_PROMOS[code];
    if (promo) {
      profile.activePromo = code;
      if (promo.bonusDays > 0) {
        const nowSec = Math.floor(Date.now() / 1000);
        subData.expiresAt = Math.max(nowSec, Number(subData.expiresAt || 0)) + promo.bonusDays * 86400;
        await kvWriteJson(kv, `sub:${profile.token}`, subData);
      }
      await kvWriteJson(kv, `user_profile:${from.id}`, profile);
      await sendTelegramMessage(
        botToken,
        chatId,
        null,
        `✅ Промокод <code>${code}</code> активирован!\n${promo.label}.`,
        fallbackMainKeyboard(baseUrl)
      );
    } else {
      await kvWriteJson(kv, `user_profile:${from.id}`, profile);
      await sendTelegramMessage(
        botToken,
        chatId,
        null,
        `❌ Промокод <code>${code}</code> не найден.`,
        fallbackMainKeyboard(baseUrl)
      );
    }
    return new Response("OK", { status: 200 });
  }

  if (text === "/promo") {
    profile.awaitingPromo = true;
    await kvWriteJson(kv, `user_profile:${from.id}`, profile);
    await sendTelegramMessage(
      botToken,
      chatId,
      null,
      `<b>🎟 Активация промокода</b>\n\nОтправьте промокод в чат (например: <code>WINTER2027</code>).`,
      fallbackBackKeyboard()
    );
    return new Response("OK", { status: 200 });
  }

  await sendTelegramMessage(
    botToken,
    chatId,
    null,
    fallbackMainText(profile, subData, baseUrl),
    fallbackMainKeyboard(baseUrl)
  );
  return new Response("OK", { status: 200 });
}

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

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function parseExpiresAt(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw > 1e12 ? Math.floor(raw / 1000) : Math.floor(raw);
  }
  const str = String(raw).trim();
  if (/^\d+$/.test(str)) {
    const num = Number(str);
    return num > 1e12 ? Math.floor(num / 1000) : Math.floor(num);
  }
  const parsed = Date.parse(str);
  return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000);
}

function isBrowserRequest(request) {
  const accept = (request.headers.get("Accept") || "").toLowerCase();
  const secFetchMode = (request.headers.get("Sec-Fetch-Mode") || "").toLowerCase();
  const secFetchDest = (request.headers.get("Sec-Fetch-Dest") || "").toLowerCase();
  const ua = (request.headers.get("User-Agent") || "").toLowerCase();

  if (secFetchMode === "navigate" || secFetchDest === "document") return true;
  if (accept.includes("text/html") && !accept.includes("application/json")) return true;
  if (
    /(mozilla|chrome|safari|firefox|edg|opera|yabrowser|crios|fxios)/.test(ua) &&
    !/(v2ray|clash|sing-box|happ|hiddify|nekoray|shadowrocket|streisand|outline|xray|mihomo|flclash|karing|v2box|stash|surge|quantumult)/.test(ua)
  ) {
    return true;
  }
  return false;
}

function extractDeviceId(request, url) {
  const qHwid = (url.searchParams.get("hwid") || "").trim();
  if (qHwid) return qHwid.slice(0, 128);

  const headerNames = [
    "x-hwid",
    "hwid",
    "x-device-id",
    "device-id",
    "x-client-id",
    "x-machine-id",
    "x-unique-id",
  ];
  for (const name of headerNames) {
    const val = (request.headers.get(name) || "").trim();
    if (val) return val.slice(0, 128);
  }

  const ua = (request.headers.get("User-Agent") || "").trim();
  if (ua) return `ua:${ua.slice(0, 140)}`;
  return null;
}

function renderSubscriptionHtml(token, subData, expired, limitReached, baseUrl) {
  const expiresSec = parseExpiresAt(subData?.expiresAt);
  const expText = expiresSec
    ? new Date(expiresSec * 1000).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
    : "Без срока";
  const maxDevices = normalizeDeviceLimit(subData?.maxDevices);
  const devicesCount = Array.isArray(subData?.devices) ? subData.devices.length : 0;
  const subUrl = `${baseUrl}/sub/${token}`;

  let statusBadge = "Активна";
  if (expired) statusBadge = "Подписка истекла";
  else if (limitReached) statusBadge = "Лимит устройств исчерпан";

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${BRAND_TITLE} — Подписка</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0;
      padding: 20px;
      background: #07090d;
      color: #f3f4f6;
      font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .box {
      max-width: 680px;
      margin: 24px auto;
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 16px;
      padding: 20px;
    }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .desc { color: #9ca3af; margin: 0 0 16px; }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #1c2432;
    }
    .row:last-of-type { border-bottom: none; }
    .label { color: #9ca3af; }
    .val { font-weight: 600; text-align: right; word-break: break-all; }
    .url-box {
      margin-top: 14px;
      background: #090c11;
      border: 1px solid #263244;
      border-radius: 10px;
      padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      word-break: break-all;
    }
    .btn {
      margin-top: 12px;
      background: #38bdf8;
      color: #061018;
      border: none;
      border-radius: 10px;
      padding: 10px 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .links { margin-top: 18px; display: flex; gap: 16px; font-size: 13px; }
    .links a { color: #93c5fd; text-decoration: none; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${BRAND_TITLE}</h1>
    <p class="desc">${SERVICE_DESCRIPTION}</p>
    <div class="row"><span class="label">Статус</span><span class="val">${statusBadge}</span></div>
    <div class="row"><span class="label">Действует до</span><span class="val">${expText}</span></div>
    <div class="row"><span class="label">Устройства</span><span class="val">${devicesCount} / ${maxDevices}</span></div>
    <div class="url-box" id="subLink">${subUrl}</div>
    <button class="btn" id="copyBtn" type="button">Скопировать ссылку подписки</button>
    <div class="links">
      <a href="${baseUrl}/terms">Пользовательское соглашение</a>
      <a href="${baseUrl}/privacy">Политика конфиденциальности</a>
    </div>
  </div>
  <script>
    document.getElementById("copyBtn").addEventListener("click", async () => {
      const text = document.getElementById("subLink").textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        document.getElementById("copyBtn").textContent = "Скопировано";
      } catch (e) {}
    });
  </script>
</body>
</html>`;
}

function renderLegalHtml(title, bodyHtml, baseUrl) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — ${BRAND_TITLE}</title>
  <style>
    body {
      margin: 0;
      padding: 24px;
      background: #07090d;
      color: #f3f4f6;
      font: 15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .wrap {
      max-width: 760px;
      margin: 0 auto;
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 16px;
      padding: 24px;
    }
    h1 { margin-top: 0; font-size: 22px; }
    a { color: #93c5fd; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>${title}</h1>
    ${bodyHtml}
    <p><a href="${baseUrl}/">На главную ${BRAND_TITLE}</a></p>
  </div>
</body>
</html>`;
}

async function handleSubscriptionRequest(request, env, url) {
  const match = url.pathname.match(/^\/sub\/([A-Za-z0-9_-]+)$/);
  if (!match) {
    return new Response("Not Found", { status: 404 });
  }

  const token = match[1];
  const kv = getKv(env);
  const subData = kv ? await kv.get(`sub:${token}`, { type: "json" }) : null;

  if (!subData) {
    return new Response("Subscription not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expiresSec = parseExpiresAt(subData.expiresAt);
  const expired = expiresSec !== null && expiresSec <= nowSec;

  const maxDevices = normalizeDeviceLimit(subData.maxDevices);
  const existingDevices = Array.isArray(subData.devices)
    ? subData.devices.map((x) => String(x))
    : Array.isArray(subData.hwidList)
      ? subData.hwidList.map((x) => String(x))
      : [];

  let devices = Array.from(new Set(existingDevices));
  let limitReached = false;
  let devicesChanged = false;

  const deviceId = extractDeviceId(request, url);
  if (deviceId) {
    if (devices.includes(deviceId)) {
      limitReached = false;
    } else if (devices.length < maxDevices) {
      devices.push(deviceId);
      devicesChanged = true;
      limitReached = false;
    } else {
      limitReached = true;
    }
  } else if (devices.length > maxDevices) {
    limitReached = true;
  }

  if (devicesChanged && kv) {
    const updated = {
      ...subData,
      brand: BRAND_NAME,
      description: SERVICE_DESCRIPTION,
      maxDevices,
      devices,
      hwidList: devices,
      lastSeenAt: new Date().toISOString(),
    };
    await kv.put(`sub:${token}`, JSON.stringify(updated));
  }

  const baseUrl = DEFAULT_PUBLIC_URL;
  if (isBrowserRequest(request)) {
    return new Response(
      renderSubscriptionHtml(token, { ...subData, maxDevices, devices }, expired, limitReached, baseUrl),
      {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let payload;
  if (expired) {
    payload = await getExpiredServersList();
  } else if (limitReached) {
    payload = [];
  } else if (Array.isArray(subData.configs) && subData.configs.length > 0) {
    payload = subData.configs;
  } else {
    payload = await getServersList();
  }

  const bodyText =
    typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);

  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Profile-Title": BRAND_TITLE,
    "Subscription-Userinfo": `upload=0; download=0; total=0; expire=${expiresSec || 0}`,
  };

  return new Response(bodyText, { status: 200, headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const baseUrl = DEFAULT_PUBLIC_URL;

    if (pathname === "/terms") {
      return new Response(
        renderLegalHtml(
          "Пользовательское соглашение",
          `<p>${SERVICE_DESCRIPTION}</p><p>Используя сервис ${BRAND_TITLE}, вы соглашаетесь соблюдать правила использования и лимиты подключений (по умолчанию до ${DEFAULT_DEVICE_LIMIT} устройств на подписку).</p>`,
          baseUrl
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (pathname === "/privacy") {
      return new Response(
        renderLegalHtml(
          "Политика конфиденциальности",
          `<p>${BRAND_TITLE} обрабатывает только данные, необходимые для работы подписки, учёта срока действия и контроля лимита устройств (до ${DEFAULT_DEVICE_LIMIT} устройств).</p>`,
          baseUrl
        ),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }

    if (pathname.startsWith("/sub/")) {
      return handleSubscriptionRequest(request, env, url);
    }

    if (pathname === "/bot" || pathname.startsWith("/bot/")) {
      if (typeof handleBotRequest === "function") {
        return handleBotRequest(request, env, ctx);
      }
      const { handler: targetBot } = await resolveBotHandler();
      if (targetBot) {
        return targetBot.fetch(request, env, ctx);
      }
      return handleFallbackBotRequest(request, env);
    }

    if (pathname === "/admin" || pathname.startsWith("/api/admin")) {
      const { mod: adminMod, error: adminLoadError } = await loadOptionalModuleWithError("./admin.js");
      const targetAdmin = pickWorkerHandler(adminMod);
      if (targetAdmin) {
        return targetAdmin.fetch(request, env, ctx);
      }
      return new Response(
        JSON.stringify({
          error: "Admin module not available yet",
          reason: adminLoadError || "Missing default.fetch or fetch export",
          hasDefaultExport: Boolean(adminMod && "default" in adminMod),
          hasFetchExport: Boolean(adminMod && typeof adminMod.fetch === "function"),
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        }
      );
    }

    const buildHandler =
      typeof handleBuildCloudflareRequest === "function"
        ? handleBuildCloudflareRequest
        : (await loadOptionalModule("./build.js"))?.handleBuildCloudflareRequest;
    if (typeof buildHandler === "function") {
      const buildRes = await buildHandler(request);
      if (buildRes) {
        return buildRes;
      }
    }

    const siteHandler =
      typeof handleSiteRequest === "function"
        ? handleSiteRequest
        : (await loadOptionalModule("./site.js"))?.handleSiteRequest;
    if (typeof siteHandler === "function") {
      return siteHandler(request);
    }

    return new Response(
      `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${BRAND_TITLE}</title></head><body><div>${BRAND_TITLE}</div></body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  },
};