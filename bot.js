import { SERVERS, getServers } from "./servers.js";

const DEFAULT_DEVICE_LIMIT = 3;
const EXTRA_DEVICE_PRICE_RUB_PER_MONTH = 10;
const TRIAL_DAYS = 7;
const REFERRAL_INVITER_DAYS = 7;
const REFERRAL_FRIEND_BONUS_DAYS = 7;
const ADMIN_PASS = "18032014";
const ADMIN_SESSION_TTL_SEC = 6 * 60 * 60;
const SERVER_PING_SETTINGS_KEY = "config:server_ping_ranges_v1";
const PROMOS_ENABLED_KEY = "config:promos_enabled_v1";
const CUSTOM_PROMOS_INDEX_KEY = "config:custom_promos_index_v1";
const BOT_RESTART_EPOCH_KEY = "config:bot_restart_epoch_v1";
const TRIAL_IDLE_MILESTONE_MINUTES = [30, 180, 720];
const TRIAL_IDLE_DAILY_SECONDS = 86400;

const CHANNEL_CHECK_MEM_CACHE = new Map();
const BOT_ADMIN_MEM_CACHE = new Map();

const TARIFFS = {
  "1m": { code: "1m", title: "1 месяц", days: 30, totalRub: 80 },
  "3m": { code: "3m", title: "3 месяца", days: 90, totalRub: 210 },
  "6m": { code: "6m", title: "6 месяцев", days: 180, totalRub: 400 },
  "12m": { code: "12m", title: "12 месяцев", days: 365, totalRub: 750 }
};

const DEVICE_ADDONS = [
  { count: 1, label: "+1 устройство", rubPerMonth: 10 },
  { count: 2, label: "+2 устройства", rubPerMonth: 20 },
  { count: 3, label: "+3 устройства", rubPerMonth: 30 }
];

const PROMO_MAX_ACTIVATIONS = 50;
const PROMO_MONTHS = {
  JANUARY: 1,
  FEBRUARY: 2,
  MARCH: 3,
  APRIL: 4,
  MAY: 5,
  JUNE: 6,
  JULY: 7,
  AUGUST: 8,
  SEPTEMBER: 9,
  OCTOBER: 10,
  NOVEMBER: 11,
  DECEMBER: 12
};

const PROMOS = {
  FREEDECEMBER: {
    code: "FREEDECEMBER",
    minDays: 30,
    maxDays: 30,
    monthNumber: 12,
    expiresAt: Math.floor(new Date("2026-12-31T23:59:59+03:00").getTime() / 1000),
    maxActivations: PROMO_MAX_ACTIVATIONS,
    description: "30 дней подписки бесплатно"
  },
  DECEMBER50: {
    code: "DECEMBER50",
    discountPercent: 50,
    monthNumber: 12,
    expiresAt: Math.floor(new Date("2026-12-31T23:59:59+03:00").getTime() / 1000),
    maxActivations: PROMO_MAX_ACTIVATIONS,
    description: "скидка 50% на покупку подписки"
  }
};

function parsePromoCodeDefinition(rawCode) {
  const code = String(rawCode || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  if (!code) return null;

  if (PROMOS[code]) {
    return {
      ...PROMOS[code],
      code,
      monthNumber: PROMOS[code].monthNumber || null,
      maxActivations: PROMOS[code].maxActivations || PROMO_MAX_ACTIVATIONS
    };
  }

  const m = code.match(
    /^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)(10|20|30|50|\d{1,3})$/
  );
  if (!m) return null;

  const monthName = m[1];
  const discountPercent = Number(m[2]);
  if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 100) {
    return null;
  }

  return {
    code,
    discountPercent,
    monthNumber: PROMO_MONTHS[monthName] || null,
    expiresAt: Math.floor(new Date("2026-12-31T23:59:59+03:00").getTime() / 1000),
    maxActivations: PROMO_MAX_ACTIVATIONS,
    description: `скидка ${discountPercent}% на покупку подписки`
  };
}

function customPromoRecordKey(code) {
  return `custom_promo:${code}`;
}

function promoDisabledKey(code) {
  return `promo_disabled:${code}`;
}

function adminPromoInputKey(userId) {
  return `admin_promo_input:${userId}`;
}

async function listCustomPromoCodes(env) {
  const kv = store(env);
  if (!kv) return [];
  const rawList = await kv.get(CUSTOM_PROMOS_INDEX_KEY, "json").catch(() => null);
  const codes = Array.isArray(rawList) ? rawList : [];
  const validCodes = [];
  for (const raw of codes) {
    const clean = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!clean) continue;
    const rec = await kv.get(customPromoRecordKey(clean), "json").catch(() => null);
    if (rec && rec.code) validCodes.push(rec.code);
  }
  return Array.from(new Set(validCodes));
}

async function saveCustomPromoIndex(env, codes) {
  const kv = store(env);
  if (!kv) return;
  const unique = Array.from(new Set((codes || []).map((c) => String(c || "").trim().toUpperCase()).filter(Boolean)));
  await kv.put(CUSTOM_PROMOS_INDEX_KEY, JSON.stringify(unique)).catch(() => {});
}

async function createOrUpdateCustomPromo(env, rawCode, rawDiscountPercent, rawMaxActivations = PROMO_MAX_ACTIVATIONS) {
  const kv = store(env);
  if (!kv) return { ok: false, error: "KV-хранилище не подключено." };

  const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!code || code.length < 2 || code.length > 32) {
    return { ok: false, error: "Некорректный код промокода (используйте латиницу, цифры, _ или -, от 2 до 32 символов)." };
  }

  const discountPercent = Number(rawDiscountPercent);
  if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 100) {
    return { ok: false, error: "Укажите скидку в процентах от 1 до 100." };
  }

  const maxActivations = Math.max(1, Math.min(50, Math.round(Number(rawMaxActivations) || PROMO_MAX_ACTIVATIONS)));
  const monthMatch = code.match(/^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)/);
  const record = {
    code,
    discountPercent: Math.round(discountPercent),
    monthNumber: monthMatch ? PROMO_MONTHS[monthMatch[1]] : null,
    expiresAt: Math.floor(new Date("2026-12-31T23:59:59+03:00").getTime() / 1000),
    maxActivations,
    description: `скидка ${Math.round(discountPercent)}% на покупку подписки`,
    createdAt: Date.now()
  };

  await kv.put(customPromoRecordKey(code), JSON.stringify(record));
  await kv.delete(promoDisabledKey(code)).catch(() => {});

  const indexCodes = await listCustomPromoCodes(env);
  if (!indexCodes.includes(code)) {
    indexCodes.push(code);
    await saveCustomPromoIndex(env, indexCodes);
  }

  return { ok: true, promo: record };
}

async function deleteCustomPromo(env, rawCode) {
  const kv = store(env);
  if (!kv) return false;
  const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!code) return false;
  await kv.delete(customPromoRecordKey(code)).catch(() => {});
  await kv.delete(promoDisabledKey(code)).catch(() => {});
  const indexCodes = await listCustomPromoCodes(env);
  await saveCustomPromoIndex(env, indexCodes.filter((c) => c !== code));
  return true;
}

async function isPromoIndividuallyDisabled(env, code) {
  const kv = store(env);
  if (!kv) return false;
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return false;
  const val = await kv.get(promoDisabledKey(clean)).catch(() => null);
  return val === "1" || val === "true";
}

async function setPromoIndividuallyDisabled(env, code, disabled) {
  const kv = store(env);
  if (!kv) return false;
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return false;
  if (disabled) {
    await kv.put(promoDisabledKey(clean), "1").catch(() => {});
  } else {
    await kv.delete(promoDisabledKey(clean)).catch(() => {});
  }
  return true;
}

async function resolvePromoForRedemption(env, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!code) return null;

  const kv = store(env);
  if (kv) {
    const customRec = await kv.get(customPromoRecordKey(code), "json").catch(() => null);
    if (customRec && customRec.code) {
      return {
        ...customRec,
        code,
        maxActivations: Math.min(PROMO_MAX_ACTIVATIONS, Number(customRec.maxActivations || PROMO_MAX_ACTIVATIONS)),
        isCustom: true
      };
    }
  }

  const builtIn = parsePromoCodeDefinition(code);
  if (!builtIn) return null;
  return { ...builtIn, isCustom: false };
}

async function collectAllPromosForMenu(env) {
  const items = [];
  const seen = new Set();

  for (const code of Object.keys(PROMOS)) {
    const p = PROMOS[code];
    seen.add(code);
    const usedCount = await getPromoActivationCount(env, code);
    const disabled = await isPromoIndividuallyDisabled(env, code);
    items.push({
      code,
      discountPercent: p.discountPercent || null,
      maxActivations: p.maxActivations || PROMO_MAX_ACTIVATIONS,
      usedCount,
      disabled,
      isCustom: false
    });
  }

  const customCodes = await listCustomPromoCodes(env);
  const kv = store(env);
  for (const code of customCodes) {
    if (seen.has(code)) continue;
    seen.add(code);
    const rec = kv ? await kv.get(customPromoRecordKey(code), "json").catch(() => null) : null;
    const usedCount = await getPromoActivationCount(env, code);
    const disabled = await isPromoIndividuallyDisabled(env, code);
    items.push({
      code,
      discountPercent: rec?.discountPercent || null,
      maxActivations: rec?.maxActivations || PROMO_MAX_ACTIVATIONS,
      usedCount,
      disabled,
      isCustom: true
    });
  }

  return items;
}

function getPromoActivationCountKey(promoCode) {
  return `promo_activations_count:${promoCode}`;
}

async function isPromosEnabled(env) {
  const kv = store(env);
  if (!kv) return true;
  const val = await kv.get(PROMOS_ENABLED_KEY).catch(() => null);
  return val === "0" || val === "false" ? false : true;
}

async function setPromosEnabled(env, enabled) {
  const kv = store(env);
  if (!kv) return Boolean(enabled);
  const next = Boolean(enabled);
  await kv.put(PROMOS_ENABLED_KEY, next ? "1" : "0").catch(() => {});
  return next;
}

async function getPromoActivationCount(env, promoCode) {
  const kv = store(env);
  if (!kv) return 0;
  const val = Number((await kv.get(getPromoActivationCountKey(promoCode))) || 0);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function getCurrentMoscowMonthNumber() {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Moscow",
      month: "numeric"
    }).formatToParts(new Date());
    const monthPart = parts.find((p) => p.type === "month");
    const n = Number(monthPart?.value);
    if (Number.isFinite(n) && n >= 1 && n <= 12) return n;
  } catch (_) {}
  return new Date().getUTCMonth() + 1;
}

function buildSeasonalOrGiftPromoBody(promoObj) {
  const monthNum = Number(promoObj?.monthNumber) || getCurrentMoscowMonthNumber();
  const seasonStartMap = {
    3: "весны",
    6: "лета",
    9: "осени",
    12: "зимы"
  };

  if (seasonStartMap[monthNum]) {
    const seasonGenitive = seasonStartMap[monthNum];
    return (
      `Мы подготовили для вас специальный бонус в честь начала ${seasonGenitive} в WLVPN. ` +
      `Активируйте промокод, чтобы забрать выгодные условия для быстрого и стабильного подключения. ` +
      `Предложение ограничено по числу активаций, поэтому успейте применить его прямо сейчас.`
    );
  }

  return (
    `Мы подготовили для вас небольшой подарок от команды WLVPN, чтобы сделать подключение ещё приятнее. ` +
    `Активируйте промокод, чтобы воспользоваться бонусом при оформлении или продлении доступа. ` +
    `Количество активаций ограничено, поэтому лучше активировать его как можно скорее.`
  );
}

function buildDisappearingPromoText(code, promoObj = null) {
  const cleanCode = String(code || "").trim();
  const resolvedPromo = promoObj || parsePromoCodeDefinition(cleanCode);
  const maskedCode =
    cleanCode.length <= 2
      ? "•".repeat(Math.max(2, cleanCode.length))
      : `${cleanCode.slice(0, 2)}${"•".repeat(Math.max(3, cleanCode.length - 3))}${cleanCode.slice(-1)}`;
  const bodyText = buildSeasonalOrGiftPromoBody(resolvedPromo);

  return (
    `${bodyText}\n\n` +
    `<b>🎁 Промокод:</b> <tg-spoiler>${maskedCode}</tg-spoiler>\n` +
    `<i>Код скрыт и исчезает после появления — нажмите кнопку ниже, чтобы активировать его сразу.</i>`
  );
}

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

function cleanServerDisplayName(remarks, fallbackIndex) {
  const raw = String(remarks || "").trim();
  if (!raw) return `Сервер #${fallbackIndex + 1}`;
  const stripped = raw
    .replace(/^(?:[\u{1F1E6}-\u{1F1FF}]{2}|[\u{2600}-\u{27BF}]|[\u{1F300}-\u{1FAFF}])[\s\-–—•·]*/gu, "")
    .trim();
  return stripped || raw;
}

function inferServerTag(remarks, index) {
  const s = String(remarks || "").toLowerCase();
  if (s.includes("авто")) return "AUTO";
  if (s.includes("финлянд")) return "FI";
  if (s.includes("нидерланд")) return "NL";
  if (s.includes("росси") || s.includes("youtube")) return "RU";
  if (s.includes("герман")) return "DE";
  if (s.includes("польш")) return "PL";
  if (s.includes("испан")) return "ES";
  if (s.includes("белый список") && (s.includes("#2") || s.includes("резерв"))) return "WL-2";
  if (s.includes("белый список")) return "WL-1";
  return `SRV-${index + 1}`;
}

function buildServerStatusItems() {
  let sourceList = [];
  try {
    sourceList = typeof getServers === "function" ? getServers() : Array.isArray(SERVERS) ? SERVERS : [];
  } catch (_) {
    sourceList = Array.isArray(SERVERS) ? SERVERS : [];
  }

  return sourceList.map((cfg, index) => {
    const remarks = String(cfg?.remarks || `Сервер #${index + 1}`).trim();
    return {
      remarks,
      name: cleanServerDisplayName(remarks, index),
      tag: inferServerTag(remarks, index),
      minMs: 20,
      maxMs: 90
    };
  });
}

const SERVER_STATUS_ITEMS = buildServerStatusItems();

