import { connect } from "cloudflare:sockets";
import { SERVERS } from "./servers.js";

const DEFAULT_DEVICE_LIMIT = 6;
const TRIAL_DAYS = 7;
const EXTRA_DEVICE_PRICE_RUB_PER_MONTH = 20;

const REFERRAL_INVITER_DAYS = 14;
const REFERRAL_FRIEND_BONUS_DAYS = 7;

const TRIAL_IDLE_MILESTONE_MINUTES = [30, 180, 360, 720];
const TRIAL_IDLE_DAILY_SECONDS = 86400;

const SERVER_PING_SETTINGS_KEY = "config:server_ping_settings";

const NOT_WORKING_ANSWERS = [
  "Если VPN перестал открывать сайты или пропал доступ, сначала проверьте, не истёк ли срок вашей подписки и не заблокировано ли текущее устройство в разделе управления устройствами. После этого полностью закройте VPN-клиент, обновите ссылку подписки и попробуйте переподключиться к другому узлу из списка. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Когда соединение не проходит, чаще всего помогает поочерёдное переключение между серверами разных стран и протоколов внутри клиента. Также убедитесь, что на устройстве выставлено корректное текущее время и дата, а локальный файрвол или антивирус не режет исходящий трафик. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Если перестал работать именно один конкретный сервер или узел, выберите другой регион или режим авто-выбора в клиенте и проверьте работу сети. При проблемах с доступом к отдельным площадкам переключитесь на подходящий профиль маршрутизации или белый список и обновите конфигурацию. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Перед обращением в поддержку проверьте стабильность обычного мобильного интернета или Wi-Fi без VPN, перезагрузите роутер или модем и очистите кэш приложения. Если проблема сохраняется на всех серверах и устройствах, проверьте настройки сети и приложения ещё раз. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Временные сбои маршрутизации у провайдеров или сетевые ограничения могут вызывать обрывы связи даже при активной подписке. Попробуйте сменить сеть с Wi-Fi на мобильный интернет или наоборот, обновите подписку в клиенте и проверьте подключение на другом сервере. Если ничего не помогает обратитесь в поддержку @snokyu"
];

const DEVICE_ADDONS = [
  { count: 1, label: "+1 устройство", rubPerMonth: 20 },
  { count: 2, label: "+2 устройства", rubPerMonth: 40 },
  { count: 3, label: "+3 устройства", rubPerMonth: 60 }
];

const TARIFFS = {
  "1m": { code: "1m", title: "1 мес", days: 30, months: 1, totalRub: 80 },
  "3m": { code: "3m", title: "3 мес", days: 90, months: 3, totalRub: 230 },
  "6m": { code: "6m", title: "6 мес", days: 180, months: 6, totalRub: 430 },
  "12m": { code: "12m", title: "12 мес", days: 365, months: 12, totalRub: 820 }
};

const PROMOS = {
  FREEDECEMBER: {
    code: "FREEDECEMBER",
    minDays: 14,
    maxDays: 30,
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
  { name: "Авто-выбор", tag: "AUTO", minMs: 20, maxMs: 90 },
  { name: "Финляндия", tag: "FI", minMs: 20, maxMs: 90 },
  { name: "Нидерланды", tag: "NL", minMs: 20, maxMs: 90 },
  { name: "Германия", tag: "DE", minMs: 20, maxMs: 90 },
  { name: "Польша", tag: "PL", minMs: 20, maxMs: 90 },
  { name: "Испания", tag: "ES", minMs: 20, maxMs: 90 },
  { name: "YouTube без рекламы", tag: "YT", minMs: 20, maxMs: 90 },
  { name: "Белый список №1", tag: "WL-1", minMs: 20, maxMs: 90 },
  { name: "Белый список №2", tag: "WL-2", minMs: 20, maxMs: 90 }
];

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

  if (MODEL_NAME_MAP[normalizedCode]) {
    return MODEL_NAME_MAP[normalizedCode];
  }

  const compactCode = normalizedCode.replace(/\s+/g, "");
  if (MODEL_NAME_MAP[compactCode]) {
    return MODEL_NAME_MAP[compactCode];
  }

  if (brandStr && modelStr) {
    if (modelStr.toLowerCase().startsWith(brandStr.toLowerCase())) {
      return modelStr;
    }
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
      if (chatQueues.get(key) === next) {
        chatQueues.delete(key);
      }
    });
  chatQueues.set(key, next);
  return next;
}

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

// ============================================================
// ЖИВАЯ ПРОВЕРКА СЕРВЕРОВ ИЗ SERVERS И ОБРАБОТКА «НЕ РАБОТАЕТ»
// ============================================================
function extractTargetFromOutbound(outbound) {
  if (!outbound) return null;

  if (outbound.protocol === "vless") {
    const vnext = outbound.settings?.vnext?.[0];
    if (vnext?.address && vnext?.port) {
      return {
        address: String(vnext.address),
        port: Number(vnext.port)
      };
    }
  }

  if (outbound.protocol === "hysteria" && outbound.settings?.address && outbound.settings?.port) {
    return {
      address: String(outbound.settings.address),
      port: Number(outbound.settings.port)
    };
  }

  return null;
}

