const DEFAULT_SUPPORT_USERNAME = "snokyu";
const DEFAULT_CHANNEL_USERNAME = "wlvpn_official";
const DEFAULT_DEVICE_LIMIT = 3;
const TRIAL_DAYS = 3;

const AGREEMENT_IMAGE_URL =
  "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture4.png";
const MAIN_MENU_IMAGE_URL =
  "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture2.png";
const PLANS_IMAGE_URL =
  "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/picture3.jpg";

const USER_AGREEMENT_URL =
  "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44";
const PRIVACY_POLICY_URL =
  "https://telegra.ph/Politika-konfidencialnosti-12-01-75";

const PLANS = [
  { id: "1m", months: 1, price: 120, label: "1 месяц — 120 ₽" },
  { id: "3m", months: 3, price: 320, label: "3 месяца — 320 ₽" },
  { id: "6m", months: 6, price: 540, label: "6 месяцев — 540 ₽" },
  { id: "12m", months: 12, price: 740, label: "12 месяцев — 740 ₽" },
];

const ACCEPT_CALLBACK_DATA = "wlvpn:accept_agreement";
const CHECK_CHANNEL_CALLBACK = "wlvpn:check_channel";
const TRIAL_CALLBACK = "wlvpn:trial_3d";
const BUY_LIST_CALLBACK = "wlvpn:buy_list";
const MY_SUB_CALLBACK = "wlvpn:my_sub";
const MY_DEVICES_CALLBACK = "wlvpn:my_devices";
const ROTATE_TOKEN_CALLBACK = "wlvpn:rotate_token";
const BACK_MENU_CALLBACK = "wlvpn:back_menu";

function getKv(env) {
  if (env && typeof env.KV === "object" && typeof env.KV.get === "function") {
    return env.KV;
  }
  if (env && typeof env.SUBS_KV === "object" && typeof env.SUBS_KV.get === "function") {
    return env.SUBS_KV;
  }
  return null;
}

function getBotToken(env) {
  return String(env?.BOT_TOKEN || env?.TELEGRAM_BOT_TOKEN || "").trim();
}

function getSupportUsername(env) {
  const raw = String(
    env?.SUPPORT_USERNAME || env?.CARD_ADMIN_USERNAME || DEFAULT_SUPPORT_USERNAME
  ).trim();
  return raw.replace(/^@+/, "") || DEFAULT_SUPPORT_USERNAME;
}

function getChannelConfig(env) {
  const rawId = String(env?.REQUIRED_CHANNEL_ID || env?.CHANNEL_ID || "").trim();
  const rawUser = String(
    env?.REQUIRED_CHANNEL ||
      env?.CHANNEL_USERNAME ||
      env?.TG_CHANNEL ||
      DEFAULT_CHANNEL_USERNAME
  ).trim();

  const username = rawUser.replace(/^https?:\/\/t\.me\//i, "").replace(/^@+/, "").trim();
  const chatId = rawId || (username ? `@${username}` : "");
  const url = username
    ? `https://t.me/${username}`
    : rawId.startsWith("-100")
    ? `https://t.me/c/${rawId.slice(4)}`
    : "";

  return { chatId, username, url };
}

function sanitizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/^sub:/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function genToken() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < buf.length; i++) {
    out += chars[buf[i] % chars.length];
  }
  return out;
}

function formatDateRu(sec) {
  if (!sec || sec <= 0) return "Бессрочно";
  return new Date(sec * 1000).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Moscow",
  });
}

function isSubActiveLikeAdmin(sub, nowSec = Math.floor(Date.now() / 1000)) {
  if (!sub || typeof sub !== "object") return false;
  if (sub.enabled === false) return false;
  if (Number(sub.expire || 0) > 0 && Number(sub.expire) <= nowSec) return false;
  if (Number(sub.total || 0) > 0 && Number(sub.used || 0) >= Number(sub.total)) return false;
  return true;
}

function getDeviceTitle(dev, index) {
  if (dev && typeof dev.customName === "string" && dev.customName.trim()) {
    return dev.customName.trim();
  }
  const os = String(dev?.os || "").toLowerCase();
  const model = String(dev?.model || "").trim();
  const client = String(dev?.client || dev?.app || "").trim();

  let base = "";
  if (os.includes("iphone") || model.toLowerCase().includes("iphone")) {
    base = model ? `iPhone (${model})` : "iPhone";
  } else if (os.includes("ipad") || model.toLowerCase().includes("ipad")) {
    base = model ? `iPad (${model})` : "iPad";
  } else if (os.includes("android")) {
    base = model ? `Android (${model})` : "Android-смартфон";
  } else if (os.includes("mac") || os.includes("darwin")) {
    base = model ? `Mac (${model})` : "MacBook / Mac";
  } else if (os.includes("win")) {
    base = model ? `Windows ПК (${model})` : "Windows ПК";
  } else if (os.includes("linux")) {
    base = model ? `Linux (${model})` : "Linux-устройство";
  } else if (model) {
    base = model;
  } else if (client) {
    base = `Устройство (${client})`;
  } else {
    base = `Устройство #${index + 1}`;
  }

  return base;
}

