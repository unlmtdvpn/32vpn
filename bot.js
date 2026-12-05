const REQUIRED_CHANNEL = "@wlvpn_official";
const REQUIRED_CHANNEL_URL = "https://t.me/wlvpn_official";
const SUPPORT_USERNAME = "wlhosting_support";
const SUPPORT_URL = "https://t.me/wlhosting_support";

const TERMS_URL = "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44";
const PRIVACY_URL = "https://telegra.ph/Politika-konfidencialnosti-12-01-75";

const IMG_AGREEMENT = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterrules.png";
const IMG_CHANNEL = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterglavnaya.png";
const IMG_WELCOME = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterglavnaya.png";
const IMG_SUBSCRIPTION = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterglavnaya.png";
const IMG_TARIFFS = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/wintertarifs.png";
const IMG_DEVICES = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterglavnaya.png";
const IMG_REFERRAL = "https://raw.githubusercontent.com/unlmtdvpn/32vpn/main/images/winterref.png";

const REFERRAL_BONUS_DAYS = 14;
const ALLOWED_ADMIN_ID = "8656816474";
let cachedBotUsername = "";
let menuButtonCleared = false;

function isBotAdmin(userId) {
  const uid = String(userId || "").trim();
  return uid === ALLOWED_ADMIN_ID;
}

function sanitizePromoCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 32);
}

function parseDateInputToSec(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "0" || s === "-" || s.toLowerCase() === "бессрочно") return 0;
  const dmY = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmY) {
    const day = Number(dmY[1]);
    const month = Number(dmY[2]) - 1;
    const year = Number(dmY[3]);
    const ts = Math.floor(Date.UTC(year, month, day, 20, 59, 59) / 1000);
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  }
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]) - 1;
    const day = Number(iso[3]);
    const ts = Math.floor(Date.UTC(year, month, day, 20, 59, 59) / 1000);
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  }
  return null;
}