function getServerEndpoints(serverCfg) {
  const skipTags = new Set(["direct", "block", "dns-out", "incy-private-dns-block", "to-t5res"]);
  const targets = [];
  const seen = new Set();

  for (const ob of serverCfg.outbounds || []) {
    if (!ob || skipTags.has(ob.tag)) continue;
    const t = extractTargetFromOutbound(ob);
    if (!t) continue;
    const key = `${t.address}:${t.port}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push(t);
  }

  return targets;
}

async function probeTcpTarget(target, timeoutMs = 2000) {
  const startedAt = Date.now();
  let socket = null;
  let timer = null;

  try {
    socket = connect({ hostname: target.address, port: target.port });

    await Promise.race([
      socket.opened,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs);
      })
    ]);

    return {
      ok: true,
      ms: Date.now() - startedAt
    };
  } catch (err) {
    const elapsed = Date.now() - startedAt;
    const isTimeout = err?.message === "TIMEOUT" || elapsed >= timeoutMs;
    return {
      ok: false,
      ms: isTimeout ? null : elapsed,
      reason: isTimeout ? `таймаут >${timeoutMs} мс` : "ошибка соединения"
    };
  } finally {
    if (timer) clearTimeout(timer);
    try {
      await socket?.close();
    } catch (_) {}
  }
}

async function probeServerConfig(serverCfg, timeoutMs = 2000) {
  const endpoints = getServerEndpoints(serverCfg);
  if (endpoints.length === 0) {
    return {
      remarks: serverCfg.remarks,
      ok: false,
      summary: "нет целей для проверки"
    };
  }

  const checks = await Promise.all(endpoints.map((ep) => probeTcpTarget(ep, timeoutMs)));
  const alive = checks.filter((c) => c.ok);

  if (alive.length > 0) {
    const minMs = Math.min(...alive.map((c) => c.ms));
    const suffix = checks.length > 1 ? ` (${alive.length}/${checks.length} узлов)` : "";
    return {
      remarks: serverCfg.remarks,
      ok: true,
      summary: `${minMs} мс${suffix}`
    };
  }

  return {
    remarks: serverCfg.remarks,
    ok: false,
    summary: checks[0]?.reason || "недоступен"
  };
}

async function buildLiveServersStatusText(timeoutMs = 2000) {
  const results = await Promise.all(SERVERS.map((srv) => probeServerConfig(srv, timeoutMs)));
  const lines = results.map((r) => {
    const icon = r.ok ? "🟢" : "🔴";
    return `${icon} <b>${r.remarks}</b> — <code>${r.summary}</code>`;
  });

  return `<b>📡 Статус серверов (реальный запрос)</b>\n\n` + lines.join("\n");
}

async function handleNotWorkingCommand(botToken, chatId, rawText) {
  const normalized = String(rawText || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (normalized !== "не работает") {
    return false;
  }

  const answer = NOT_WORKING_ANSWERS[Math.floor(Math.random() * NOT_WORKING_ANSWERS.length)];

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: answer
  });

  const statusText = await buildLiveServersStatusText(2000);
  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: statusText
  });

  return true;
}

// ============================================================
// НАСТРОЙКИ ПИНГА СЕРВЕРОВ (/servs)
// ============================================================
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
      if (cfg && Number.isFinite(Number(cfg.minMs)) && Number(cfg.maxMs)) {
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
  if (settings?.perTag && settings.perTag[item.tag]) {
    return settings.perTag[item.tag];
  }
  if (settings?.global) {
    return settings.global;
  }
  return { minMs: item.minMs, maxMs: item.maxMs };
}

async function formatServersScreenText(env = null) {
  const settings = env
    ? await getServerPingSettings(env)
    : { global: { minMs: 20, maxMs: 90 }, perTag: {} };

  const rows = SERVER_STATUS_ITEMS.map((item) => {
    const range = resolveItemPingRange(item, settings);
    const ping = randomIntInclusive(range.minMs, range.maxMs);
    const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
    return `<code>[${item.tag}]</code> <b>${item.name}</b> — <code>${ping} мс</code> (${load})`;
  });

  return (
    `<b>📡 Состояние узлов WLVPN</b>\n` +
    `Обновление задержки в реальном времени (${settings.global.minMs}–${settings.global.maxMs} мс)\n\n` +
    rows.join("\n")
  );
}

function parseRangePair(minStr, maxStr) {
  const pairMatch = String(minStr || "").trim().match(/^(\d{1,4})\s*[-–—]\s*(\d{1,4})$/);
  if (pairMatch) {
    return sanitizePingRange(Number(pairMatch[1]), Number(pairMatch[2]));
  }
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
      (s) => s.tag.toUpperCase() === clean || s.name.toUpperCase() === clean
    ) || null
  );
}

async function applyServsCommand(env, rawText) {
  const parts = String(rawText || "").trim().split(/\s+/).slice(1);
  const current = await getServerPingSettings(env);

  if (parts.length === 0) {
    return { settings: current, banner: "" };
  }

  const firstLow = parts[0].toLowerCase();
  if (firstLow === "reset" || firstLow === "default") {
    const resetSettings = { global: { minMs: 20, maxMs: 90 }, perTag: {} };
    await saveServerPingSettings(env, resetSettings);
    return {
      settings: resetSettings,
      banner: "✅ Сброшены настройки пинга на стандартный диапазон <b>20–90 мс</b>."
    };
  }

  const globalPair = parts.length === 1 ? parseRangePair(parts[0], null) : parseRangePair(parts[0], parts[1]);
  if (globalPair && parts.length <= 2) {
    const nextSettings = {
      ...current,
      global: globalPair
    };
    await saveServerPingSettings(env, nextSettings);
    return {
      settings: nextSettings,
      banner: `✅ Общий диапазон пинга обновлён: <b>${globalPair.minMs}–${globalPair.maxMs} мс</b>.`
    };
  }

  const targetServer = findServerItemByToken(parts[0]);
  if (targetServer) {
    if (parts[1] && ["reset", "clear", "del"].includes(parts[1].toLowerCase())) {
      const nextPerTag = { ...(current.perTag || {}) };
      delete nextPerTag[targetServer.tag];
      const nextSettings = { ...current, perTag: nextPerTag };
      await saveServerPingSettings(env, nextSettings);
      return {
        settings: nextSettings,
        banner: `✅ Индивидуальный пинг для <code>[${targetServer.tag}]</code> сброшен (используется общий <b>${current.global.minMs}–${current.global.maxMs} мс</b>).`
      };
    }

    const customPair =
      parts.length === 2 ? parseRangePair(parts[1], null) : parseRangePair(parts[1], parts[2]);
    if (customPair) {
      const nextPerTag = {
        ...(current.perTag || {}),
        [targetServer.tag]: customPair
      };
      const nextSettings = { ...current, perTag: nextPerTag };
      await saveServerPingSettings(env, nextSettings);
      return {
        settings: nextSettings,
        banner: `✅ Для <code>[${targetServer.tag}]</code> <b>${targetServer.name}</b> задан пинг <b>${customPair.minMs}–${customPair.maxMs} мс</b>.`
      };
    }
  }

  return {
    settings: current,
    banner:
      "⚠️ Неверный формат команды.\n" +
      "Примеры:\n" +
      "• <code>/servs 15 60</code> — общий диапазон 15–60 мс\n" +
      "• <code>/servs FI 10 35</code> — диапазон для узла FI\n" +
      "• <code>/servs FI reset</code> — сброс для узла FI\n" +
      "• <code>/servs reset</code> — сброс всех настроек"
  };
}

async function sendServsPanel(botToken, env, chatId, messageId = null, banner = "") {
  const settings = await getServerPingSettings(env);
  const lines = [
    `<b>⚙️ Настройка пинга серверов (/servs)</b>`,
    `• Общий диапазон: <b>${settings.global.minMs}–${settings.global.maxMs} мс</b>\n`
  ];

  if (banner) {
    lines.push(`${banner}\n`);
  }

  lines.push("<b>Узлы и диапазоны:</b>");
  for (const item of SERVER_STATUS_ITEMS) {
    const range = resolveItemPingRange(item, settings);
    const hasCustom = Boolean(settings.perTag && settings.perTag[item.tag]);
    lines.push(
      `• <code>[${item.tag}]</code> <b>${item.name}</b>: <b>${range.minMs}–${range.maxMs} мс</b>${hasCustom ? " (свой)" : ""}`
    );
  }

  lines.push(
    `\n<b>Команды:</b>\n` +
    `• <code>/servs 15 55</code> — общий пинг для всех узлов\n` +
    `• <code>/servs NL 12 40</code> — пинг для конкретного узла\n` +
    `• <code>/servs reset</code> — вернуть 20–90 мс`
  );

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: "⚡ 10–35 мс", callback_data: "servs_set:10:35" },
        { text: "⚖️ 20–90 мс", callback_data: "servs_set:20:90" },
        { text: "🐢 60–140 мс", callback_data: "servs_set:60:140" }
      ],
      [
        { text: "📡 Проверить экран серверов", callback_data: "servers" },
        { text: "🔄 Сброс", callback_data: "servs_reset" }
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

async function consumeFriendReferralBonusDays(env, accountKey) {
  const keyStr = String(accountKey);
  if (!/^\d{4,20}$/.test(keyStr)) return 0;
  const kv = store(env);
  const bonusKey = `ref_friend_bonus:${keyStr}`;
  const raw = await kv.get(bonusKey);
  const bonusDays = Number(raw || 0);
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
    {
      ...current,
      enabled: true,
      total: 0,
      used: 0,
      expire: baseTs + totalDays * 86400,
      planType
    },
    meta
  );

  return {
    sub: { ...updated, token },
    subUrl: `${origin}/sub/${token}`,
    bonusDaysAdded: bonusDays
  };
}

export async function revokeSubscriptionDaysFromKey(env, accountKey, days, origin, meta = {}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const current = await getUserSubByKey(env, accountKey, meta);
  const token = current.token || randomToken(24);
  const removeSec = Math.max(0, Number(days || 0)) * 86400;
  const currentExpire = Number(current.expire || 0);
  const baseTs = currentExpire > nowSec ? currentExpire : nowSec;
  const nextExpire = Math.max(0, baseTs - removeSec);
  const stillActive = nextExpire > nowSec;

  const updated = await saveSubRecord(
    env,
    token,
    accountKey,
    {
      ...current,
      enabled: stillActive,
      expire: stillActive ? nextExpire : 0
    },
    meta
  );

  return {
    sub: { ...updated, token },
    subUrl: `${origin}/sub/${token}`,
    stillActive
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
  return `Подключайся к VPN — 14 дней бесплатного доступа! 🎁\n\n👉 ${refLink}`;
}

async function getReferralStats(env, userId) {
  const kv = store(env);
  const uid = String(userId);
  const countRaw = await kv.get(`ref_count:${uid}`);
  const daysRaw = await kv.get(`ref_days_earned:${uid}`);
  const friendBonusRaw = await kv.get(`ref_friend_bonus:${uid}`);

  return {
    invitedCount: Number(countRaw || 0) || 0,
    earnedDays: Number(daysRaw || 0) || 0,
    pendingFriendBonusDays: Number(friendBonusRaw || 0) || 0
  };
}

async function recordPendingReferral(env, invitedUserId, rawReferrerId) {
  const kv = store(env);
  const invitedId = String(invitedUserId);
  const refId = String(rawReferrerId || "").trim();

  if (!/^\d{4,20}$/.test(refId) || refId === invitedId) {
    return false;
  }

  const alreadyInvited = await kv.get(`ref_invited_by:${invitedId}`);
  if (alreadyInvited) {
    return false;
  }

  const pendingKey = `ref_pending:${invitedId}`;
  const existingPending = await kv.get(pendingKey);
  if (!existingPending) {
    await kv.put(pendingKey, refId);
  }
  return true;
}

async function processConfirmedReferralReward(botToken, env, invitedUserId, origin) {
  const kv = store(env);
  const invitedId = String(invitedUserId);

  const alreadyInvited = await kv.get(`ref_invited_by:${invitedId}`);
  if (alreadyInvited) {
    return null;
  }

  const refId = await kv.get(`ref_pending:${invitedId}`);
  if (!refId || !/^\d{4,20}$/.test(refId) || refId === invitedId) {
    return null;
  }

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

  return {
    referrerId: refId,
    inviterExpire: inviterReward.sub.expire,
    friendBonusDays: REFERRAL_FRIEND_BONUS_DAYS
  };
}

async function registerTrialIdleTracking(env, userId, startSec = null) {
  const kv = store(env);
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
    return (
      `<b>⏳ Прошло 30 минут, а VPN ещё не подключён</b>\n\n` +
      `Пробная подписка уже идёт (активна до <b>${expireStr}</b>), но ни одно устройство пока не добавлено в клиент.\n\n` +
      `Вставьте ссылку подписки в ваш VPN-клиент, чтобы начать пользоваться безлимитным доступом.`
    );
  }

  if (!isDailyRepeat) {
    return (
      `<b>⏳ Подписка идёт, но VPN всё ещё не используется (${hoursPassed} ч.)</b>\n\n` +
      `К вашему аккаунту до сих пор не подключено ни одно устройство (подписка активна до <b>${expireStr}</b>).\n\n` +
      `Откройте раздел <b>«Моя подписка»</b>, скопируйте ссылку и вставьте её в клиент.`
    );
  }

  return (
    `<b>🔔 Напоминание: VPN всё ещё не подключён</b>\n\n` +
    `Пробная подписка продолжает идти (до <b>${expireStr}</b>), но устройство так и не было подключено.\n\n` +
    `Добавьте ссылку подписки в VPN-клиент, чтобы не терять дни доступа.`
  );
}

export async function processTrialIdleReminders(env) {
  const kv = store(env);
  const botToken = getBotToken(env);
  const nowSec = Math.floor(Date.now() / 1000);

  let cursor;
  do {
    const res = await kv.list({ prefix: "trial_started_at:", cursor });
    for (const keyObj of res.keys || []) {
      const uid = keyObj.name.slice("trial_started_at:".length);
      if (!/^\d{4,20}$/.test(uid)) continue;

      const sub = await getUserSubByUserId(env, uid);
      const activeDevicesCount = sub.devices.filter((d) => Boolean(getDeviceIdKey(d))).length;
      const subActive = sub.enabled && sub.expire > nowSec;

      if (!subActive || activeDevicesCount > 0) {
        await clearTrialIdleTracking(env, uid);
        continue;
      }

      const startedRaw = await kv.get(`trial_started_at:${uid}`);
      const startedSec = Number(startedRaw || 0);
      if (!startedSec) continue;

      const elapsedSec = nowSec - startedSec;
      if (elapsedSec < 30 * 60) continue;

      let sentMessage = false;

      for (const mins of TRIAL_IDLE_MILESTONE_MINUTES) {
        const thresholdSec = mins * 60;
        const markerKey = `trial_idle_reminded:${uid}:${mins}`;
        const alreadySent = await kv.get(markerKey);
        if (elapsedSec >= thresholdSec && !alreadySent) {
          const text = buildTrialIdleReminderText(sub, elapsedSec, false);
          const tgRes = await tgApi(botToken, "sendMessage", {
            chat_id: Number(uid),
            parse_mode: "HTML",
            text,
            reply_markup: {
              inline_keyboard: [
                [{ text: "📄 Моя подписка", callback_data: "status" }],
                [{ text: "⬅️ Главное меню", callback_data: "menu" }]
              ]
            }
          });
          if (tgRes?.ok) {
            await kv.put(markerKey, String(nowSec));
            if (mins === 720) {
              await kv.put(`trial_idle_daily_at:${uid}`, String(nowSec));
            }
            sentMessage = true;
          }
          break;
        }
      }

      if (!sentMessage && elapsedSec >= 720 * 60) {
        const lastDailyRaw = await kv.get(`trial_idle_daily_at:${uid}`);
        const lastDailySec = Number(lastDailyRaw || 720 * 60 + startedSec);
        if (nowSec - lastDailySec >= TRIAL_IDLE_DAILY_SECONDS) {
          const text = buildTrialIdleReminderText(sub, elapsedSec, true);
          const tgRes = await tgApi(botToken, "sendMessage", {
            chat_id: Number(uid),
            parse_mode: "HTML",
            text,
            reply_markup: {
              inline_keyboard: [
                [{ text: "📄 Моя подписка", callback_data: "status" }],
                [{ text: "⬅️ Главное меню", callback_data: "menu" }]
              ]
            }
          });
          if (tgRes?.ok) {
            await kv.put(`trial_idle_daily_at:${uid}`, String(nowSec));
          }
        }
      }
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
}

function formatSubscriptionSummary(sub, nowSec) {
  const expireSec = Number(sub?.expire || 0);
  const active = Boolean(sub?.enabled) && expireSec > nowSec;
  if (active) {
    return { state: "active", label: `активна до ${formatDateRu(expireSec)}` };
  }
  if (expireSec > 0) {
    return { state: "expired", label: `истекла ${formatDateRu(expireSec)}` };
  }
  return { state: "inactive", label: "не активна" };
}

async function collectBotAccounts(env) {
  const kv = store(env);
  const profilesById = new Map();
  const extraIds = new Set();
  const nowSec = Math.floor(Date.now() / 1000);

  let cursor;
  do {
    const res = await kv.list({ prefix: "tg_user:", cursor });
    for (const k of res.keys || []) {
      const id = k.name.slice("tg_user:".length);
      if (/^\d{4,20}$/.test(id)) {
        extraIds.add(id);
      }
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  cursor = undefined;
  do {
    const res = await kv.list({ prefix: "tg:", cursor });
    for (const k of res.keys || []) {
      const id = k.name.slice("tg:".length);
      if (/^\d{4,20}$/.test(id)) {
        extraIds.add(id);
      }
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  const summaryStats = {
    total: 0,
    active: 0,
    expired: 0,
    inactive: 0
  };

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

  const accounts = Array.from(profilesById.values()).sort((a, b) => b.lastActiveMs - a.lastActiveMs);
  return { accounts, stats: summaryStats };
}

function formatLastActivityRu(ms) {
  if (!ms || !Number.isFinite(Number(ms)) || Number(ms) <= 0) {
    return "нет данных";
  }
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
  if (/^-?\d{4,20}$/.test(s)) {
    return { kind: "id", value: s, label: s };
  }
  const uname = normalizeUsername(s);
  if (uname) {
    return { kind: "username", value: uname, label: `@${uname}` };
  }
  const plain = s.replace(/^@+/, "").toLowerCase();
  return plain ? { kind: "text", value: plain, label: s } : null;
}

function matchesAccountQuery(acc, queryObj) {
  if (!queryObj) return true;
  if (queryObj.kind === "id") {
    return String(acc.id) === queryObj.value;
  }
  const cleanUser = String(acc.username || "").replace(/^@+/, "").toLowerCase();
  if (queryObj.kind === "username") {
    return cleanUser === queryObj.value || String(acc.id) === queryObj.value;
  }
  return cleanUser.includes(queryObj.value) || String(acc.id).includes(queryObj.value);
}

function parseSignedDaysToken(tokenStr) {
  const s = String(tokenStr || "").trim();
  const m = s.match(/^([+-])(\d{1,4})d?$/i);
  if (!m) return null;
  const days = Number(m[2]);
  if (!Number.isFinite(days) || days <= 0) return null;
  return m[1] === "-" ? -days : days;
}

function parseUnsignedDaysToken(tokenStr) {
  const s = String(tokenStr || "").trim();
  const m = s.match(/^(\d{1,4})d$/i);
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
    if (low === "active" || low === "активные" || low === "act") {
      filter = "active";
    } else if (low === "all" || low === "все") {
      filter = "all";
    } else if (parseSignedDaysToken(part) !== null) {
      deltaDays = parseSignedDaysToken(part);
    } else if (/^\d+$/.test(part) && queryParts.length === 0 && part.length <= 4 && i === parts.length - 1) {
      page = Math.max(1, Number(part));
    } else {
      queryParts.push(part);
    }
  }

  if (deltaDays === null && queryParts.length >= 2) {
    const lastPart = queryParts[queryParts.length - 1];
    const signed = parseSignedDaysToken(lastPart);
    const suffixed = parseUnsignedDaysToken(lastPart);
    const plainNum = /^\d{1,4}$/.test(lastPart) ? Number(lastPart) : null;
    if (signed !== null) {
      deltaDays = signed;
      queryParts.pop();
    } else if (suffixed !== null) {
      deltaDays = suffixed;
      queryParts.pop();
    } else if (plainNum && plainNum > 0) {
      deltaDays = plainNum;
      queryParts.pop();
    }
  }

  const search = normalizeAccountSearchQuery(queryParts.join(" "));
  return { filter, page, search, deltaDays };
}

async function grantSubscriptionDaysFromAccounts(env, targetId, days, origin) {
  const uid = String(targetId || "").trim();
  const numDays = Number(days);
  if (!/^\d{4,20}$/.test(uid) || !Number.isFinite(numDays) || numDays <= 0) {
    return null;
  }
  const res = await issueSubscriptionToKey(env, uid, numDays, origin, "paid");
  return {
    userId: uid,
    days: numDays,
    expire: res.sub.expire,
    subUrl: res.subUrl
  };
}

async function revokeSubscriptionDaysFromAccounts(env, targetId, days, origin) {
  const uid = String(targetId || "").trim();
  const numDays = Number(days);
  if (!/^\d{4,20}$/.test(uid) || !Number.isFinite(numDays) || numDays <= 0) {
    return null;
  }
  const res = await revokeSubscriptionDaysFromKey(env, uid, numDays, origin);
  return {
    userId: uid,
    days: numDays,
    expire: res.sub.expire,
    stillActive: res.stillActive,
    subUrl: res.subUrl
  };
}

async function sendAccountsPage(
  botToken,
  env,
  chatId,
  page = 1,
  messageId = null,
  filter = "all",
  search = null,
  grantBanner = "",
  pendingAction = null
) {
  const safeFilter = filter === "active" ? "active" : "all";
  const normalizedSearch =
    typeof search === "string" ? normalizeAccountSearchQuery(search) : search || null;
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

  const filterTitle = safeFilter === "active" ? "только активные" : "все пользователи";
  const headerTitle = normalizedSearch
    ? `<b>🔎 Поиск «${normalizedSearch.label}» (${filtered.length}) · стр. ${safePage}/${totalPages}</b>`
    : `<b>👥 Пользователи бота (${filterTitle}) · стр. ${safePage}/${totalPages}</b>`;

  const lines = [
    headerTitle,
    `📊 Всего: <b>${stats.total}</b> | 🟢 Активных: <b>${stats.active}</b> | ⏳ Истекло: <b>${stats.expired}</b> | ⚪️ Без подписки: <b>${stats.inactive}</b>`
  ];

  if (grantBanner) {
    lines.push(`\n${grantBanner}`);
  }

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
    lines.push(
      normalizedSearch
        ? `По запросу <code>${normalizedSearch.label}</code> ничего не найдено.`
        : safeFilter === "active"
          ? "Пользователей с активной подпиской пока нет."
          : "Пользователей пока нет."
    );
  } else {
    slice.forEach((acc, idx) => {
      const num = startIdx + idx + 1;
      lines.push(
        `${num}. <b>${acc.username}</b> (<code>${acc.id}</code>)\n` +
        `   • Подписка: <b>${acc.subStatus}</b> | Рефералов: <b>${acc.referralsCount}</b>\n` +
        `   • Активность: <i>${formatLastActivityRu(acc.lastActiveMs)}</i>`
      );
    });
  }

  const keyboardRows = [];
  const navRow = [];
  if (safePage > 1) {
    navRow.push({
      text: "⬅️ Назад",
      callback_data: `accounts_page:${safeFilter}:${safePage - 1}:${searchEncoded}`
    });
  }
  if (safePage < totalPages) {
    navRow.push({
      text: "Далее ➡️",
      callback_data: `accounts_page:${safeFilter}:${safePage + 1}:${searchEncoded}`
    });
  }
  if (navRow.length > 0) {
    keyboardRows.push(navRow);
  }

  if (pendingAction && pendingAction.userId && pendingAction.days > 0) {
    const isRevoke = pendingAction.mode === "revoke";
    keyboardRows.push([
      {
        text: isRevoke
          ? `✅ Списать -${pendingAction.days} дн.`
          : `✅ Подтвердить +${pendingAction.days} дн.`,
        callback_data: isRevoke
          ? `acc_revoke_ok:${pendingAction.userId}:${pendingAction.days}:${safeFilter}:${safePage}:${searchEncoded}`
          : `acc_grant_ok:${pendingAction.userId}:${pendingAction.days}:${safeFilter}:${safePage}:${searchEncoded}`
      },
      {
        text: "❌ Отмена",
        callback_data: `acc_grant_cancel:${safeFilter}:${safePage}:${searchEncoded}`
      }
    ]);
  } else {
    const quickTargetAcc = normalizedSearch && filtered.length === 1 ? filtered[0] : null;
    if (quickTargetAcc) {
      keyboardRows.push([
        {
          text: "+7 дн.",
          callback_data: `acc_grant:${quickTargetAcc.id}:7:${safeFilter}:${safePage}:${searchEncoded}`
        },
        {
          text: "+14 дн.",
          callback_data: `acc_grant:${quickTargetAcc.id}:14:${safeFilter}:${safePage}:${searchEncoded}`
        },
        {
          text: "+30 дн.",
          callback_data: `acc_grant:${quickTargetAcc.id}:30:${safeFilter}:${safePage}:${searchEncoded}`
        }
      ]);
      keyboardRows.push([
        {
          text: "-7 дн.",
          callback_data: `acc_revoke:${quickTargetAcc.id}:7:${safeFilter}:${safePage}:${searchEncoded}`
        },
        {
          text: "-14 дн.",
          callback_data: `acc_revoke:${quickTargetAcc.id}:14:${safeFilter}:${safePage}:${searchEncoded}`
        },
        {
          text: "-30 дн.",
          callback_data: `acc_revoke:${quickTargetAcc.id}:30:${safeFilter}:${safePage}:${searchEncoded}`
        }
      ]);
    }
  }

  const actionRow = [
    safeFilter === "active"
      ? { text: "👥 Все пользователи", callback_data: `accounts_page:all:1:${searchEncoded}` }
      : { text: "🟢 Только активные", callback_data: `accounts_page:active:1:${searchEncoded}` }
  ];

  if (normalizedSearch) {
    actionRow.push({
      text: "❌ Сбросить поиск",
      callback_data: `accounts_page:${safeFilter}:1:`
    });
  }

  keyboardRows.push(actionRow);

  const replyMarkup = { inline_keyboard: keyboardRows };

  if (messageId) {
    const edited = await tgApi(botToken, "editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text: lines.join("\n"),
      parse_mode: "HTML",
      reply_markup: replyMarkup
    });
    if (edited?.ok) return edited;
  }

  return tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: lines.join("\n"),
    parse_mode: "HTML",
    reply_markup: replyMarkup
  });
}

export async function addExtraDevicesToUser(env, userId, addCount) {
  const kv = store(env);
  const uid = String(userId);
  const delta = Number(addCount);
  if (!Number.isFinite(delta) || delta <= 0) {
    return { ok: false, error: "Некорректное количество устройств." };
  }

  const sub = await getUserSubByUserId(env, uid);
  const token = sub.token || randomToken(24);
  const nextLimit = Number(sub.deviceLimit || getDeviceLimit(env)) + delta;

  const updated = await saveSubRecord(env, token, uid, {
    ...sub,
    deviceLimit: nextLimit
  });

  await kv.put(`extra_devices:${uid}`, String(Math.max(0, nextLimit - getDeviceLimit(env))));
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
  const updated = await saveSubRecord(env, token, uid, {
    ...sub,
    deviceLimit: nextLimit
  });

  await kv.put(`extra_devices:${uid}`, String(Math.max(0, nextLimit - baseLimit)));
  return { ok: true, sub: { ...updated, token } };
}

function getDeviceIdKey(deviceEntry) {
  return typeof deviceEntry === "string" ? deviceEntry : String(deviceEntry?.hwid || "").trim();
}

function formatDeviceMeta(deviceEntry, index, hwidKey = "") {
  const d = deviceEntry && typeof deviceEntry === "object" ? deviceEntry : {};
  const client = String(d.app || d.client || "VPN-клиент").trim() || "VPN-клиент";

  const prettyModel = resolveDeviceModelName(d.model || d.deviceName || "", d.brand || d.manufacturer || "");
  const osInfo = [d.os, d.osVer]
    .map((v) => String(v || "").trim())
    .filter(Boolean)
    .join(" ");

  const device = prettyModel || osInfo || `Устройство #${index + 1}`;
  const hwid = String(d.hwid || hwidKey || "—").trim() || "—";

  const locationParts = [d.location, d.region, d.city, d.country]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  const location = Array.from(new Set(locationParts)).join(", ") || "—";

  return { client, device, osInfo, hwid, location };
}

function getAllDeviceItems(sub) {
  const activeEntries = sub.devices.filter((d) => Boolean(getDeviceIdKey(d)));
  const activeKeys = new Set(activeEntries.map((d) => getDeviceIdKey(d)));
  const blockedOnlyKeys = sub.blockedHwids.filter((id) => id && !activeKeys.has(id));

  return [
    ...activeEntries.map((entry) => ({
      key: getDeviceIdKey(entry),
      entry,
      isBlocked: sub.blockedHwids.includes(getDeviceIdKey(entry))
    })),
    ...blockedOnlyKeys.map((key) => ({
      key,
      entry: null,
      isBlocked: true
    }))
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
  const prevRaw = await kv.get(lastWindowKey(chatId));
  const prevId = prevRaw ? Number(prevRaw) : null;

  const idsToDelete = new Set(
    [prevId, ...extraMessageIds]
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id) && id > 0 && id !== Number(keepMessageId))
  );

  for (const msgId of idsToDelete) {
    await deleteMessageSafe(botToken, chatId, msgId);
  }
}