function buildSupportUrl(username, text) {
  const cleanUser = String(username || DEFAULT_SUPPORT_USERNAME).replace(/^@+/, "");
  const encoded = encodeURIComponent(String(text || ""));
  return `https://t.me/${cleanUser}?text=${encoded}`;
}

function buildPaymentSupportUrl(env, user, plan) {
  const supportUser = getSupportUsername(env);
  const tgId = user?.id ?? "неизвестен";
  const tgNick = user?.username ? `@${user.username}` : "без юзернейма";
  const message =
    `Здравствуйте, я хочу купить тариф на ${plan.months} мес. за ${plan.price} рублей. ` +
    `Мой Telegram ID: ${tgId} (${tgNick})`;
  return buildSupportUrl(supportUser, message);
}

function buildGeneralSupportUrl(env, user) {
  const supportUser = getSupportUsername(env);
  const tgId = user?.id ?? "неизвестен";
  const message = `Здравствуйте! Нужна помощь по WLVPN. Мой Telegram ID: ${tgId}`;
  return buildSupportUrl(supportUser, message);
}

async function callTelegram(token, method, payload) {
  try {
    const resp = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.ok) {
      console.error(`Telegram API ${method} failed:`, resp.status, JSON.stringify(data));
      return null;
    }
    return data.result;
  } catch (err) {
    console.error(`Telegram API ${method} exception:`, err);
    return null;
  }
}

async function deletePreviousBotMessage(kv, token, chatId, excludeMsgId = null) {
  if (!kv || typeof kv.get !== "function" || !chatId) return;
  const key = `tg:last_bot_msg:${chatId}`;
  try {
    const raw = await kv.get(key);
    const prevId = Number(raw);
    if (prevId && Number.isFinite(prevId) && prevId !== Number(excludeMsgId)) {
      await callTelegram(token, "deleteMessage", {
        chat_id: chatId,
        message_id: prevId,
      });
    }
  } catch (err) {
    console.error("deletePreviousBotMessage error:", err);
  }
}

async function saveLastBotMessage(kv, chatId, msgResult) {
  if (!kv || typeof kv.put !== "function" || !chatId) return;
  const newId = msgResult?.message_id;
  if (!newId) return;
  try {
    await kv.put(`tg:last_bot_msg:${chatId}`, String(newId));
  } catch (err) {
    console.error("saveLastBotMessage error:", err);
  }
}

async function sendScreen(kv, token, chatId, { photoUrl, text, replyMarkup, excludeMsgId = null }) {
  await deletePreviousBotMessage(kv, token, chatId, excludeMsgId);

  let res = null;
  if (photoUrl) {
    res = await callTelegram(token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption: text,
      parse_mode: "HTML",
      reply_markup: replyMarkup,
    });
  }

  if (!res) {
    res = await callTelegram(token, "sendMessage", {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: replyMarkup,
    });
  }

  await saveLastBotMessage(kv, chatId, res);
  return res;
}

async function isUserSubscribedToChannel(token, userId, env) {
  const { chatId } = getChannelConfig(env);
  if (!chatId) return true;
  if (!userId) return false;

  const res = await callTelegram(token, "getChatMember", {
    chat_id: chatId,
    user_id: Number(userId),
  });

  const status = String(res?.status || "").toLowerCase();
  if (!status) return false;

  if (status === "creator" || status === "administrator" || status === "member") {
    return true;
  }
  if (status === "restricted") {
    return Boolean(res?.is_member);
  }
  return false;
}

async function hasAcceptedAgreement(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  try {
    const val = await kv.get(`tg:agreed:${userId}`);
    if (!val) return false;
    const parsed = typeof val === "string" ? JSON.parse(val) : val;
    return Boolean(parsed && parsed.accepted === true && Number(parsed.userId) === Number(userId));
  } catch (_) {
    return false;
  }
}

async function markAgreementAccepted(kv, userId, fromUser) {
  if (!kv || typeof kv.put !== "function" || !userId) return;
  const payload = {
    accepted: true,
    userId: Number(userId),
    username: fromUser?.username || "",
    firstName: fromUser?.first_name || "",
    acceptedAt: Math.floor(Date.now() / 1000),
  };
  await kv.put(`tg:agreed:${userId}`, JSON.stringify(payload));
}

async function clearAgreementAccepted(kv, userId) {
  if (!kv || !userId) return;
  try {
    if (typeof kv.delete === "function") {
      await kv.delete(`tg:agreed:${userId}`);
    } else if (typeof kv.put === "function") {
      await kv.put(`tg:agreed:${userId}`, "");
    }
  } catch (_) {}
}