async function getAdminState(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return null;
  try {
    const raw = await kv.get(`tg:state:${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

async function setAdminState(kv, userId, stateObj) {
  if (!kv || !userId) return;
  try {
    if (!stateObj) {
      if (typeof kv.delete === "function") await kv.delete(`tg:state:${userId}`);
      else if (typeof kv.put === "function") await kv.put(`tg:state:${userId}`, "");
      return;
    }
    if (typeof kv.put === "function") {
      await kv.put(`tg:state:${userId}`, JSON.stringify(stateObj));
    }
  } catch (_) {}
}

async function registerBotUser(kv, fromUser) {
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function" || !fromUser?.id) return;
  const uid = String(fromUser.id).trim();
  if (!/^\d+$/.test(uid)) return;
  try {
    await kv.put(`tg:u:${uid}`, "1");
    const raw = await kv.get("tg:bot_users");
    let list = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed.map((x) => String(x).trim()).filter(Boolean);
    }
    if (!list.includes(uid)) {
      list.push(uid);
      await kv.put("tg:bot_users", JSON.stringify(list));
    }
  } catch (_) {}
}

async function getAllBotUsers(kv) {
  if (!kv) return [];
  const ids = new Set();

  if (typeof kv.get === "function") {
    try {
      const raw = await kv.get("tg:bot_users");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const x of parsed) {
            const s = String(x || "").trim();
            if (/^\d+$/.test(s)) ids.add(s);
          }
        }
      }
    } catch (_) {}
  }

  if (typeof kv.list === "function") {
    for (const prefix of ["tg:u:", "tg:user_sub:", "tg:agreed:"]) {
      let cursor = undefined;
      do {
        const page = await kv.list({ prefix, cursor, limit: 500 });
        for (const k of page.keys || []) {
          const s = String(k.name || "").slice(prefix.length).trim();
          if (/^\d+$/.test(s)) ids.add(s);
        }
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
    }

    let subCursor = undefined;
    do {
      const page = await kv.list({ prefix: "sub:", cursor: subCursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (sub && sub.tgUserId && /^\d+$/.test(String(sub.tgUserId))) {
          ids.add(String(sub.tgUserId));
        }
      }
      subCursor = page.list_complete ? undefined : page.cursor;
    } while (subCursor);
  }

  return Array.from(ids);
}

async function sendBroadcastMessage(botToken, targetUid, text, replyMarkup = null) {
  const payload = {
    chat_id: Number(targetUid),
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;

  let res = await tgApi(botToken, "sendMessage", payload);
  if (!res || !res.ok) {
    const desc = String(res?.description || "");
    if (desc.toLowerCase().includes("parse entities") || desc.toLowerCase().includes("can't parse")) {
      const fallbackPayload = {
        chat_id: Number(targetUid),
        text,
        disable_web_page_preview: true,
      };
      if (replyMarkup) fallbackPayload.reply_markup = replyMarkup;
      res = await tgApi(botToken, "sendMessage", fallbackPayload);
    }
  }
  return res;
}

async function getPromo(kv, code) {
  const clean = sanitizePromoCode(code);
  if (!kv || typeof kv.get !== "function" || !clean) return null;
  try {
    const raw = await kv.get(`promo:${clean}`);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return null;
    return {
      code: sanitizePromoCode(p.code || clean),
      type: p.type === "discount" ? "discount" : "days",
      value: Math.max(1, Number(p.value) || 1),
      maxUses: Math.max(0, Number(p.maxUses) || 0),
      usedBy: Array.isArray(p.usedBy) ? p.usedBy.map((x) => String(x)) : [],
      expireAt: Math.max(0, Number(p.expireAt) || 0),
      createdAt: Number(p.createdAt) || 0,
    };
  } catch (_) {
    return null;
  }
}

async function savePromo(kv, promo) {
  const clean = sanitizePromoCode(promo?.code);
  if (!kv || typeof kv.put !== "function" || !clean) return;
  const record = {
    code: clean,
    type: promo.type === "discount" ? "discount" : "days",
    value: Math.max(1, Number(promo.value) || 1),
    maxUses: Math.max(0, Number(promo.maxUses) || 0),
    usedBy: Array.isArray(promo.usedBy) ? promo.usedBy.map((x) => String(x)) : [],
    expireAt: Math.max(0, Number(promo.expireAt) || 0),
    createdAt: Number(promo.createdAt) || Math.floor(Date.now() / 1000),
  };
  await kv.put(`promo:${clean}`, JSON.stringify(record));

  if (typeof kv.get === "function") {
    try {
      let codes = [];
      const rawIdx = await kv.get("tg:promos_index");
      if (rawIdx) {
        const parsed = JSON.parse(rawIdx);
        if (Array.isArray(parsed)) codes = parsed.map((c) => sanitizePromoCode(c)).filter(Boolean);
      }
      if (!codes.includes(clean)) {
        codes.unshift(clean);
        await kv.put("tg:promos_index", JSON.stringify(codes));
      }
    } catch (_) {}
  }
}

async function deletePromo(kv, code) {
  const clean = sanitizePromoCode(code);
  if (!kv || !clean) return;
  try {
    if (typeof kv.delete === "function") await kv.delete(`promo:${clean}`);
    else if (typeof kv.put === "function") await kv.put(`promo:${clean}`, "");
  } catch (_) {}

  if (typeof kv.get === "function" && typeof kv.put === "function") {
    try {
      const rawIdx = await kv.get("tg:promos_index");
      if (rawIdx) {
        const parsed = JSON.parse(rawIdx);
        if (Array.isArray(parsed)) {
          const filtered = parsed.map((c) => sanitizePromoCode(c)).filter((c) => c && c !== clean);
          await kv.put("tg:promos_index", JSON.stringify(filtered));
        }
      }
    } catch (_) {}
  }
}

async function listPromos(kv) {
  if (!kv) return [];
  const byCode = new Map();

  if (typeof kv.get === "function") {
    try {
      const rawIdx = await kv.get("tg:promos_index");
      if (rawIdx) {
        const parsed = JSON.parse(rawIdx);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const code = sanitizePromoCode(item);
            if (!code || byCode.has(code)) continue;
            const p = await getPromo(kv, code);
            if (p) byCode.set(p.code, p);
          }
        }
      }
    } catch (_) {}
  }

  if (typeof kv.list === "function") {
    let cursor = undefined;
    do {
      const page = await kv.list({ prefix: "promo:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const code = sanitizePromoCode(String(k.name || "").replace(/^promo:/i, ""));
        if (!code || byCode.has(code)) continue;
        const p = await getPromo(kv, code);
        if (p) byCode.set(p.code, p);
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }

  const out = Array.from(byCode.values());
  out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return out;
}

async function applyPromoForUser(kv, fromUser, rawCode) {
  const code = sanitizePromoCode(rawCode);
  const uid = String(fromUser?.id || "").trim();
  if (!code) return { ok: false, error: "Введите корректный промокод." };
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") {
    return { ok: false, error: "Хранилище временно недоступно." };
  }

  const promo = await getPromo(kv, code);
  if (!promo) return { ok: false, error: "Промокод не найден." };

  const nowSec = Math.floor(Date.now() / 1000);
  if (promo.expireAt > 0 && promo.expireAt <= nowSec) {
    return { ok: false, error: "Срок действия промокода истёк." };
  }
  if (promo.maxUses > 0 && promo.usedBy.length >= promo.maxUses) {
    return { ok: false, error: "Лимит активаций промокода исчерпан." };
  }
  if (uid && promo.usedBy.includes(uid)) {
    return { ok: false, error: "Вы уже активировали этот промокод." };
  }

  if (uid) {
    promo.usedBy.push(uid);
    await savePromo(kv, promo);
  }

  if (promo.type === "discount") {
    if (uid) {
      await kv.put(
        `tg:user_discount:${uid}`,
        JSON.stringify({ code: promo.code, percent: promo.value, appliedAt: nowSec })
      );
    }
    return {
      ok: true,
      type: "discount",
      message: `🎉 Промокод <code>${escHtml(promo.code)}</code> активирован! Вам доступна дополнительная скидка <b>${promo.value}%</b> на тарифы.`,
    };
  }

  let sub = (await syncUserSubscriptionWithStorage(kv, fromUser)) || (await getUserSubscription(kv, uid, fromUser));
  const addSec = promo.value * 86400;
  if (sub) {
    const base = sub.expire > nowSec ? sub.expire : nowSec;
    sub.expire = base + addSec;
    sub.enabled = true;
    sub.updatedAt = nowSec;
    await kv.put(`sub:${sub.token}`, JSON.stringify(sub));
    await kv.put(`tg:user_sub:${uid}`, sub.token);
  } else {
    const token = genToken();
    const uname = fromUser?.username ? String(fromUser.username).replace(/^@+/, "") : "";
    sub = {
      token,
      name: uname ? `@${uname} (${uid})` : `TG ${uid}`,
      enabled: true,
      expire: nowSec + addSec,
      total: 0,
      used: 0,
      deviceLimit: 6,
      devices: [],
      tgUserId: Number(uid) || null,
      username: uname,
      planType: "promo",
      trialUsed: false,
      createdAt: nowSec,
      updatedAt: nowSec,
    };
    await kv.put(`sub:${token}`, JSON.stringify(sub));
    await kv.put(`tg:user_sub:${uid}`, token);
  }

  return {
    ok: true,
    type: "days",
    message: `🎉 Промокод <code>${escHtml(promo.code)}</code> активирован! Начислено <b>+${promo.value} дн.</b> (активна до <b>${formatDateRu(sub.expire)}</b>).`,
  };
}

async function ensureDefaultMenuButton(botToken, chatId = null) {
  if (!botToken) return;
  if (!menuButtonCleared) {
    menuButtonCleared = true;
    await tgApi(botToken, "setChatMenuButton", {
      menu_button: { type: "default" },
    });
  }
  if (chatId) {
    await tgApi(botToken, "setChatMenuButton", {
      chat_id: chatId,
      menu_button: { type: "default" },
    });
  }
}

const PLANS = [
  { id: "m1", title: "1 месяц", days: 30, price: "120 ₽", priceNum: 120, periodDiscount: 0, devices: 6 },
  { id: "m3", title: "3 месяца", days: 90, price: "360 ₽", priceNum: 360, periodDiscount: 10, devices: 6 },
  { id: "m6", title: "6 месяцев", days: 180, price: "720 ₽", priceNum: 720, periodDiscount: 20, devices: 6 },
  { id: "m9", title: "9 месяцев", days: 270, price: "1 080 ₽", priceNum: 1080, periodDiscount: 35, devices: 6 },
  { id: "m12", title: "12 месяцев", days: 365, price: "740 ₽", priceNum: 1440, fixedFinalPrice: 740, periodDiscount: 49, devices: 6 },
];

function calculatePlanPrice(plan, promoPercent = 0) {
  const baseTotal = Number(plan.priceNum) || 0;
  const periodDisc = Math.max(0, Math.min(80, Number(plan.periodDiscount) || 0));
  const extraPromo = Math.max(0, Math.min(80, Number(promoPercent) || 0));
  const totalDiscountPercent = Math.min(85, periodDisc + extraPromo);
  const discountedByPeriod =
    Number.isFinite(Number(plan.fixedFinalPrice)) && Number(plan.fixedFinalPrice) > 0
      ? Number(plan.fixedFinalPrice)
      : Math.max(1, Math.round(baseTotal * (1 - periodDisc / 100)));
  const finalPrice =
    extraPromo > 0
      ? Math.max(1, Math.round(discountedByPeriod * (1 - extraPromo / 100)))
      : discountedByPeriod;
  return {
    baseTotal,
    periodDisc,
    extraPromo,
    totalDiscountPercent,
    finalPrice,
  };
}

async function listAllSubsForBot(kv) {
  if (!kv || typeof kv.list !== "function") return [];
  const out = [];
  let cursor = undefined;
  do {
    const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
    for (const k of page.keys || []) {
      const tok = sanitizeToken(k.name);
      if (!tok) continue;
      const sub = parseSubRecord(await kv.get(k.name), tok);
      if (sub) out.push(sub);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return out;
}

function getKv(env) {
  if (!env || typeof env !== "object") return null;
  if (env.KV && typeof env.KV.get === "function") return env.KV;
  if (env.SUBS_KV && typeof env.SUBS_KV.get === "function") return env.SUBS_KV;
  for (const k of Object.keys(env)) {
    const cand = env[k];
    if (cand && typeof cand === "object" && typeof cand.get === "function" && typeof cand.put === "function") {
      return cand;
    }
  }
  return null;
}

function getBotToken(env) {
  return String(
    env?.BOT_TOKEN ||
      env?.TELEGRAM_BOT_TOKEN ||
      env?.TG_BOT_TOKEN ||
      ""
  ).trim();
}

async function resolveBotUsername(botToken, env) {
  const fromEnv = String(env?.BOT_USERNAME || env?.TELEGRAM_BOT_USERNAME || "")
    .replace(/^@+/, "")
    .trim();
  if (fromEnv) return fromEnv;
  if (cachedBotUsername) return cachedBotUsername;
  if (!botToken) return "";
  const me = await tgApi(botToken, "getMe", {});
  const uname = String(me?.result?.username || "").replace(/^@+/, "").trim();
  if (uname) cachedBotUsername = uname;
  return uname;
}

function getPublicOrigin(env, request) {
  const fromEnv = String(env?.PUBLIC_URL || env?.SITE_URL || env?.WORKER_URL || "").trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (request && request.url) {
    try {
      const u = new URL(request.url);
      if (u.origin && u.origin !== "null") return u.origin;
    } catch (_) {}
  }
  return "https://wlvpn.wlhosting.workers.dev";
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
  let s = "";
  for (let i = 0; i < buf.length; i++) s += chars[buf[i] % chars.length];
  return s;
}

function formatDateRu(sec) {
  if (!sec || sec <= 0) return "Бессрочно";
  return new Date(sec * 1000).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Moscow",
  });
}

function escHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

function isSubActiveLikeAdmin(sub, nowSec = Math.floor(Date.now() / 1000)) {
  if (!sub || sub.enabled === false) return false;
  if (sub.expire > 0 && sub.expire <= nowSec) return false;
  if (sub.total > 0 && sub.used >= sub.total) return false;
  return true;
}

function parseSubRecord(raw, fallbackToken = "") {
  if (!raw) return null;
  let obj = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }
  if (!obj || typeof obj !== "object") return null;

  const token = sanitizeToken(obj.token || fallbackToken);
  if (!token) return null;

  const expireRaw = Number(obj.expire ?? obj.expiresAt ?? 0);
  const expire =
    Number.isFinite(expireRaw) && expireRaw > 0
      ? expireRaw > 1e12
        ? Math.floor(expireRaw / 1000)
        : Math.floor(expireRaw)
      : 0;

  const totalRaw = Number(obj.total ?? obj.trafficLimit ?? 0);
  const usedRaw = Number(obj.used ?? obj.download ?? obj.usedBytes ?? 0);
  const limitRaw = Number(obj.deviceLimit ?? 6);

  return {
    token,
    name:
      typeof obj.name === "string" && obj.name.trim()
        ? obj.name.trim()
        : typeof obj.label === "string" && obj.label.trim()
        ? obj.label.trim()
        : token,
    enabled: obj.enabled !== false,
    expire,
    total: Number.isFinite(totalRaw) && totalRaw > 0 ? Math.floor(totalRaw) : 0,
    used: Number.isFinite(usedRaw) && usedRaw > 0 ? Math.floor(usedRaw) : 0,
    deviceLimit: Number.isFinite(limitRaw) && limitRaw >= 0 ? Math.floor(limitRaw) : 6,
    devices: Array.isArray(obj.devices) ? obj.devices : [],
    tgUserId: obj.tgUserId ?? null,
    username: typeof obj.username === "string" ? obj.username.replace(/^@+/, "") : "",
    planType: typeof obj.planType === "string" ? obj.planType : "",
    trialUsed: Boolean(obj.trialUsed || obj.planType === "trial"),
    createdAt: Number(obj.createdAt) || 0,
    updatedAt: Number(obj.updatedAt) || 0,
  };
}

function extractNumericIdsFromName(name) {
  const matches = String(name || "").match(/\d{5,}/g);
  return matches ? matches.map((m) => String(m).trim()) : [];
}

function matchSubByUserIdOrName(sub, targetId, targetUsername = "") {
  if (!sub) return false;
  const cleanId = String(targetId || "").trim();
  if (!cleanId) return false;

  if (sub.tgUserId !== null && sub.tgUserId !== undefined && String(sub.tgUserId).trim() === cleanId) {
    return true;
  }

  const nameStr = String(sub.name || "");
  const digits = extractNumericIdsFromName(nameStr);
  if (digits.includes(cleanId)) {
    return true;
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

async function syncUserSubscriptionWithStorage(kv, fromUser) {
  const userId = fromUser?.id;
  if (!kv || typeof kv.get !== "function" || !userId) return null;
  const targetId = String(userId).trim();
  const targetUsername = String(fromUser?.username || "")
    .replace(/^@+/, "")
    .trim()
    .toLowerCase();

  let matched = null;

  const mappedToken = sanitizeToken(await kv.get(`tg:user_sub:${targetId}`));
  if (mappedToken) {
    const mappedSub = parseSubRecord(await kv.get(`sub:${mappedToken}`), mappedToken);
    if (mappedSub && matchSubByUserIdOrName(mappedSub, targetId, targetUsername)) {
      matched = mappedSub;
    }
  }

  if (typeof kv.list === "function") {
    const candidates = [];
    let cursor = undefined;
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (!sub) continue;

        const nameDigits = extractNumericIdsFromName(sub.name);
        const digitMatch = nameDigits.includes(targetId);
        const directMatch = matchSubByUserIdOrName(sub, targetId, targetUsername);

        if (digitMatch || directMatch) {
          candidates.push(sub);
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);

    if (candidates.length > 0) {
      candidates.sort((a, b) => {
        const aAct = isSubActiveLikeAdmin(a) ? 1 : 0;
        const bAct = isSubActiveLikeAdmin(b) ? 1 : 0;
        if (aAct !== bAct) return bAct - aAct;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
      matched = candidates[0];
    }
  }

  if (matched) {
    const nowSec = Math.floor(Date.now() / 1000);
    const syncedRecord = {
      ...matched,
      tgUserId: matched.tgUserId ?? Number(userId),
      username: fromUser?.username ? String(fromUser.username).replace(/^@+/, "") : matched.username || "",
      updatedAt: nowSec,
    };
    if (typeof kv.put === "function") {
      try {
        await kv.put(`sub:${syncedRecord.token}`, JSON.stringify(syncedRecord));
        await kv.put(`tg:user_sub:${targetId}`, syncedRecord.token);
      } catch (_) {}
    }
    return syncedRecord;
  }

  return null;
}

async function fetchAdminIdsOnStart(kv, env, request) {
  const targetId = request?.__tgUserId ? String(request.__tgUserId).trim() : "";
  let parsedSubs = [];

  try {
    const adminMod = await import("./admin.js");
    if (adminMod && typeof adminMod.handleAdminRequest === "function") {
      const secret = String(env?.ADMIN_SECRET || env?.ADMIN_PASSWORD || "").trim();
      const reqUrl = new URL("https://internal.local/admin2026/api/list");
      const headers = new Headers();
      if (secret) headers.set("x-admin-key", secret);
      const res = await adminMod.handleAdminRequest(new Request(reqUrl.toString(), { method: "GET", headers }), env);
      if (res && res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.subs)) {
          parsedSubs = data.subs.map((s) => parseSubRecord(s, s.token)).filter(Boolean);
        }
      }
    }
  } catch (err) {
    console.error("fetchAdminIdsOnStart error:", err);
  }

  if (parsedSubs.length === 0 && kv && typeof kv.list === "function") {
    let cursor = undefined;
    do {
      const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
      for (const k of page.keys || []) {
        const tok = sanitizeToken(k.name);
        if (!tok) continue;
        const sub = parseSubRecord(await kv.get(k.name), tok);
        if (sub) parsedSubs.push(sub);
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }

  if (kv && typeof kv.put === "function") {
    try {
      await kv.put(
        "tg:admin_ids_cache",
        JSON.stringify({
          updatedAt: Math.floor(Date.now() / 1000),
          count: parsedSubs.length,
          ids: parsedSubs.map((s) => ({
            token: s.token,
            name: s.name,
            tgUserId: s.tgUserId ?? null,
            digits: extractNumericIdsFromName(s.name),
          })),
        })
      );
    } catch (_) {}

    if (targetId) {
      const matched = parsedSubs.find((s) => {
        const digits = extractNumericIdsFromName(s.name);
        return digits.includes(targetId) || matchSubByUserIdOrName(s, targetId);
      });
      if (matched) {
        try {
          await kv.put(`tg:user_sub:${targetId}`, matched.token);
        } catch (_) {}
      }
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
    if (
      sub &&
      (extractNumericIdsFromName(sub.name).includes(targetId) ||
        matchSubByUserIdOrName(sub, targetId, targetUsername))
    ) {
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

        const nameDigits = extractNumericIdsFromName(sub.name);
        if (nameDigits.includes(targetId) || matchSubByUserIdOrName(sub, targetId, targetUsername)) {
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

async function hasUsedTrial(kv, userId, fromUser = null) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  const flag = await kv.get(`tg:trial_used:${userId}`);
  if (flag === "1" || flag === "true") return true;

  const existing = await getUserSubscription(kv, userId, fromUser);
  if (existing && (existing.planType === "trial" || existing.trialUsed)) {
    return true;
  }
  return false;
}

async function isAgreementAccepted(kv, userId) {
  if (!kv || typeof kv.get !== "function" || !userId) return false;
  const val = await kv.get(`tg:agreed:${userId}`);
  return val === "1";
}

async function setAgreementAccepted(kv, userId) {
  if (!kv || typeof kv.put !== "function" || !userId) return;
  await kv.put(`tg:agreed:${userId}`, "1");
}

async function clearAgreementAccepted(kv, userId) {
  if (!kv || !userId) return;
  try {
    if (typeof kv.delete === "function") {
      await kv.delete(`tg:agreed:${userId}`);
    } else if (typeof kv.put === "function") {
      await kv.put(`tg:agreed:${userId}`, "0");
    }
  } catch (_) {}
}

async function tgApi(botToken, method, payload) {
  if (!botToken) return { ok: false, description: "BOT_TOKEN is missing" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
    });
    return await res.json();
  } catch (err) {
    console.error(`Telegram API ${method} error:`, err);
    return { ok: false, description: String(err?.message || err) };
  }
}

async function checkChannelSubscribed(botToken, userId, env) {
  const channel = String(env?.REQUIRED_CHANNEL || REQUIRED_CHANNEL).trim();
  if (!channel || !botToken || !userId) return true;
  const res = await tgApi(botToken, "getChatMember", {
    chat_id: channel,
    user_id: Number(userId),
  });
  if (!res || !res.ok) {
    return true;
  }
  const status = String(res.result?.status || "");
  return ["creator", "administrator", "member", "restricted"].includes(status);
}

async function trackAndCleanupMessages(botToken, kv, chatId, newMessageId, keepIds = []) {
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function" || !chatId) return;
  const key = `tg:msgs:${chatId}`;
  let prevIds = [];
  try {
    const raw = await kv.get(key);
    if (raw) prevIds = JSON.parse(raw);
    if (!Array.isArray(prevIds)) prevIds = [];
  } catch (_) {
    prevIds = [];
  }

  const keepSet = new Set(keepIds.map((x) => Number(x)).filter(Boolean));
  if (newMessageId) keepSet.add(Number(newMessageId));

  for (const oldId of prevIds) {
    const numId = Number(oldId);
    if (numId && !keepSet.has(numId)) {
      await tgApi(botToken, "deleteMessage", {
        chat_id: chatId,
        message_id: numId,
      });
    }
  }

  try {
    await kv.put(key, JSON.stringify(Array.from(keepSet).slice(-10)));
  } catch (_) {}
}

async function sendScreen(botToken, kv, chatId, photoUrl, text, replyMarkup, extraKeepIds = []) {
  let sent = null;
  if (photoUrl) {
    sent = await tgApi(botToken, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption: text,
      parse_mode: "HTML",
      reply_markup: replyMarkup,
    });
  }

  if (!sent || !sent.ok) {
    sent = await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: replyMarkup,
    });
  }

  const newId = sent?.result?.message_id || null;
  await trackAndCleanupMessages(botToken, kv, chatId, newId, extraKeepIds);
  return sent;
}

async function sendAgreementScreen(botToken, kv, chatId, env, userMsgId = null) {
  const terms = String(env?.TERMS_URL || TERMS_URL).trim();
  const privacy = String(env?.PRIVACY_URL || PRIVACY_URL).trim();

  const text =
    `🛡 <b>Добро пожаловать в WLVPN!</b>\n\n` +
    `Перед началом работы пожалуйста ознакомьтесь и примите условия использования сервиса:\n\n` +
    `• <a href="${escHtml(terms)}">Пользовательское соглашение</a>\n` +
    `• <a href="${escHtml(privacy)}">Политика конфиденциальности</a>\n\n` +
    `Нажимая кнопку <b>«✅ Принять»</b>, вы подтверждаете согласие с правилами сервиса.`;

  const darkThemeParams = encodeURIComponent(
    JSON.stringify({
      bg_color: "#000000",
      text_color: "#ffffff",
      hint_color: "#cccccc",
      link_color: "#60a5fa",
      button_color: "#1e293b",
      button_text_color: "#ffffff",
      secondary_bg_color: "#111111",
    })
  );
  const termsDarkUrl = `${terms}${terms.includes("?") ? "&" : "?"}tgWebAppThemeParams=${darkThemeParams}`;
  const privacyDarkUrl = `${privacy}${privacy.includes("?") ? "&" : "?"}tgWebAppThemeParams=${darkThemeParams}`;

  const keyboard = {
    inline_keyboard: [
      [
        { text: "📄 Соглашение", web_app: { url: termsDarkUrl } },
        { text: "🔒 Конфиденциальность", web_app: { url: privacyDarkUrl } },
      ],
      [{ text: "✅ Принять", callback_data: "accept_agreement" }],
    ],
  };

  return await sendScreen(botToken, kv, chatId, IMG_AGREEMENT, text, keyboard, userMsgId ? [userMsgId] : []);
}

async function sendChannelSubScreen(botToken, kv, chatId, env) {
  const channelUrl = String(env?.REQUIRED_CHANNEL_URL || REQUIRED_CHANNEL_URL).trim();
  const channelName = String(env?.REQUIRED_CHANNEL || REQUIRED_CHANNEL).trim();

  const text =
    `📢 <b>Подпишитесь на наш Telegram-канал</b>\n\n` +
    `Чтобы пользоваться ботом, получать уведомления о работе серверов и активировать пробный доступ, подпишитесь на канал <b>${escHtml(channelName)}</b>.\n\n` +
    `После подписки нажмите кнопку <b>«🔄 Проверить подписку»</b>.`;

  const keyboard = {
    inline_keyboard: [
      [{ text: "📢 Подписаться на канал", url: channelUrl }],
      [{ text: "🔄 Проверить подписку", callback_data: "check_channel" }],
    ],
  };

  return await sendScreen(botToken, kv, chatId, IMG_CHANNEL, text, keyboard);
}

async function sendMainMenu(botToken, kv, chatId, fromUser, env) {
  const userId = fromUser?.id;
  const sub = await getUserSubscription(kv, userId, fromUser);
  const trialUsed = await hasUsedTrial(kv, userId, fromUser);
  const active = isSubActiveLikeAdmin(sub);

  let statusLine = "❌ Подписка не активна";
  if (sub && active) {
    statusLine = `✅ Активна до <b>${formatDateRu(sub.expire)}</b>`;
  } else if (sub && !active) {
    statusLine = "⚠️ Подписка истекла или отключена";
  }

  const text =
    `🛡 <b>WLVPN — Главная панель</b>\n\n` +
    `Ваш ID: <code>${escHtml(userId)}</code>\n` +
    `Статус подписки: ${statusLine}\n\n` +
    `Выберите нужное действие ниже:`;

  const rows = [
    [{ text: "🔑 Моя подписка", callback_data: "my_sub" }],
    [{ text: "💳 Тарифы и продление", callback_data: "tariffs" }],
    [{ text: "🎟 Ввести промокод", callback_data: "enter_promo" }],
    [{ text: "👥 Реферальная система (+14 дней)", callback_data: "referral" }],
  ];

  if (!trialUsed && !active) {
    rows.splice(1, 0, [{ text: "🎁 Пробный период (3 дня бесплатно)", callback_data: "trial" }]);
  }

  rows.push([
    { text: "📱 Мои устройства", callback_data: "devices" },
    { text: "🆘 Поддержка", url: String(env?.SUPPORT_URL || SUPPORT_URL) },
  ]);

  return await sendScreen(botToken, kv, chatId, IMG_WELCOME, text, { inline_keyboard: rows });
}

async function grantReferralBonus(botToken, kv, referrerId, invitedUser) {
  const refId = String(referrerId || "").trim();
  const invId = String(invitedUser?.id || "").trim();
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") return;
  if (!refId || !invId || refId === invId) return;

  const alreadyRewarded = await kv.get(`tg:ref_rewarded:${invId}`);
  if (alreadyRewarded === "1") return;

  await kv.put(`tg:ref_rewarded:${invId}`, "1");

  const prevCountRaw = Number(await kv.get(`tg:ref_count:${refId}`)) || 0;
  await kv.put(`tg:ref_count:${refId}`, String(prevCountRaw + 1));

  const nowSec = Math.floor(Date.now() / 1000);
  const bonusSec = REFERRAL_BONUS_DAYS * 86400;
  let refSub = await getUserSubscription(kv, refId, null);

  if (refSub) {
    const baseExpire = refSub.expire > nowSec ? refSub.expire : nowSec;
    refSub.expire = baseExpire + bonusSec;
    refSub.enabled = true;
    refSub.updatedAt = nowSec;
    await kv.put(`sub:${refSub.token}`, JSON.stringify(refSub));
    await kv.put(`tg:user_sub:${refId}`, refSub.token);
  } else {
    const token = genToken();
    const record = {
      token,
      name: `TG ${refId}`,
      enabled: true,
      expire: nowSec + bonusSec,
      total: 0,
      used: 0,
      deviceLimit: 6,
      devices: [],
      tgUserId: Number(refId),
      username: "",
      planType: "referral",
      trialUsed: false,
      createdAt: nowSec,
      updatedAt: nowSec,
    };
    await kv.put(`sub:${token}`, JSON.stringify(record));
    await kv.put(`tg:user_sub:${refId}`, token);
    refSub = record;
  }

  if (botToken) {
    const friendLabel = invitedUser?.username
      ? `@${escHtml(String(invitedUser.username).replace(/^@+/, ""))}`
      : `ID <code>${escHtml(invId)}</code>`;
    await tgApi(botToken, "sendMessage", {
      chat_id: Number(refId),
      text:
        `🎉 <b>Бонус по реферальной программе!</b>\n\n` +
        `Ваш друг (${friendLabel}) присоединился к WLVPN.\n` +
        `Вам начислено <b>+${REFERRAL_BONUS_DAYS} дней</b> бесплатного доступа!\n` +
        `Подписка активна до: <b>${formatDateRu(refSub.expire)}</b>.`,
      parse_mode: "HTML",
    });
  }
}

async function sendReferralScreen(botToken, kv, chatId, fromUser, env) {
  const userId = String(fromUser?.id || "").trim();
  const botUsername = await resolveBotUsername(botToken, env);
  const refLink = botUsername
    ? `https://t.me/${botUsername}?start=ref_${userId}`
    : `ref_${userId}`;

  let invitedCount = 0;
  if (kv && typeof kv.get === "function" && userId) {
    invitedCount = Number(await kv.get(`tg:ref_count:${userId}`)) || 0;
  }
  const earnedDays = invitedCount * REFERRAL_BONUS_DAYS;

  const text =
    `👥 <b>Реферальная программа WLVPN</b>\n\n` +
    `Приглашайте друзей и получайте <b>+${REFERRAL_BONUS_DAYS} дней бесплатно</b> к вашей подписке за каждого приведённого друга!\n\n` +
    `📊 <b>Ваша статистика:</b>\n` +
    `• Приглашено друзей: <b>${invitedCount}</b>\n` +
    `• Получено бонусных дней: <b>${earnedDays} дн.</b>\n\n` +
    `🔗 <b>Ваша персональная ссылка:</b>\n` +
    `<code>${escHtml(refLink)}</code>\n\n` +
    `Отправьте эту ссылку другу — как только он запустит бота и примет правила, вам автоматически начислятся <b>+${REFERRAL_BONUS_DAYS} дней</b>.`;

  const shareText = encodeURIComponent("Подключайся к быстрому и стабильному WLVPN!");
  const rows = [];
  if (botUsername) {
    rows.push([
      {
        text: "📤 Поделиться ссылкой",
        url: `https://t.me/share/url?url=${encodeURIComponent(refLink)}&text=${shareText}`,
      },
    ]);
  }
  rows.push([{ text: "🔑 Моя подписка", callback_data: "my_sub" }]);
  rows.push([{ text: "⬅️ В главное меню", callback_data: "menu" }]);

  return await sendScreen(botToken, kv, chatId, IMG_REFERRAL, text, { inline_keyboard: rows });
}

async function sendMySubscriptionScreen(botToken, kv, chatId, fromUser, env, request) {
  const userId = fromUser?.id;
  const sub = (await syncUserSubscriptionWithStorage(kv, fromUser)) || (await getUserSubscription(kv, userId, fromUser));
  const origin = getPublicOrigin(env, request);

  if (!sub) {
    const trialUsed = await hasUsedTrial(kv, userId, fromUser);
    const text =
      `🔑 <b>Моя подписка</b>\n\n` +
      `У вас пока нет активной подписки.\n` +
      `Вы можете оформить тариф или активировать бесплатный пробный период на 3 дня.`;

    const rows = [[{ text: "💳 Выбрать тариф", callback_data: "tariffs" }]];
    if (!trialUsed) {
      rows.unshift([{ text: "🎁 Получить 3 дня бесплатно", callback_data: "trial" }]);
    }
    rows.push([{ text: "⬅️ В главное меню", callback_data: "menu" }]);

    return await sendScreen(botToken, kv, chatId, IMG_SUBSCRIPTION, text, { inline_keyboard: rows });
  }

  const active = isSubActiveLikeAdmin(sub);
  const subUrl = `${origin}/sub/${sub.token}`;
  const devCount = Array.isArray(sub.devices) ? sub.devices.length : 0;
  const devLimit = sub.deviceLimit ? `${devCount} из ${sub.deviceLimit}` : `${devCount} (без лимита)`;

  const statusText = active
    ? "✅ Активна"
    : sub.enabled === false
    ? "⛔️ Отключена администратором"
    : "⌛️ Срок действия истёк";

  const text =
    `🔑 <b>Ваша подписка WLVPN</b>\n\n` +
    `• Статус: <b>${statusText}</b>\n` +
    `• Профиль: <b>${escHtml(sub.name)}</b>\n` +
    `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
    `• Устройства: <b>${escHtml(devLimit)}</b>\n\n` +
    `🔗 <b>Ссылка для подключения (Happ / v2RayTun / Incy):</b>\n` +
    `<code>${escHtml(subUrl)}</code>\n\n` +
    `Нажмите на ссылку выше, чтобы скопировать её и вставить в приложение.`;

  const keyboard = {
    inline_keyboard: [
      [{ text: "📱 Управление устройствами", callback_data: "devices" }],
      [{ text: "💳 Продлить подписку", callback_data: "tariffs" }],
      [{ text: "⬅️ В главное меню", callback_data: "menu" }],
    ],
  };

  return await sendScreen(botToken, kv, chatId, IMG_SUBSCRIPTION, text, keyboard);
}

async function createTrialSubscription(kv, fromUser) {
  if (!kv || typeof kv.put !== "function") {
    return { error: "KV unavailable" };
  }
  const userId = fromUser?.id;
  if (!userId) return { error: "No user ID" };

  const syncedExisting = await syncUserSubscriptionWithStorage(kv, fromUser);
  if (syncedExisting && (syncedExisting.planType === "trial" || syncedExisting.trialUsed)) {
    return { trialAlreadyUsed: true };
  }

  if (await hasUsedTrial(kv, userId, fromUser)) {
    return { trialAlreadyUsed: true };
  }

  const existing = syncedExisting || (await getUserSubscription(kv, userId, fromUser));
  const nowSec = Math.floor(Date.now() / 1000);
  if (existing && isSubActiveLikeAdmin(existing, nowSec)) {
    return { alreadyActive: true, sub: existing };
  }

  const trialSeconds = 3 * 86400;
  const usernameClean = fromUser?.username ? String(fromUser.username).replace(/^@+/, "") : "";
  const token = existing?.token || genToken();
  const record = {
    token,
    name: existing?.name || (usernameClean ? `@${usernameClean} (${userId})` : `TG ${userId}`),
    enabled: true,
    expire: nowSec + trialSeconds,
    total: 0,
    used: 0,
    deviceLimit: existing?.deviceLimit || 6,
    devices: Array.isArray(existing?.devices) ? existing.devices : [],
    tgUserId: Number(userId),
    username: usernameClean,
    planType: "trial",
    trialUsed: true,
    createdAt: existing?.createdAt || nowSec,
    updatedAt: nowSec,
  };

  await kv.put(`sub:${token}`, JSON.stringify(record));
  await kv.put(`tg:user_sub:${userId}`, token);
  await kv.put(`tg:trial_used:${userId}`, "1");

  return { ok: true, sub: record };
}

async function sendTariffsScreen(botToken, kv, chatId, fromUser = null) {
  let discountInfo = null;
  const userId = fromUser?.id;
  if (kv && typeof kv.get === "function" && userId) {
    try {
      const raw = await kv.get(`tg:user_discount:${userId}`);
      if (raw) discountInfo = JSON.parse(raw);
    } catch (_) {}
  }

  const promoPercent = Number(discountInfo?.percent) || 0;
  const discountLine = promoPercent
    ? `\n🎁 Активен промокод <code>${escHtml(discountInfo.code)}</code> (<b>+${promoPercent}%</b> к скидке за срок!)\n`
    : "\n🔥 <b>Чем больше срок подписки — тем больше скидка!</b>\n";

  const text =
    `💳 <b>Тарифы WLVPN</b>\n\n` +
    `Все тарифы включают:\n` +
    `• До <b>6 устройств</b> одновременно\n` +
    `• Высокую скорость без ограничения трафика\n` +
    `• Локации: Германия, Нидерланды, Финляндия, Швеция, Польша, Япония и др.\n` +
    `${discountLine}\n` +
    `Выберите подходящий период:`;

  const rows = PLANS.map((p) => {
    const calc = calculatePlanPrice(p, promoPercent);
    const label =
      calc.totalDiscountPercent > 0
        ? `${p.title} — ${calc.finalPrice} ₽ (-${calc.totalDiscountPercent}% вместо ${calc.baseTotal} ₽)`
        : `${p.title} — ${calc.finalPrice} ₽`;
    return [{ text: label, callback_data: `buy:${p.id}` }];
  });
  rows.push([{ text: "🎟 Ввести промокод", callback_data: "enter_promo" }]);
  rows.push([{ text: "⬅️ В главное меню", callback_data: "menu" }]);

  return await sendScreen(botToken, kv, chatId, IMG_TARIFFS, text, { inline_keyboard: rows });
}

async function sendPlanInvoiceScreen(botToken, kv, chatId, fromUser, planId, env) {
  const plan = PLANS.find((p) => p.id === planId) || PLANS[0];
  const userId = fromUser?.id;
  let discountInfo = null;
  if (kv && typeof kv.get === "function" && userId) {
    try {
      const raw = await kv.get(`tg:user_discount:${userId}`);
      if (raw) discountInfo = JSON.parse(raw);
    } catch (_) {}
  }

  const promoPercent = Number(discountInfo?.percent) || 0;
  const calc = calculatePlanPrice(plan, promoPercent);
  const priceSummary =
    calc.totalDiscountPercent > 0
      ? `${calc.finalPrice} ₽ (скидка ${calc.totalDiscountPercent}%${calc.extraPromo ? ` · промокод ${discountInfo.code}` : ""}, базовая ${calc.baseTotal} ₽)`
      : `${calc.finalPrice} ₽`;

  const text =
    `🧾 <b>Оформление тарифа «${escHtml(plan.title)}»</b>\n\n` +
    `• Стоимость: <b>${escHtml(priceSummary)}</b>\n` +
    `• Срок действия: <b>${plan.days} дней</b>\n` +
    `• Лимит устройств: <b>${plan.devices}</b>\n` +
    `• Ваш ID для активации: <code>${escHtml(userId)}</code>\n\n` +
    `Для оплаты и активации тарифа перейдите в главное меню и нажмите кнопку <b>«🆘 Поддержка»</b>, указав ваш ID <code>${escHtml(userId)}</code> и выбранный тариф.`;

  const keyboard = {
    inline_keyboard: [
      [{ text: "⬅️ К тарифам", callback_data: "tariffs" }],
      [{ text: "🏠 В главное меню", callback_data: "menu" }],
    ],
  };

  return await sendScreen(botToken, kv, chatId, IMG_TARIFFS, text, keyboard);
}

async function sendDevicesScreen(botToken, kv, chatId, fromUser) {
  const userId = fromUser?.id;
  const sub = (await syncUserSubscriptionWithStorage(kv, fromUser)) || (await getUserSubscription(kv, userId, fromUser));

  if (!sub) {
    const text = `📱 <b>Мои устройства</b>\n\nУ вас пока нет подписки. Сначала оформите подписку или активируйте пробный период.`;
    return await sendScreen(botToken, kv, chatId, IMG_DEVICES, text, {
      inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu" }]],
    });
  }

  const devices = Array.isArray(sub.devices) ? sub.devices : [];
  let listText = "";
  const rows = [];

  if (devices.length === 0) {
    listText = "Пока ни одно устройство не подключалось к вашей подписке.";
  } else {
    listText = devices
      .map((d, idx) => {
        const name = [d.app || d.client, d.os, d.model].filter(Boolean).join(" · ") || "Устройство";
        const shortHwid = String(d.hwid || "").slice(0, 18);
        return `${idx + 1}. <b>${escHtml(name)}</b> (<code>${escHtml(shortHwid)}…</code>)`;
      })
      .join("\n");

    devices.forEach((d, idx) => {
      const label = [d.app || d.client, d.os].filter(Boolean).join(" ") || `Устройство #${idx + 1}`;
      rows.push([{ text: `🗑 Удалить: ${label}`, callback_data: `deldev:${idx}` }]);
    });
  }

  rows.push([{ text: "🔑 Моя подписка", callback_data: "my_sub" }]);
  rows.push([{ text: "⬅️ В главное меню", callback_data: "menu" }]);

  const text =
    `📱 <b>Подключённые устройства (${devices.length}${sub.deviceLimit ? ` из ${sub.deviceLimit}` : ""})</b>\n\n` +
    `${listText}\n\n` +
    `Если достигнут лимит устройств, удалите лишнее устройство ниже.`;

  return await sendScreen(botToken, kv, chatId, IMG_DEVICES, text, { inline_keyboard: rows });
}