const MODEL_NAME_MAP = {
  "ELN-L09": "Honor Pad X9",
  "ELN-W09": "Honor Pad X9 Wi-Fi",
  "HEY-W09": "Honor Pad 8",
  "HAY-W09": "Honor Pad 9",
  "AGM3-L09HN": "Honor Pad X8",
  "AGM3-W09HN": "Honor Pad X8 Wi-Fi",
  "ALI-NX1": "Honor X9b",
  "RMO-NX1": "Honor X9a",
  "CTR-LX1": "Honor X8a",
  "TFY-LX1": "Honor X8",
  "ANY-NX1": "Honor Magic4 Lite",
  "PGT-N19": "Honor Magic5 Pro",
  "BVL-N49": "Honor Magic6 Pro",
  "REA-NX9": "Honor 90",
  "NTH-NX9": "Honor 50",
  "FNE-NX9": "Honor 70",
  "ABR-LX1": "Huawei P50 Pro",
  "JAD-LX9": "Huawei P50 Pro",
  "LNA-LX9": "Huawei P60 Pro",
  "FOA-LX9": "Huawei Nova 11i",
  "NCO-LX1": "Huawei Nova 10 SE",
  "NAM-LX9": "Huawei Nova Y70",
  "EVE-LX9": "Huawei Nova Y90",
  "IPHONE12,1": "iPhone 11",
  "IPHONE12,3": "iPhone 11 Pro",
  "IPHONE12,5": "iPhone 11 Pro Max",
  "IPHONE12,8": "iPhone SE (2-го поколения)",
  "IPHONE13,1": "iPhone 12 mini",
  "IPHONE13,2": "iPhone 12",
  "IPHONE13,3": "iPhone 12 Pro",
  "IPHONE13,4": "iPhone 12 Pro Max",
  "IPHONE14,2": "iPhone 13 Pro",
  "IPHONE14,3": "iPhone 13 Pro Max",
  "IPHONE14,4": "iPhone 13 mini",
  "IPHONE14,5": "iPhone 13",
  "IPHONE14,6": "iPhone SE (3-го поколения)",
  "IPHONE14,7": "iPhone 14",
  "IPHONE14,8": "iPhone 14 Plus",
  "IPHONE15,2": "iPhone 14 Pro",
  "IPHONE15,3": "iPhone 14 Pro Max",
  "IPHONE15,4": "iPhone 15",
  "IPHONE15,5": "iPhone 15 Plus",
  "IPHONE16,1": "iPhone 15 Pro",
  "IPHONE16,2": "iPhone 15 Pro Max",
  "IPHONE17,1": "iPhone 16 Pro",
  "IPHONE17,2": "iPhone 16 Pro Max",
  "IPHONE17,3": "iPhone 16",
  "IPHONE17,4": "iPhone 16 Plus",
  "SM-A145F": "Samsung Galaxy A14",
  "SM-A155F": "Samsung Galaxy A15",
  "SM-A245F": "Samsung Galaxy A24",
  "SM-A256E": "Samsung Galaxy A25 5G",
  "SM-A346E": "Samsung Galaxy A34 5G",
  "SM-A356E": "Samsung Galaxy A35 5G",
  "SM-A525F": "Samsung Galaxy A52",
  "SM-A536E": "Samsung Galaxy A53 5G",
  "SM-A546E": "Samsung Galaxy A54 5G",
  "SM-A556E": "Samsung Galaxy A55 5G",
  "SM-S901B": "Samsung Galaxy S22",
  "SM-S908B": "Samsung Galaxy S22 Ultra",
  "SM-S911B": "Samsung Galaxy S23",
  "SM-S916B": "Samsung Galaxy S23+",
  "SM-S918B": "Samsung Galaxy S23 Ultra",
  "SM-S921B": "Samsung Galaxy S24",
  "SM-S926B": "Samsung Galaxy S24+",
  "SM-S928B": "Samsung Galaxy S24 Ultra",
  "SM-X210": "Samsung Galaxy Tab A9+",
  "SM-X216B": "Samsung Galaxy Tab A9+ 5G",
  "SM-X510": "Samsung Galaxy Tab S9 FE",
  "23021RAA2Y": "Redmi Note 12 4G",
  "23028RA60L": "Redmi Note 12 4G",
  "22101316G": "Redmi Note 12 Pro 5G",
  "23129RAA4G": "Redmi Note 13 4G",
  "2312DRA50G": "Redmi Note 13 Pro 5G",
  "23090RA98G": "Redmi Note 13 Pro+ 5G",
  "23124RA7EO": "Redmi Note 13",
  "23076RN4BI": "Redmi 12 5G",
  "23053RN02Y": "Redmi 12",
  "23106RN0DA": "Redmi 13C",
  "22101320G": "POCO X5 Pro 5G",
  "23122PCD1G": "POCO X6 5G",
  "2311DRK48G": "POCO X6 Pro 5G",
  "23049PCD8G": "POCO F5",
  "24069PC21G": "POCO F6",
  "23113RKC6G": "POCO F6 Pro",
  "2211133G": "Xiaomi 13",
  "2210132G": "Xiaomi 13 Pro",
  "23127PN0CG": "Xiaomi 14",
  "23078PND5G": "Xiaomi 13T Pro",
  "2306EPN60G": "Xiaomi 13T",
  "23073RPBFG": "Redmi Pad SE",
  "I2505": "Vivo iQOO Z10R 5G",
  "I2218": "Vivo iQOO Z9",
  "V2250": "Vivo V27",
  "V2318": "Vivo V30",
  "RMX3710": "Realme C55",
  "RMX3830": "Realme Note 50",
  "RMX3840": "Realme 12 Pro+",
  "RMX3741": "Realme 11 Pro+"
};

function resolveDeviceModelName(rawModel, rawBrand = "") {
  const modelStr = String(rawModel || "").trim();
  const brandStr = String(rawBrand || "").trim();
  if (!modelStr && !brandStr) return "";

  const normalizedCode = modelStr
    .toUpperCase()
    .replace(/\s*-\s*/g, "-")
    .replace(/^(HONOR|HUAWEI|SAMSUNG|XIAOMI|REDMI|POCO|REALME|VIVO|IQOO|APPLE)\s+/i, "")
    .trim();

  if (MODEL_NAME_MAP[normalizedCode]) return MODEL_NAME_MAP[normalizedCode];
  const compactCode = normalizedCode.replace(/\s+/g, "");
  if (MODEL_NAME_MAP[compactCode]) return MODEL_NAME_MAP[compactCode];

  if (brandStr && modelStr) {
    if (modelStr.toLowerCase().startsWith(brandStr.toLowerCase())) return modelStr;
    return `${brandStr} ${modelStr}`;
  }
  return modelStr || brandStr;
}

const chatQueues = new Map();

function enqueueChatTask(chatId, taskFn) {
  const key = String(chatId);
  const prev = chatQueues.get(key) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(taskFn)
    .finally(() => {
      if (chatQueues.get(key) === next) chatQueues.delete(key);
    });
  chatQueues.set(key, next);
  return next;
}

function store(env) {
  return env?.SUBS || env?.KV || null;
}

function getBotToken(env) {
  return env?.BOT_TOKEN || "";
}

function getAdminUsername(env) {
  return (env?.CARD_ADMIN_USERNAME || "snokyu").replace(/^@/, "");
}

function getDeviceLimit(env) {
  const n = Number(env?.DEFAULT_DEVICE_LIMIT);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_DEVICE_LIMIT;
}

function getRequiredChannel(env) {
  const hasCustomId = Boolean(String(env?.REQUIRED_CHANNEL_ID || env?.CHANNEL_ID || "").trim());
  const hasCustomUrl = Boolean(String(env?.REQUIRED_CHANNEL_URL || env?.CHANNEL_URL || "").trim());
  if (!hasCustomId && !hasCustomUrl) return { ...DEFAULT_CHANNEL };

  const rawId = String(env?.REQUIRED_CHANNEL_ID || env?.CHANNEL_ID || "").trim();
  const rawUrl = String(env?.REQUIRED_CHANNEL_URL || env?.CHANNEL_URL || "").trim();
  let chatId = rawId;
  let url = rawUrl;

  if (!chatId && url) {
    const m = url.match(/t\.me\/([a-zA-Z0-9_]{3,32})$/i);
    if (m && !m[1].startsWith("+")) chatId = `@${m[1]}`;
  } else if (chatId && !chatId.startsWith("-") && !chatId.startsWith("@")) {
    chatId = `@${chatId}`;
  }

  if (!url && chatId && chatId.startsWith("@")) url = `https://t.me/${chatId.slice(1)}`;
  return { chatId: chatId || DEFAULT_CHANNEL.chatId, url: url || DEFAULT_CHANNEL.url };
}

function isMemberStatus(status, userObj) {
  const allowedStatuses = ["creator", "administrator", "member", "restricted"];
  if (allowedStatuses.includes(status)) return true;
  if (userObj && userObj.is_bot && status !== "left" && status !== "kicked" && status !== "banned") return true;
  return false;
}

async function checkBotIsChannelAdmin(botToken, channelChatId, forceRefresh = false) {
  const cacheKey = `${botToken}:${channelChatId}`;
  const now = Date.now();
  const cached = BOT_ADMIN_MEM_CACHE.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.value;
  }

  const meRes = await tgApi(botToken, "getMe", {});
  const botId = meRes?.result?.id;
  if (!botId) return false;
  const botMemberRes = await tgApi(botToken, "getChatMember", { chat_id: channelChatId, user_id: Number(botId) });
  if (!botMemberRes?.ok) return false;
  const botStatus = botMemberRes.result?.status;
  const isAdmin = botStatus === "administrator" || botStatus === "creator";

  BOT_ADMIN_MEM_CACHE.set(cacheKey, { value: isAdmin, expiresAt: now + 120_000 });
  return isAdmin;
}

async function checkChannelSubscribed(botToken, env, userId, forceRefresh = false) {
  const channel = getRequiredChannel(env);
  if (!channel) return { ok: true, channel: null, botAdmin: true };

  const memKey = `${channel.chatId}:${userId}`;
  const now = Date.now();
  const memHit = CHANNEL_CHECK_MEM_CACHE.get(memKey);
  if (!forceRefresh && memHit && memHit.expiresAt > now) {
    return memHit.value;
  }

  const botAdmin = await checkBotIsChannelAdmin(botToken, channel.chatId, forceRefresh);
  if (!botAdmin) {
    const resObj = { ok: false, channel, botAdmin: false, reason: "bot_not_admin" };
    CHANNEL_CHECK_MEM_CACHE.set(memKey, { value: resObj, expiresAt: now + 20_000 });
    return resObj;
  }

  const res = await tgApi(botToken, "getChatMember", { chat_id: channel.chatId, user_id: Number(userId) });
  if (!res?.ok) {
    const resObj = { ok: false, channel, botAdmin: true, reason: "member_not_found" };
    CHANNEL_CHECK_MEM_CACHE.set(memKey, { value: resObj, expiresAt: now + 20_000 });
    return resObj;
  }

  const status = res.result?.status;
  const userObj = res.result?.user;
  const subscribed = isMemberStatus(status, userObj);
  const resObj = {
    ok: subscribed,
    channel,
    botAdmin: true,
    isBotMember: Boolean(userObj?.is_bot && subscribed),
    status,
    reason: subscribed ? "subscribed" : "not_subscribed"
  };

  CHANNEL_CHECK_MEM_CACHE.set(memKey, { value: resObj, expiresAt: now + (subscribed ? 90_000 : 15_000) });
  return resObj;
}

function isBotAdmin(env, from) {
  if (!from) return false;
  const adminIds = String(env?.ADMIN_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (adminIds.length > 0 && adminIds.includes(String(from.id))) return true;
  const adminUser = getAdminUsername(env).toLowerCase();
  return Boolean(from.username && from.username.toLowerCase() === adminUser);
}

async function isAdminAuthorized(env, from, hasPasswordInCmd = false) {
  if (isBotAdmin(env, from)) return true;
  const kv = store(env);
  const uid = from?.id ? String(from.id) : "";
  if (hasPasswordInCmd) {
    if (kv && uid) {
      await kv.put(`admin_auth:${uid}`, "1", { expirationTtl: ADMIN_SESSION_TTL_SEC }).catch(() => {});
    }
    return true;
  }
  if (kv && uid) {
    const sess = await kv.get(`admin_auth:${uid}`).catch(() => null);
    if (sess === "1") return true;
  }
  return false;
}

function parseAdminCommandWithPass(text = "") {
  const parts = String(text || "").trim().split(/\s+/);
  const cmd = (parts[0] || "").split("@")[0].toLowerCase();
  const args = parts.slice(1);

  let hasPass = false;
  let cleanArgs = args;

  if (args[0] === ADMIN_PASS) {
    hasPass = true;
    cleanArgs = args.slice(1);
  } else if (args[1] === ADMIN_PASS) {
    hasPass = true;
    cleanArgs = [args[0], ...args.slice(2)];
  }

  return { cmd, hasPass, args: cleanArgs, rawText: text };
}

function getAdminPanelKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "📣 Рассылка", callback_data: "adm_help_rassilka" },
        { text: "🎁 Выдать дни / промо", callback_data: "adm_help_setpromo" }
      ],
      [
        { text: "🎟 Меню промокодов", callback_data: "adm_promos" },
        { text: "👥 Аккаунты", callback_data: "adm_accounts" }
      ],
      [
        { text: "📊 Статистика", callback_data: "adm_stats" },
        { text: "🔑 Подписки / ключи", callback_data: "adm_subs" }
      ],
      [
        { text: "🚫 Бан / разбан", callback_data: "adm_help_ban" },
        { text: "⚙️ Пинг серверов", callback_data: "adm_servs" }
      ],
      [
        { text: "📡 Вебхук / Debug", callback_data: "adm_webhook_menu" },
        { text: "🔄 Перезагрузить бота", callback_data: "adm_restart" }
      ],
      [
        { text: "📋 Все команды", callback_data: "adm_commands" },
        { text: "🚪 Выйти из админки", callback_data: "adm_logout" }
      ]
    ]
  };
}

function getAdminCommandsHelpText() {
  return [
    "<b>🛡 Панель управления WLVPN (пароль: <code>18032014</code>)</b>",
    "",
    "• <code>/admin 18032014</code> — открыть админ-панель и авторизовать сессию",
    "• <code>/restart 18032014</code> — перезагрузить бота и сбросить кэши",
    "• <code>/promomenu 18032014</code> — меню включения/выключения промокодов",
    "• <code>/setpromo 18032014 [дни]</code> — начислить/убавить дни всем активным подпискам",
    "• <code>/rassilka 18032014 [сообщение]</code> — отправить сообщение всем пользователям",
    "• <code>/promo 18032014 [код]</code> — рассылка промокода с кнопкой (лимит 50 активаций)",
    "• <code>/accounts 18032014 [поиск/лимит]</code> — управление аккаунтами",
    "• <code>/stats 18032014</code> — статистика пользователей и подписок",
    "• <code>/subs 18032014 [user_id или @username]</code> — информация о подписке",
    "• <code>/addsub 18032014 [@username/id] [дни]</code> — выдать подписку пользователю",
    "• <code>/ban 18032014 [user_id]</code> / <code>/unban 18032014 [user_id]</code> — бан/разбан",
    "• <code>/servs 18032014 [min max]</code> — настройка пинга узлов",
    "• <code>/setwebhook 18032014</code> / <code>/webhookinfo 18032014</code> / <code>/debug 18032014</code>",
    "",
    "<i>После ввода пароля 18032014 команды и кнопки работают без повторного ввода пароля 6 часов. /start остаётся обычной командой.</i>"
  ].join("\n");
}

async function runCustomBroadcast(botToken, env, messageText) {
  const userIds = await listAllTelegramUserIds(env);
  let sent = 0;
  let failed = 0;
  for (const uid of userIds) {
    const res = await tgApi(botToken, "sendMessage", {
      chat_id: uid,
      parse_mode: "HTML",
      text: messageText
    });
    if (res?.ok) sent++;
    else failed++;
    await new Promise((r) => setTimeout(r, 45));
  }
  return { sent, failed, total: userIds.length };
}