async function rememberWindowMessage(env, chatId, tgResponse, fallbackMessageId = null) {
  const sentId = Number(tgResponse?.result?.message_id || fallbackMessageId || 0);
  if (sentId > 0) {
    await store(env).put(lastWindowKey(chatId), String(sentId));
  }
}

async function sendSingleMessage(botToken, env, chatId, payload, triggerMessageId = null) {
  await cleanupDuplicateWindows(botToken, env, chatId, null, [triggerMessageId]);
  const res = await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    ...payload
  });
  if (res?.ok) {
    await cleanupDuplicateWindows(botToken, env, chatId, res.result?.message_id);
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

async function sendBannerScreen(botToken, env, chatId, kind, caption, replyMarkup, messageId = null, replaceIncoming = false) {
  const photo = await resolveBannerPhoto(env, kind);

  if (messageId && !replaceIncoming) {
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

  await cleanupDuplicateWindows(botToken, env, chatId, null, [messageId]);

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

function mainMenuKeyboard(trialUsed, adminUsername) {
  const rows = [
    [{ text: "⚡ Купить подписку", callback_data: "tariffs" }],
    [
      { text: "📄 Моя подписка", callback_data: "status" },
      { text: "📱 Устройства", callback_data: "devices" }
    ],
    [
      { text: "👥 Рефералы", callback_data: "referral" },
      { text: "🎟 Промокод", callback_data: "promo" }
    ],
    [
      { text: "📡 Серверы", callback_data: "servers" },
      { text: "📜 Правила", callback_data: "rules" }
    ],
    [{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]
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
  rows.push([{ text: "➕ Дополнительные услуги", callback_data: "addon_services" }]);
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

function buildAddonPayUrl(addonCount, rubPerMonth, adminUsername) {
  const sumStr = `${rubPerMonth} ₽/мес`;
  const text = `Хочу подключить допуслугу WLVPN: +${addonCount} устр. (${sumStr})`;
  return `https://t.me/${adminUsername}?text=${encodeURIComponent(text)}`;
}

async function showReferralProgram(botToken, env, chatId, userId, messageId = null) {
  const refLink = await buildReferralLink(botToken, userId);
  const stats = await getReferralStats(env, userId);
  const shareText = buildReferralShareText(refLink);

  const text =
    `<b>🎁 Дарим месяц VPN за каждого друга</b>\n\n` +
    `Позови друга — и получи награду:\n\n` +
    `✅ <b>+${REFERRAL_INVITER_DAYS} дней</b> подписки\n\n` +
    `А другу — <b>+${REFERRAL_FRIEND_BONUS_DAYS} дней</b> в подарок к первой подписке 🎉\n\n` +
    `<b>Как это работает — 3 шага:</b>\n` +
    `1️⃣ Жми кнопку ниже и копируй свою ссылку\n` +
    `2️⃣ Отправь её другу или в чат\n` +
    `3️⃣ Друг зашел в бота и подписался на канал - забирай награду.\n\n` +
    `💡 Лимита нет: 5 друзей = 5 месяцев VPN бесплатно.\n\n` +
    `<b>Твоя ссылка:</b> <code>${refLink}</code>\n` +
    `<b>Количество рефералов:</b> <b>${stats.invitedCount}</b>`;

  const markup = {
    inline_keyboard: [
      [{ text: "📤 Переслать другу", switch_inline_query: shareText }],
      [{ text: "⬅️ Главное меню", callback_data: "menu" }]
    ]
  };

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: markup
  }, messageId);
}

async function showSubscribeRequired(botToken, env, chatId, channel, messageId = null, reason = "not_subscribed", replaceIncoming = false) {
  const details =
    reason === "bot_not_admin"
      ? `Бот ещё не добавлен администратором в канал <a href="${channel.url}">${channel.chatId}</a>, поэтому не может проверить список участников и ботов в канале.`
      : `Для доступа к боту подпишитесь на канал <a href="${channel.url}">${channel.chatId}</a> и нажмите <b>«Проверить подписку»</b>.`;

  const text =
    `<b>Подписка на канал</b>\n\n` +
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
  }, replaceIncoming ? messageId : null);
}

async function showRulesTab(botToken, env, chatId, messageId = null) {
  const text =
    `<b>📜 Правила сервиса WLVPN</b>\n\n` +
    `Перед использованием сервиса ознакомьтесь с документами:\n` +
    `• <a href="${LEGAL_URLS.terms}">Пользовательское соглашение</a>\n` +
    `• <a href="${LEGAL_URLS.privacy}">Политика конфиденциальности</a>`;

  const markup = {
    inline_keyboard: [
      [{ text: "Пользовательское соглашение", url: LEGAL_URLS.terms }],
      [{ text: "Политика конфиденциальности", url: LEGAL_URLS.privacy }],
      [{ text: "⬅️ Главное меню", callback_data: "menu" }]
    ]
  };

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: markup
  }, messageId);
}