function parseSubRecord(raw, token) {
  if (!raw) return null;
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== "object") return null;
    const clean = sanitizeToken(obj.token || token);
    if (!clean) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    const expireRaw = Number(obj.expire ?? obj.expiresAt ?? 0);
    const expire =
      Number.isFinite(expireRaw) && expireRaw > 0
        ? expireRaw > 1e12
          ? Math.floor(expireRaw / 1000)
          : Math.floor(expireRaw)
        : 0;
    const totalRaw = Number(obj.total ?? obj.trafficLimit ?? 0);
    const usedRaw = Number(obj.used ?? obj.download ?? obj.usedBytes ?? 0);
    const limitRaw = Number(obj.deviceLimit ?? DEFAULT_DEVICE_LIMIT);
    const rec = {
      token: clean,
      name:
        typeof obj.name === "string" && obj.name.trim()
          ? obj.name.trim()
          : typeof obj.label === "string" && obj.label.trim()
          ? obj.label.trim()
          : clean,
      enabled: obj.enabled !== false,
      expire,
      total: Number.isFinite(totalRaw) && totalRaw > 0 ? Math.floor(totalRaw) : 0,
      used: Number.isFinite(usedRaw) && usedRaw > 0 ? Math.floor(usedRaw) : 0,
      deviceLimit: Number.isFinite(limitRaw) && limitRaw >= 0 ? Math.floor(limitRaw) : DEFAULT_DEVICE_LIMIT,
      devices: Array.isArray(obj.devices) ? obj.devices : [],
      tgUserId: obj.tgUserId ?? null,
      username: typeof obj.username === "string" ? obj.username.replace(/^@+/, "") : "",
      planType: typeof obj.planType === "string" ? obj.planType : "paid",
      trialUsed: Boolean(obj.trialUsed),
      createdAt: Number(obj.createdAt || 0) || 0,
      updatedAt: Number(obj.updatedAt || 0) || 0,
    };
    rec.active = isSubActiveLikeAdmin(rec, nowSec);
    return rec;
  } catch (_) {
    return null;
  }
}

async function getUserSubscription(kv, userId, fromUser = null) {
  if (!kv || typeof kv.get !== "function" || !userId) return null;
  const targetId = String(userId).trim();
  const targetUsername = String(fromUser?.username || "")
    .replace(/^@+/, "")
    .trim()
    .toLowerCase();

  let fallbackSub = null;

  const mappedToken = sanitizeToken(await kv.get(`tg:user_sub:${targetId}`));
  if (mappedToken) {
    const sub = parseSubRecord(await kv.get(`sub:${mappedToken}`), mappedToken);
    if (sub) {
      if (isSubActiveLikeAdmin(sub)) return sub;
      fallbackSub = sub;
    }
  }

  if (typeof kv.list === "function") {
    let cursor = undefined;
    const matchedSubs = [];
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (!sub) continue;

        const idMatch = sub.tgUserId !== null && String(sub.tgUserId).trim() === targetId;
        const userMatch =
          Boolean(targetUsername) &&
          String(sub.username || "").replace(/^@+/, "").trim().toLowerCase() === targetUsername;

        if (idMatch || userMatch) {
          matchedSubs.push(sub);
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);

    if (matchedSubs.length > 0) {
      matchedSubs.sort((a, b) => {
        const aAct = isSubActiveLikeAdmin(a) ? 1 : 0;
        const bAct = isSubActiveLikeAdmin(b) ? 1 : 0;
        if (aAct !== bAct) return bAct - aAct;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });

      const best = matchedSubs[0];
      if (typeof kv.put === "function") {
        try {
          await kv.put(`tg:user_sub:${targetId}`, best.token);
        } catch (_) {}
      }
      return best;
    }
  }

  return fallbackSub;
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

async function hasUsedTrial(kv, userId, fromUser = null) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  try {
    const flag = await kv.get(`tg:trial_used:${userId}`);
    if (flag) return true;
  } catch (_) {}

  const existing = await getUserSubscription(kv, userId, fromUser);
  if (existing && (existing.planType === "trial" || existing.trialUsed)) {
    return true;
  }
  return false;
}

async function createTrialSubscription(kv, fromUser, env) {
  if (!kv || typeof kv.put !== "function") {
    return { error: "KV unavailable" };
  }
  const userId = fromUser?.id;
  if (!userId) return { error: "No user ID" };

  if (await hasUsedTrial(kv, userId, fromUser)) {
    return { trialAlreadyUsed: true };
  }

  const existing = await getUserSubscription(kv, userId, fromUser);
  const nowSec = Math.floor(Date.now() / 1000);
  if (existing && isSubActiveLikeAdmin(existing, nowSec)) {
    return { alreadyActive: true, sub: existing };
  }

  const token = existing?.token || genToken();
  const displayName = fromUser?.username
    ? `@${fromUser.username} (${userId})`
    : `${fromUser?.first_name || "Пользователь"} (${userId})`;

  const deviceLimit = Math.max(
    1,
    Number(env?.DEFAULT_DEVICE_LIMIT || existing?.deviceLimit || DEFAULT_DEVICE_LIMIT) ||
      DEFAULT_DEVICE_LIMIT
  );

  const record = {
    token,
    name: displayName,
    enabled: true,
    expire: nowSec + TRIAL_DAYS * 86400,
    total: existing?.total || 0,
    used: existing?.used || 0,
    deviceLimit,
    devices: existing?.devices || [],
    tgUserId: Number(userId),
    username: fromUser?.username || existing?.username || "",
    planType: "trial",
    trialUsed: true,
    createdAt: existing?.createdAt || nowSec,
    updatedAt: nowSec,
  };

  await kv.put(`sub:${token}`, JSON.stringify(record));
  await kv.put(`tg:user_sub:${userId}`, token);
  await kv.put(`tg:trial_used:${userId}`, JSON.stringify({ usedAt: nowSec, token }));

  return { ok: true, sub: record };
}