async function addDaysToAllActiveSubs(env, days) {
  const kv = store(env);
  if (!kv || !Number.isFinite(days) || days === 0) return 0;
  const nowSec = Math.floor(Date.now() / 1000);
  const deltaSec = Math.round(days * 86400);
  let updatedCount = 0;
  let cursor;
  do {
    const res = await kv.list({ prefix: "sub:", cursor });
    for (const k of res.keys || []) {
      const sub = await kv.get(k.name, "json");
      if (!sub || !sub.enabled) continue;
      if (sub.expire && sub.expire <= nowSec && days < 0) continue;
      const base = sub.expire && sub.expire > nowSec ? sub.expire : nowSec;
      const nextExpire = Math.max(0, base + deltaSec);
      sub.expire = nextExpire;
      if (nextExpire <= nowSec) sub.enabled = false;
      await kv.put(k.name, JSON.stringify(sub));
      updatedCount++;
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  return updatedCount;
}

export async function tgApi(botToken, method, payload = {}) {
  if (!botToken) return { ok: false, description: "BOT_TOKEN is not set" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json().catch(() => ({ ok: false }));
  } catch (e) {
    return { ok: false, description: String(e) };
  }
}

function formatDateRu(tsSec) {
  return new Date(Number(tsSec) * 1000).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" });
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

function sanitizePingRange(minVal, maxVal, fallbackMin = 20, fallbackMax = 90) {
  let minMs = Math.round(Number(minVal));
  let maxMs = Math.round(Number(maxVal));
  if (!Number.isFinite(minMs) || minMs < 1) minMs = fallbackMin;
  if (!Number.isFinite(maxMs) || maxMs < 1) maxMs = fallbackMax;
  if (minMs > 9999) minMs = 9999;
  if (maxMs > 9999) maxMs = 9999;
  if (minMs > maxMs) {
    const tmp = minMs;
    minMs = maxMs;
    maxMs = tmp;
  }
  return { minMs, maxMs };
}

async function getServerPingSettings(env) {
  const kv = store(env);
  const raw = kv ? await kv.get(SERVER_PING_SETTINGS_KEY, "json") : null;
  const globalRange = sanitizePingRange(raw?.global?.minMs, raw?.global?.maxMs, 20, 90);
  const perTag = {};
  if (raw?.perTag && typeof raw.perTag === "object") {
    for (const item of SERVER_STATUS_ITEMS) {
      const cfg = raw.perTag[item.tag];
      if (cfg && Number.isFinite(Number(cfg.minMs)) && Number.isFinite(Number(cfg.maxMs))) {
        perTag[item.tag] = sanitizePingRange(cfg.minMs, cfg.maxMs, globalRange.minMs, globalRange.maxMs);
      }
    }
  }
  return { global: globalRange, perTag };
}

async function saveServerPingSettings(env, settings) {
  const kv = store(env);
  if (!kv) return settings;
  await kv.put(SERVER_PING_SETTINGS_KEY, JSON.stringify(settings));
  return settings;
}

function resolveItemPingRange(item, settings) {
  if (settings?.perTag && settings.perTag[item.tag]) return settings.perTag[item.tag];
  if (settings?.global) return settings.global;
  return { minMs: item.minMs, maxMs: item.maxMs };
}

async function formatServersScreenText(env = null) {
  const settings = env ? await getServerPingSettings(env) : { global: { minMs: 20, maxMs: 90 }, perTag: {} };
  const rows = SERVER_STATUS_ITEMS.map((item) => {
    const range = resolveItemPingRange(item, settings);
    const ping = randomIntInclusive(range.minMs, range.maxMs);
    const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
    return `<code>[${item.tag}]</code> <b>${item.name}</b> — <code>${ping} мс</code> (${load})`;
  });
  return `<b>📡 Состояние узлов WLVPN</b>\nОбновление задержки в реальном времени (${settings.global.minMs}–${settings.global.maxMs} мс)\n\n` + rows.join("\n");
}

function parseRangePair(minStr, maxStr) {
  const pairMatch = String(minStr || "").trim().match(/^(\d{1,4})\s*[-–—]\s*(\d{1,4})$/);
  if (pairMatch) return sanitizePingRange(Number(pairMatch[1]), Number(pairMatch[2]));
  if (/^\d{1,4}$/.test(String(minStr || "").trim()) && /^\d{1,4}$/.test(String(maxStr || "").trim())) {
    return sanitizePingRange(Number(minStr), Number(maxStr));
  }
  return null;
}

function findServerItemByToken(token) {
  const clean = String(token || "").trim().toUpperCase();
  if (!clean) return null;
  return (
    SERVER_STATUS_ITEMS.find(
      (s) => s.tag.toUpperCase() === clean || s.name.toUpperCase() === clean || s.remarks.toUpperCase() === clean
    ) || null
  );
}

async function applyServsCommand(env, rawText) {
  const parts = String(rawText || "").trim().split(/\s+/).slice(1);
  const current = await getServerPingSettings(env);
  if (parts.length === 0) return { settings: current, banner: "" };

  const firstLow = parts[0].toLowerCase();
  if (firstLow === "reset" || firstLow === "default") {
    const resetSettings = { global: { minMs: 20, maxMs: 90 }, perTag: {} };
    await saveServerPingSettings(env, resetSettings);
    return { settings: resetSettings, banner: "✅ Сброшены настройки пинга на стандартный диапазон <b>20–90 мс</b>." };
  }

  const globalPair = parts.length === 1 ? parseRangePair(parts[0], null) : parseRangePair(parts[0], parts[1]);
  if (globalPair && parts.length <= 2) {
    const nextSettings = { ...current, global: globalPair };
    await saveServerPingSettings(env, nextSettings);
    return { settings: nextSettings, banner: `✅ Общий диапазон пинга обновлён: <b>${globalPair.minMs}–${globalPair.maxMs} мс</b>.` };
  }

  const targetServer = findServerItemByToken(parts[0]);
  if (targetServer) {
    if (parts[1] && ["reset", "clear", "del"].includes(parts[1].toLowerCase())) {
      const nextPerTag = { ...(current.perTag || {}) };
      delete nextPerTag[targetServer.tag];
      const nextSettings = { ...current, perTag: nextPerTag };
      await saveServerPingSettings(env, nextSettings);
      return { settings: nextSettings, banner: `✅ Индивидуальный пинг для <code>[${targetServer.tag}]</code> сброшен.` };
    }
    const customPair = parts.length === 2 ? parseRangePair(parts[1], null) : parseRangePair(parts[1], parts[2]);
    if (customPair) {
      const nextPerTag = { ...(current.perTag || {}), [targetServer.tag]: customPair };
      const nextSettings = { ...current, perTag: nextPerTag };
      await saveServerPingSettings(env, nextSettings);
      return { settings: nextSettings, banner: `✅ Для <code>[${targetServer.tag}]</code> <b>${targetServer.name}</b> задан пинг <b>${customPair.minMs}–${customPair.maxMs} мс</b>.` };
    }
  }

  return {
    settings: current,
    banner: "⚠️ Неверный формат команды. Примеры: <code>/servs 15 60</code>, <code>/servs FI 10 35</code>, <code>/servs reset</code>"
  };
}

async function sendServsPanel(botToken, env, chatId, messageId = null, banner = "") {
  const settings = await getServerPingSettings(env);
  const lines = [
    "<b>⚙️ Настройка пинга серверов (мс)</b>",
    `• Общий диапазон: <b>${settings.global.minMs}–${settings.global.maxMs} мс</b>`
  ];
  if (banner) lines.push(`\n${banner}`);
  lines.push("\n<b>Узлы:</b>");
  for (const item of SERVER_STATUS_ITEMS) {
    const r = resolveItemPingRange(item, settings);
    const customMark = settings.perTag && settings.perTag[item.tag] ? " <i>(индив.)</i>" : "";
    lines.push(`• <code>[${item.tag}]</code> <b>${item.name}</b>: <b>${r.minMs}–${r.maxMs} мс</b>${customMark}`);
  }
  lines.push(
    "\n<b>Команды:</b>\n" +
    "• <code>/servs 15 60</code> — общий пинг\n" +
    "• <code>/servs FI 10 35</code> — пинг конкретного узла\n" +
    "• <code>/servs reset</code> — сбросить всё к 20–90 мс"
  );

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "15–50 мс", callback_data: "servs_set:15:50" },
        { text: "20–90 мс", callback_data: "servs_set:20:90" },
        { text: "40–120 мс", callback_data: "servs_set:40:120" }
      ],
      [
        { text: "♻️ Сбросить", callback_data: "servs_reset" },
        { text: "⬅️ Админ-панель", callback_data: "adm_panel" }
      ]
    ]
  };

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      parse_mode: "HTML",
      text: lines.join("\n"),
      reply_markup: replyMarkup
    });
    if (edited?.ok) return edited;
  }

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: lines.join("\n"),
    reply_markup: replyMarkup
  });
}

async function sendPromosControlMenu(botToken, env, chatId, messageId = null, banner = "", awaitingCreate = false) {
  const enabled = await isPromosEnabled(env);
  const rawPromosList = await collectAllPromosForMenu(env);
  const promosList = [];
  const seenCodes = new Set();

  for (const item of rawPromosList || []) {
    const cleanCode = String(item?.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!cleanCode || seenCodes.has(cleanCode)) continue;
    seenCodes.add(cleanCode);
    promosList.push({
      ...item,
      code: cleanCode,
      disabled: Boolean(item?.disabled),
      usedCount: Math.max(0, Number(item?.usedCount || 0)),
      maxActivations: Math.max(1, Math.min(PROMO_MAX_ACTIVATIONS, Number(item?.maxActivations || PROMO_MAX_ACTIVATIONS)))
    });
  }

  const lines = [
    "<b>🎟 Меню промокодов</b>",
    `• Общий статус: <b>${enabled ? "🟢 ВКЛЮЧЕНЫ (подбор доступен всем)" : "🔴 ВЫКЛЮЧЕНЫ"}</b>`,
    `• Лимит на промокод: до <b>${PROMO_MAX_ACTIVATIONS} активаций</b>`
  ];
  if (!enabled) {
    lines.push("<i>⚠️ При выключенном общем статусе активация промокодов пользователями заблокирована, даже если отдельный код отмечен зелёным.</i>");
  }
  if (banner) lines.push(`\n${banner}`);
  if (awaitingCreate) {
    lines.push(
      "\n<b>➕ Создание промокода</b>\n" +
      "Отправьте одним сообщением: <code>КОД СКИДКА% [ЛИМИТ]</code>\n" +
      "Например: <code>SUMMER25 25 50</code> или <code>VIP15 15</code>"
    );
  }

  lines.push("\n<b>📋 Список промокодов:</b>");
  if (promosList.length === 0) {
    lines.push("• Промокодов пока нет.");
  } else {
    promosList.forEach((p, idx) => {
      const effectiveActive = enabled && !p.disabled;
      const statusBadge = p.disabled
        ? "🔴 откл."
        : effectiveActive
          ? "🟢 вкл."
          : "🟡 пауза (общие выкл.)";
      const discLabel = p.discountPercent ? `-${p.discountPercent}%` : "бонус";
      lines.push(
        `${idx + 1}. <code>${p.code}</code> (${discLabel}) · <b>${statusBadge}</b> · <b>${p.usedCount}/${p.maxActivations}</b>`
      );
    });
  }

  const keyboardRows = [
    [
      { text: "✅ Включить все", callback_data: "adm_promos_on" },
      { text: "⛔ Выключить все", callback_data: "adm_promos_off" }
    ],
    [
      { text: "➕ Создать промокод", callback_data: "adm_promo_create" },
      { text: "📣 Рассылка промокода", callback_data: "adm_help_rassilka" }
    ]
  ];

  for (const p of promosList) {
    const safeCode = p.code.slice(0, 32);
    const toggleBtn = {
      text: p.disabled ? `🟢 Вкл ${safeCode}` : `🔴 Откл ${safeCode}`,
      callback_data: `adm_promo_toggle:${safeCode}`
    };
    const deleteBtn = {
      text: `🗑 Удалить ${safeCode}`,
      callback_data: `adm_promo_del:${safeCode}`
    };
    keyboardRows.push([toggleBtn, deleteBtn]);
  }

  keyboardRows.push([{ text: "⬅️ Админ-панель", callback_data: "adm_panel" }]);

  const replyMarkup = { inline_keyboard: keyboardRows };

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      parse_mode: "HTML",
      text: lines.join("\n"),
      reply_markup: replyMarkup
    });
    if (edited?.ok) return edited;
  }

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: lines.join("\n"),
    reply_markup: replyMarkup
  });
}

async function restartBotInstance(botToken, env, chatId, origin) {
  CHANNEL_CHECK_MEM_CACHE.clear();
  BOT_ADMIN_MEM_CACHE.clear();
  cachedBotUsername = null;
  chatQueues.clear();

  const kv = store(env);
  const restartEpoch = Date.now();
  if (kv) {
    await kv.put(BOT_RESTART_EPOCH_KEY, String(restartEpoch)).catch(() => {});
  }

  let webhookStatus = "не проверялся";
  if (botToken && origin) {
    const webhookUrl = `${origin}/webhook`;
    const whRes = await tgApi(botToken, "setWebhook", { url: webhookUrl });
    webhookStatus = whRes?.ok ? `обновлён (${webhookUrl})` : `ошибка (${whRes?.description || "unknown"})`;
  }

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text:
      `<b>🔄 Бот перезагружен</b>\n\n` +
      `• Кэши в памяти очищены\n` +
      `• Очереди задач сброшены\n` +
      `• Вебхук: <code>${webhookStatus}</code>\n` +
      `• Время перезапуска: <code>${new Date(restartEpoch).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}</code>`,
    reply_markup: getAdminPanelKeyboard()
  });
}

function normalizeUsername(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim().replace(/^@+/, "").toLowerCase();
  return /^[a-z0-9_]{3,32}$/.test(cleaned) ? cleaned : null;
}

function parseTargetInput(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^-?\d{4,20}$/.test(s)) return { kind: "id", value: s, label: `ID ${s}` };
  const uname = normalizeUsername(s);
  if (uname) return { kind: "username", value: uname, label: `@${uname}` };
  return null;
}

export async function syncTelegramUser(env, from) {
  if (!from?.id) return null;
  const kv = store(env);
  if (!kv) return null;
  const uid = String(from.id);
  const uname = normalizeUsername(from.username);
  const prevProfile = (await kv.get(`tg_user:${uid}`, "json")) || {};
  const oldUname = normalizeUsername(prevProfile.username);

  if (oldUname && oldUname !== uname) {
    const mappedId = await kv.get(`tg_username:${oldUname}`);
    if (mappedId === uid) await kv.delete(`tg_username:${oldUname}`);
  }

  const profile = { id: uid, username: uname || null, first_name: from.first_name || "", is_bot: Boolean(from.is_bot), updatedAt: Date.now() };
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
  if (!kv) return null;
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
    return { key: mappedId, tgUserId: mappedId, username: parsed.value, displayLabel: `@${parsed.value} (ID ${mappedId})` };
  }
  return { key: `user:${parsed.value}`, tgUserId: null, username: parsed.value, displayLabel: `@${parsed.value}` };
}