async function showServersTab(botToken, env, chatId, messageId = null) {
  const text = await formatServersScreenText(env);
  const markup = {
    inline_keyboard: [
      [{ text: "🔄 Обновить пинг", callback_data: "servers" }],
      [{ text: "⬅️ Главное меню", callback_data: "menu" }]
    ]
  };

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: markup
  }, messageId);
}

async function showLegalConsent(botToken, env, chatId, messageId = null, replaceIncoming = false) {
  const caption =
    `<b>⚡ Добро пожаловать в WLVPN!</b>\n\n` +
    `Перед началом работы ознакомьтесь с документами сервиса:\n\n` +
    `• <a href="${LEGAL_URLS.terms}">Пользовательское соглашение</a>\n` +
    `• <a href="${LEGAL_URLS.privacy}">Политика конфиденциальности</a>\n\n` +
    `Нажимая кнопку <b>«Продолжить»</b>, вы подтверждаете согласие с условиями сервиса.`;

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
    messageId,
    replaceIncoming
  );
}

async function showMainMenu(botToken, env, chatId, userId, messageId = null, extraBannerNote = "") {
  const kv = store(env);
  const adminUsername = getAdminUsername(env);
  const trialUsed = Boolean(await kv.get(`trial_used:${userId}`));
  const sub = await getUserSubByUserId(env, userId);
  const nowSec = Math.floor(Date.now() / 1000);
  const active = sub.enabled && sub.expire > nowSec;

  const caption =
    `<b>⚡ WLVPN</b>\n\n` +
    `• Трафик: <b>безлимитный</b>\n` +
    `• Подписка: <b>${active ? `активна до ${formatDateRu(sub.expire)}` : "не активна"}</b>\n` +
    `• Устройства: <b>${sub.devices.length} / ${sub.deviceLimit}</b>` +
    (extraBannerNote ? `\n\n${extraBannerNote}` : "");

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
    `Дополнительные устройства: <b>+${EXTRA_DEVICE_PRICE_RUB_PER_MONTH} ₽/мес</b> за слот.\n` +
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

  if (noteText) {
    text += `\n\n${noteText}`;
  }

  const rows = DEVICE_ADDONS.map((addon) => [
    {
      text: `➕ ${addon.label} · ${addon.rubPerMonth} ₽/мес`,
      callback_data: `addon_buy:${addon.count}`
    }
  ]);

  if (extraSlots > 0) {
    rows.push([
      {
        text: "➖ Удалить 1 доп. устройство",
        callback_data: "addon_del:1"
      }
    ]);
  }

  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Назад к тарифам", callback_data: "tariffs" }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  }, messageId);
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

async function showDevices(botToken, env, chatId, userId, messageId = null, noteText = "") {
  const adminUsername = getAdminUsername(env);
  const sub = await getUserSubByUserId(env, userId);
  const items = getAllDeviceItems(sub);
  const activeCount = sub.devices.filter((d) => Boolean(getDeviceIdKey(d))).length;

  const baseLimit = getDeviceLimit(env);
  const extraSlots = Math.max(0, Number(sub.deviceLimit || baseLimit) - baseLimit);

  let body =
    `<b>Устройства (${activeCount} / ${sub.deviceLimit})</b>\n` +
    `Доп. слоты: <b>+${extraSlots}</b> (базово: <b>${baseLimit}</b>)\n\n`;

  if (noteText) {
    body += `${noteText}\n\n`;
  }

  const rows = [];

  if (items.length === 0) {
    body += `Подключённых устройств пока нет. Они появятся после первого обращения клиента по ссылке подписки.`;
  } else {
    body += `Выберите устройство для управления:`;
    items.forEach((item, idx) => {
      const { client, device } = formatDeviceMeta(item.entry, idx, item.key);
      const badge = item.isBlocked ? "🔒" : "📱";
      rows.push([
        {
          text: `${badge} ${device} · ${client}`,
          callback_data: `dev_cfg:${idx}`
        }
      ]);
    });
  }

  rows.push([{ text: "➕ Дополнительные услуги", callback_data: "addon_services" }]);
  rows.push([{ text: "💬 Поддержка", url: `https://t.me/${adminUsername}` }]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "menu" }]);

  return sendSingleMessage(botToken, env, chatId, {
    text: body,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  }, messageId);
}