async function handleDebugCommand(botToken, kv, chatId, fromUser, env, request) {
  const userId = String(fromUser?.id || "");
  const hasKv = Boolean(kv && typeof kv.get === "function");
  const hasToken = Boolean(botToken);
  const origin = getPublicOrigin(env, request);

  let mapped = "";
  let keysCount = 0;
  let matchedSummary = "не найдена";
  let adminCache = "нет";

  if (hasKv) {
    try {
      mapped = (await kv.get(`tg:user_sub:${userId}`)) || "пусто";
    } catch (e) {
      mapped = `ошибка: ${e.message}`;
    }

    try {
      const cacheRaw = await kv.get("tg:admin_ids_cache");
      if (cacheRaw) {
        const parsedCache = JSON.parse(cacheRaw);
        adminCache = `записей: ${parsedCache.count ?? 0}`;
      }
    } catch (_) {}

    if (typeof kv.list === "function") {
      try {
        const page = await kv.list({ prefix: "sub:", limit: 200 });
        keysCount = (page.keys || []).length;
      } catch (_) {}
    }

    const sub = await getUserSubscription(kv, userId, fromUser);
    if (sub) {
      matchedSummary = `token=${sub.token}, name="${sub.name}", active=${isSubActiveLikeAdmin(sub)}, expire=${formatDateRu(sub.expire)}`;
    }
  }

  const text =
    `🛠 <b>WLVPN Debug</b>\n\n` +
    `• User ID: <code>${escHtml(userId)}</code>\n` +
    `• Username: <code>@${escHtml(fromUser?.username || "none")}</code>\n` +
    `• BOT_TOKEN: <b>${hasToken ? "OK" : "MISSING"}</b>\n` +
    `• KV: <b>${hasKv ? "OK" : "MISSING"}</b>\n` +
    `• Origin: <code>${escHtml(origin)}</code>\n` +
    `• Всего ключей sub:*: <b>${keysCount}</b>\n` +
    `• Кэш админки: <b>${escHtml(adminCache)}</b>\n` +
    `• Привязка tg:user_sub: <code>${escHtml(mapped)}</code>\n` +
    `• Подписка: <code>${escHtml(matchedSummary)}</code>`;

  return await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
  });
}