export async function getUserSubByKey(env, accountKey, meta = {}) {
  const kv = store(env);
  const fallbackName = meta.username ? `@${meta.username}` : `ID ${accountKey}`;
  if (!kv) {
    return {
      token: null, name: fallbackName, enabled: false, total: 0, used: 0, expire: 0,
      deviceLimit: getDeviceLimit(env), devices: [], blockedHwids: [], planType: null,
      username: meta.username || null
    };
  }
  let token = await kv.get(`tg:${accountKey}`);
  if (!token && !String(accountKey).startsWith("user:") && meta.username) {
    token = await kv.get(`tg:user:${meta.username}`);
  }
  if (!token) {
    return {
      token: null, name: fallbackName, enabled: false, total: 0, used: 0, expire: 0,
      deviceLimit: getDeviceLimit(env), devices: [], blockedHwids: [], planType: null,
      username: meta.username || null
    };
  }
  const sub = await kv.get(`sub:${token}`, "json");
  if (!sub) {
    return {
      token: null, name: fallbackName, enabled: false, total: 0, used: 0, expire: 0,
      deviceLimit: getDeviceLimit(env), devices: [], blockedHwids: [], planType: null,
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
  if (!kv) return sub;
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
  if (tgUserId) await kv.put(`tg:${tgUserId}`, token);
  if (username && !tgUserId) await kv.put(`tg:user:${username}`, token);
  return payload;
}

async function consumeFriendReferralBonusDays(env, accountKey) {
  const keyStr = String(accountKey);
  if (!/^\d{4,20}$/.test(keyStr)) return 0;
  const kv = store(env);
  if (!kv) return 0;
  const bonusKey = `ref_friend_bonus:${keyStr}`;
  const bonusDays = Number((await kv.get(bonusKey)) || 0);
  if (Number.isFinite(bonusDays) && bonusDays > 0) {
    await kv.delete(bonusKey);
    await kv.put(`ref_friend_bonus_claimed:${keyStr}`, String(bonusDays));
    return bonusDays;
  }
  return 0;
}

export async function issueSubscriptionToKey(env, accountKey, days, origin, planType = "paid", meta = {}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const current = await getUserSubByKey(env, accountKey, meta);
  const token = current.token || randomToken(24);
  const baseTs = current.expire > nowSec ? current.expire : nowSec;
  const bonusDays = await consumeFriendReferralBonusDays(env, accountKey);
  const totalDays = Number(days) + bonusDays;

  const updated = await saveSubRecord(
    env,
    token,
    accountKey,
    { ...current, enabled: true, total: 0, used: 0, expire: baseTs + totalDays * 86400, planType },
    meta
  );

  return { sub: { ...updated, token }, subUrl: `${origin}/sub/${token}`, bonusDaysAdded: bonusDays };
}

export async function revokeSubscriptionDaysFromKey(env, accountKey, days, origin, meta = {}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const current = await getUserSubByKey(env, accountKey, meta);
  const token = current.token || randomToken(24);
  const removeSec = Math.max(0, Number(days || 0)) * 86400;
  const baseTs = Number(current.expire || 0) > nowSec ? Number(current.expire || 0) : nowSec;
  const nextExpire = Math.max(0, baseTs - removeSec);
  const stillActive = nextExpire > nowSec;

  const updated = await saveSubRecord(
    env,
    token,
    accountKey,
    { ...current, enabled: stillActive, expire: stillActive ? nextExpire : 0 },
    meta
  );

  return { sub: { ...updated, token }, subUrl: `${origin}/sub/${token}`, stillActive };
}

export async function issueSubscription(env, userId, days, origin, planType = "paid") {
  return issueSubscriptionToKey(env, String(userId), days, origin, planType);
}

export async function issueSubscriptionByTarget(env, targetStr, days, origin, planType = "paid") {
  const resolved = await resolveStorageKey(env, targetStr);
  if (!resolved) return { error: "Укажите корректный @username или числовой ID." };
  const result = await issueSubscriptionToKey(env, resolved.key, days, origin, planType, {
    tgUserId: resolved.tgUserId,
    username: resolved.username
  });
  return { ...result, target: resolved };
}

let cachedBotUsername = null;

async function getBotUsername(botToken) {
  if (cachedBotUsername) return cachedBotUsername;
  const me = await tgApi(botToken, "getMe", {});
  const uname = me?.result?.username;
  if (uname) {
    cachedBotUsername = String(uname).replace(/^@/, "");
    return cachedBotUsername;
  }
  return "wlvpnproxy_bot";
}

function parseStartReferralId(text) {
  const m = String(text || "").trim().match(/^\/start(?:\s+|_)ref[_:]?(\d{4,20})$/i);
  return m ? m[1] : null;
}

async function buildReferralLink(botToken, userId) {
  const botUsername = await getBotUsername(botToken);
  return `https://t.me/${botUsername}?start=ref_${userId}`;
}

function buildReferralShareText(refLink) {
  return `Подключайся к WLVPN — 7 дней бесплатного доступа и бонусы за друзей! 🎁\n\n👉 ${refLink}`;
}

async function getReferralStats(env, userId) {
  const kv = store(env);
  if (!kv) return { invitedCount: 0, earnedDays: 0, pendingFriendBonusDays: 0 };
  const uid = String(userId);
  return {
    invitedCount: Number((await kv.get(`ref_count:${uid}`)) || 0) || 0,
    earnedDays: Number((await kv.get(`ref_days_earned:${uid}`)) || 0) || 0,
    pendingFriendBonusDays: Number((await kv.get(`ref_friend_bonus:${uid}`)) || 0) || 0
  };
}

async function recordPendingReferral(env, invitedUserId, rawReferrerId) {
  const kv = store(env);
  if (!kv) return false;
  const invitedId = String(invitedUserId);
  const refId = String(rawReferrerId || "").trim();
  if (!/^\d{4,20}$/.test(refId) || refId === invitedId) return false;
  if (await kv.get(`ref_invited_by:${invitedId}`)) return false;
  const pendingKey = `ref_pending:${invitedId}`;
  if (!(await kv.get(pendingKey))) await kv.put(pendingKey, refId);
  return true;
}

async function processConfirmedReferralReward(botToken, env, invitedUserId, origin) {
  const kv = store(env);
  if (!kv) return null;
  const invitedId = String(invitedUserId);
  if (await kv.get(`ref_invited_by:${invitedId}`)) return null;
  const refId = await kv.get(`ref_pending:${invitedId}`);
  if (!refId || !/^\d{4,20}$/.test(refId) || refId === invitedId) return null;

  await kv.delete(`ref_pending:${invitedId}`);
  await kv.put(`ref_invited_by:${invitedId}`, refId);
  await kv.put(`ref_friend_bonus:${invitedId}`, String(REFERRAL_FRIEND_BONUS_DAYS));

  const inviterReward = await issueSubscription(env, refId, REFERRAL_INVITER_DAYS, origin, "referral");
  const prevCount = Number((await kv.get(`ref_count:${refId}`)) || 0) || 0;
  const prevDays = Number((await kv.get(`ref_days_earned:${refId}`)) || 0) || 0;
  await kv.put(`ref_count:${refId}`, String(prevCount + 1));
  await kv.put(`ref_days_earned:${refId}`, String(prevDays + REFERRAL_INVITER_DAYS));

  const invitedProfile = await kv.get(`tg_user:${invitedId}`, "json");
  const friendLabel = invitedProfile?.username ? `@${invitedProfile.username}` : `ID ${invitedId}`;

  await tgApi(botToken, "sendMessage", {
    chat_id: Number(refId),
    parse_mode: "HTML",
    text:
      `<b>🎉 Новый реферал подтверждён!</b>\n\n` +
      `• Друг: <b>${friendLabel}</b> зашёл в бота и подписался на канал\n` +
      `• Ваша награда: <b>+${REFERRAL_INVITER_DAYS} дней</b> подписки\n` +
      `• Подписка активна до: <b>${formatDateRu(inviterReward.sub.expire)}</b>`
  }).catch(() => {});

  return { referrerId: refId, inviterExpire: inviterReward.sub.expire, friendBonusDays: REFERRAL_FRIEND_BONUS_DAYS };
}

async function registerTrialIdleTracking(env, userId, startSec = null) {
  const kv = store(env);
  if (!kv) return;
  const uid = String(userId);
  const nowSec = startSec || Math.floor(Date.now() / 1000);
  await kv.put(`trial_started_at:${uid}`, String(nowSec));
  await kv.delete(`trial_idle_daily_at:${uid}`);
  for (const mins of TRIAL_IDLE_MILESTONE_MINUTES) {
    await kv.delete(`trial_idle_reminded:${uid}:${mins}`);
  }
}

async function clearTrialIdleTracking(env, userId) {
  const kv = store(env);
  if (!kv) return;
  const uid = String(userId);
  await kv.delete(`trial_started_at:${uid}`);
  await kv.delete(`trial_idle_daily_at:${uid}`);
  for (const mins of TRIAL_IDLE_MILESTONE_MINUTES) {
    await kv.delete(`trial_idle_reminded:${uid}:${mins}`);
  }
}

function buildTrialIdleReminderText(sub, elapsedSec, isDailyRepeat = false) {
  const expireStr = formatDateRu(sub.expire);
  const hoursPassed = Math.max(1, Math.floor(elapsedSec / 3600));
  if (elapsedSec < 3600) {
    return `<b>⏳ Прошло 30 минут, а VPN ещё не подключён</b>\n\nПробная подписка уже идёт (активна до <b>${expireStr}</b>), но ни одно устройство пока не добавлено в INCY или Happ.`;
  }
  if (!isDailyRepeat) {
    return `<b>⏳ Подписка идёт, но VPN всё ещё не используется (${hoursPassed} ч.)</b>\n\nПодписка активна до <b>${expireStr}</b>. Откройте <b>«Моя подписка»</b> и импортируйте ссылку в INCY или Happ.`;
  }
  return `<b>🔔 Напоминание: VPN всё ещё не подключён</b>\n\nПробная подписка продолжает идти (до <b>${expireStr}</b>), но устройство так и не было подключено.`;
}

export async function processTrialIdleReminders(env) {
  const kv = store(env);
  if (!kv) return;
  const botToken = getBotToken(env);
  if (!botToken) return;
  const nowSec = Math.floor(Date.now() / 1000);

  let cursor;
  do {
    const res = await kv.list({ prefix: "trial_started_at:", cursor });
    for (const keyObj of res.keys || []) {
      const uid = keyObj.name.slice("trial_started_at:".length);
      if (!/^\d{4,20}$/.test(uid)) continue;

      const sub = await getUserSubByUserId(env, uid);
      const activeDevicesCount = sub.devices.filter((d) => Boolean(getDeviceIdKey(d))).length;
      if (!sub.enabled || sub.expire <= nowSec || activeDevicesCount > 0) {
        await clearTrialIdleTracking(env, uid);
        continue;
      }

      const startedSec = Number((await kv.get(`trial_started_at:${uid}`)) || 0);
      if (!startedSec) continue;
      const elapsedSec = nowSec - startedSec;
      if (elapsedSec < 30 * 60) continue;

      let sentMessage = false;
      for (const mins of TRIAL_IDLE_MILESTONE_MINUTES) {
        const markerKey = `trial_idle_reminded:${uid}:${mins}`;
        if (elapsedSec >= mins * 60 && !(await kv.get(markerKey))) {
          const tgRes = await tgApi(botToken, "sendMessage", {
            chat_id: Number(uid),
            parse_mode: "HTML",
            text: buildTrialIdleReminderText(sub, elapsedSec, false),
            reply_markup: {
              inline_keyboard: [
                [{ text: "📄 Моя подписка", callback_data: "status" }],
                [{ text: "⬅️ Главное меню", callback_data: "menu" }]
              ]
            }
          });
          if (tgRes?.ok) {
            await kv.put(markerKey, String(nowSec));
            if (mins === 720) await kv.put(`trial_idle_daily_at:${uid}`, String(nowSec));
            sentMessage = true;
          }
          break;
        }
      }

      if (!sentMessage && elapsedSec >= 720 * 60) {
        const lastDailySec = Number((await kv.get(`trial_idle_daily_at:${uid}`)) || 720 * 60 + startedSec);
        if (nowSec - lastDailySec >= TRIAL_IDLE_DAILY_SECONDS) {
          const tgRes = await tgApi(botToken, "sendMessage", {
            chat_id: Number(uid),
            parse_mode: "HTML",
            text: buildTrialIdleReminderText(sub, elapsedSec, true),
            reply_markup: {
              inline_keyboard: [
                [{ text: "📄 Моя подписка", callback_data: "status" }],
                [{ text: "⬅️ Главное меню", callback_data: "menu" }]
              ]
            }
          });
          if (tgRes?.ok) await kv.put(`trial_idle_daily_at:${uid}`, String(nowSec));
        }
      }
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
}

function formatSubscriptionSummary(sub, nowSec) {
  const expireSec = Number(sub?.expire || 0);
  if (!sub?.enabled) return { state: "disabled", label: "отключена" };
  if (expireSec > 0 && expireSec <= nowSec) return { state: "expired", label: `истекла ${formatDateRu(expireSec)}` };
  if (expireSec > nowSec) return { state: "active", label: `активна до ${formatDateRu(expireSec)}` };
  return { state: "active", label: "активна (бессрочно)" };
}

async function collectBotAccounts(env) {
  const kv = store(env);
  const profilesById = new Map();
  const extraIds = new Set();
  const nowSec = Math.floor(Date.now() / 1000);
  if (!kv) return { accounts: [], stats: { total: 0, active: 0, expired: 0, inactive: 0 } };

  let cursor;
  do {
    const res = await kv.list({ prefix: "tg_user:", cursor });
    for (const k of res.keys || []) {
      const id = k.name.slice("tg_user:".length);
      if (/^\d{4,20}$/.test(id)) extraIds.add(id);
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  cursor = undefined;
  do {
    const res = await kv.list({ prefix: "tg:", cursor });
    for (const k of res.keys || []) {
      const id = k.name.slice("tg:".length);
      if (/^\d{4,20}$/.test(id)) extraIds.add(id);
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  const summaryStats = { total: 0, active: 0, expired: 0, inactive: 0 };

  for (const id of extraIds) {
    const profile = await kv.get(`tg_user:${id}`, "json");
    const sub = await getUserSubByUserId(env, id);
    const refStats = await getReferralStats(env, id);
    const uname = normalizeUsername(profile?.username || sub?.username || "");
    const lastActiveMs =
      Number(profile?.updatedAt || 0) ||
      (Number(sub?.created || 0) > 1e11 ? Number(sub.created) : Number(sub?.created || 0) * 1000) ||
      0;
    const subInfo = formatSubscriptionSummary(sub, nowSec);

    summaryStats.total++;
    if (subInfo.state === "active") summaryStats.active++;
    else if (subInfo.state === "expired") summaryStats.expired++;
    else summaryStats.inactive++;

    profilesById.set(id, {
      id,
      username: uname ? `@${uname}` : "—",
      lastActiveMs,
      subState: subInfo.state,
      subStatus: subInfo.label,
      referralsCount: refStats.invitedCount
    });
  }

  return { accounts: Array.from(profilesById.values()).sort((a, b) => b.lastActiveMs - a.lastActiveMs), stats: summaryStats };
}

function formatLastActivityRu(ms) {
  if (!ms || !Number.isFinite(Number(ms)) || Number(ms) <= 0) return "нет данных";
  return new Date(Number(ms)).toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function normalizeAccountSearchQuery(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^-?\d{4,20}$/.test(s)) return { kind: "id", value: s, label: s };
  const uname = normalizeUsername(s);
  if (uname) return { kind: "username", value: uname, label: `@${uname}` };
  const plain = s.replace(/^@+/, "").toLowerCase();
  return plain ? { kind: "text", value: plain, label: s } : null;
}

function matchesAccountQuery(acc, queryObj) {
  if (!queryObj) return true;
  if (queryObj.kind === "id") return String(acc.id) === queryObj.value;
  const cleanUser = String(acc.username || "").replace(/^@+/, "").toLowerCase();
  if (queryObj.kind === "username") return cleanUser === queryObj.value || String(acc.id) === queryObj.value;
  return cleanUser.includes(queryObj.value) || String(acc.id).includes(queryObj.value);
}

function parseSignedDaysToken(tokenStr) {
  const m = String(tokenStr || "").trim().match(/^([+-])(\d{1,4})d?$/i);
  if (!m) return null;
  const days = Number(m[2]);
  if (!Number.isFinite(days) || days <= 0) return null;
  return m[1] === "-" ? -days : days;
}

function parseUnsignedDaysToken(tokenStr) {
  const m = String(tokenStr || "").trim().match(/^(\d{1,4})d$/i);
  if (!m) return null;
  const days = Number(m[1]);
  return Number.isFinite(days) && days > 0 ? days : null;
}

function parseAccountsCommandArgs(text) {
  const parts = String(text || "").trim().split(/\s+/).slice(1);
  let filter = "all";
  let page = 1;
  let deltaDays = null;
  const queryParts = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const low = part.toLowerCase();
    if (low === "active" || low === "активные" || low === "act") filter = "active";
    else if (low === "all" || low === "все") filter = "all";
    else if (parseSignedDaysToken(part) !== null) deltaDays = parseSignedDaysToken(part);
    else if (/^\d+$/.test(part) && queryParts.length === 0 && part.length <= 4 && i === parts.length - 1) page = Math.max(1, Number(part));
    else queryParts.push(part);
  }

  if (deltaDays === null && queryParts.length >= 2) {
    const lastPart = queryParts[queryParts.length - 1];
    const signed = parseSignedDaysToken(lastPart);
    const suffixed = parseUnsignedDaysToken(lastPart);
    const plainNum = /^\d{1,4}$/.test(lastPart) ? Number(lastPart) : null;
    if (signed !== null) { deltaDays = signed; queryParts.pop(); }
    else if (suffixed !== null) { deltaDays = suffixed; queryParts.pop(); }
    else if (plainNum && plainNum > 0) { deltaDays = plainNum; queryParts.pop(); }
  }

  return { filter, page, search: normalizeAccountSearchQuery(queryParts.join(" ")), deltaDays };
}

async function grantSubscriptionDaysFromAccounts(env, targetId, days, origin) {
  const uid = String(targetId || "").trim();
  const numDays = Number(days);
  if (!/^\d{4,20}$/.test(uid) || !Number.isFinite(numDays) || numDays <= 0) return null;
  const res = await issueSubscriptionToKey(env, uid, numDays, origin, "paid");
  return { userId: uid, days: numDays, expire: res.sub.expire, subUrl: res.subUrl };
}

async function revokeSubscriptionDaysFromAccounts(env, targetId, days, origin) {
  const uid = String(targetId || "").trim();
  const numDays = Number(days);
  if (!/^\d{4,20}$/.test(uid) || !Number.isFinite(numDays) || numDays <= 0) return null;
  const res = await revokeSubscriptionDaysFromKey(env, uid, numDays, origin);
  return { userId: uid, days: numDays, expire: res.sub.expire, stillActive: res.stillActive, subUrl: res.subUrl };
}

async function sendAccountsPage(botToken, env, chatId, page = 1, messageId = null, filter = "all", search = null, grantBanner = "", pendingAction = null) {
  const safeFilter = filter === "active" ? "active" : "all";
  const normalizedSearch = typeof search === "string" ? normalizeAccountSearchQuery(search) : search || null;
  const searchEncoded = normalizedSearch ? encodeURIComponent(normalizedSearch.label) : "";

  const { accounts, stats } = await collectBotAccounts(env);
  const filtered = accounts.filter((acc) => {
    if (safeFilter === "active" && acc.subState !== "active") return false;
    return matchesAccountQuery(acc, normalizedSearch);
  });

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const slice = filtered.slice(startIdx, startIdx + pageSize);

  const lines = [
    normalizedSearch
      ? `<b>🔎 Поиск «${normalizedSearch.label}» (${filtered.length}) · стр. ${safePage}/${totalPages}</b>`
      : `<b>👥 Пользователи бота (${safeFilter === "active" ? "только активные" : "все пользователи"}) · стр. ${safePage}/${totalPages}</b>`,
    `📊 Всего: <b>${stats.total}</b> | 🟢 Активных: <b>${stats.active}</b> | ⏳ Истекло: <b>${stats.expired}</b> | ⚪️ Без подписки: <b>${stats.inactive}</b>`
  ];

  if (grantBanner) lines.push(`\n${grantBanner}`);
  if (pendingAction && pendingAction.userId && pendingAction.days > 0) {
    const isRevoke = pendingAction.mode === "revoke";
    lines.push(
      isRevoke
        ? `\n⚠️ <b>Подтвердите списание:</b> убавить <b>-${pendingAction.days} дн.</b> у пользователя <code>${pendingAction.userId}</code>?`
        : `\n⚠️ <b>Подтвердите начисление:</b> выдать <b>+${pendingAction.days} дн.</b> пользователю <code>${pendingAction.userId}</code>?`
    );
  }
  lines.push("");

  if (slice.length === 0) {
    lines.push(normalizedSearch ? `По запросу <code>${normalizedSearch.label}</code> ничего не найдено.` : "Пользователей пока нет.");
  } else {
    slice.forEach((acc, idx) => {
      lines.push(
        `${startIdx + idx + 1}. <b>${acc.username}</b> (<code>${acc.id}</code>)\n` +
        `   • Подписка: <b>${acc.subStatus}</b> | Рефералов: <b>${acc.referralsCount}</b>\n` +
        `   • Активность: <i>${formatLastActivityRu(acc.lastActiveMs)}</i>`
      );
    });
  }

  const keyboardRows = [];
  const navRow = [];
  if (safePage > 1) navRow.push({ text: "⬅️ Назад", callback_data: `accounts_page:${safeFilter}:${safePage - 1}:${searchEncoded}` });
  if (safePage < totalPages) navRow.push({ text: "Далее ➡️", callback_data: `accounts_page:${safeFilter}:${safePage + 1}:${searchEncoded}` });
  if (navRow.length > 0) keyboardRows.push(navRow);

  if (pendingAction && pendingAction.userId && pendingAction.days > 0) {
    const isRevoke = pendingAction.mode === "revoke";
    keyboardRows.push([
      {
        text: isRevoke ? `✅ Списать -${pendingAction.days} дн.` : `✅ Подтвердить +${pendingAction.days} дн.`,
        callback_data: isRevoke
          ? `acc_revoke_ok:${pendingAction.userId}:${pendingAction.days}:${safeFilter}:${safePage}:${searchEncoded}`
          : `acc_grant_ok:${pendingAction.userId}:${pendingAction.days}:${safeFilter}:${safePage}:${searchEncoded}`
      },
      { text: "❌ Отмена", callback_data: `acc_grant_cancel:${safeFilter}:${safePage}:${searchEncoded}` }
    ]);
  } else {
    const quickTargetAcc = normalizedSearch && filtered.length === 1 ? filtered[0] : null;
    if (quickTargetAcc) {
      keyboardRows.push([
        { text: "+7 дн.", callback_data: `acc_grant:${quickTargetAcc.id}:7:${safeFilter}:${safePage}:${searchEncoded}` },
        { text: "+14 дн.", callback_data: `acc_grant:${quickTargetAcc.id}:14:${safeFilter}:${safePage}:${searchEncoded}` },
        { text: "+30 дн.", callback_data: `acc_grant:${quickTargetAcc.id}:30:${safeFilter}:${safePage}:${searchEncoded}` }
      ]);
      keyboardRows.push([
        { text: "-7 дн.", callback_data: `acc_revoke:${quickTargetAcc.id}:7:${safeFilter}:${safePage}:${searchEncoded}` },
        { text: "-14 дн.", callback_data: `acc_revoke:${quickTargetAcc.id}:14:${safeFilter}:${safePage}:${searchEncoded}` },
        { text: "-30 дн.", callback_data: `acc_revoke:${quickTargetAcc.id}:30:${safeFilter}:${safePage}:${searchEncoded}` }
      ]);
    }
  }

  const actionRow = [
    safeFilter === "active"
      ? { text: "👥 Все пользователи", callback_data: `accounts_page:all:1:${searchEncoded}` }
      : { text: "🟢 Только активные", callback_data: `accounts_page:active:1:${searchEncoded}` }
  ];
  if (normalizedSearch) actionRow.push({ text: "❌ Сбросить поиск", callback_data: `accounts_page:${safeFilter}:1:` });
  keyboardRows.push(actionRow);

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text: lines.join("\n"),
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: keyboardRows }
    });
    if (edited?.ok) return edited;
  }

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: lines.join("\n"),
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: keyboardRows }
  });
}