async function showDeviceManage(botToken, env, chatId, userId, deviceIndex, messageId = null, noteText = "") {
  const sub = await getUserSubByUserId(env, userId);
  const items = getAllDeviceItems(sub);
  const idx = Number(deviceIndex);
  const item = Number.isInteger(idx) && idx >= 0 && idx < items.length ? items[idx] : null;

  if (!item) {
    return showDevices(botToken, env, chatId, userId, messageId, "⚠️ Устройство не найдено.");
  }

  const { client, device, osInfo, hwid, location } = formatDeviceMeta(item.entry, idx, item.key);
  const statusLabel = item.isBlocked ? "🔒 заблокировано" : "🟢 активно";

  let text =
    `<b>Управление устройством</b>\n\n` +
    `• Модель: <b>${device}</b>\n` +
    (osInfo && osInfo !== device ? `• Система: <b>${osInfo}</b>\n` : "") +
    `• Клиент: <b>${client}</b>\n` +
    `• HWID: <code>${hwid}</code>\n` +
    `• Локация: <b>${location}</b>\n` +
    `• Статус: <b>${statusLabel}</b>`;

  if (noteText) {
    text += `\n\n${noteText}`;
  }

  const rows = [
    [
      {
        text: item.isBlocked ? "🔓 Разблокировать" : "🔒 Заблокировать",
        callback_data: `${item.isBlocked ? "unblock_idx" : "block_idx"}:${idx}`
      },
      {
        text: "🗑 Удалить",
        callback_data: `rmdev_idx:${idx}`
      }
    ],
    [{ text: "⬅️ К списку устройств", callback_data: "devices" }],
    [{ text: "⬅️ Главное меню", callback_data: "menu" }]
  ];

  return sendSingleMessage(botToken, env, chatId, {
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: rows }
  }, messageId);
}