async function rotateUserToken(kv, userId, env) {
  if (!kv || typeof kv.put !== "function" || !userId) return null;
  const existing = await getUserSubscription(kv, userId);
  if (!existing) return null;

  const oldToken = existing.token;
  const newToken = genToken();
  const nowSec = Math.floor(Date.now() / 1000);

  const updated = {
    ...existing,
    token: newToken,
    deviceLimit: Number(env?.DEFAULT_DEVICE_LIMIT || existing.deviceLimit || DEFAULT_DEVICE_LIMIT),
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

async function toggleDeviceBlock(kv, userId, deviceIndex) {
  if (!kv || typeof kv.put !== "function" || !userId) return null;
  const sub = await getUserSubscription(kv, userId);
  if (!sub || !Array.isArray(sub.devices)) return null;
  if (deviceIndex < 0 || deviceIndex >= sub.devices.length) return sub;

  const devices = sub.devices.map((d, idx) => {
    if (idx !== deviceIndex) return d;
    return {
      ...d,
      blocked: !Boolean(d.blocked),
    };
  });

  const updated = {
    ...sub,
    devices,
    updatedAt: Math.floor(Date.now() / 1000),
  };

  await kv.put(`sub:${sub.token}`, JSON.stringify(updated));
  return updated;
}

function getBaseUrl(request, env) {
  const fromEnv = String(env?.PUBLIC_BASE_URL || env?.WORKER_URL || "").trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  if (request?.url) {
    const u = new URL(request.url);
    return `${u.protocol}//${u.host}`;
  }
  return "";
}

function getAdminAuthHeaders(env) {
  const secret = String(env?.ADMIN_SECRET || env?.ADMIN_PASSWORD || "").trim();
  const headers = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };
  if (secret) {
    headers["x-admin-key"] = secret;
  }
  return headers;
}

function matchSubByUserIdOrName(sub, targetId, targetUsername = "") {
  if (!sub || !targetId) return false;
  const idStr = String(targetId).trim();
  if (!idStr) return false;

  if (sub.tgUserId !== null && sub.tgUserId !== undefined && String(sub.tgUserId).trim() === idStr) {
    return true;
  }

  const nameStr = String(sub.name || "");
  if (nameStr) {
    const idRegex = new RegExp(`(^|[^0-9])${idStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9]|$)`);
    if (idRegex.test(nameStr)) {
      return true;
    }
  }

  if (targetUsername) {
    const cleanTargetUser = String(targetUsername).replace(/^@+/, "").trim().toLowerCase();
    const subUser = String(sub.username || "").replace(/^@+/, "").trim().toLowerCase();
    if (cleanTargetUser && subUser === cleanTargetUser) {
      return true;
    }
    if (cleanTargetUser && nameStr.toLowerCase().includes(`@${cleanTargetUser}`)) {
      return true;
    }
  }

  return false;
}

async function fetchAdminIdsOnStart(kv, env, request) {
  const targetId = String(request?.__tgUserId || "").trim();
  const baseUrl = getBaseUrl(request, env);
  const headers = getAdminAuthHeaders(env);
  let subs = [];

  try {
    if (baseUrl) {
      const resp = await fetch(`${baseUrl}/admin2026/api/list`, {
        method: "GET",
        headers,
      });
      if (resp.ok) {
        const data = await resp.json().catch(() => null);
        if (data && Array.isArray(data.subs)) {
          subs = data.subs;
        }
      }
    }
  } catch (err) {
    console.error("Failed to fetch admin list via HTTP:", err);
  }

  if ((!subs || subs.length === 0) && env) {
    try {
      const adminMod = await import("./admin.js");
      if (adminMod && typeof adminMod.handleAdminRequest === "function") {
        const fakeUrl = `${baseUrl || "https://localhost"}/admin2026/api/list`;
        const fakeReq = new Request(fakeUrl, { method: "GET", headers });
        const adminResp = await adminMod.handleAdminRequest(fakeReq, env);
        if (adminResp && adminResp.ok) {
          const data = await adminResp.json().catch(() => null);
          if (data && Array.isArray(data.subs)) {
            subs = data.subs;
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch admin list via module:", err);
    }
  }

  const parsedSubs = subs
    .map((item) => parseSubRecord(item, item?.token))
    .filter(Boolean);

  if (kv && typeof kv.put === "function") {
    try {
      const idsSnapshot = parsedSubs.map((s) => ({
        token: s.token,
        name: s.name,
        tgUserId: s.tgUserId ?? null,
        username: s.username || "",
      }));
      await kv.put(
        "tg:admin_ids_cache",
        JSON.stringify({
          updatedAt: Math.floor(Date.now() / 1000),
          ids: idsSnapshot,
        })
      );
    } catch (_) {}
  }

  if (kv && typeof kv.put === "function" && targetId) {
    const matched = parsedSubs.find((s) => matchSubByUserIdOrName(s, targetId));
    if (matched) {
      try {
        await kv.put(`tg:user_sub:${targetId}`, matched.token);
      } catch (_) {}
    }
  }

  return parsedSubs;
}

async function getUserSubscription(kv, userId, fromUser = null) {
  if (!kv || typeof kv.get !== "function" || !userId) return null;
  const targetId = String(userId).trim();
  const targetUsername = String(fromUser?.username || "")
    .replace(/^@+/, "")
    .trim()
    .toLowerCase();

  let fallbackSub = null;

  const mappedToken = sanitizeToken(await kv.get(`tg:user_sub:${targetId}`));
  if (mappedToken) {
    const sub = parseSubRecord(await kv.get(`sub:${mappedToken}`), mappedToken);
    if (sub) {
      if (isSubActiveLikeAdmin(sub)) return sub;
      fallbackSub = sub;
    }
  }

  if (typeof kv.list === "function") {
    let cursor = undefined;
    const matchedSubs = [];
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (!sub) continue;

        if (matchSubByUserIdOrName(sub, targetId, targetUsername)) {
          matchedSubs.push(sub);
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);

    if (matchedSubs.length > 0) {
      matchedSubs.sort((a, b) => {
        const aAct = isSubActiveLikeAdmin(a) ? 1 : 0;
        const bAct = isSubActiveLikeAdmin(b) ? 1 : 0;
        if (aAct !== bAct) return bAct - aAct;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });

      const best = matchedSubs[0];
      if (typeof kv.put === "function") {
        try {
          await kv.put(`tg:user_sub:${targetId}`, best.token);
        } catch (_) {}
      }
      return best;
    }
  }

  return fallbackSub;
}

async function sendChannelRequiredScreen(token, kv, chatId, env, excludeMsgId = null) {
  const { url: channelUrl, username } = getChannelConfig(env);
  const supportUrl = buildGeneralSupportUrl(env, { id: chatId });
  const channelLabel = username ? `@${username}` : "наш канал";

  const text =
    "<b>Подпишитесь на канал</b>\n\n" +
    `Для доступа к боту необходимо подписаться на официальный канал ${channelLabel}.`;

  const rows = [];
  if (channelUrl) {
    rows.push([{ text: "📢 Канал", url: channelUrl }]);
  }
  rows.push([{ text: "🔄 Проверить", callback_data: CHECK_CHANNEL_CALLBACK }]);
  rows.push([{ text: "💬 Поддержка", url: supportUrl }]);

  return sendScreen(kv, token, chatId, {
    photoUrl: MAIN_MENU_IMAGE_URL,
    text,
    replyMarkup: { inline_keyboard: rows },
    excludeMsgId,
  });
}

async function sendAgreementScreen(token, kv, chatId, env, excludeMsgId = null) {
  const supportUrl = buildGeneralSupportUrl(env, { id: chatId });
  const text =
    "<b>Пользовательское соглашение</b>\n\n" +
    "Перед началом работы ознакомьтесь с документами и нажмите <b>«Принять»</b>:\n" +
    `• <a href="${USER_AGREEMENT_URL}">Пользовательское соглашение</a>\n` +
    `• <a href="${PRIVACY_POLICY_URL}">Политика конфиденциальности</a>`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "✅ Принять", callback_data: ACCEPT_CALLBACK_DATA }],
      [{ text: "💬 Поддержка", url: supportUrl }],
    ],
  };

  return sendScreen(kv, token, chatId, {
    photoUrl: AGREEMENT_IMAGE_URL,
    text,
    replyMarkup,
    excludeMsgId,
  });
}