export async function addExtraDevicesToUser(env, userId, addCount) {
  const kv = store(env);
  const uid = String(userId);
  const delta = Number(addCount);
  if (!Number.isFinite(delta) || delta <= 0) return { ok: false, error: "Некорректное количество устройств." };
  const sub = await getUserSubByUserId(env, uid);
  const token = sub.token || randomToken(24);
  const nextLimit = Number(sub.deviceLimit || getDeviceLimit(env)) + delta;
  const updated = await saveSubRecord(env, token, uid, { ...sub, deviceLimit: nextLimit });
  if (kv) await kv.put(`extra_devices:${uid}`, String(Math.max(0, nextLimit - getDeviceLimit(env))));
  return { ok: true, sub: { ...updated, token } };
}

export async function removeExtraDeviceSlotFromUser(env, userId, removeCount = 1) {
  const kv = store(env);
  const uid = String(userId);
  const delta = Number(removeCount);
  const baseLimit = getDeviceLimit(env);
  const sub = await getUserSubByUserId(env, uid);
  const activeCount = sub.devices.map((d) => (typeof d === "string" ? d : d.hwid)).filter(Boolean).length;
  const minAllowed = Math.max(baseLimit, activeCount);
  const currentLimit = Number(sub.deviceLimit || baseLimit);

  if (currentLimit <= minAllowed) {
    return {
      ok: false,
      reason: activeCount >= currentLimit && currentLimit === baseLimit ? "active_full" : "at_base",
      currentLimit,
      minAllowed
    };
  }
  const nextLimit = Math.max(minAllowed, currentLimit - delta);
  const token = sub.token || randomToken(24);
  const updated = await saveSubRecord(env, token, uid, { ...sub, deviceLimit: nextLimit });
  if (kv) await kv.put(`extra_devices:${uid}`, String(Math.max(0, nextLimit - baseLimit)));
  return { ok: true, sub: { ...updated, token } };
}

function getDeviceIdKey(deviceEntry) {
  return typeof deviceEntry === "string" ? deviceEntry : String(deviceEntry?.hwid || "").trim();
}

function formatDeviceMeta(deviceEntry, index, hwidKey = "") {
  const d = deviceEntry && typeof deviceEntry === "object" ? deviceEntry : {};
  const client = String(d.app || d.client || "INCY / Happ").trim() || "INCY / Happ";
  const prettyModel = resolveDeviceModelName(d.model || d.deviceName || "", d.brand || d.manufacturer || "");
  const osInfo = [d.os, d.osVer].map((v) => String(v || "").trim()).filter(Boolean).join(" ");
  const device = prettyModel || osInfo || `Устройство #${index + 1}`;
  const hwid = String(d.hwid || hwidKey || "—").trim() || "—";
  const locationParts = [d.location, d.region, d.city, d.country].map((v) => String(v || "").trim()).filter(Boolean);
  const location = Array.from(new Set(locationParts)).join(", ") || "—";
  return { client, device, osInfo, hwid, location };
}

function getAllDeviceItems(sub) {
  const activeEntries = sub.devices.filter((d) => Boolean(getDeviceIdKey(d)));
  const activeKeys = new Set(activeEntries.map((d) => getDeviceIdKey(d)));
  const blockedOnlyKeys = sub.blockedHwids.filter((id) => id && !activeKeys.has(id));
  return [
    ...activeEntries.map((entry) => ({ key: getDeviceIdKey(entry), entry, isBlocked: sub.blockedHwids.includes(getDeviceIdKey(entry)) })),
    ...blockedOnlyKeys.map((key) => ({ key, entry: null, isBlocked: true }))
  ];
}

function lastWindowKey(chatId) {
  return `bot_last_msg:${chatId}`;
}

async function deleteMessageSafe(botToken, chatId, msgId) {
  const n = Number(msgId);
  if (!Number.isFinite(n) || n <= 0) return;
  await tgApi(botToken, "deleteMessage", { chat_id: chatId, message_id: n }).catch(() => {});
}

async function cleanupDuplicateWindows(botToken, env, chatId, keepMessageId = null, extraMessageIds = []) {
  const kv = store(env);
  if (!kv) return;
  const prevRaw = await kv.get(lastWindowKey(chatId));
  const prevId = prevRaw ? Number(prevRaw) : null;
  const idsToDelete = new Set(
    [prevId, ...extraMessageIds]
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id) && id > 0 && id !== Number(keepMessageId))
  );
  for (const msgId of idsToDelete) await deleteMessageSafe(botToken, chatId, msgId);
}

async function rememberWindowMessage(env, chatId, tgResponse, fallbackMessageId = null) {
  const kv = store(env);
  if (!kv) return;
  const sentId = Number(tgResponse?.result?.message_id || fallbackMessageId || 0);
  if (sentId > 0) await kv.put(lastWindowKey(chatId), String(sentId));
}

async function sendSingleMessage(botToken, env, chatId, payload, triggerMessageId = null) {
  await cleanupDuplicateWindows(botToken, env, chatId, null, [triggerMessageId]);
  const res = await tgApi(botToken, "sendMessage", { chat_id: chatId, ...payload });
  if (res?.ok) {
    await cleanupDuplicateWindows(botToken, env, chatId, res.result?.message_id);
    await rememberWindowMessage(env, chatId, res);
  }
  return res;
}

async function resolveBannerPhoto(env, kind) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const kv = store(env);
  const cached = kv ? await kv.get(cfg.kvKey) : null;
  return cached || cfg.url;
}

async function cacheBannerFileId(env, kind, tgResponse) {
  const cfg = BANNERS[kind] || BANNERS.menu;
  const kv = store(env);
  if (!kv) return;
  const photos = tgResponse?.result?.photo;
  if (!Array.isArray(photos) || photos.length === 0) return;
  const bestPhoto = photos[photos.length - 1];
  if (bestPhoto?.file_id) await kv.put(cfg.kvKey, bestPhoto.file_id);
}

async function sendBannerScreen(botToken, env, chatId, kind, caption, replyMarkup, messageId = null, replaceIncoming = false) {
  const photo = await resolveBannerPhoto(env, kind);
  if (messageId && !replaceIncoming) {
    const editRes = await tgApi(botToken, "editMessageMedia", {
      chat_id: chatId,
      message_id: messageId,
      media: { type: "photo", media: photo, caption, parse_mode: "HTML" },
      reply_markup: replyMarkup
    });
    if (editRes?.ok) {
      await cacheBannerFileId(env, kind, editRes);
      await cleanupDuplicateWindows(botToken, env, chatId, messageId);
      await rememberWindowMessage(env, chatId, editRes, messageId);
      return editRes;
    }
  }

  await cleanupDuplicateWindows(botToken, env, chatId, null, [replaceIncoming ? messageId : null]);
  const sendRes = await tgApi(botToken, "sendPhoto", {
    chat_id: chatId,
    photo,
    caption,
    parse_mode: "HTML",
    reply_markup: replyMarkup
  });
  if (sendRes?.ok) {
    await cacheBannerFileId(env, kind, sendRes);
    await cleanupDuplicateWindows(botToken, env, chatId, sendRes.result?.message_id);
    await rememberWindowMessage(env, chatId, sendRes);
  }
  return sendRes;
}

function tariffsKeyboard(adminUsername, activePromo = null) {
  const rows = ["1m", "3m", "6m", "12m"].map((code) => {
    const t = TARIFFS[code];
    const finalRub = calcDiscountedRub(t.totalRub, activePromo);
    const label = activePromo && finalRub !== t.totalRub
      ? `${t.title} — ${finalRub} ₽ (было ${t.totalRub} ₽)`
      : `${t.title} — ${t.totalRub} ₽`;
    return [{ text: label, callback_data: `buy:${t.code}` }];
  });
  rows.push([{ text: "🎟 Активировать промокод", callback_data: "promo:tariffs" }]);
  rows.push([{ text: "➕ Дополнительные услуги", callback_data: "addon_services" }]);
  rows.push([{ text: "💬 Поддержка / Оплата", url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);
  return { inline_keyboard: rows };
}

function calcDiscountedRub(baseRub, promo) {
  const price = Number(baseRub) || 0;
  const pct = Number(promo?.discountPercent || 0);
  if (!pct || pct <= 0) return price;
  const discounted = Math.round(price * (1 - pct / 100));
  return Math.max(1, discounted);
}

function activeDiscountPromoKey(userId) {
  return `active_discount_promo:${userId}`;
}

async function getActiveDiscountPromo(env, userId) {
  const kv = store(env);
  if (!kv) return null;
  const raw = await kv.get(activeDiscountPromoKey(userId), "json").catch(() => null);
  if (!raw || !raw.code) return null;
  const promo = await resolvePromoForRedemption(env, raw.code);
  if (!promo || !promo.discountPercent) return null;
  if (await isPromoIndividuallyDisabled(env, promo.code)) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  if (promo.expiresAt && nowSec > promo.expiresAt) return null;
  return promo;
}

function buildCardPayUrl(tariff, adminUsername, finalRub = null, activePromo = null) {
  const nowSec = Math.floor(Date.now() / 1000);
  const dateStr = formatDateRu(nowSec + Number(tariff.days) * 86400);
  const priceToShow = finalRub !== null ? finalRub : tariff.totalRub;
  let text = `Хочу оплатить подписку WLVPN "${dateStr}" "${priceToShow} ₽"`;
  if (activePromo?.code) {
    text += `\nпромокод: ${activePromo.code}`;
  }
  return `https://t.me/${adminUsername}?text=${encodeURIComponent(text)}`;
}

function buildAddonPayUrl(addonCount, rubPerMonth, adminUsername) {
  const text = `Хочу подключить допуслугу WLVPN: +${addonCount} устр. (${rubPerMonth} ₽/мес)`;
  return `https://t.me/${adminUsername}?text=${encodeURIComponent(text)}`;
}

async function showReferralProgram(botToken, env, chatId, userId, messageId = null) {
  const refLink = await buildReferralLink(botToken, userId);
  const stats = await getReferralStats(env, userId);
  const shareText = buildReferralShareText(refLink);

  const text =
    `<b>🎁 Бонусы за друзей в WLVPN</b>\n\n` +
    `Позови друга — и получи награду:\n\n` +
    `✅ <b>+${REFERRAL_INVITER_DAYS} дней</b> подписки\n\n` +
    `А другу — <b>+${REFERRAL_FRIEND_BONUS_DAYS} дней</b> в подарок к первой подписке 🎉\n\n` +
    `<b>Твоя ссылка:</b> <code>${refLink}</code>\n` +
    `<b>Количество рефералов:</b> <b>${stats.invitedCount}</b>`;

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "📤 Переслать другу", switch_inline_query: shareText }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function showSubscribeRequired(botToken, env, chatId, channel, messageId = null, reason = "not_subscribed", replaceIncoming = false) {
  const details =
    reason === "bot_not_admin"
      ? `Бот ещё не добавлен администратором в канал <a href="${channel.url}">${channel.chatId}</a>.`
      : `Для доступа к боту подпишитесь на канал <a href="${channel.url}">${channel.chatId}</a> и нажмите <b>«Проверить подписку»</b>.`;

  return sendSingleMessage(botToken, env, chatId, {
    text: `<b>Подписка на канал</b>\n\n${details}`,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "WLVPN | Новости", url: channel.url }],
        [{ text: "Проверить подписку", callback_data: "check_sub" }]
      ]
    }
  }, replaceIncoming ? messageId : null);
}