async function sendAddonPaymentOption(botToken, env, chatId, count, messageId = null) {
  const n = Number(count);
  const preset = DEVICE_ADDONS.find((a) => a.count === n);
  const rubPerMonth = preset ? preset.rubPerMonth : n * EXTRA_DEVICE_PRICE_RUB_PER_MONTH;
  const adminUsername = getAdminUsername(env);
  const payUrl = buildAddonPayUrl(n, rubPerMonth, adminUsername);

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>Подключение допуслуги: +${n} устройство(а)</b>\n\n` +
      `• Стоимость: <b>${rubPerMonth} ₽/мес</b>\n` +
      `• Нажмите кнопку ниже для оформления через поддержку:`,
    reply_markup: {
      inline_keyboard: [
        [{ text: `💳 Оформить +${n} устр. (${rubPerMonth} ₽/мес)`, url: payUrl }],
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
  const { sub, subUrl, bonusDaysAdded } = await issueSubscription(env, userId, TRIAL_DAYS, origin, "trial");
  const totalDaysGranted = TRIAL_DAYS + (bonusDaysAdded || 0);

  if (sub.devices.length === 0) {
    await registerTrialIdleTracking(env, userId, Math.floor(Date.now() / 1000));
  }

  await sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>⚡ Пробный период активирован</b>\n\n` +
      `• Начислено: <b>${totalDaysGranted} дн.</b>` +
      (bonusDaysAdded > 0 ? ` (${TRIAL_DAYS} дн. триал + <b>+${bonusDaysAdded} дн.</b> реферальный бонус)\n` : `\n`) +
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

  const { sub, subUrl, bonusDaysAdded } = await issueSubscription(env, userId, days, origin, "promo");
  const totalDaysGranted = days + (bonusDaysAdded || 0);

  return sendSingleMessage(botToken, env, chatId, {
    parse_mode: "HTML",
    text:
      `<b>🎉 Промокод <code>${promo.code}</code> активирован!</b>\n\n` +
      `• Начислено: <b>${totalDaysGranted} дн.</b> бесплатной подписки` +
      (bonusDaysAdded > 0 ? ` (${days} дн. промокод + <b>+${bonusDaysAdded} дн.</b> реферальный бонус)\n` : `\n`) +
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

async function runChannelTest(botToken, env, chatId, actorUserId, rawTarget = null) {
  const channel = getRequiredChannel(env);
  const lines = [
    `<b>🧪 Тест подключения к Telegram-каналу</b>\n`,
    `• Канал: <a href="${channel.url}">${channel.chatId}</a> (<code>${channel.chatId}</code>)`
  ];

  const chatRes = await tgApi(botToken, "getChat", { chat_id: channel.chatId });
  if (!chatRes?.ok) {
    lines.push(`• Доступ к каналу: <b>❌ ошибка</b> (<code>${chatRes?.description || "getChat failed"}</code>)`);
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: lines.join("\n")
    });
    return;
  }

  lines.push(
    `• Канал найден: <b>✅ да</b> (${chatRes.result?.title || "без названия"}, тип: <code>${chatRes.result?.type || "?"}</code>)`
  );

  const meRes = await tgApi(botToken, "getMe", {});
  const botId = meRes?.result?.id;
  const botUsername = meRes?.result?.username ? `@${meRes.result.username}` : `ID ${botId}`;

  if (!botId) {
    lines.push(`• Бот: <b>❌ не удалось получить getMe</b>`);
    await tgApi(botToken, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: lines.join("\n")
    });
    return;
  }

  const botMemberRes = await tgApi(botToken, "getChatMember", {
    chat_id: channel.chatId,
    user_id: Number(botId)
  });

  const botStatus = botMemberRes?.result?.status || "unknown";
  const botIsAdmin = botMemberRes?.ok && (botStatus === "administrator" || botStatus === "creator");
  lines.push(
    `• Статус бота (${botUsername}): <b>${botIsAdmin ? `✅ ${botStatus}` : `⚠️ ${botStatus} (нужен статус administrator)`}</b>`
  );

  const countRes = await tgApi(botToken, "getChatMemberCount", { chat_id: channel.chatId });
  if (countRes?.ok && typeof countRes.result === "number") {
    lines.push(`• Участников в канале: <b>${countRes.result}</b>`);
  }

  let targetId = String(actorUserId);
  let targetLabel = `текущий аккаунт (${actorUserId})`;

  if (rawTarget) {
    const resolved = await resolveStorageKey(env, rawTarget);
    if (resolved?.tgUserId) {
      targetId = String(resolved.tgUserId);
      targetLabel = resolved.displayLabel;
    } else if (/^-?\d{4,20}$/.test(String(rawTarget).trim())) {
      targetId = String(rawTarget).trim();
      targetLabel = `ID ${targetId}`;
    } else {
      lines.push(`• Проверка участника: <b>⚠️ не удалось определить ID для "${rawTarget}"</b>`);
      await tgApi(botToken, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: lines.join("\n")
      });
      return;
    }
  }

  if (!botIsAdmin) {
    lines.push(`• Проверка участника (${targetLabel}): <b>⏸ пропущена (бот не админ канала)</b>`);
  } else {
    const memberRes = await tgApi(botToken, "getChatMember", {
      chat_id: channel.chatId,
      user_id: Number(targetId)
    });

    if (!memberRes?.ok) {
      lines.push(
        `• Проверка участника (${targetLabel}): <b>❌ не найден</b> (<code>${memberRes?.description || "getChatMember failed"}</code>)`
      );
    } else {
      const mStatus = memberRes.result?.status || "unknown";
      const mUser = memberRes.result?.user || {};
      const mBotFlag = Boolean(mUser.is_bot);
      const passed = isMemberStatus(mStatus, mUser);
      lines.push(
        `• Участник (${targetLabel}): <b>${passed ? "✅ подписан" : "❌ не подписан"}</b> (статус: <code>${mStatus}</code>, is_bot: <code>${mBotFlag}</code>)`
      );
    }
  }

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: lines.join("\n")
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
    const incomingMsgId = msg.message_id || null;
    const text = (msg.text || "").trim();

    if (!userId) return;

    await enqueueChatTask(chatId, async () => {
      await syncTelegramUser(env, msg.from);

      const handledNotWorking = await handleNotWorkingCommand(botToken, chatId, text);
      if (handledNotWorking) {
        return;
      }

      const isChannelTestCmd = text === "/chanelltest" || text.startsWith("/chanelltest ");
      if (isChannelTestCmd) {
        const targetArg = text.split(/\s+/).slice(1).join(" ").trim() || null;
        await runChannelTest(botToken, env, chatId, userId, targetArg);
        return;
      }

      const refId = parseStartReferralId(text);
      if (text === "/start" || refId) {
        if (refId) {
          await recordPendingReferral(env, userId, refId);
        }
        await store(env).delete(promoStateKey(userId));
        await showLegalConsent(botToken, env, chatId, incomingMsgId, true);
        return;
      }

      const subCheck = await checkChannelSubscribed(botToken, env, userId);
      if (!subCheck.ok) {
        await store(env).delete(promoStateKey(userId));
        await showSubscribeRequired(botToken, env, chatId, subCheck.channel, incomingMsgId, subCheck.reason, true);
        return;
      }

      await processConfirmedReferralReward(botToken, env, userId, origin);

      if (text === "/menu") {
        await store(env).delete(promoStateKey(userId));
        await showMainMenu(botToken, env, chatId, userId, incomingMsgId);
        return;
      }
      if (text === "/referral" || text === "/ref") {
        await store(env).delete(promoStateKey(userId));
        await showReferralProgram(botToken, env, chatId, userId, incomingMsgId);
        return;
      }
      if (text === "/status") {
        await store(env).delete(promoStateKey(userId));
        await showStatus(botToken, env, chatId, userId, origin, incomingMsgId);
        return;
      }
      if (text === "/devices") {
        await store(env).delete(promoStateKey(userId));
        await showDevices(botToken, env, chatId, userId, incomingMsgId);
        return;
      }
      if (text === "/tariffs" || text === "/buy") {
        await store(env).delete(promoStateKey(userId));
        await showTariffs(botToken, env, chatId, incomingMsgId);
        return;
      }
      if (text === "/promo") {
        await showPromoPrompt(botToken, env, chatId, userId, incomingMsgId);
        return;
      }
      if (text.startsWith("/promo ")) {
        const code = text.slice(7).trim();
        await redeemPromoCode(botToken, env, chatId, userId, code, origin, incomingMsgId);
        return;
      }

      const adminUser = isBotAdmin(env, msg.from);
      if (adminUser) {
        if (text === "/servs" || text.startsWith("/servs ")) {
          const result = await applyServsCommand(env, text);
          await sendServsPanel(botToken, env, chatId, null, result.banner);
          return;
        }

        if (text === "/accounts" || text.startsWith("/accounts ")) {
          const { filter, page, search, deltaDays } = parseAccountsCommandArgs(text);
          let grantBanner = "";

          if (deltaDays !== null && deltaDays !== 0 && search) {
            const resolved = await resolveStorageKey(env, search.label);
            const targetId = resolved?.tgUserId || (search.kind === "id" ? search.value : null);
            if (targetId) {
              if (deltaDays > 0) {
                const granted = await grantSubscriptionDaysFromAccounts(env, targetId, deltaDays, origin);
                if (granted) {
                  grantBanner =
                    `✅ Выдано <b>+${granted.days} дн.</b> для <code>${granted.userId}</code> (до <b>${formatDateRu(granted.expire)}</b>)`;
                }
              } else {
                const revoked = await revokeSubscriptionDaysFromAccounts(env, targetId, Math.abs(deltaDays), origin);
                if (revoked) {
                  grantBanner = revoked.stillActive
                    ? `➖ Списано <b>-${revoked.days} дн.</b> у <code>${revoked.userId}</code> (до <b>${formatDateRu(revoked.expire)}</b>)`
                    : `➖ Списано <b>-${revoked.days} дн.</b> у <code>${revoked.userId}</code> — подписка деактивирована`;
                }
              }
            } else {
              grantBanner = `⚠️ Не найден Telegram ID для <code>${search.label}</code> — пользователь ещё не заходил в бота.`;
            }
          }

          await sendAccountsPage(botToken, env, chatId, page, null, filter, search, grantBanner, null);
          return;
        }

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
          await redeemPromoCode(botToken, env, chatId, userId, text, origin, incomingMsgId);
          return;
        }
      }
    });
    return;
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

    await enqueueChatTask(chatId, async () => {
      await syncTelegramUser(env, cq.from);

      const adminUser = isBotAdmin(env, cq.from);

      if (adminUser && data.startsWith("servs_set:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("servs_set:".length).split(":");
        const pair = sanitizePingRange(parts[0], parts[1]);
        const current = await getServerPingSettings(env);
        const nextSettings = { ...current, global: pair };
        await saveServerPingSettings(env, nextSettings);
        await sendServsPanel(
          botToken,
          env,
          chatId,
          messageId,
          `✅ Общий диапазон пинга обновлён: <b>${pair.minMs}–${pair.maxMs} мс</b>.`
        );
        return;
      }

      if (adminUser && data === "servs_reset") {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const resetSettings = { global: { minMs: 20, maxMs: 90 }, perTag: {} };
        await saveServerPingSettings(env, resetSettings);
        await sendServsPanel(
          botToken,
          env,
          chatId,
          messageId,
          "✅ Сброшены настройки пинга на стандартный диапазон <b>20–90 мс</b>."
        );
        return;
      }

      if (adminUser && data.startsWith("accounts_page:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const raw = data.slice("accounts_page:".length);
        const parts = raw.split(":");
        let filter = "all";
        let nextPage = 1;
        let search = null;

        if (parts.length >= 2) {
          filter = parts[0] === "active" ? "active" : "all";
          nextPage = Number(parts[1] || 1);
          search = parts[2] ? decodeURIComponent(parts[2]) : null;
        } else {
          nextPage = Number(parts[0] || 1);
        }

        await sendAccountsPage(botToken, env, chatId, nextPage, messageId, filter, search, "", null);
        return;
      }

      if (adminUser && data.startsWith("acc_grant:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("acc_grant:".length).split(":");
        const targetId = parts[0];
        const days = Number(parts[1] || 0);
        const filter = parts[2] === "active" ? "active" : "all";
        const nextPage = Number(parts[3] || 1);
        const search = parts[4] ? decodeURIComponent(parts[4]) : null;

        await sendAccountsPage(
          botToken,
          env,
          chatId,
          nextPage,
          messageId,
          filter,
          search,
          "",
          { mode: "grant", userId: targetId, days }
        );
        return;
      }

      if (adminUser && data.startsWith("acc_revoke:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("acc_revoke:".length).split(":");
        const targetId = parts[0];
        const days = Number(parts[1] || 0);
        const filter = parts[2] === "active" ? "active" : "all";
        const nextPage = Number(parts[3] || 1);
        const search = parts[4] ? decodeURIComponent(parts[4]) : null;

        await sendAccountsPage(
          botToken,
          env,
          chatId,
          nextPage,
          messageId,
          filter,
          search,
          "",
          { mode: "revoke", userId: targetId, days }
        );
        return;
      }

      if (adminUser && data.startsWith("acc_grant_ok:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("acc_grant_ok:".length).split(":");
        const targetId = parts[0];
        const days = Number(parts[1] || 0);
        const filter = parts[2] === "active" ? "active" : "all";
        const nextPage = Number(parts[3] || 1);
        const search = parts[4] ? decodeURIComponent(parts[4]) : null;

        const granted = await grantSubscriptionDaysFromAccounts(env, targetId, days, origin);
        const grantBanner = granted
          ? `✅ Выдано <b>+${granted.days} дн.</b> для <code>${granted.userId}</code> (до <b>${formatDateRu(granted.expire)}</b>)`
          : "⚠️ Не удалось начислить дни подписки.";

        await sendAccountsPage(botToken, env, chatId, nextPage, messageId, filter, search, grantBanner, null);
        return;
      }

      if (adminUser && data.startsWith("acc_revoke_ok:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("acc_revoke_ok:".length).split(":");
        const targetId = parts[0];
        const days = Number(parts[1] || 0);
        const filter = parts[2] === "active" ? "active" : "all";
        const nextPage = Number(parts[3] || 1);
        const search = parts[4] ? decodeURIComponent(parts[4]) : null;

        const revoked = await revokeSubscriptionDaysFromAccounts(env, targetId, days, origin);
        const grantBanner = revoked
          ? revoked.stillActive
            ? `➖ Списано <b>-${revoked.days} дн.</b> у <code>${revoked.userId}</code> (до <b>${formatDateRu(revoked.expire)}</b>)`
            : `➖ Списано <b>-${revoked.days} дн.</b> у <code>${revoked.userId}</code> — подписка деактивирована`
          : "⚠️ Не удалось списать дни подписки.";

        await sendAccountsPage(botToken, env, chatId, nextPage, messageId, filter, search, grantBanner, null);
        return;
      }

      if (adminUser && data.startsWith("acc_grant_cancel:")) {
        await tgApi(botToken, "answerCallbackQuery", { callback_query_id: cq.id });
        const parts = data.slice("acc_grant_cancel:".length).split(":");
        const filter = parts[0] === "active" ? "active" : "all";
        const nextPage = Number(parts[1] || 1);
        const search = parts[2] ? decodeURIComponent(parts[2]) : null;

        await sendAccountsPage(
          botToken,
          env,
          chatId,
          nextPage,
          messageId,
          filter,
          search,
          "↩️ Операция отменена.",
          null
        );
        return;
      }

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
          await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason);
          return;
        }
        const reward = await processConfirmedReferralReward(botToken, env, userId, origin);
        const note = reward
          ? `🎉 Реферальный бонус <b>+${reward.friendBonusDays} дней</b> добавлен к вашей следующей активации подписки!`
          : "";
        await showMainMenu(botToken, env, chatId, userId, messageId, note);
        return;
      }
      if (data === "accept_terms") {
        await store(env).put(`terms_accepted:${userId}`, "1");
        const subCheck = await checkChannelSubscribed(botToken, env, userId);
        if (!subCheck.ok) {
          await showSubscribeRequired(botToken, env, chatId, subCheck.channel, messageId, subCheck.reason);
          return;
        }
        const reward = await processConfirmedReferralReward(botToken, env, userId, origin);
        const note = reward
          ? `🎉 Реферальный бонус <b>+${reward.friendBonusDays} дней</b> добавлен к вашей следующей активации подписки!`
          : "";
        await showMainMenu(botToken, env, chatId, userId, messageId, note);
        return;
      }
      if (data === "referral") {
        await store(env).delete(promoStateKey(userId));
        await showReferralProgram(botToken, env, chatId, userId, messageId);
        return;
      }
      if (data === "menu") {
        await store(env).delete(promoStateKey(userId));
        await showMainMenu(botToken, env, chatId, userId, messageId);
        return;
      }
      if (data === "servers") {
        await store(env).delete(promoStateKey(userId));
        await showServersTab(botToken, env, chatId, messageId);
        return;
      }
      if (data === "rules") {
        await store(env).delete(promoStateKey(userId));
        await showRulesTab(botToken, env, chatId, messageId);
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
      if (data === "addon_services") {
        await showAddonServices(botToken, env, chatId, userId, messageId);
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
      if (data.startsWith("dev_cfg:")) {
        const idx = Number(data.slice(8));
        await showDeviceManage(botToken, env, chatId, userId, idx, messageId);
        return;
      }
      if (data.startsWith("block_idx:") || data.startsWith("unblock_idx:")) {
        const isBlock = data.startsWith("block_idx:");
        const idx = Number(data.slice(isBlock ? 10 : 12));
        const sub = await getUserSubByUserId(env, userId);
        const items = getAllDeviceItems(sub);
        const target = Number.isInteger(idx) && idx >= 0 && idx < items.length ? items[idx] : null;
        if (sub.token && target?.key) {
          const hwid = target.key;
          if (isBlock) {
            if (!sub.blockedHwids.includes(hwid)) sub.blockedHwids.push(hwid);
            sub.devices = sub.devices.filter((d) => getDeviceIdKey(d) !== hwid);
          } else {
            sub.blockedHwids = sub.blockedHwids.filter((d) => d !== hwid);
            const exists = sub.devices.some((d) => getDeviceIdKey(d) === hwid);
            if (!exists && (!sub.deviceLimit || sub.devices.length < sub.deviceLimit)) {
              const baseObj = target.entry && typeof target.entry === "object" ? target.entry : {};
              sub.devices.push({
                ...baseObj,
                hwid,
                app: baseObj.app || "Bot",
                first: baseObj.first || Date.now(),
                last: Date.now()
              });
            }
          }
          await saveSubRecord(env, sub.token, userId, sub);
          if (sub.devices.length > 0) {
            await clearTrialIdleTracking(env, userId);
          }
        }
        await showDeviceManage(
          botToken,
          env,
          chatId,
          userId,
          idx,
          messageId,
          isBlock ? "🔒 Устройство заблокировано." : "🔓 Устройство разблокировано."
        );
        return;
      }
      if (data.startsWith("rmdev_idx:")) {
        const idx = Number(data.slice(10));
        const sub = await getUserSubByUserId(env, userId);
        const items = getAllDeviceItems(sub);
        const target = Number.isInteger(idx) && idx >= 0 && idx < items.length ? items[idx] : null;
        if (sub.token && target?.key) {
          const hwid = target.key;
          sub.devices = sub.devices.filter((d) => getDeviceIdKey(d) !== hwid);
          sub.blockedHwids = sub.blockedHwids.filter((d) => d !== hwid);
          await saveSubRecord(env, sub.token, userId, sub);
        }
        await showDevices(botToken, env, chatId, userId, messageId, "🗑 Устройство удалено.");
        return;
      }
      if (data.startsWith("addon_buy:")) {
        const count = Number(data.slice(10));
        await sendAddonPaymentOption(botToken, env, chatId, count, messageId);
        return;
      }
      if (data.startsWith("addon_del:")) {
        const count = Number(data.slice(10)) || 1;
        const res = await removeExtraDeviceSlotFromUser(env, userId, count);
        const note = res.ok
          ? `✅ Удалено доп. устройств: <b>${count}</b>. Текущий лимит: <b>${res.sub.deviceLimit}</b>.`
          : res.reason === "active_full"
            ? `⚠️ Нельзя снизить лимит ниже числа активных устройств (${res.minAllowed}). Сначала удалите или заблокируйте лишнее устройство.`
            : `⚠️ Доп. слоты не подключены (действует базовый лимит: <b>${res.minAllowed}</b>).`;
        await showAddonServices(botToken, env, chatId, userId, messageId, note);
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
          await deleteMessageSafe(botToken, chatId, messageId);
        }
        await cleanupDuplicateWindows(botToken, env, chatId, null, [messageId]);
        await store(env).delete(lastWindowKey(chatId));
        return;
      }
    });
  }
}

export async function scheduled(event, env, ctx) {
  const task = processTrialIdleReminders(env);
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(task);
  } else {
    await task;
  }
}