async function sendDebugScreen(token, kv, chatId, fromUser, env, request, excludeMsgId = null) {
  const userId = fromUser?.id;
  const kvBound = Boolean(kv && typeof kv.get === "function" && typeof kv.put === "function");
  const hasList = Boolean(kv && typeof kv.list === "function");
  const mappedToken = kvBound && userId ? sanitizeToken(await kv.get(`tg:user_sub:${userId}`)) : "";
  const trialFlag = kvBound && userId ? await kv.get(`tg:trial_used:${userId}`) : null;
  const cacheRaw = kvBound ? await kv.get("tg:admin_ids_cache") : null;

  let adminFetchStatus = "not_run";
  let adminSubsCount = 0;
  try {
    const reqWithUser = request
      ? Object.assign(request, { __tgUserId: userId })
      : { __tgUserId: userId };
    const list = await fetchAdminIdsOnStart(kv, env, reqWithUser);
    adminSubsCount = Array.isArray(list) ? list.length : 0;
    adminFetchStatus = "ok";
  } catch (err) {
    adminFetchStatus = `err: ${String(err?.message || err)}`;
  }

  let subReadError = "";
  let sub = null;
  try {
    sub = await getUserSubscription(kv, userId, fromUser);
  } catch (err) {
    subReadError = String(err?.message || err);
  }

  let totalKvSubs = 0;
  if (hasList) {
    try {
      const page = await kv.list({ prefix: "sub:", limit: 200 });
      totalKvSubs = Array.isArray(page?.keys) ? page.keys.length : 0;
    } catch (err) {
      subReadError = `list_err: ${String(err?.message || err)}`;
    }
  }

  let cacheCount = 0;
  if (cacheRaw) {
    try {
      const parsed = typeof cacheRaw === "string" ? JSON.parse(cacheRaw) : cacheRaw;
      cacheCount = Array.isArray(parsed?.ids) ? parsed.ids.length : 0;
    } catch (_) {}
  }

  const supportUrl = buildGeneralSupportUrl(env, fromUser);
  const text =
    "<b>🛠 Debug WLVPN Bot</b>\n\n" +
    `• User ID: <code>${userId ?? "—"}</code> (@${fromUser?.username || "—"})\n` +
    `• KV bound: <b>${kvBound ? "OK" : "NO"}</b> (list: ${hasList ? "OK" : "NO"})\n` +
    `• BOT_TOKEN: <b>${getBotToken(env) ? "SET" : "MISSING"}</b>\n` +
    `• Base URL: <code>${getBaseUrl(request, env) || "empty"}</code>\n` +
    `• Admin fetch: <b>${adminFetchStatus}</b> (subs: ${adminSubsCount}, cacheIds: ${cacheCount})\n` +
    `• KV sub:* keys: <b>${totalKvSubs}</b>\n` +
    `• Mapped token: <code>${mappedToken || "—"}</code>\n` +
    `• Trial flag: <code>${trialFlag ? "YES" : "NO"}</code>\n` +
    `• Found sub: <b>${sub ? `${sub.token} (active=${sub.active}, exp=${sub.expire})` : "NONE"}</b>` +
    (subReadError ? `\n• Read error: <code>${subReadError}</code>` : "");

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "👤 Моя подписка", callback_data: MY_SUB_CALLBACK }],
      [{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }],
      [{ text: "💬 Поддержка", url: supportUrl }],
    ],
  };

  return sendScreen(kv, token, chatId, {
    photoUrl: MAIN_MENU_IMAGE_URL,
    text,
    replyMarkup,
    excludeMsgId,
  });
}