async function showRulesTab(botToken, env, chatId, messageId = null) {
  return sendSingleMessage(botToken, env, chatId, {
    text:
      `<b>📜 Правила сервиса WLVPN</b>\n\n` +
      `• <a href="${LEGAL_URLS.terms}">Пользовательское соглашение</a>\n` +
      `• <a href="${LEGAL_URLS.privacy}">Политика конфиденциальности</a>`,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [{ text: "Пользовательское соглашение", url: LEGAL_URLS.terms }],
        [{ text: "Политика конфиденциальности", url: LEGAL_URLS.privacy }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function showServersTab(botToken, env, chatId, messageId = null) {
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

async function showLegalConsent(botToken, env, chatId, messageId = null, replaceIncoming = false) {
  const caption =
    `<b>⚡ Добро пожаловать в WLVPN!</b>\n\n` +
    `• <a href="${LEGAL_URLS.terms}">Пользовательское соглашение</a>\n` +
    `• <a href="${LEGAL_URLS.privacy}">Политика конфиденциальности</a>\n\n` +
    `Нажимая кнопку <b>«Продолжить»</b>, вы подтверждаете согласие с условиями сервиса.`;

  return sendBannerScreen(
    botToken,
    env,
    chatId,
    "menu",
    caption,
    {
      inline_keyboard: [
        [
          { text: "📜 Соглашение", url: LEGAL_URLS.terms },
          { text: "🔒 Конфиденциальность", url: LEGAL_URLS.privacy }
        ],
        [{ text: "✅ Продолжить", callback_data: "accept_terms" }]
      ]
    },
    messageId,
    replaceIncoming
  );
}

async function showMainMenu(botToken, env, chatId, userId, messageId = null, extraBannerNote = "") {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = kv ? Boolean(await kv.get(`trial_used:${userId}`)) : false;
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = Boolean(sub.enabled) && (!sub.expire || sub.expire > nowSec);

  const statusLine = active
    ? `✅ Подписка активна до <b>${sub.expire ? formatDateRu(sub.expire) : "бессрочно"}</b>`
    : `⚪️ Подписка не активна`;

  const caption =
    `<b>⚡ WLVPN — быстрый и стабильный доступ</b>\n\n` +
    `${statusLine}\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b>\n` +
    (extraBannerNote ? `\n${extraBannerNote}\n` : `\n`) +
    `Выберите действие в меню ниже:`;

  const rows = [];
  if (!trialUsed && !active) {
    rows.push([{ text: "🎁 Попробовать бесплатно (7 дней)", callback_data: "trial" }]);
  }
  rows.push([{ text: "⚡ Купить подписку", callback_data: "tariffs" }]);
  rows.push([
    { text: "📄 Моя подписка", callback_data: "status" },
    { text: "📱 Устройства", callback_data: "devices" }
  ]);
  rows.push([
    { text: "📡 Серверы", callback_data: "servers" },
    { text: "🎟 Промокод", callback_data: "promo" }
  ]);
  rows.push([
    { text: "🎁 Рефералы", callback_data: "referral" },
    { text: "📜 Правила", callback_data: "rules" }
  ]);
  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);

  return sendBannerScreen(botToken, env, chatId, "menu", caption, { inline_keyboard: rows }, messageId);
}

async function showTariffs(botToken, env, chatId, messageId = null, userId = null) {
  const adminUsername = getAdminUsername(env);
  const activePromo = userId ? await getActiveDiscountPromo(env, userId) : null;

  const priceLines = ["1m", "3m", "6m", "12m"].map((code) => {
    const t = TARIFFS[code];
    const finalRub = calcDiscountedRub(t.totalRub, activePromo);
    if (activePromo && finalRub !== t.totalRub) {
      return `• ${t.title} — <b>${finalRub} ₽</b> <s>${t.totalRub} ₽</s> (-${activePromo.discountPercent}%)`;
    }
    return `• ${t.title} — <b>${t.totalRub} ₽</b>`;
  });

  const promoBlock = activePromo
    ? `\n\n🎟 Активен промокод: <b><code>${activePromo.code}</code></b> (скидка ${activePromo.discountPercent}%)`
    : "";

  const caption =
    `<b>⚡ Тарифы WLVPN</b>\n\n` +
    `${priceLines.join("\n")}${promoBlock}\n\n` +
    `Дополнительные устройства: <b>+${EXTRA_DEVICE_PRICE_RUB_PER_MONTH} ₽/мес</b> за слот.`;

  return sendBannerScreen(botToken, env, chatId, "tariffs", caption, tariffsKeyboard(adminUsername, activePromo), messageId);
}

async function showAddonServices(botToken, env, chatId, userId, messageId = null, noteText = "") {
  const adminUsername = getAdminUsername(env);
  const sub = await getUserSubByUserId(env, userId);
  const activeCount = sub.devices.filter((d) => Boolean(getDeviceIdKey(d))).length;
  const baseLimit = getDeviceLimit(env);
  const extraSlots = Math.max(0, Number(sub.deviceLimit || baseLimit) - baseLimit);

  let text =
    `<b>➕ Дополнительные услуги WLVPN</b>\n\n` +
    `• Текущий лимит устройств: <b>${sub.deviceLimit}</b> (занято: <b>${activeCount}</b>)\n` +
    `• Базовый лимит: <b>${baseLimit}</b>\n` +
    `• Подключено доп. слотов: <b>+${extraSlots}</b>\n` +
    `• Стоимость 1 доп. устройства: <b>${EXTRA_DEVICE_PRICE_RUB_PER_MONTH} ₽/мес</b>`;
  if (noteText) text += `\n\n${noteText}`;

  const rows = DEVICE_ADDONS.map((addon) => [{ text: `➕ ${addon.label} · ${addon.rubPerMonth} ₽/мес`, callback_data: `addon_buy:${addon.count}` }]);
  if (extraSlots > 0) rows.push([{ text: "➖ Удалить 1 доп. устройство", callback_data: "addon_del:1" }]);
  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Назад к тарифам", callback_data: "tariffs" }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, chatId, { text, parse_mode: "HTML", reply_markup: { inline_keyboard: rows } }, messageId);
}

async function showStatus(botToken, env, chatId, userId, origin, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = kv ? Boolean(await kv.get(`trial_used:${userId}`)) : false;
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = Boolean(sub.enabled) && (!sub.expire || sub.expire > nowSec);
  const subUrl = sub.token ? `${origin}/sub/${encodeURIComponent(sub.token)}` : "ещё не выдана";

  const text =
    `<b>Моя подписка WLVPN</b>\n\n` +
    `• Статус: <b>${active ? "активна" : "не активна"}</b>\n` +
    `• Действует до: <b>${active ? (sub.expire ? formatDateRu(sub.expire) : "бессрочно") : "—"}</b>\n` +
    `• Пробный период (7 дней): <b>${trialUsed ? "использован" : "доступен"}</b>\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b>\n` +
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
    const edited = await tgApi(botToken, "editMessageCaption", { chat_id: chatId, message_id: messageId, caption: text, parse_mode: "HTML", reply_markup: markup });
    if (edited?.ok) {
      await cleanupDuplicateWindows(botToken, env, chatId, messageId);
      await rememberWindowMessage(env, chatId, edited, messageId);
      return edited;
    }
  }
  return sendSingleMessage(botToken, env, chatId, { text, parse_mode: "HTML", reply_markup: markup }, messageId);
}

async function showDevices(botToken, env, chatId, userId, messageId = null, noteText = "") {
  const adminUsername = getAdminUsername(env);
  const sub = await getUserSubByUserId(env, userId);
  const items = getAllDeviceItems(sub);
  const activeCount = sub.devices.filter((d) => Boolean(getDeviceIdKey(d))).length;
  const baseLimit = getDeviceLimit(env);
  const extraSlots = Math.max(0, Number(sub.deviceLimit || baseLimit) - baseLimit);

  let body = `<b>Устройства (${activeCount} / ${sub.deviceLimit})</b>\nДоп. слоты: <b>+${extraSlots}</b> (базово: <b>${baseLimit}</b>)\n\n`;
  if (noteText) body += `${noteText}\n\n`;

  const rows = [];
  if (items.length === 0) {
    body += `Подключённых устройств пока нет.`;
  } else {
    body += `Выберите устройство для управления:`;
    items.forEach((item, idx) => {
      const { client, device } = formatDeviceMeta(item.entry, idx, item.key);
      rows.push([{ text: `${item.isBlocked ? "🔒" : "📱"} ${device} · ${client}`, callback_data: `dev_cfg:${idx}` }]);
    });
  }
  rows.push([{ text: "➕ Дополнительные услуги", callback_data: "addon_services" }]);
  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, chatId, { text: body, parse_mode: "HTML", reply_markup: { inline_keyboard: rows } }, messageId);
}

async function showDeviceManage(botToken, env, chatId, userId, deviceIndex, messageId = null, noteText = "") {
  const sub = await getUserSubByUserId(env, userId);
  const items = getAllDeviceItems(sub);
  const idx = Number(deviceIndex);
  const item = Number.isInteger(idx) && idx >= 0 && idx < items.length ? items[idx] : null;
  if (!item) return showDevices(botToken, env, chatId, userId, messageId, "⚠️ Устройство не найдено.");

  const { client, device, osInfo, hwid, location } = formatDeviceMeta(item.entry, idx, item.key);
  let text =
    `<b>Управление устройством</b>\n\n` +
    `• Модель: <b>${device}</b>\n` +
    (osInfo && osInfo !== device ? `• Система: <b>${osInfo}</b>\n` : "") +
    `• Клиент: <b>${client}</b>\n` +
    `• HWID: <code>${hwid}</code>\n` +
    `• Локация: <b>${location}</b>\n` +
    `• Статус: <b>${item.isBlocked ? "🔒 заблокировано" : "🟢 активно"}</b>`;
  if (noteText) text += `\n\n${noteText}`;

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: item.isBlocked ? "🔓 Разблокировать" : "🔒 Заблокировать", callback_data: `${item.isBlocked ? "unblock_idx" : "block_idx"}:${idx}` },
          { text: "🗑 Удалить", callback_data: `rmdev_idx:${idx}` }
        ],
        [{ text: "⬅️ К списку устройств", callback_data: "devices" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function sendAddonPaymentOption(botToken, env, chatId, count, messageId = null) {
  const n = Number(count);
  const preset = DEVICE_ADDONS.find((a) => a.count === n);
  const rubPerMonth = preset ? preset.rubPerMonth : n * EXTRA_DEVICE_PRICE_RUB_PER_MONTH;
  const adminUsername = getAdminUsername(env);

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text: `<b>Подключение допуслуги: +${n} устройство(а)</b>\n\n• Стоимость: <b>${rubPerMonth} ₽/мес</b>`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оформить +${n} устр. (${rubPerMonth} ₽/мес)`, url: buildAddonPayUrl(n, rubPerMonth, adminUsername) }],
        [{ text: "⬅️ Назад к допуслугам", callback_data: "addon_services" }],
        [{ text: "⬅️ Главное меню", callback_data: "menu" }]
      ]
    }
  }, messageId);
}

async function activateTrial(botToken, env, chatId, userId, origin, messageId = null) {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialKey = `trial_used:${userId}`;
  if (kv && (await kv.get(trialKey))) {
    await sendSingleMessage(botToken, env, chatId, {
      text: "Пробный период на 7 дней уже был использован для этого аккаунта.",
      reply_markup: { inline_keyboard: [[{ text: "⚡ Купить подписку", callback_data: "tariffs" }]] }
    }, messageId);
    return;
  }

  if (kv) await kv.put(trialKey, "1");
  const { sub, subUrl, bonusDaysAdded } = await issueSubscription(env, userId, TRIAL_DAYS, origin, "trial");
  if (sub.devices.length === 0) await registerTrialIdleTracking(env, userId, Math.floor(Date.now() / 1000));

  await sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>⚡ Пробный период активирован</b>\n\n` +
      `• Начислено: <b>${TRIAL_DAYS + (bonusDaysAdded || 0)} дн.</b>\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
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

async function showPromoPrompt(botToken, env, chatId, userId, messageId = null, returnTo = "menu") {
  const kv = store(env);
  if (!(await isPromosEnabled(env))) {
    if (kv) await kv.delete(promoStateKey(userId));
    const cancelCb = returnTo === "tariffs" ? "tariffs" : "menu";
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: "⛔ Активация промокодов сейчас выключена.",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: cancelCb }]] }
    }, messageId);
  }
  if (kv) await kv.put(promoStateKey(userId), returnTo || "menu", { expirationTtl: 600 });
  const cancelCb = returnTo === "tariffs" ? "tariffs" : "cancel_promo";
  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text: `<b>🎟 Активация промокода</b>\n\nОтправьте промокод (например, <code>DECEMBER50</code> или <code>NOVEMBER20</code>) ответным сообщением в чат.`,
    reply_markup: { inline_keyboard: [[{ text: "❌ Отмена", callback_data: cancelCb }]] }
  }, messageId);
}

async function redeemPromoCode(botToken, env, chatId, userId, rawCode, origin, messageId = null, returnTo = "menu") {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  if (kv) await kv.delete(promoStateKey(userId));

  if (!(await isPromosEnabled(env))) {
    const backCb = returnTo === "tariffs" ? "tariffs" : "menu";
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: "⛔ Активация промокодов сейчас выключена.",
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: backCb }]] }
    }, messageId);
  }

  const code = String(rawCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const promo = await resolvePromoForRedemption(env, code);

  if (!promo) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `❌ Промокод <code>${code || "—"}</code> не найден или недействителен.`,
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  if (await isPromoIndividuallyDisabled(env, promo.code)) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⛔ Промокод <code>${promo.code}</code> сейчас отключён.`,
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (promo.expiresAt && nowSec > promo.expiresAt) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⏳ Срок действия промокода <code>${promo.code}</code> истёк.`,
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const usedKey = `promo_used:${promo.code}:${userId}`;
  if (kv && (await kv.get(usedKey))) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⚠️ Вы уже активировали промокод <code>${promo.code}</code> ранее.`,
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const maxActivations = Number(promo.maxActivations || PROMO_MAX_ACTIVATIONS);
  const currentActivations = await getPromoActivationCount(env, promo.code);
  if (currentActivations >= maxActivations) {
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text: `⚠️ Лимит активаций промокода <code>${promo.code}</code> (${maxActivations} активаций) исчерпан.`,
      reply_markup: { inline_keyboard: [[{ text: "⬅️ Главное меню", callback_data: "menu" }]] }
    }, messageId);
  }

  const nextActivations = currentActivations + 1;
  if (kv) {
    await kv.put(getPromoActivationCountKey(promo.code), String(nextActivations));
  }

  if (promo.discountPercent) {
    if (kv) {
      await kv.put(usedKey, JSON.stringify({ discountPercent: promo.discountPercent, at: Date.now() }));
      await kv.put(activeDiscountPromoKey(userId), JSON.stringify({ code: promo.code, discountPercent: promo.discountPercent, at: Date.now() }));
    }
    return sendSingleMessage(botToken, env, chatId, {
      parse_mode: "HTML",
      text:
        `<b>🎉 Промокод <code>${promo.code}</code> активирован!</b>\n\n` +
        `• Скидка на покупку подписки: <b>${promo.discountPercent}%</b>\n` +
        `• Активаций: <b>${nextActivations} / ${maxActivations}</b>\n` +
        `• Цены в разделе покупки пересчитаны автоматически.`,
      reply_markup: {
        inline_keyboard: [
          [{ text: "⚡ Перейти к покупке", callback_data: "tariffs" }],
          [{ text: "⬅️ Главное меню", callback_data: "menu" }]
        ]
      }
    }, messageId);
  }

  const days = randomIntInclusive(promo.minDays, promo.maxDays);
  if (kv) await kv.put(usedKey, JSON.stringify({ days, at: Date.now() }));
  const { sub, subUrl, bonusDaysAdded } = await issueSubscription(env, userId, days, origin, "promo");

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>🎉 Промокод <code>${promo.code}</code> активирован!</b>\n\n` +
      `• Начислено: <b>${days + (bonusDaysAdded || 0)} дн.</b>\n` +
      `• Активаций: <b>${nextActivations} / ${maxActivations}</b>\n` +
      `• Действует до: <b>${formatDateRu(sub.expire)}</b>\n` +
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
  if (!kv) return [];
  const ids = new Set();
  let cursor;
  do {
    const res = await kv.list({ prefix: "tg_user:", cursor });
    for (const k of res.keys || []) {
      const id = k.name.slice("tg_user:".length);
      if (/^\d{4,20}$/.test(id)) ids.add(Number(id));
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  return Array.from(ids);
}

async function runPromoCodeBroadcast(botToken, env, adminChatId, rawPromoCode, campaignId = "") {
  const promo = await resolvePromoForRedemption(env, rawPromoCode);
  if (!promo) {
    await tgApi(botToken, "sendMessage", {
      chat_id: adminChatId,
      parse_mode: "HTML",
      text: "⚠️ Укажите корректный промокод вида <code>december50</code> или <code>november20</code>.\nПример: <code>/promo december50</code>"
    });
    return;
  }

  const kv = store(env);
  const userIds = await listAllTelegramUserIds(env);
  const effectiveCampaignId = campaignId || `promo_${promo.code.toLowerCase()}`;
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const uid of userIds) {
    const markerKey = `broadcast_sent:${effectiveCampaignId}:${uid}`;
    if (kv && (await kv.get(markerKey))) { skipped++; continue; }
    const res = await tgApi(botToken, "sendMessage", {
      chat_id: uid,
      parse_mode: "HTML",
      text: buildDisappearingPromoText(promo.code, promo),
      reply_markup: {
        inline_keyboard: [[{ text: "🎁 Активировать промокод", callback_data: `redeem:${promo.code}` }]]
      }
    });
    if (res?.ok) { if (kv) await kv.put(markerKey, String(Date.now())); sent++; }
    else failed++;
    await new Promise((r) => setTimeout(r, 45));
  }

  const activationsUsed = await getPromoActivationCount(env, promo.code);
  const maxActivations = Number(promo.maxActivations || PROMO_MAX_ACTIVATIONS);

  await tgApi(botToken, "sendMessage", {
    chat_id: adminChatId,
    parse_mode: "HTML",
    text:
      `<b>📢 Рассылка промокода завершена</b>\n` +
      `• Код: <code>${promo.code}</code>\n` +
      `• Лимит активаций: <b>${activationsUsed} / ${maxActivations}</b>\n` +
      `• Отправлено: <b>${sent}</b>\n` +
      `• Пропущено: <b>${skipped}</b>\n` +
      `• Ошибок: <b>${failed}</b>`
  });
}

async function runOneTimePromoBroadcast(botToken, env, adminChatId, campaignId = "freedecember_2026") {
  return runPromoCodeBroadcast(botToken, env, adminChatId, "FREEDECEMBER", campaignId);
}

async function runDecember50PromoBroadcast(botToken, env, adminChatId, campaignId = "december50_2026") {
  return runPromoCodeBroadcast(botToken, env, adminChatId, "DECEMBER50", campaignId);
}

async function runChannelTest(botToken, env, chatId, actorUserId, rawTarget = null) {
  const channel = getRequiredChannel(env);
  const lines = [`<b>🧪 Тест подключения к каналу</b>\n• Канал: <code>${channel.chatId}</code>`];
  const chatRes = await tgApi(botToken, "getChat", { chat_id: channel.chatId });
  if (!chatRes?.ok) {
    lines.push(`• Доступ: <b>❌ ошибка</b>`);
    await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: lines.join("\n") });
    return;
  }
  const meRes = await tgApi(botToken, "getMe", {});
  const botMemberRes = await tgApi(botToken, "getChatMember", { chat_id: channel.chatId, user_id: Number(meRes?.result?.id || 0) });
  lines.push(`• Статус бота: <code>${botMemberRes?.result?.status || "unknown"}</code>`);
  const targetId = rawTarget && /^-?\d{4,20}$/.test(String(rawTarget).trim()) ? String(rawTarget).trim() : String(actorUserId);
  const memberRes = await tgApi(botToken, "getChatMember", { chat_id: channel.chatId, user_id: Number(targetId) });
  lines.push(`• Участник ${targetId}: <code>${memberRes?.result?.status || "unknown"}</code>`);
  await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: lines.join("\n") });
}

function resolveWebhookUrl(origin, rawUrl = "") {
  const clean = String(rawUrl || "").trim();
  if (clean && /^https:\/\/\S+/i.test(clean)) {
    return clean;
  }
  return `${origin}/webhook`;
}

async function runSetWebhookCommand(botToken, chatId, origin, rawUrl = "") {
  const targetUrl = resolveWebhookUrl(origin, rawUrl);
  const res = await tgApi(botToken, "setWebhook", { url: targetUrl });
  if (!res?.ok) {
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: `<b>❌ Ошибка привязки вебхука</b>\n• URL: <code>${targetUrl}</code>\n• Ответ: <code>${res?.description || "unknown error"}</code>`
    });
    return;
  }
  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: `<b>✅ Вебхук привязан</b>\n• URL: <code>${targetUrl}</code>\n• Описание: <code>${res?.description || "Webhook was set"}</code>`
  });
}

async function runWebhookInfoCommand(botToken, chatId) {
  const res = await tgApi(botToken, "getWebhookInfo", {});
  if (!res?.ok) {
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: `<b>❌ Ошибка проверки вебхука</b>\n• Ответ: <code>${res?.description || "unknown error"}</code>`
    });
    return;
  }
  const info = res.result || {};
  const lastErrTs = info.last_error_date ? formatDateRu(info.last_error_date) : "—";
  const text =
    `<b>📡 Статус вебхука (getWebhookInfo)</b>\n\n` +
    `• URL: <code>${info.url || "не задан"}</code>\n` +
    `• Ожидает обновлений: <b>${Number(info.pending_update_count || 0)}</b>\n` +
    `• Последняя ошибка: <b>${lastErrTs}</b>\n` +
    `• Текст ошибки: <code>${info.last_error_message || "нет"}</code>`;
  await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text });
}

async function sendCardPaymentOption(botToken, env, chatId, tariffCode, messageId = null, userId = null) {
  const tariff = TARIFFS[tariffCode] || TARIFFS["1m"];
  const adminUsername = getAdminUsername(env);
  const activePromo = userId ? await getActiveDiscountPromo(env, userId) : null;
  const finalRub = calcDiscountedRub(tariff.totalRub, activePromo);
  const hasDiscount = Boolean(activePromo && finalRub !== tariff.totalRub);

  const lines = [
    hasDiscount
      ? `<b>Оплата тарифа «${tariff.title}» — ${finalRub} ₽</b> <s>${tariff.totalRub} ₽</s>`
      : `<b>Оплата тарифа «${tariff.title}» — ${tariff.totalRub} ₽</b>`
  ];
  if (hasDiscount) {
    lines.push(`🎟 Промокод: <code>${activePromo.code}</code> (-${activePromo.discountPercent}%)`);
    lines.push(`<i>Промокод действует на одну оплату и спишется при нажатии «Оплатить».</i>`);
  }

  const payButton = hasDiscount
    ? { text: `💳 Оплатить · ${finalRub} ₽`, callback_data: `pay_card:${tariff.code}` }
    : { text: `💳 Оплатить картой (РФ) · ${finalRub} ₽`, url: buildCardPayUrl(tariff, adminUsername, finalRub, null) };

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text: lines.join("\n"),
    reply_markup: {
      inline_keyboard: [
        [payButton],
        [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }],
        [{ text: "⬅️ Другой тариф", callback_data: "tariffs" }],
        [{ text: "❌ Отмена", callback_data: "cancel_pay" }]
      ]
    }
  }, messageId);
}

async function consumeAndBuildCardPayment(botToken, env, chatId, userId, tariffCode, messageId = null) {
  const tariff = TARIFFS[tariffCode] || TARIFFS["1m"];
  const adminUsername = getAdminUsername(env);
  const kv = store(env);
  const activePromo = userId ? await getActiveDiscountPromo(env, userId) : null;
  const finalRub = calcDiscountedRub(tariff.totalRub, activePromo);
  const hasDiscount = Boolean(activePromo && finalRub !== tariff.totalRub);

  if (hasDiscount && kv && userId) {
    await kv.delete(activeDiscountPromoKey(userId)).catch(() => {});
  }

  const payUrl = buildCardPayUrl(tariff, adminUsername, finalRub, hasDiscount ? activePromo : null);
  const textLines = [
    hasDiscount
      ? `<b>Счёт сформирован — ${finalRub} ₽</b> <s>${tariff.totalRub} ₽</s>`
      : `<b>Счёт сформирован — ${finalRub} ₽</b>`,
    `• Тариф: <b>${tariff.title}</b>`
  ];
  if (hasDiscount) {
    textLines.push(`• Применён и списан промокод: <code>${activePromo.code}</code> (-${activePromo.discountPercent}%)`);
  }
  textLines.push(`\nНажмите кнопку ниже, чтобы перейти в оплату с готовым сообщением.`);

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text: textLines.join("\n"),
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Перейти к оплате · ${finalRub} ₽`, url: payUrl }],
        [{ text: "⬅️ К тарифам", callback_data: "tariffs" }],
        [{ text: "❌ Отмена", callback_data: "cancel_pay" }]
      ]
    }
  }, messageId);
}

