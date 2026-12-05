const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION = "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const REQUIRED_CHANNEL = "@wlvpn_official";
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const memoryStore = new Map();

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

async function storeGet(kv, key, type) {
  try {
    if (kv && typeof kv.get === "function") {
      return await kv.get(key, type ? { type } : undefined);
    }
  } catch (e) {}
  const raw = memoryStore.get(key);
  if (raw === undefined) return null;
  if (type === "json") {
    try {
      return typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      return null;
    }
  }
  return raw;
}

async function storePut(kv, key, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  memoryStore.set(key, serialized);
  try {
    if (kv && typeof kv.put === "function") {
      await kv.put(key, serialized);
    }
  } catch (e) {}
}

function normalizeDeviceLimit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_DEVICE_LIMIT;
  if (n === 3) return DEFAULT_DEVICE_LIMIT;
  return Math.round(n);
}

function createToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendTelegramMessage(botToken, chatId, text, replyMarkup) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }
  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

function buildLegalKeyboard(baseUrl) {
  return {
    inline_keyboard: [
      [
        { text: "Пользовательское соглашение", url: `${baseUrl}/terms` },
        { text: "Политика конфиденциальности", url: `${baseUrl}/privacy` },
      ],
    ],
  };
}

export default {
  async fetch(request, env) {
    const botToken = env?.BOT_TOKEN || "";
    const baseUrl = DEFAULT_PUBLIC_URL;

    if (request.method !== "POST") {
      return new Response(`${BRAND_TITLE} bot webhook active`, { status: 200 });
    }

    if (!botToken) {
      return new Response("BOT_TOKEN missing", { status: 500 });
    }

    const update = await request.json().catch(() => null);
    const message = update?.message || update?.edited_message;
    if (!message || !message.chat) {
      return new Response("OK", { status: 200 });
    }

    const chatId = message.chat.id;
    const text = (message.text || "").trim();
    const kv = getKv(env);

    if (text.startsWith("/start") || text === "/status") {
      const userKey = `user_sub:${message.from?.id || chatId}`;
      let token = await storeGet(kv, userKey);

      if (!token) {
        token = createToken();
        const defaultExpireSec = Math.floor(Date.now() / 1000) + 30 * 86400;
        const subData = {
          token,
          userId: message.from?.id || chatId,
          brand: BRAND_NAME,
          description: SERVICE_DESCRIPTION,
          channel: REQUIRED_CHANNEL,
          expiresAt: defaultExpireSec,
          maxDevices: DEFAULT_DEVICE_LIMIT,
          devices: [],
          hwidList: [],
          configs: [],
          createdAt: new Date().toISOString(),
        };
        await storePut(kv, `sub:${token}`, JSON.stringify(subData));
        await storePut(kv, userKey, token);
      }

      const subData = token ? await storeGet(kv, `sub:${token}`, "json") : null;
      const limit = normalizeDeviceLimit(subData?.maxDevices);
      const devicesCount = Array.isArray(subData?.devices) ? subData.devices.length : 0;
      const subLink = token ? `${baseUrl}/sub/${token}` : `${baseUrl}`;

      const msg =
        `<b>${BRAND_TITLE}</b>\n` +
        `${SERVICE_DESCRIPTION}\n\n` +
        `Ссылка подписки: <code>${subLink}</code>\n` +
        `Устройства: <b>${devicesCount} / ${limit}</b>`;

      await sendTelegramMessage(botToken, chatId, msg, buildLegalKeyboard(baseUrl));
      return new Response("OK", { status: 200 });
    }

    await sendTelegramMessage(
      botToken,
      chatId,
      `<b>${BRAND_TITLE}</b>\n${SERVICE_DESCRIPTION}\n\nИспользуйте /start или /status для просмотра подписки.`,
      buildLegalKeyboard(baseUrl)
    );
    return new Response("OK", { status: 200 });
  },
};