async function sendMainMenu(token, kv, chatId, fromUser, env, noteText = "", excludeMsgId = null) {
  const supportUrl = buildGeneralSupportUrl(env, fromUser);
  const trialUsed = await hasUsedTrial(kv, fromUser?.id, fromUser);
  const greetingName = fromUser?.first_name ? `, ${fromUser.first_name}` : "";

  let text =
    `<b>Главное меню WLVPN</b>${greetingName}\n\n` +
    "Выберите действие:";

  if (noteText) {
    text += `\n\n<i>${noteText}</i>`;
  }

  const rows = [];
  if (!trialUsed) {
    rows.push([
      { text: `🎁 Пробный период (${TRIAL_DAYS} дня)`, callback_data: TRIAL_CALLBACK },
    ]);
  }
  rows.push([{ text: "💳 Купить подписку", callback_data: BUY_LIST_CALLBACK }]);
  rows.push([{ text: "👤 Моя подписка", callback_data: MY_SUB_CALLBACK }]);
  rows.push([{ text: "💬 Поддержка", url: supportUrl }]);

  return sendScreen(kv, token, chatId, {
    photoUrl: MAIN_MENU_IMAGE_URL,
    text,
    replyMarkup: { inline_keyboard: rows },
    excludeMsgId,
  });
}

async function sendBuyPlansScreen(token, kv, chatId, env, excludeMsgId = null) {
  const supportUrl = buildGeneralSupportUrl(env, { id: chatId });
  const text =
    "<b>Тарифы подписки WLVPN</b>\n\n" +
    "Выберите подходящий срок подписки (чем больше срок — тем ниже цена за месяц):";

  const rows = PLANS.map((plan) => [
    { text: plan.label, callback_data: `wlvpn:plan:${plan.id}` },
  ]);
  rows.push([{ text: "⬅️ Назад в меню", callback_data: BACK_MENU_CALLBACK }]);
  rows.push([{ text: "💬 Поддержка", url: supportUrl }]);

  return sendScreen(kv, token, chatId, {
    photoUrl: PLANS_IMAGE_URL,
    text,
    replyMarkup: { inline_keyboard: rows },
    excludeMsgId,
  });
}

async function sendPaymentScreen(token, kv, chatId, fromUser, plan, env, excludeMsgId = null) {
  const payUrl = buildPaymentSupportUrl(env, fromUser, plan);
  const supportUrl = buildGeneralSupportUrl(env, fromUser);

  const text =
    "<b>Оплата подписки</b>\n\n" +
    `• Тариф: <b>${plan.months} мес.</b>\n` +
    `• Сумма: <b>${plan.price} ₽</b>\n` +
    `• Ваш Telegram ID: <code>${fromUser?.id ?? ""}</code>\n\n` +
    "Нажмите <b>«Оплатить банковской картой»</b> — откроется чат с поддержкой с готовым сообщением и вашим ID.";

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "💳 Оплатить банковской картой", url: payUrl }],
      [{ text: "⬅️ К тарифам", callback_data: BUY_LIST_CALLBACK }],
      [{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }],
      [{ text: "💬 Поддержка", url: supportUrl }],
    ],
  };

  return sendScreen(kv, token, chatId, {
    photoUrl: PLANS_IMAGE_URL,
    text,
    replyMarkup,
    excludeMsgId,
  });
}