async function sendAdminHome(botToken, kv, chatId) {
  const subs = await listAllSubsForBot(kv);
  const promos = await listPromos(kv);
  const users = await getAllBotUsers(kv);
  const activeCount = subs.filter((s) => isSubActiveLikeAdmin(s)).length;

  const text =
    `⚙️ <b>Админ-панель WLVPN</b>\n\n` +
    `• Подписок в базе: <b>${subs.length}</b> (активных: <b>${activeCount}</b>)\n` +
    `• Промокодов: <b>${promos.length}</b>\n` +
    `• Пользователей бота: <b>${users.length}</b>\n\n` +
    `Выберите раздел управления:`;

  const keyboard = {
    inline_keyboard: [
      [{ text: "🔑 Управление подписками", callback_data: "adm:subs:0" }],
      [{ text: "🎟 Промокоды", callback_data: "adm:promos" }],
      [{ text: "📢 Рассылка", callback_data: "adm:bc" }],
      [{ text: "🏠 В пользовательское меню", callback_data: "menu" }],
    ],
  };

  return await sendScreen(botToken, kv, chatId, null, text, keyboard);
}

async function sendAdminSubsList(botToken, kv, chatId, page = 0) {
  const subs = await listAllSubsForBot(kv);
  const perPage = 8;
  const totalPages = Math.max(1, Math.ceil(subs.length / perPage));
  const curPage = Math.max(0, Math.min(page, totalPages - 1));
  const slice = subs.slice(curPage * perPage, (curPage + 1) * perPage);

  const text =
    `🔑 <b>Управление подписками</b>\n\n` +
    `Всего подписок: <b>${subs.length}</b> (стр. ${curPage + 1}/${totalPages})\n` +
    `Выберите подписку из списка:`;

  const rows = slice.map((s) => {
    const active = isSubActiveLikeAdmin(s);
    const icon = active ? "🟢" : "🔴";
    const exp = s.expire ? formatDateRu(s.expire) : "бессрочно";
    return [{ text: `${icon} ${s.name} · до ${exp}`, callback_data: `adm:sub:${s.token}` }];
  });

  const navRow = [];
  if (curPage > 0) navRow.push({ text: "⬅️ Назад", callback_data: `adm:subs:${curPage - 1}` });
  if (curPage + 1 < totalPages) navRow.push({ text: "Вперёд ➡️", callback_data: `adm:subs:${curPage + 1}` });
  if (navRow.length) rows.push(navRow);

  rows.push([{ text: "➕ Создать подписку", callback_data: "adm:sub_new" }]);
  rows.push([{ text: "⬅️ В админ-меню", callback_data: "adm:home" }]);

  return await sendScreen(botToken, kv, chatId, null, text, { inline_keyboard: rows });
}