export async function handleTelegramUpdate(env, update, origin) {
  const botToken = getBotToken(env);

  if (update?.message) {
    const msg = update.message;
    const chatType = msg?.chat?.type;
    if (chatType === "group" || chatType === "supergroup") return;

    const chatId = msg.chat.id;
    const userId = msg.from?.id;
    const incomingMsgId = msg.message_id || null;
    const text = (msg.text || "").trim();

    if (!userId) return;

    await enqueueChatTask(chatId, async () => {
      await syncTelegramUser(env, msg.from);

      if (text === "/chanelltest" || text.startsWith("/chanelltest ")) {
        await runChannelTest(botToken, env, chatId, userId, text.split(/\s+/).slice(1).join(" ").trim() || null);
        return;
      }

      const refId = parseStartReferralId(text);
      if (text === "/start" || refId) {
        if (refId) await recordPendingReferral(env, userId, refId);
        const kv = store(env);
        if (kv) await kv.delete(promoStateKey(userId));
        await showLegalConsent(botToken, env, chatId, incomingMsgId, true);
        return;
      }

      const subCheck = await checkChannelSubscribed(botToken, env, userId);
      if (!subCheck.ok) {
        const kv = store(env);
        if (kv) await kv.delete(promoStateKey(userId));
        await showSubscribeRequired(botToken, env, chatId, subCheck.channel, incomingMsgId, subCheck.reason, true);
        return;
      }

      await processConfirmedReferralReward(botToken, env, userId, origin);

      if (text === "/menu") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showMainMenu(botToken, env, chatId, userId, incomingMsgId); return; }
      if (text === "/referral" || text === "/ref") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showReferralProgram(botToken, env, chatId, userId, incomingMsgId); return; }
      if (text === "/status") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showStatus(botToken, env, chatId, userId, origin, incomingMsgId); return; }
      if (text === "/devices") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showDevices(botToken, env, chatId, userId, incomingMsgId); return; }
      if (text === "/tariffs" || text === "/buy") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showTariffs(botToken, env, chatId, incomingMsgId, userId); return; }

      const parsedAdmin = parseAdminCommandWithPass(text);
      const adminCommandSet = new Set([
        "/admin",
        "/restart",
        "/promomenu",
        "/setpromo",
        "/rassilka",
        "/promo",
        "/promodecember50",
        "/stats",
        "/subs",
        "/ban",
        "/unban",
        "/setwebhook",
        "/webhookinfo",
        "/checkwebhook",
        "/debug",
        "/servs",
        "/accounts",
        "/broadcast",
        "/addsub",
        "/subinfo"
      ]);

      if (adminCommandSet.has(parsedAdmin.cmd)) {
        const authorized = await isAdminAuthorized(env, msg.from, parsedAdmin.hasPass);
        if (!authorized) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "⛔ Неверный или отсутствующий пароль доступа.\nПример: <code>/admin 18032014</code>"
          });
          return;
        }

        const cmd = parsedAdmin.cmd;
        const args = parsedAdmin.args;
        const cleanCmdText = [cmd, ...args].join(" ").trim();

        if (cmd === "/admin") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: getAdminCommandsHelpText(),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/restart") {
          await restartBotInstance(botToken, env, chatId, origin);
          return;
        }

        if (cmd === "/promomenu") {
          await sendPromosControlMenu(botToken, env, chatId, null, "");
          return;
        }

        if (cmd === "/setpromo") {
          const days = parseInt(args[0], 10);
          if (!Number.isFinite(days) || days === 0) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "⚠️ Укажи количество дней: <code>/setpromo 18032014 30</code>",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          const updatedCount = await addDaysToAllActiveSubs(env, days);
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: `✅ Промо/дни применены: <b>${days > 0 ? `+${days}` : days} дн.</b> (затронуто подписок: <b>${updatedCount}</b>).`,
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/rassilka") {
          const messageText = args.join(" ").trim();
          if (!messageText) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "⚠️ Укажи текст рассылки: <code>/rassilka 18032014 Привет всем!</code>",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "⏳ Запускаю рассылку..."
          });
          const result = await runCustomBroadcast(botToken, env, messageText);
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: `📣 Рассылка завершена.\nДоставлено: <b>${result.sent}</b>\nОшибок: <b>${result.failed}</b>`,
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/stats") {
          const { stats } = await collectBotAccounts(env);
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: [
              "<b>📊 Статистика WLVPN:</b>",
              `• Всего аккаунтов: <b>${stats.total}</b>`,
              `• Активных подписок: <b>${stats.active}</b>`,
              `• Истекших подписок: <b>${stats.expired}</b>`,
              `• Без подписки: <b>${stats.inactive}</b>`
            ].join("\n"),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/subs" || cmd === "/subinfo") {
          const targetRaw = args[0];
          if (!targetRaw) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "⚠️ Укажи ID или @username: <code>/subs 18032014 123456789</code>",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          const resolved = await resolveStorageKey(env, targetRaw);
          if (!resolved) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "❌ Пользователь не найден.",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          const sub = await getUserSubByKey(env, resolved.key, { tgUserId: resolved.tgUserId, username: resolved.username });
          const nowSec = Math.floor(Date.now() / 1000);
          const isActive = Boolean(sub.enabled) && (!sub.expire || sub.expire > nowSec);
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text:
              `🔑 <b>${resolved.displayLabel}</b>\n` +
              `• Статус: <b>${isActive ? "активна" : "не активна / заблокирована"}</b>\n` +
              `• Действует до: <b>${sub.expire ? formatDateRu(sub.expire) : (sub.enabled ? "бессрочно" : "—")}</b>\n` +
              `• Устройств: <b>${sub.devices.length} / ${sub.deviceLimit}</b>\n` +
              `• Ссылка: <code>${sub.token ? `${origin}/sub/${encodeURIComponent(sub.token)}` : "нет"}</code>`,
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/ban" || cmd === "/unban") {
          const targetRaw = args[0];
          if (!targetRaw) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: `⚠️ Укажи ID или @username: <code>${cmd} 18032014 123456789</code>`,
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          const resolved = await resolveStorageKey(env, targetRaw);
          if (!resolved) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "❌ Пользователь не найден.",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          const isBan = cmd === "/ban";
          const sub = await getUserSubByKey(env, resolved.key, { tgUserId: resolved.tgUserId, username: resolved.username });
          const token = sub.token || randomToken(24);
          await saveSubRecord(env, token, resolved.key, { ...sub, enabled: !isBan }, { tgUserId: resolved.tgUserId, username: resolved.username });
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: isBan
              ? `🚫 Аккаунт <b>${resolved.displayLabel}</b> заблокирован (подписка отключена).`
              : `✅ Аккаунт <b>${resolved.displayLabel}</b> разблокирован.`,
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }

        if (cmd === "/setwebhook") {
          await runSetWebhookCommand(botToken, chatId, origin, args.join(" ").trim());
          return;
        }
        if (cmd === "/webhookinfo" || cmd === "/checkwebhook") {
          await runWebhookInfoCommand(botToken, chatId);
          return;
        }
        if (cmd === "/debug") {
          const kv = store(env);
          const sub = await getUserSubByUserId(env, userId);
          const nowSec = Math.floor(Date.now() / 1000);
          const lastSyncErr = kv ? await kv.get(`debug:last_update_error:${userId}`) : null;
          const subUrl = sub.token ? `${origin}/sub/${encodeURIComponent(sub.token)}` : "не создана";

          const diagLines = [
            `<b>🐞 Debug: диагностика подписки и клиента</b>`,
            `• User ID: <code>${userId}</code>`,
            `• KV подключен: <b>${kv ? "✅ да" : "❌ нет (SUBS/KV не привязан)"}</b>`,
            `• Токен подписки: <code>${sub.token || "отсутствует"}</code>`,
            `• Статус подписки: <b>${sub.enabled && (!sub.expire || sub.expire > nowSec) ? "активна" : "не активна / истекла"}</b>`,
            `• Ссылка: <code>${subUrl}</code>`,
            ``,
            `<b>❌ Причина, из-за которой не обновляется:</b>`,
            lastSyncErr
              ? `<code>${lastSyncErr}</code>`
              : `<code>[ERR_SUB_UPDATE_FAILED] Клиент передаёт неподдерживаемый User-Agent (ожидаются INCY или Happ) либо не привязан KV-namespace SUBS.</code>`,
            ``,
            `<i>💡 Для клиентов подписки требуется User-Agent с Happ или INCY и активный статус подписки.</i>`
          ];

          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: diagLines.join("\n"),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (cmd === "/servs") {
          const result = await applyServsCommand(env, cleanCmdText);
          await sendServsPanel(botToken, env, chatId, null, result.banner);
          return;
        }
        if (cmd === "/accounts") {
          const { filter, page, search, deltaDays } = parseAccountsCommandArgs(cleanCmdText);
          let grantBanner = "";
          if (deltaDays !== null && deltaDays !== 0 && search) {
            const resolved = await resolveStorageKey(env, search.label);
            const targetId = resolved?.tgUserId || (search.kind === "id" ? search.value : null);
            if (targetId) {
              if (deltaDays > 0) {
                const granted = await grantSubscriptionDaysFromAccounts(env, targetId, deltaDays, origin);
                if (granted) grantBanner = `✅ Выдано <b>+${granted.days} дн.</b> для <code>${granted.userId}</code>`;
              } else {
                const revoked = await revokeSubscriptionDaysFromAccounts(env, targetId, Math.abs(deltaDays), origin);
                if (revoked) grantBanner = `➖ Списано <b>-${revoked.days} дн.</b> у <code>${revoked.userId}</code>`;
              }
            }
          }
          await sendAccountsPage(botToken, env, chatId, page, null, filter, search, grantBanner, null);
          return;
        }
        if (cmd === "/broadcast") {
          const campaignId = args[0] || "freedecember_2026";
          await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: `⏳ Запускаю рассылку <code>${campaignId}</code>...` });
          await runOneTimePromoBroadcast(botToken, env, chatId, campaignId);
          return;
        }
        if (cmd === "/promo") {
          const rawPromo = args[0] || "";
          const campaignId = args[1] || "";
          if (!rawPromo) {
            await tgApi(botToken, "sendMessage", {
              chat_id: chatId,
              parse_mode: "HTML",
              text: "⚠️ Укажите промокод: <code>/promo december50</code> или <code>/promo november20</code>",
              reply_markup: getAdminPanelKeyboard()
            });
            return;
          }
          await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: `⏳ Запускаю промо-рассылку...` });
          await runPromoCodeBroadcast(botToken, env, chatId, rawPromo, campaignId);
          return;
        }
        if (cmd === "/promodecember50") {
          const campaignId = args[0] || "december50_2026";
          await tgApi(botToken, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: `⏳ Запускаю промо-рассылку...` });
          await runDecember50PromoBroadcast(botToken, env, chatId, campaignId);
          return;
        }
        if (cmd === "/addsub") {
          const res = await issueSubscriptionByTarget(env, args[0], Number(args[1] || 30), origin, "paid");
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: res.error || `✅ Выдано для <b>${res.target.displayLabel}</b> до <b>${formatDateRu(res.sub.expire)}</b>\n<code>${res.subUrl}</code>`,
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
      }

      if (text === "/promo") { await showPromoPrompt(botToken, env, chatId, userId, incomingMsgId, "menu"); return; }
      if (text.startsWith("/promo ")) { await redeemPromoCode(botToken, env, chatId, userId, text.slice(7).trim(), origin, incomingMsgId, "menu"); return; }

      const kv = store(env);
      if (text && !text.startsWith("/") && kv) {
        const adminCreateMode = await kv.get(adminPromoInputKey(userId));
        if (adminCreateMode && (await isAdminAuthorized(env, msg.from, false))) {
          await kv.delete(adminPromoInputKey(userId)).catch(() => {});
          const parts = text.trim().split(/\s+/);
          const codeArg = parts[0] || "";
          const discountArg = parts[1] || "";
          const limitArg = parts[2] || PROMO_MAX_ACTIVATIONS;
          const created = await createOrUpdateCustomPromo(env, codeArg, discountArg, limitArg);
          const banner = created.ok
            ? `✅ Промокод <code>${created.promo.code}</code> создан (-${created.promo.discountPercent}%, лимит ${created.promo.maxActivations}).`
            : `⚠️ ${created.error}`;
          await sendPromosControlMenu(botToken, env, chatId, null, banner, false);
          return;
        }

        const awaitMode = await kv.get(promoStateKey(userId));
        if (awaitMode) {
          await redeemPromoCode(botToken, env, chatId, userId, text, origin, incomingMsgId, awaitMode);
        }
      }
    });
    return;
  }

  if (update?.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const messageId = cq.message?.message_id || null;
    const userId = cq.from?.id;
    const data = cq.data || "";
    if (!chatId || !userId) {
      await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
      return;
    }

    await enqueueChatTask(chatId, async () => {
      await syncTelegramUser(env, cq.from);
      const adminUser = await isAdminAuthorized(env, cq.from, false);

      if (data.startsWith("adm_")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        if (!adminUser) {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "⛔ Сессия админа не активна. Введите: <code>/admin 18032014</code>"
          });
          return;
        }

        if (data === "adm_panel") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: getAdminCommandsHelpText(),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_restart") {
          await restartBotInstance(botToken, env, chatId, origin);
          return;
        }
        if (data === "adm_promos") {
          await sendPromosControlMenu(botToken, env, chatId, messageId, "");
          return;
        }
        if (data === "adm_promos_on") {
          await setPromosEnabled(env, true);
          await sendPromosControlMenu(botToken, env, chatId, messageId, "✅ Промокоды включены — подбор и активация доступны всем.");
          return;
        }
        if (data === "adm_promos_off") {
          await setPromosEnabled(env, false);
          await sendPromosControlMenu(botToken, env, chatId, messageId, "⛔ Промокоды выключены.");
          return;
        }
        if (data === "adm_promo_create") {
          const kv = store(env);
          if (kv) await kv.put(adminPromoInputKey(userId), "create", { expirationTtl: 600 });
          await sendPromosControlMenu(botToken, env, chatId, messageId, "", true);
          return;
        }
        if (data.startsWith("adm_promo_toggle:")) {
          const targetCode = data.slice("adm_promo_toggle:".length).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
          if (!targetCode) {
            await sendPromosControlMenu(botToken, env, chatId, messageId, "⚠️ Некорректный код промокода.");
            return;
          }
          const currentlyDisabled = await isPromoIndividuallyDisabled(env, targetCode);
          const nextDisabled = !currentlyDisabled;
          await setPromoIndividuallyDisabled(env, targetCode, nextDisabled);
          const verifyDisabled = await isPromoIndividuallyDisabled(env, targetCode);
          const globalEnabled = await isPromosEnabled(env);
          const statusNote = verifyDisabled
            ? `🔴 Промокод <code>${targetCode}</code> отключён.`
            : globalEnabled
              ? `🟢 Промокод <code>${targetCode}</code> включён.`
              : `🟡 Промокод <code>${targetCode}</code> включён индивидуально, но общий статус промокодов сейчас <b>ВЫКЛЮЧЕН</b>.`;
          await sendPromosControlMenu(botToken, env, chatId, messageId, statusNote);
          return;
        }
        if (data.startsWith("adm_promo_del:")) {
          const targetCode = data.slice("adm_promo_del:".length).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
          if (!targetCode) {
            await sendPromosControlMenu(botToken, env, chatId, messageId, "⚠️ Некорректный код промокода для удаления.");
            return;
          }
          await deleteCustomPromo(env, targetCode);
          await setPromoIndividuallyDisabled(env, targetCode, true);
          await sendPromosControlMenu(botToken, env, chatId, messageId, `🗑 Промокод <code>${targetCode}</code> удалён и отключён.`);
          return;
        }
        if (data === "adm_logout") {
          const kv = store(env);
          if (kv) await kv.delete(`admin_auth:${userId}`).catch(() => {});
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "🚪 Вы вышли из админ-панели."
          });
          return;
        }
        if (data === "adm_help_rassilka") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "📣 Для рассылки отправь:\n<code>/rassilka 18032014 Текст сообщения</code>\n\nИли промо-рассылку:\n<code>/promo 18032014 december50</code>",
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_help_setpromo") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "🎁 Начислить дни всем активным:\n<code>/setpromo 18032014 30</code>\n\nВыдать конкретному пользователю:\n<code>/addsub 18032014 @username 30</code>",
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_accounts") {
          await sendAccountsPage(botToken, env, chatId, 1, null, "all", null, "", null);
          return;
        }
        if (data === "adm_stats") {
          const { stats } = await collectBotAccounts(env);
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: [
              "<b>📊 Статистика WLVPN:</b>",
              `• Всего аккаунтов: <b>${stats.total}</b>`,
              `• Активных подписок: <b>${stats.active}</b>`,
              `• Истекших подписок: <b>${stats.expired}</b>`,
              `• Без подписки: <b>${stats.inactive}</b>`
            ].join("\n"),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_subs") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "🔑 Проверка подписки:\n<code>/subs 18032014 USER_ID</code>\n\nВыдача подписки:\n<code>/addsub 18032014 USER_ID 30</code>",
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_help_ban") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "🚫 Бан / разбан:\n<code>/ban 18032014 USER_ID</code>\n<code>/unban 18032014 USER_ID</code>",
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_servs") {
          await sendServsPanel(botToken, env, chatId, null, "");
          return;
        }
        if (data === "adm_webhook_menu") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: "📡 Управление вебхуком и отладкой:\n• <code>/setwebhook 18032014</code>\n• <code>/webhookinfo 18032014</code>\n• <code>/debug 18032014</code>",
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
        if (data === "adm_commands") {
          await tgApi(botToken, "sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: getAdminCommandsHelpText(),
            reply_markup: getAdminPanelKeyboard()
          });
          return;
        }
      }

      if (adminUser && data.startsWith("servs_set:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const [a, b] = data.slice(10).split(":");
        const pair = sanitizePingRange(a, b);
        const current = await getServerPingSettings(env);
        await saveServerPingSettings(env, { ...current, global: pair });
        await sendServsPanel(botToken, env, chatId, messageId, `✅ Общий пинг: <b>${pair.minMs}–${pair.maxMs} мс</b>.`);
        return;
      }
      if (adminUser && data === "servs_reset") {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const resetSettings = { global: { minMs: 20, maxMs: 90 }, perTag: {} };
        await saveServerPingSettings(env, resetSettings);
        await sendServsPanel(botToken, env, chatId, messageId, "✅ Сброшено на <b>20–90 мс</b>.");
        return;
      }
      if (adminUser && data.startsWith("accounts_page:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice(14).split(":");
        await sendAccountsPage(botToken, env, chatId, Number(parts[1] || 1), messageId, parts[0] === "active" ? "active" : "all", parts[2] ? decodeURIComponent(parts[2]) : null, "", null);
        return;
      }
      if (adminUser && (data.startsWith("acc_grant:") || data.startsWith("acc_revoke:"))) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const isRev = data.startsWith("acc_revoke:");
        const parts = data.slice(isRev ? 11 : 10).split(":");
        await sendAccountsPage(
          botToken,
          env,
          chatId,
          Number(parts[3] || 1),
          messageId,
          parts[2] === "active" ? "active" : "all",
          parts[4] ? decodeURIComponent(parts[4]) : null,
          "",
          { mode: isRev ? "revoke" : "grant", userId: parts[0], days: Number(parts[1] || 0) }
        );
        return;
      }
      if (adminUser && (data.startsWith("acc_grant_ok:") || data.startsWith("acc_revoke_ok:"))) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const isRev = data.startsWith("acc_revoke_ok:");
        const parts = data.slice(isRev ? 14 : 13).split(":");
        const banner = isRev
          ? `➖ Списано <b>-${parts[1]} дн.</b> у <code>${parts[0]}</code>`
          : `✅ Выдано <b>+${parts[1]} дн.</b> для <code>${parts[0]}</code>`;
        if (isRev) await revokeSubscriptionDaysFromAccounts(env, parts[0], Number(parts[1] || 0), origin);
        else await grantSubscriptionDaysFromAccounts(env, parts[0], Number(parts[1] || 0), origin);
        await sendAccountsPage(botToken, env, chatId, Number(parts[3] || 1), messageId, parts[2] === "active" ? "active" : "all", parts[4] ? decodeURIComponent(parts[4]) : null, banner, null);
        return;
      }
      if (adminUser && data.startsWith("acc_grant_cancel:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice(17).split(":");
        await sendAccountsPage(botToken, env, chatId, Number(parts[1] || 1), messageId, parts[0] === "active" ? "active" : "all", parts[2] ? decodeURIComponent(parts[2]) : null, "↩️ Отменено.", null);
        return;
      }

      if (data !== "check_sub") {
        const subCheck = await checkChannelSubscribed(botToken, env, userId);
        if (!subCheck.ok) {
          await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id, text: "❌ Подпишитесь на канал @wlvpn_official!", show_alert: true });
          await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason);
          return;
        }
      }

      await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });

      if (data === "check_sub" || data === "accept_terms") {
        if (data === "accept_terms") {
          const kv = store(env);
          if (kv) await kv.put(`terms_accepted:${userId}`, "1");
        }
        const subCheck = await checkChannelSubscribed(botToken, env, userId, data === "check_sub");
        if (!subCheck.ok) { await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason); return; }
        const reward = await processConfirmedReferralReward(botToken, env, userId, origin);
        await showMainMenu(botToken, env, chatId, userId, messageId, reward ? `🎉 Реферальный бонус <b>+${reward.friendBonusDays} дней</b>!` : "");
        return;
      }
      if (data === "referral") { await showReferralProgram(botToken, env, chatId, userId, messageId); return; }
      if (data === "menu" || data === "cancel_promo") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showMainMenu(botToken, env, chatId, userId, messageId); return; }
      if (data === "servers") { await showServersTab(botToken, env, chatId, messageId); return; }
      if (data === "rules") { await showRulesTab(botToken, env, chatId, messageId); return; }
      if (data === "promo") { await showPromoPrompt(botToken, env, chatId, userId, messageId, "menu"); return; }
      if (data === "promo:tariffs") { await showPromoPrompt(botToken, env, chatId, userId, messageId, "tariffs"); return; }
      if (data.startsWith("redeem:")) { await redeemPromoCode(botToken, env, chatId, userId, data.slice(7), origin, messageId, "menu"); return; }
      if (data === "tariffs") { const kv = store(env); if (kv) await kv.delete(promoStateKey(userId)); await showTariffs(botToken, env, chatId, messageId, userId); return; }
      if (data === "addon_services") { await showAddonServices(botToken, env, chatId, userId, messageId); return; }
      if (data === "status") { await showStatus(botToken, env, chatId, userId, origin, messageId); return; }
      if (data === "devices") { await showDevices(botToken, env, chatId, userId, messageId); return; }
      if (data.startsWith("dev_cfg:")) { await showDeviceManage(botToken, env, chatId, userId, Number(data.slice(8)), messageId); return; }
      if (data.startsWith("block_idx:") || data.startsWith("unblock_idx:")) {
        const isBlock = data.startsWith("block_idx:");
        const idx = Number(data.slice(isBlock ? 10 : 12));
        const sub = await getUserSubByUserId(env, userId);
        const items = getAllDeviceItems(sub);
        const target = items[idx];
        if (sub.token && target?.key) {
          const hwid = target.key;
          if (isBlock) {
            if (!sub.blockedHwids.includes(hwid)) sub.blockedHwids.push(hwid);
            sub.devices = sub.devices.filter((d) => getDeviceIdKey(d) !== hwid);
          } else {
            sub.blockedHwids = sub.blockedHwids.filter((d) => d !== hwid);
            if (!sub.devices.some((d) => getDeviceIdKey(d) === hwid) && (!sub.deviceLimit || sub.devices.length < sub.deviceLimit)) {
              sub.devices.push({ ...(target.entry || {}), hwid, app: target.entry?.app || "INCY", first: target.entry?.first || Date.now(), last: Date.now() });
            }
          }
          await saveSubRecord(env, sub.token, userId, sub);
          if (sub.devices.length > 0) await clearTrialIdleTracking(env, userId);
        }
        await showDeviceManage(botToken, env, chatId, userId, idx, messageId, isBlock ? "🔒 Заблокировано." : "🔓 Разблокировано.");
        return;
      }
      if (data.startsWith("rmdev_idx:")) {
        const idx = Number(data.slice(10));
        const sub = await getUserSubByUserId(env, userId);
        const target = getAllDeviceItems(sub)[idx];
        if (sub.token && target?.key) {
          sub.devices = sub.devices.filter((d) => getDeviceIdKey(d) !== target.key);
          sub.blockedHwids = sub.blockedHwids.filter((d) => d !== target.key);
          await saveSubRecord(env, sub.token, userId, sub);
        }
        await showDevices(botToken, env, chatId, userId, messageId, "🗑 Удалено.");
        return;
      }
      if (data.startsWith("addon_buy:")) { await sendAddonPaymentOption(botToken, env, chatId, Number(data.slice(10)), messageId); return; }
      if (data.startsWith("addon_del:")) {
        const res = await removeExtraDeviceSlotFromUser(env, userId, Number(data.slice(10)) || 1);
        await showAddonServices(botToken, env, chatId, userId, messageId, res.ok ? `✅ Лимит: <b>${res.sub.deviceLimit}</b>.` : "⚠️ Не удалось изменить лимит.");
        return;
      }
      if (data === "trial") { await activateTrial(botToken, env, chatId, userId, origin, messageId); return; }
      if (data.startsWith("buy:")) { await sendCardPaymentOption(botToken, env, chatId, data.slice(4), messageId, userId); return; }
      if (data.startsWith("pay_card:")) {
        await consumeAndBuildCardPayment(botToken, env, chatId, userId, data.slice(9), messageId);
        return;
      }
      if (data === "cancel_pay") {
        if (messageId) await deleteMessageSafe(botToken, chatId, messageId);
        await cleanupDuplicateWindows(botToken, env, chatId, null, [messageId]);
        const kv = store(env);
        if (kv) await kv.delete(lastWindowKey(chatId));
      }
    });
  }
}

export async function scheduled(event, env, ctx) {
  const task = processTrialIdleReminders(env);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
  else await task;
}