async function sendMySubscriptionScreen(
  token,
  kv,
  chatId,
  fromUser,
  env,
  request,
  excludeMsgId = null
) {
  const supportUrl = buildGeneralSupportUrl(env, fromUser);
  if (fromUser?.id) {
    const reqWithUser = request ? Object.assign(request, { __tgUserId: fromUser.id }) : { __tgUserId: fromUser.id };
    await fetchAdminIdsOnStart(kv, env, reqWithUser);
  }
  const sub = await getUserSubscription(kv, fromUser?.id, fromUser);
  const nowSec = Math.floor(Date.now() / 1000);

  if (!sub) {
    const text =
      "<b>Моя подписка</b>\n\n" +
      `Telegram ID: <code>${fromUser?.id ?? ""}</code>\n` +
      "В базе подписок у вас пока нет оформленной подписки.";

    const replyMarkup = {
      inline_keyboard: [
        [{ text: "💳 Купить подписку", callback_data: BUY_LIST_CALLBACK }],
        [{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }],
        [{ text: "💬 Поддержка", url: supportUrl }],
      ],
    };

    return sendScreen(kv, token, chatId, {
      photoUrl: MAIN_MENU_IMAGE_URL,
      text,
      replyMarkup,
      excludeMsgId,
    });
  }

  const isActive = isSubActiveLikeAdmin(sub, nowSec);
  const planTypeLabel =
    sub.planType === "trial" ? "Пробный период (3 дня)" : "Платная подписка";
  const statusLabel = isActive ? "Активна" : "Неактивна / истекла";
  const baseUrl = getBaseUrl(request, env);
  const subLink = baseUrl ? `${baseUrl}/sub/${sub.token}` : `/sub/${sub.token}`;
  const devicesCount = Array.isArray(sub.devices) ? sub.devices.length : 0;
  const devLimit = Number(sub.deviceLimit ?? DEFAULT_DEVICE_LIMIT);

  const text =
    "<b>Моя подписка</b>\n\n" +
    `• Тип подписки: <b>${planTypeLabel}</b>\n` +
    `• Статус: <b>${statusLabel}</b>\n` +
    `• Дата истечения: <b>${formatDateRu(sub.expire)}</b>\n` +
    `• Устройств: <b>${devicesCount}${devLimit > 0 ? ` / ${devLimit}` : ""}</b>\n\n` +
    `🔗 Ссылка на подписку:\n<code>${subLink}</code>`;

  const replyMarkup = {
    inline_keyboard: [
      [{ text: "📱 Мои устройства", callback_data: MY_DEVICES_CALLBACK }],
      [{ text: "🔁 Поменять ссылку на подписку", callback_data: ROTATE_TOKEN_CALLBACK }],
      [{ text: "💳 Купить / продлить", callback_data: BUY_LIST_CALLBACK }],
      [{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }],
      [{ text: "💬 Поддержка", url: supportUrl }],
    ],
  };

  return sendScreen(kv, token, chatId, {
    photoUrl: MAIN_MENU_IMAGE_URL,
    text,
    replyMarkup,
    excludeMsgId,
  });
}

async function sendMyDevicesScreen(token, kv, chatId, fromUser, env, excludeMsgId = null) {
  const supportUrl = buildGeneralSupportUrl(env, fromUser);
  const sub = await getUserSubscription(kv, fromUser?.id);

  if (!sub || !Array.isArray(sub.devices) || sub.devices.length === 0) {
    const text =
      "<b>Мои устройства</b>\n\n" +
      "Список устройств пока пуст. Подключите ссылку подписки в приложении, чтобы устройство появилось здесь.";

    const replyMarkup = {
      inline_keyboard: [
        [{ text: "⬅️ Назад к подписке", callback_data: MY_SUB_CALLBACK }],
        [{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }],
        [{ text: "💬 Поддержка", url: supportUrl }],
      ],
    };

    return sendScreen(kv, token, chatId, {
      photoUrl: MAIN_MENU_IMAGE_URL,
      text,
      replyMarkup,
      excludeMsgId,
    });
  }

  const lines = ["<b>Мои устройства</b>\n"];
  const buttons = [];

  sub.devices.forEach((dev, idx) => {
    const title = getDeviceTitle(dev, idx);
    const hwid = String(dev?.hwid || "—");
    const blocked = Boolean(dev?.blocked);
    const stateText = blocked ? "🔒 Заблокировано" : "🟢 Разблокировано";

    lines.push(
      `${idx + 1}. <b>${title}</b> — ${stateText}\n   HWID: <code>${hwid}</code>`
    );

    buttons.push([
      {
        text: blocked ? `🔓 Разблокировать: ${title}` : `🔒 Заблокировать: ${title}`,
        callback_data: `wlvpn:dev_toggle:${idx}`,
      },
    ]);
  });

  buttons.push([{ text: "⬅️ Назад к подписке", callback_data: MY_SUB_CALLBACK }]);
  buttons.push([{ text: "🏠 Главное меню", callback_data: BACK_MENU_CALLBACK }]);
  buttons.push([{ text: "💬 Поддержка", url: supportUrl }]);

  return sendScreen(kv, token, chatId, {
    photoUrl: MAIN_MENU_IMAGE_URL,
    text: lines.join("\n"),
    replyMarkup: { inline_keyboard: buttons },
    excludeMsgId,
  });
}