async function sendAdminSubCard(botToken, kv, chatId, token, env, request) {
  const clean = sanitizeToken(token);
  const sub = parseSubRecord(await kv.get(`sub:${clean}`), clean);
  if (!sub) {
    return await sendAdminSubsList(botToken, kv, chatId, 0);
  }

  const active = isSubActiveLikeAdmin(sub);
  const devCount = Array.isArray(sub.devices) ? sub.devices.length : 0;
  const origin = getPublicOrigin(env, request);
  const link = `${origin}/sub/${sub.token}`;

  const text =
    `🔑 <b>Подписка: ${escHtml(sub.name)}</b>\n\n` +
    `• Статус: <b>${active ? "✅ Активна" : "⛔️ Отключена / Истекла"}</b>\n` +
    `• Токен: <code>${escHtml(sub.token)}</code>\n` +
    `• Telegram ID: <code>${escHtml(sub.tgUserId || "не привязан")}</code>\n` +
    `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
    `• Устройства: <b>${devCount} из ${sub.deviceLimit || "∞"}</b>\n` +
    `• Ссылка: <code>${escHtml(link)}</code>`;

  const rows = [
    [
      { text: sub.enabled ? "⛔️ Отключить" : "✅ Включить", callback_data: `adm:sub_tog:${sub.token}` },
    ],
    [
      { text: "+7 дн.", callback_data: `adm:sub_days:${sub.token}:7` },
      { text: "+30 дн.", callback_data: `adm:sub_days:${sub.token}:30` },
      { text: "-7 дн.", callback_data: `adm:sub_days:${sub.token}:-7` },
      { text: "-30 дн.", callback_data: `adm:sub_days:${sub.token}:-30` },
    ],
    [
      { text: "📱 Устр. -1", callback_data: `adm:sub_devlim:${sub.token}:-1` },
      { text: "📱 Устр. +1", callback_data: `adm:sub_devlim:${sub.token}:1` },
      { text: "🧹 Сброс устр.", callback_data: `adm:sub_clrdev:${sub.token}` },
    ],
    [
      { text: "🗑 Удалить подписку", callback_data: `adm:sub_del:${sub.token}` },
    ],
    [{ text: "⬅️ К списку подписок", callback_data: "adm:subs:0" }],
  ];

  return await sendScreen(botToken, kv, chatId, null, text, { inline_keyboard: rows });
}

async function sendAdminPromosMenu(botToken, kv, chatId) {
  const promos = await listPromos(kv);
  const text =
    `🎟 <b>Управление промокодами</b>\n\n` +
    `Всего промокодов: <b>${promos.length}</b>\n` +
    `Нажмите на промокод для переименования или удаления:`;

  const rows = promos.map((p) => {
    const desc = p.type === "discount" ? `-${p.value}%` : `+${p.value} дн.`;
    const uses = p.maxUses > 0 ? `${p.usedBy.length}/${p.maxUses}` : `${p.usedBy.length}/∞`;
    return [{ text: `🎟 ${p.code} (${desc} · ${uses})`, callback_data: `adm:promo:${p.code}` }];
  });

  rows.push([{ text: "➕ Создать промокод", callback_data: "adm:promo_new" }]);
  rows.push([{ text: "⬅️ В админ-меню", callback_data: "adm:home" }]);

  return await sendScreen(botToken, kv, chatId, null, text, { inline_keyboard: rows });
}

async function sendAdminPromoCard(botToken, kv, chatId, code) {
  const p = await getPromo(kv, code);
  if (!p) return await sendAdminPromosMenu(botToken, kv, chatId);

  const rewardStr = p.type === "discount" ? `Скидка ${p.value}%` : `+${p.value} дн. подписки`;
  const usesStr = p.maxUses > 0 ? `${p.usedBy.length} из ${p.maxUses}` : `${p.usedBy.length} (без лимита)`;
  const expStr = p.expireAt > 0 ? formatDateRu(p.expireAt) : "Бессрочно";

  const text =
    `🎟 <b>Промокод: <code>${escHtml(p.code)}</code></b>\n\n` +
    `• Бонус: <b>${escHtml(rewardStr)}</b>\n` +
    `• Активаций: <b>${escHtml(usesStr)}</b>\n` +
    `• Действует до: <b>${escHtml(expStr)}</b>`;

  const rows = [
    [{ text: "✏️ Переименовать", callback_data: `adm:promo_ren:${p.code}` }],
    [{ text: "🗑 Удалить", callback_data: `adm:promo_del:${p.code}` }],
    [{ text: "⬅️ К списку промокодов", callback_data: "adm:promos" }],
  ];

  return await sendScreen(botToken, kv, chatId, null, text, { inline_keyboard: rows });
}

async function sendAdminBroadcastMenu(botToken, kv, chatId) {
  const users = await getAllBotUsers(kv);
  const text =
    `📢 <b>Рассылка пользователям</b>\n\n` +
    `Получателей в базе: <b>${users.length}</b>\n\n` +
    `Выберите тип рассылки:\n` +
    `• <b>Обычная рассылка</b> — отправка вашего текста всем пользователям.\n` +
    `• <b>Рассылка промокода</b> — выбор промокода, ввод текста и автоматическая кнопка активации этого промокода под сообщением.`;

  const rows = [
    [{ text: "✉️ Обычная рассылка", callback_data: "adm:bc_text" }],
    [{ text: "🎟 Рассылка промокода (с кнопкой)", callback_data: "adm:bc_promo_pick" }],
    [{ text: "⬅️ В админ-меню", callback_data: "adm:home" }],
  ];

  return await sendScreen(botToken, kv, chatId, null, text, { inline_keyboard: rows });
}

export async function handleTelegramWebhook(request, env, ctx) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ ok: true, service: "WLVPN Bot Webhook" }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const botToken = getBotToken(env);
  const kv = getKv(env);

  let update = null;
  try {
    update = await request.json();
  } catch (_) {
    return new Response(JSON.stringify({ ok: false, error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const runTask = (fn) => {
    const p = Promise.resolve().then(fn).catch((err) => console.error("Bot task error:", err));
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(p);
    }
    return p;
  };

  const activeChatId = update?.message?.chat?.id || update?.callback_query?.message?.chat?.id || null;
  runTask(() => ensureDefaultMenuButton(botToken, activeChatId));

  try {
    if (update?.message) {
      const msg = update.message;
      const chatId = msg.chat?.id;
      const userId = msg.from?.id;
      const msgId = msg.message_id;
      const text = String(msg.text || msg.caption || "").trim();

      if (!chatId || !userId) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      await registerBotUser(kv, msg.from);

      if (text.startsWith("/debug")) {
        await handleDebugCommand(botToken, kv, chatId, msg.from, env, request);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      if (text === "/admin" || text.startsWith("/admin ")) {
        if (!isBotAdmin(userId, env)) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            text: "⛔️ У вас нет доступа к админ-панели.",
          });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        await setAdminState(kv, userId, null);
        await sendAdminHome(botToken, kv, chatId);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      const activeState = await getAdminState(kv, userId);
      if (activeState && activeState.step) {
        if (text === "/cancel" || text.toLowerCase() === "отмена") {
          await setAdminState(kv, userId, null);
          if (isBotAdmin(userId, env) && String(activeState.step).startsWith("adm_")) {
            await sendAdminHome(botToken, kv, chatId);
          } else {
            await sendMainMenu(botToken, kv, chatId, msg.from, env);
          }
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        if (activeState.step === "user_enter_promo") {
          await setAdminState(kv, userId, null);
          const res = await applyPromoForUser(kv, msg.from, text);
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            res.ok ? res.message : `❌ ${res.error}`,
            {
              inline_keyboard: [
                [{ text: res.type === "discount" ? "💳 К тарифам" : "🔑 Моя подписка", callback_data: res.type === "discount" ? "tariffs" : "my_sub" }],
                [{ text: "⬅️ В главное меню", callback_data: "menu" }],
              ],
            }
          );
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        if (isBotAdmin(userId, env)) {
          if (activeState.step === "adm_sub_new_name") {
            const subName = text.slice(0, 80) || `Sub ${Date.now()}`;
            const token = genToken();
            const nowSec = Math.floor(Date.now() / 1000);
            const record = {
              token,
              name: subName,
              enabled: true,
              expire: nowSec + 30 * 86400,
              total: 0,
              used: 0,
              deviceLimit: 6,
              devices: [],
              tgUserId: null,
              username: "",
              planType: "manual",
              createdAt: nowSec,
              updatedAt: nowSec,
            };
            await kv.put(`sub:${token}`, JSON.stringify(record));
            await setAdminState(kv, userId, null);
            await sendAdminSubCard(botToken, kv, chatId, token, env, request);
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_promo_code") {
            const code = sanitizePromoCode(text);
            if (!code) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: "❌ Используйте только латинские буквы, цифры, _ или -. Введите название промокода ещё раз:",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            await setAdminState(kv, userId, { step: "adm_promo_type", code });
            await sendScreen(
              botToken,
              kv,
              chatId,
              null,
              `🎟 Промокод: <code>${escHtml(code)}</code>\n\nВыберите тип бонуса:`,
              {
                inline_keyboard: [
                  [{ text: "📅 Бесплатные дни", callback_data: "adm:promo_type:days" }],
                  [{ text: "💸 Скидка в процентах (%)", callback_data: "adm:promo_type:discount" }],
                  [{ text: "❌ Отмена", callback_data: "adm:promos" }],
                ],
              }
            );
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_promo_val") {
            const num = Math.floor(Number(text.replace(/[^\d]/g, "")));
            if (!num || num <= 0 || (activeState.promoType === "discount" && num > 100)) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: activeState.promoType === "discount"
                  ? "❌ Введите процент скидки от 1 до 100:"
                  : "❌ Введите положительное количество дней (например: 7 или 30):",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            await setAdminState(kv, userId, { ...activeState, step: "adm_promo_max", value: num });
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              text: "🔢 Введите максимальное количество активаций (например: <code>50</code>, или <code>0</code> — без лимита):",
              parse_mode: "HTML",
            });
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_promo_max") {
            const maxUses = Math.max(0, Math.floor(Number(text.replace(/[^\d]/g, "")) || 0));
            await setAdminState(kv, userId, { ...activeState, step: "adm_promo_exp", maxUses });
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              text: "📆 Введите дату окончания действия промокода в формате <code>ДД.ММ.ГГГГ</code> (например: <code>31.12.2026</code>) или <code>0</code> для бессрочного:",
              parse_mode: "HTML",
            });
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_promo_exp") {
            const expSec = parseDateInputToSec(text);
            if (expSec === null) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: "❌ Неверный формат даты. Введите дату как <code>31.12.2026</code> или <code>0</code>:",
                parse_mode: "HTML",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            await savePromo(kv, {
              code: activeState.code,
              type: activeState.promoType,
              value: activeState.value,
              maxUses: activeState.maxUses,
              usedBy: [],
              expireAt: expSec,
              createdAt: Math.floor(Date.now() / 1000),
            });
            const createdCode = activeState.code;
            await setAdminState(kv, userId, null);
            await sendAdminPromoCard(botToken, kv, chatId, createdCode);
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_promo_rename") {
            const newCode = sanitizePromoCode(text);
            if (!newCode) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: "❌ Некорректное имя промокода. Используйте латиницу и цифры:",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            const oldPromo = await getPromo(kv, activeState.oldCode);
            if (oldPromo) {
              await deletePromo(kv, oldPromo.code);
              await savePromo(kv, { ...oldPromo, code: newCode });
            }
            await setAdminState(kv, userId, null);
            await sendAdminPromoCard(botToken, kv, chatId, newCode);
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_bc_text") {
            if (!text) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: "❌ Отправьте текстовое сообщение для рассылки (или /cancel для отмены):",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            await setAdminState(kv, userId, null);
            const users = await getAllBotUsers(kv);
            if (!users.includes(String(userId))) users.push(String(userId));

            let okCount = 0;
            let failCount = 0;
            let lastErr = "";
            for (const targetUid of users) {
              const r = await sendBroadcastMessage(botToken, targetUid, text, null);
              if (r && r.ok) okCount++;
              else {
                failCount++;
                if (r?.description) lastErr = String(r.description);
              }
            }
            const errNote = lastErr ? `\n• Последняя ошибка: <code>${escHtml(lastErr)}</code>` : "";
            await sendScreen(
              botToken,
              kv,
              chatId,
              null,
              `✅ <b>Рассылка завершена!</b>\n\n• Получателей в базе: <b>${users.length}</b>\n• Доставлено: <b>${okCount}</b>\n• Ошибок: <b>${failCount}</b>${errNote}`,
              { inline_keyboard: [[{ text: "⬅️ В админ-меню", callback_data: "adm:home" }]] }
            );
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }

          if (activeState.step === "adm_bc_promo_text") {
            if (!text) {
              await tgApi(botToken, "sendMessage", {
                chat_id: chatId,
                text: "❌ Отправьте текстовое сообщение для рассылки промокода (или /cancel для отмены):",
              });
              return new Response(JSON.stringify({ ok: true }), { status: 200 });
            }
            const promoCode = sanitizePromoCode(activeState.promoCode);
            await setAdminState(kv, userId, null);
            const botUsername = await resolveBotUsername(botToken, env);
            const users = await getAllBotUsers(kv);
            if (!users.includes(String(userId))) users.push(String(userId));

            const btn = botUsername
              ? { text: `🎁 Активировать промокод ${promoCode}`, url: `https://t.me/${botUsername}?start=promo_${promoCode}` }
              : { text: `🎁 Активировать промокод ${promoCode}`, callback_data: `usepromo:${promoCode}` };
            const markup = { inline_keyboard: [[btn]] };

            let okCount = 0;
            let failCount = 0;
            let lastErr = "";
            for (const targetUid of users) {
              const r = await sendBroadcastMessage(botToken, targetUid, text, markup);
              if (r && r.ok) okCount++;
              else {
                failCount++;
                if (r?.description) lastErr = String(r.description);
              }
            }
            const errNote = lastErr ? `\n• Последняя ошибка: <code>${escHtml(lastErr)}</code>` : "";
            await sendScreen(
              botToken,
              kv,
              chatId,
              null,
              `✅ <b>Рассылка промокода <code>${escHtml(promoCode)}</code> завершена!</b>\n\n• Получателей в базе: <b>${users.length}</b>\n• Доставлено: <b>${okCount}</b>\n• Ошибок: <b>${failCount}</b>${errNote}`,
              { inline_keyboard: [[{ text: "⬅️ В админ-меню", callback_data: "adm:home" }]] }
            );
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
          }
        }
      }

      if (text.startsWith("/start")) {
        const parts = text.split(/\s+/);
        const startPayload = parts[1] ? String(parts[1]).trim() : "";
        const refMatch = startPayload.match(/^ref[_-]?(\d{5,})$/i);
        if (refMatch && kv && typeof kv.put === "function") {
          const refId = refMatch[1];
          if (refId !== String(userId)) {
            const existingRef = await kv.get(`tg:referred_by:${userId}`);
            if (!existingRef) {
              await kv.put(`tg:referred_by:${userId}`, refId);
            }
          }
        }

        const promoMatch = startPayload.match(/^promo[_-]?([A-Za-z0-9_-]+)$/i);
        if (promoMatch && kv && typeof kv.put === "function") {
          const pCode = sanitizePromoCode(promoMatch[1]);
          if (pCode) {
            await kv.put(`tg:pending_promo:${userId}`, pCode);
          }
        }

        await clearAgreementAccepted(kv, userId);
        const reqWithUser = Object.assign({}, { url: request.url, __tgUserId: userId });
        await fetchAdminIdsOnStart(kv, env, reqWithUser);
        await syncUserSubscriptionWithStorage(kv, msg.from);
        await sendAgreementScreen(botToken, kv, chatId, env, msgId);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      const agreed = await isAgreementAccepted(kv, userId);
      if (!agreed) {
        await sendAgreementScreen(botToken, kv, chatId, env, msgId);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      const subscribed = await checkChannelSubscribed(botToken, userId, env);
      if (!subscribed) {
        await sendChannelSubScreen(botToken, kv, chatId, env);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      await syncUserSubscriptionWithStorage(kv, msg.from);
      await sendMainMenu(botToken, kv, chatId, msg.from, env);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    if (update?.callback_query) {
      const cq = update.callback_query;
      const cqId = cq.id;
      const data = String(cq.data || "");
      const fromUser = cq.from;
      const userId = fromUser?.id;
      const chatId = cq.message?.chat?.id;

      if (!chatId || !userId) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      await registerBotUser(kv, fromUser);

      if (data === "accept_agreement") {
        await setAgreementAccepted(kv, userId);
        let promoNotice = "";
        if (kv && typeof kv.get === "function") {
          const pendingRefId = await kv.get(`tg:referred_by:${userId}`);
          if (pendingRefId) {
            await grantReferralBonus(botToken, kv, pendingRefId, fromUser);
          }
          const pendingPromo = await kv.get(`tg:pending_promo:${userId}`);
          if (pendingPromo) {
            if (typeof kv.delete === "function") await kv.delete(`tg:pending_promo:${userId}`);
            else await kv.put(`tg:pending_promo:${userId}`, "");
            const pRes = await applyPromoForUser(kv, fromUser, pendingPromo);
            promoNotice = pRes.ok ? `\n\n${pRes.message}` : `\n\n❌ ${pRes.error}`;
          }
        }
        await tgApi(botToken, "answerCallbackQuery", {
          callback_query_id: cqId,
          text: "✅ Соглашение принято",
        });

        if (promoNotice) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            text: promoNotice.trim(),
            parse_mode: "HTML",
          });
        }

        const subscribed = await checkChannelSubscribed(botToken, userId, env);
        if (!subscribed) {
          await sendChannelSubScreen(botToken, kv, chatId, env);
        } else {
          await syncUserSubscriptionWithStorage(kv, fromUser);
          await sendMainMenu(botToken, kv, chatId, fromUser, env);
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      const agreed = await isAgreementAccepted(kv, userId);
      if (!agreed) {
        await tgApi(botToken, "answerCallbackQuery", {
          callback_query_id: cqId,
          text: "Сначала примите соглашение",
          show_alert: false,
        });
        await sendAgreementScreen(botToken, kv, chatId, env);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      if (data === "check_channel") {
        const subscribed = await checkChannelSubscribed(botToken, userId, env);
        if (!subscribed) {
          await tgApi(botToken, "answerCallbackQuery", {
            callback_query_id: cqId,
            text: "❌ Вы ещё не подписались на канал",
            show_alert: true,
          });
          await sendChannelSubScreen(botToken, kv, chatId, env);
        } else {
          await tgApi(botToken, "answerCallbackQuery", {
            callback_query_id: cqId,
            text: "✅ Подписка на канал подтверждена!",
          });
          await syncUserSubscriptionWithStorage(kv, fromUser);
          await sendMainMenu(botToken, kv, chatId, fromUser, env);
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      const subscribed = await checkChannelSubscribed(botToken, userId, env);
      if (!subscribed) {
        await tgApi(botToken, "answerCallbackQuery", {
          callback_query_id: cqId,
          text: "Подпишитесь на канал для продолжения",
        });
        await sendChannelSubScreen(botToken, kv, chatId, env);
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cqId });

      if (data.startsWith("adm:")) {
        if (!isBotAdmin(userId, env)) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            text: "⛔️ Нет прав администратора.",
          });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        await setAdminState(kv, userId, null);

        if (data === "adm:home") {
          await sendAdminHome(botToken, kv, chatId);
        } else if (data.startsWith("adm:subs:")) {
          const pg = Number(data.slice(9)) || 0;
          await sendAdminSubsList(botToken, kv, chatId, pg);
        } else if (data === "adm:sub_new") {
          await setAdminState(kv, userId, { step: "adm_sub_new_name" });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            "➕ <b>Создание новой подписки</b>\n\nВведите название (имя или ID пользователя):",
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "adm:subs:0" }]] }
          );
        } else if (data.startsWith("adm:sub:")) {
          const tok = data.slice(8);
          await sendAdminSubCard(botToken, kv, chatId, tok, env, request);
        } else if (data.startsWith("adm:sub_tog:")) {
          const tok = sanitizeToken(data.slice(12));
          const sub = parseSubRecord(await kv.get(`sub:${tok}`), tok);
          if (sub) {
            sub.enabled = !sub.enabled;
            sub.updatedAt = Math.floor(Date.now() / 1000);
            await kv.put(`sub:${tok}`, JSON.stringify(sub));
          }
          await sendAdminSubCard(botToken, kv, chatId, tok, env, request);
        } else if (data.startsWith("adm:sub_days:")) {
          const parts = data.split(":");
          const tok = sanitizeToken(parts[2]);
          const deltaDays = Number(parts[3]) || 0;
          const sub = parseSubRecord(await kv.get(`sub:${tok}`), tok);
          if (sub && deltaDays !== 0) {
            const nowSec = Math.floor(Date.now() / 1000);
            const base = sub.expire > nowSec ? sub.expire : nowSec;
            sub.expire = Math.max(nowSec, base + deltaDays * 86400);
            if (deltaDays > 0) sub.enabled = true;
            sub.updatedAt = nowSec;
            await kv.put(`sub:${tok}`, JSON.stringify(sub));
          }
          await sendAdminSubCard(botToken, kv, chatId, tok, env, request);
        } else if (data.startsWith("adm:sub_devlim:")) {
          const parts = data.split(":");
          const tok = sanitizeToken(parts[2]);
          const delta = Number(parts[3]) || 0;
          const sub = parseSubRecord(await kv.get(`sub:${tok}`), tok);
          if (sub) {
            sub.deviceLimit = Math.max(0, (Number(sub.deviceLimit) || 0) + delta);
            sub.updatedAt = Math.floor(Date.now() / 1000);
            await kv.put(`sub:${tok}`, JSON.stringify(sub));
          }
          await sendAdminSubCard(botToken, kv, chatId, tok, env, request);
        } else if (data.startsWith("adm:sub_clrdev:")) {
          const tok = sanitizeToken(data.slice(15));
          const sub = parseSubRecord(await kv.get(`sub:${tok}`), tok);
          if (sub) {
            sub.devices = [];
            sub.updatedAt = Math.floor(Date.now() / 1000);
            await kv.put(`sub:${tok}`, JSON.stringify(sub));
          }
          await sendAdminSubCard(botToken, kv, chatId, tok, env, request);
        } else if (data.startsWith("adm:sub_del:")) {
          const tok = sanitizeToken(data.slice(12));
          if (tok) {
            if (typeof kv.delete === "function") await kv.delete(`sub:${tok}`);
            else await kv.put(`sub:${tok}`, "");
          }
          await sendAdminSubsList(botToken, kv, chatId, 0);
        } else if (data === "adm:promos") {
          await sendAdminPromosMenu(botToken, kv, chatId);
        } else if (data === "adm:promo_new") {
          await setAdminState(kv, userId, { step: "adm_promo_code" });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            "➕ <b>Создание промокода</b>\n\nВведите код промокода (например: <code>WINTER2026</code>):",
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "adm:promos" }]] }
          );
        } else if (data.startsWith("adm:promo_type:")) {
          const pType = data.slice(15) === "discount" ? "discount" : "days";
          const st = await getAdminState(kv, userId);
          await setAdminState(kv, userId, {
            step: "adm_promo_val",
            code: st?.code || `PROMO_${Math.floor(Math.random() * 9000 + 1000)}`,
            promoType: pType,
          });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            pType === "discount"
              ? "💸 Введите размер скидки в процентах (от 1 до 100):"
              : "📅 Введите количество бесплатных дней (например: <code>7</code> или <code>14</code>):",
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "adm:promos" }]] }
          );
        } else if (data.startsWith("adm:promo_ren:")) {
          const oldCode = sanitizePromoCode(data.slice(14));
          await setAdminState(kv, userId, { step: "adm_promo_rename", oldCode });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            `✏️ Введите новое название для промокода <code>${escHtml(oldCode)}</code>:`,
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: `adm:promo:${oldCode}` }]] }
          );
        } else if (data.startsWith("adm:promo_del:")) {
          const code = sanitizePromoCode(data.slice(14));
          await deletePromo(kv, code);
          await sendAdminPromosMenu(botToken, kv, chatId);
        } else if (data.startsWith("adm:promo:")) {
          const code = sanitizePromoCode(data.slice(10));
          await sendAdminPromoCard(botToken, kv, chatId, code);
        } else if (data === "adm:bc") {
          await sendAdminBroadcastMenu(botToken, kv, chatId);
        } else if (data === "adm:bc_text") {
          await setAdminState(kv, userId, { step: "adm_bc_text" });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            "✉️ <b>Обычная рассылка</b>\n\nОтправьте текст сообщения, который получат все пользователи бота:",
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "adm:bc" }]] }
          );
        } else if (data === "adm:bc_promo_pick") {
          const promos = await listPromos(kv);
          if (!promos.length) {
            await sendScreen(
              botToken,
              kv,
              chatId,
              null,
              "⚠️ Сначала создайте хотя бы один промокод в разделе «🎟 Промокоды».",
              {
                inline_keyboard: [
                  [{ text: "➕ Создать промокод", callback_data: "adm:promo_new" }],
                  [{ text: "⬅️ Назад", callback_data: "adm:bc" }],
                ],
              }
            );
          } else {
            const rows = promos.map((p) => {
              const desc = p.type === "discount" ? `-${p.value}%` : `+${p.value} дн.`;
              return [{ text: `🎟 ${p.code} (${desc})`, callback_data: `adm:bc_promo_set:${p.code}` }];
            });
            rows.push([{ text: "⬅️ Назад", callback_data: "adm:bc" }]);
            await sendScreen(
              botToken,
              kv,
              chatId,
              null,
              "🎟 <b>Рассылка промокода</b>\n\nВыберите промокод, для которого будет создана кнопка активации:",
              { inline_keyboard: rows }
            );
          }
        } else if (data.startsWith("adm:bc_promo_set:")) {
          const pCode = sanitizePromoCode(data.slice(17));
          await setAdminState(kv, userId, { step: "adm_bc_promo_text", promoCode: pCode });
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            `🎟 Выбран промокод: <code>${escHtml(pCode)}</code>\n\nНапишите текст рассылки. Под сообщением автоматически добавится кнопка активации этого промокода:`,
            { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "adm:bc" }]] }
          );
        }

        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }

      if (data === "menu") {
        await setAdminState(kv, userId, null);
        await sendMainMenu(botToken, kv, chatId, fromUser, env);
      } else if (data === "enter_promo") {
        await setAdminState(kv, userId, { step: "user_enter_promo" });
        await sendScreen(
          botToken,
          kv,
          chatId,
          null,
          "🎟 <b>Активация промокода</b>\n\nОтправьте промокод ответным сообщением:",
          { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu" }]] }
        );
      } else if (data.startsWith("usepromo:")) {
        const pCode = sanitizePromoCode(data.slice(9));
        const res = await applyPromoForUser(kv, fromUser, pCode);
        await sendScreen(
          botToken,
          kv,
          chatId,
          null,
          res.ok ? res.message : `❌ ${res.error}`,
          {
            inline_keyboard: [
              [{ text: res.type === "discount" ? "💳 К тарифам" : "🔑 Моя подписка", callback_data: res.type === "discount" ? "tariffs" : "my_sub" }],
              [{ text: "⬅️ В главное меню", callback_data: "menu" }],
            ],
          }
        );
      } else if (data === "referral") {
        await sendReferralScreen(botToken, kv, chatId, fromUser, env);
      } else if (data === "my_sub") {
        await sendMySubscriptionScreen(botToken, kv, chatId, fromUser, env, request);
      } else if (data === "trial") {
        const res = await createTrialSubscription(kv, fromUser);
        if (res.trialAlreadyUsed) {
          await sendScreen(
            botToken,
            kv,
            chatId,
            IMG_TARIFFS,
            "⚠️ <b>Пробный период уже был использован ранее.</b>\n\nВы можете выбрать любой подходящий тариф:",
            {
              inline_keyboard: [
                [{ text: "💳 Выбрать тариф", callback_data: "tariffs" }],
                [{ text: "⬅️ В главное меню", callback_data: "menu" }],
              ],
            }
          );
        } else if (res.alreadyActive) {
          await sendMySubscriptionScreen(botToken, kv, chatId, fromUser, env, request);
        } else if (res.ok) {
          await sendMySubscriptionScreen(botToken, kv, chatId, fromUser, env, request);
        } else {
          await sendScreen(
            botToken,
            kv,
            chatId,
            null,
            "❌ Не удалось активировать пробный период. Обратитесь в поддержку.",
            { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu" }]] }
          );
        }
      } else if (data === "tariffs") {
        await sendTariffsScreen(botToken, kv, chatId, fromUser);
      } else if (data.startsWith("buy:")) {
        const planId = data.slice(4);
        await sendPlanInvoiceScreen(botToken, kv, chatId, fromUser, planId, env);
      } else if (data === "devices") {
        await sendDevicesScreen(botToken, kv, chatId, fromUser);
      } else if (data.startsWith("deldev:")) {
        const idx = Number(data.slice(7));
        const sub = await getUserSubscription(kv, userId, fromUser);
        if (sub && Array.isArray(sub.devices) && Number.isInteger(idx) && sub.devices[idx]) {
          sub.devices.splice(idx, 1);
          sub.updatedAt = Math.floor(Date.now() / 1000);
          await kv.put(`sub:${sub.token}`, JSON.stringify(sub));
        }
        await sendDevicesScreen(botToken, kv, chatId, fromUser);
      }

      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error("handleTelegramWebhook error:", err);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }
}