async function ensureChannelOrMenu(token, kv, chatId, fromUser, env, noteText = "", excludeMsgId = null) {
  const subscribed = await isUserSubscribedToChannel(token, fromUser?.id, env);
  if (!subscribed) {
    return sendChannelRequiredScreen(token, kv, chatId, env, excludeMsgId);
  }
  return sendMainMenu(token, kv, chatId, fromUser, env, noteText, excludeMsgId);
}

export async function handleBotUpdate(update, env, request, ctx = null) {
  const token = getBotToken(env);
  if (!token) {
    return { ok: false, error: "BOT_TOKEN is not configured" };
  }

  const kv = getKv(env);
  const runTask = (fn) => {
    const p = Promise.resolve().then(fn);
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(p);
    }
    return p;
  };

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
        text: subscribed ? "Соглашение принято" : "Подпишитесь на канал",
        show_alert: !subscribed,
      });
      if (chatId) {
        await runTask(() => ensureChannelOrMenu(token, kv, chatId, fromUser, env, "", msgId));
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
        await runTask(() => sendAgreementScreen(token, kv, chatId, env, msgId));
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
        await runTask(() => ensureChannelOrMenu(token, kv, chatId, fromUser, env, "", msgId));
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
        await runTask(() => sendChannelRequiredScreen(token, kv, chatId, env, msgId));
      }
      return { ok: true };
    }

    if (data === BACK_MENU_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await runTask(() => sendMainMenu(token, kv, chatId, fromUser, env, "", msgId));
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
        if (chatId) await runTask(() => sendMainMenu(token, kv, chatId, fromUser, env, "", msgId));
        return { ok: true };
      }
      if (res?.alreadyActive) {
        await callTelegram(token, "answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "У вас уже есть активная подписка",
          show_alert: true,
        });
        if (chatId) {
          await runTask(() =>
            sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId)
          );
        }
        return { ok: true };
      }
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "Пробный период на 3 дня активирован!",
        show_alert: false,
      });
      if (chatId) {
        await runTask(() =>
          sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId)
        );
      }
      return { ok: true };
    }

    if (data === BUY_LIST_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await runTask(() => sendBuyPlansScreen(token, kv, chatId, env, msgId));
      return { ok: true };
    }

    if (data.startsWith("wlvpn:plan:")) {
      const planId = data.replace("wlvpn:plan:", "");
      const plan = PLANS.find((p) => p.id === planId);
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId && plan) {
        await runTask(() => sendPaymentScreen(token, kv, chatId, fromUser, plan, env, msgId));
      }
      return { ok: true };
    }

    if (data === MY_SUB_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) {
        await runTask(() =>
          sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId)
        );
      }
      return { ok: true };
    }

    if (data === MY_DEVICES_CALLBACK) {
      await callTelegram(token, "answerCallbackQuery", { callback_query_id: cq.id });
      if (chatId) await runTask(() => sendMyDevicesScreen(token, kv, chatId, fromUser, env, msgId));
      return { ok: true };
    }

    if (data === ROTATE_TOKEN_CALLBACK) {
      const rotated = await rotateUserToken(kv, userId, env);
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: rotated ? "Ссылка обновлена" : "Подписка не найдена",
        show_alert: false,
      });
      if (chatId) {
        await runTask(() =>
          sendMySubscriptionScreen(token, kv, chatId, fromUser, env, request, msgId)
        );
      }
      return { ok: true };
    }

    if (data.startsWith("wlvpn:dev_toggle:")) {
      const idx = Number(data.replace("wlvpn:dev_toggle:", ""));
      const updated = await toggleDeviceBlock(kv, userId, idx);
      const dev = updated?.devices?.[idx];
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: dev
          ? dev.blocked
            ? "Устройство заблокировано"
            : "Устройство разблокировано"
          : "Готово",
        show_alert: false,
      });
      if (chatId) await runTask(() => sendMyDevicesScreen(token, kv, chatId, fromUser, env, msgId));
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
      await clearAgreementAccepted(kv, userId);
      const reqWithUser = request ? Object.assign(request, { __tgUserId: userId }) : { __tgUserId: userId };
      await runTask(() => fetchAdminIdsOnStart(kv, env, reqWithUser));
      await runTask(() => sendAgreementScreen(token, kv, chatId, env, msgId));
      return { ok: true };
    }

    if (text.startsWith("/debug")) {
      await runTask(() =>
        sendDebugScreen(token, kv, chatId, msg.from, env, request, msgId)
      );
      return { ok: true };
    }

    const agreed = await hasAcceptedAgreement(kv, userId);
    if (!agreed) {
      await runTask(() => sendAgreementScreen(token, kv, chatId, env, msgId));
      return { ok: true };
    }

    await runTask(() => ensureChannelOrMenu(token, kv, chatId, msg.from, env, "", msgId));
  }

  return { ok: true };
}

export async function handleTelegramWebhook(request, env, ctx = null) {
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

  const result = await handleBotUpdate(update, env, request, ctx);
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