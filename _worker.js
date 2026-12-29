const DEFAULT_SOURCES = [
  "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ",
  "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
];
const DEFAULT_HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
const DEFAULT_UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
const CACHE_KEY = "sub_cache";
const SETTINGS_KEY = "admin_settings";
const SUBS_KEY = "subscriptions_db";
const WEBHOOK_LOGS_KEY = "tg_webhook_logs";
const DEFAULT_SUB_ID = "default_sub";

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // Обработка админ-панели и API
      if (path.startsWith("/admin")) {
        return handleAdmin(request, env);
      }

      // Просмотр лога вебхука Telegram
      if (path === "/webhook") {
        return handleWebhookLogView(request, env);
      }

      // Обработка Webhook для Telegram-бота
      if (path === "/tg/webhook" && request.method === "POST") {
        return handleTelegramWebhook(request, env, url.origin);
      }

      const settings = await getSettings(env);

      // 1. Проверка глобального рубильника
      if (!settings.global_enabled) {
        return createMessageResponse("Подписка отключена");
      }

      // 2. Проверка User-Agent (должен быть Happ или Incy)
      const ua = request.headers.get("user-agent") || "";
      if (!/happ|incy/i.test(ua)) {
        return createMessageResponse("Подписка отключена");
      }

      // 3. Определение токена подписки (если запрос на "/", используем созданную по умолчанию default_sub)
      let subToken = url.searchParams.get("sub");
      if (!subToken) {
        if (path === "/" || path === "") {
          subToken = DEFAULT_SUB_ID;
        } else {
          subToken = path.replace(/^\/+/, "");
        }
      }

      const subs = await getSubscriptions(env);

      // Если подписка не найдена в базе
      if (!subToken || !subs[subToken]) {
        return createMessageResponse("Подписка не найдена");
      }

      const sub = subs[subToken];
      if (!sub.enabled) {
        return createMessageResponse("Подписка отключена");
      }

      // Проверка срока действия подписки (если задан expire_at)
      if (sub.expire_at && Date.now() > sub.expire_at) {
        return createMessageResponse("Подписка истекла");
      }

      // 4. Идентификация устройства (HWID или fallback на IP + хэш UA)
      let hwid = url.searchParams.get("hwid") || request.headers.get("hwid") || request.headers.get("x-hwid");
      if (!hwid) {
        const ip = request.headers.get("cf-connecting-ip") || "unknown-ip";
        hwid = ip + "_" + simpleHash(ua);
      }

      if (!Array.isArray(sub.devices)) {
        sub.devices = [];
      }

      // Нормализация старых строковых записей устройств к объектам { hwid, enabled, ua, last_seen }
      let devicesChanged = false;
      sub.devices = sub.devices.map(d => {
        if (typeof d === "string") {
          devicesChanged = true;
          return { hwid: d, enabled: true, ua: "—", last_seen: Date.now() };
        }
        return d;
      });

      // 5. Проверка устройства и лимита (по умолчанию 5 на подписку)
      const maxDevices = Number(sub.max_devices) > 0 ? Number(sub.max_devices) : 5;
      const existingDevice = sub.devices.find(d => d.hwid === hwid);

      if (existingDevice) {
        // Если устройство отключено вручную в админке
        if (existingDevice.enabled === false) {
          return createMessageResponse("Устройство отключено");
        }
        existingDevice.last_seen = Date.now();
        existingDevice.ua = ua.slice(0, 80);
        await saveSubscriptions(env, subs);
      } else {
        // Считаем только активные устройства при проверке лимита
        const activeCount = sub.devices.filter(d => d.enabled !== false).length;
        if (activeCount >= maxDevices) {
          // Лимит достигнут — отдаём 1 нерабочий сервер "Лимит устройств"
          return createMessageResponse("Лимит устройств");
        }
        // Регистрируем новое устройство
        sub.devices.push({
          hwid,
          enabled: true,
          ua: ua.slice(0, 80),
          last_seen: Date.now()
        });
        await saveSubscriptions(env, subs);
      }

      // Все проверки пройдены — отдаём конфиги из кэша или обновляем
      let data = await env.DB.get(CACHE_KEY, "json");
      if (!data) data = await refresh(env, settings.sources);
      return handleSub(data.main, data.backup, sub);
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  },

  async scheduled(event, env, ctx) {
    const settings = await getSettings(env);
    ctx.waitUntil(refresh(env, settings.sources));
  }
};

// ====== Простой хэш для резервного HWID ======
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

// ====== Настройки и подписки в KV ======

async function getSettings(env) {
  try {
    let s = await env.DB.get(SETTINGS_KEY, "json");
    if (!s) {
      s = {
        global_enabled: true,
        sources: DEFAULT_SOURCES,
        admin_password: "admin123",
        tg_bot_token: "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA"
      };
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    } else if (!s.tg_bot_token) {
      s.tg_bot_token = "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA";
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    }
    return s;
  } catch {
    return {
      global_enabled: true,
      sources: DEFAULT_SOURCES,
      admin_password: "admin123",
      tg_bot_token: "9120158390:AAFgpqaFhoZ2oDyfvGOmjqSQWuX_B4uYcyA"
    };
  }
}

async function saveSettings(env, settings) {
  await env.DB.put(SETTINGS_KEY, JSON.stringify(settings));
}

async function getSubscriptions(env) {
  try {
    let subs = await env.DB.get(SUBS_KEY, "json");
    if (!subs) {
      // Создаём основную подписку для "/" сразу при первом запуске
      subs = {
        [DEFAULT_SUB_ID]: {
          id: DEFAULT_SUB_ID,
          name: "Подписка (/)",
          enabled: true,
          max_devices: 5,
          devices: [],
          created_at: Date.now()
        }
      };
      await env.DB.put(SUBS_KEY, JSON.stringify(subs));
    } else if (!subs[DEFAULT_SUB_ID]) {
      // Гарантируем наличие основной подписки на "/", даже если база уже была создана ранее
      subs[DEFAULT_SUB_ID] = {
        id: DEFAULT_SUB_ID,
        name: "Подписка (/)",
        enabled: true,
        max_devices: 5,
        devices: [],
        created_at: Date.now()
      };
      await env.DB.put(SUBS_KEY, JSON.stringify(subs));
    }
    return subs;
  } catch {
    return {};
  }
}

async function saveSubscriptions(env, subs) {
  await env.DB.put(SUBS_KEY, JSON.stringify(subs));
}

// ====== Лог вебхука Telegram в KV ======
async function appendWebhookLog(env, entry) {
  try {
    let logs = await env.DB.get(WEBHOOK_LOGS_KEY, "json");
    if (!Array.isArray(logs)) logs = [];
    logs.unshift({
      ts: new Date().toISOString(),
      ...entry
    });
    logs = logs.slice(0, 50);
    await env.DB.put(WEBHOOK_LOGS_KEY, JSON.stringify(logs));
  } catch (_) {}
}

async function handleWebhookLogView(request, env) {
  const esc = (str) => String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const url = new URL(request.url);
  if (url.searchParams.get("clear") === "1") {
    await env.DB.delete(WEBHOOK_LOGS_KEY);
    return new Response(JSON.stringify({ cleared: true }), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const settings = await getSettings(env);
  const token = (settings.tg_bot_token || "").trim();
  let webhookInfo = null;
  if (token) {
    webhookInfo = await tgApi(token, "getWebhookInfo", {});
  }

  let logs = [];
  try {
    const raw = await env.DB.get(WEBHOOK_LOGS_KEY, "json");
    if (Array.isArray(raw)) logs = raw;
  } catch (_) {}

  if (url.searchParams.get("format") === "json") {
    return new Response(JSON.stringify({
      has_token: Boolean(token),
      webhook_info: webhookInfo?.result || webhookInfo || null,
      logs
    }, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const rows = logs.length
    ? logs.map(item => {
        const statusColor = item.ok === false ? "#f87171" : "#34d399";
        return `<tr>
          <td style="padding:8px;border-bottom:1px solid #1e293b;white-space:nowrap;color:#94a3b8">${esc(item.ts || "")}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:${statusColor};font-weight:600">${item.ok === false ? "ERR" : "OK"}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:#e2e8f0">${esc(item.event || "")}</td>
          <td style="padding:8px;border-bottom:1px solid #1e293b;color:#cbd5e1;font-family:monospace;font-size:12px;word-break:break-all">${esc(item.detail || "")}</td>
        </tr>`;
      }).join("")
    : `<tr><td colspan="4" style="padding:16px;text-align:center;color:#64748b">Записей пока нет</td></tr>`;

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Webhook Log</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#020617;color:#e2e8f0;margin:0;padding:24px}
    .card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:16px}
    pre{margin:0;white-space:pre-wrap;word-break:break-all;font-size:12px;color:#93c5fd}
    table{width:100%;border-collapse:collapse;font-size:13px}
    button{background:#334155;color:#fff;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;margin-right:8px}
    button:hover{background:#475569}
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <h2 style="margin:0;font-size:18px">Telegram Webhook Log (/webhook)</h2>
      <div>
        <button onclick="location.reload()">Обновить</button>
        <button onclick="fetch('/webhook?clear=1').then(()=>location.reload())">Очистить</button>
      </div>
    </div>
    <div>Token configured: <b>${token ? "YES" : "NO"}</b></div>
    <pre style="margin-top:8px">${esc(JSON.stringify(webhookInfo?.result || webhookInfo || {}, null, 2))}</pre>
  </div>
  <div class="card">
    <table>
      <thead>
        <tr style="color:#94a3b8;text-align:left">
          <th style="padding:8px;border-bottom:1px solid #334155">Время</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Статус</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Событие</th>
          <th style="padding:8px;border-bottom:1px solid #334155">Детали</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

// ====== Тарифы Telegram-бота ======
const BOT_PLANS = [
  { id: "1m", label: "1 месяц — 120 ₽", period: "1 месяц", days: 30, price: 120 },
  { id: "3m", label: "3 месяца — 340 ₽", period: "3 месяца", days: 90, price: 340 },
  { id: "6m", label: "6 месяцев — 620 ₽", period: "6 месяцев", days: 180, price: 620 },
  { id: "12m", label: "1 год — 860 ₽", period: "1 год", days: 365, price: 860 }
];
const TG_SUPPORT_USERNAME = "snokyxyz";

// ====== Telegram Bot API Helper ======
async function tgApi(token, method, payload) {
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch {
    return null;
  }
}

// ====== Поиск подписки по Telegram username или tg_id ======
function findSubByTgUser(subs, username, userId) {
  const cleanUser = (username || "").toLowerCase().replace(/^@/, "");
  const entries = Object.values(subs || {});
  if (cleanUser) {
    const byName = entries.find(s => (s.tg_username || "").toLowerCase().replace(/^@/, "") === cleanUser);
    if (byName) return byName;
  }
  return entries.find(s => String(s.tg_id) === String(userId)) || null;
}

function formatExpire(ts) {
  if (!ts) return "Безлимит";
  return new Date(ts).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function escapeTgMarkdown(str) {
  return String(str || "").replace(/([_*`\[])/g, "\\$1");
}

function getMainKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "🛒 Купить подписку", callback_data: "menu_buy" }],
      [{ text: "📋 Моя подписка", callback_data: "menu_my_sub" }]
    ]
  };
}

function getPlansKeyboard() {
  return {
    inline_keyboard: [
      ...BOT_PLANS.map(p => [{ text: p.label, callback_data: `buy_${p.id}` }]),
      [{ text: "⬅️ Назад", callback_data: "menu_home" }]
    ]
  };
}

// ====== Обработчик Webhook от Telegram ======
async function handleTelegramWebhook(request, env, origin) {
  try {
    const settings = await getSettings(env);
    const token = (settings.tg_bot_token || "").trim();
    if (!token) {
      await appendWebhookLog(env, { ok: false, event: "missing_token", detail: "tg_bot_token is empty" });
      console.error("TG Webhook: tg_bot_token is empty in settings");
      return new Response("Bot token not configured", { status: 200 });
    }

    const update = await request.json();
    const message = update.message;
    const cb = update.callback_query;

    const from = message?.from || cb?.from;
    const chatId = message?.chat?.id || cb?.message?.chat?.id;
    if (!from || !chatId) {
      await appendWebhookLog(env, {
        ok: false,
        event: "missing_from_or_chat",
        detail: JSON.stringify(update).slice(0, 300)
      });
      console.warn("TG Webhook: missing from or chatId", JSON.stringify(update).slice(0, 300));
      return new Response("OK", { status: 200 });
    }

    const tgId = from.id;
    const username = from.username ? `@${from.username}` : "";
    const displayName = from.first_name || username || `User ${tgId}`;
    const subs = await getSubscriptions(env);
    const userSub = findSubByTgUser(subs, from.username, tgId);

    // Команда /start
    if (message?.text && message.text.startsWith("/start")) {
      if (!userSub) {
        const sent = await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text:
            `👋 Добро пожаловать, ${displayName}!\n\n` +
            `Вы зашли впервые — вам доступен *пробный доступ на 3 дня бесплатно* 🎁\n` +
            `Он сразу появится в разделе «Моя подписка».`,
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [{ text: "🎁 Активировать пробный доступ (3 дня)", callback_data: "activate_trial" }],
              [{ text: "🛒 Купить подписку", callback_data: "menu_buy" }],
              [{ text: "📋 Моя подписка", callback_data: "menu_my_sub" }]
            ]
          }
        });
        await appendWebhookLog(env, {
          ok: Boolean(sent?.ok),
          event: "start_new_user",
          detail: `chatId=${chatId} user=${username || tgId} tgRes=${JSON.stringify(sent).slice(0, 240)}`
        });
      } else {
        const sent = await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: `👋 С возвращением, ${displayName}!\nВаша подписка найдена в базе (${userSub.tg_username || userSub.id}).`,
          reply_markup: getMainKeyboard()
        });
        await appendWebhookLog(env, {
          ok: Boolean(sent?.ok),
          event: "start_existing_user",
          detail: `chatId=${chatId} user=${username || tgId} tgRes=${JSON.stringify(sent).slice(0, 240)}`
        });
        if (!sent?.ok) console.error("TG sendMessage failed:", JSON.stringify(sent));
      }
    } else if (cb?.data) {
      // Сразу отвечаем Telegram, чтобы кнопка не крутилась
      await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id });
      const data = cb.data;

      if (data === "menu_home") {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: `👋 Главное меню, ${displayName}:`,
          reply_markup: getMainKeyboard()
        });
      } else if (data === "menu_buy") {
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: "🛒 Выберите тариф:",
          reply_markup: getPlansKeyboard()
        });
      } else if (data.startsWith("buy_")) {
        const planId = data.replace(/^buy_/, "");
        const plan = BOT_PLANS.find(p => p.id === planId) || BOT_PLANS[0];
        const msgText = `Хочу купить подписку на "${plan.period}" "${plan.price} ₽"`;
        const buyUrl = `https://t.me/${TG_SUPPORT_USERNAME}?text=${encodeURIComponent(msgText)}`;
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text: `Для оформления тарифа *${plan.label}* напишите в ЛС @${TG_SUPPORT_USERNAME}:\n\n\`${msgText}\``,
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [{ text: `✉️ Написать @${TG_SUPPORT_USERNAME}`, url: buyUrl }],
              [{ text: "⬅️ Назад к тарифам", callback_data: "menu_buy" }]
            ]
          }
        });
      } else if (data === "activate_trial") {
        if (!userSub) {
          const subId = "tg_" + tgId + "_" + Math.random().toString(36).slice(2, 6);
          subs[subId] = {
            id: subId,
            name: displayName,
            plan: "Пробный (3 дня)",
            tg_id: tgId,
            tg_username: username,
            enabled: true,
            max_devices: 5,
            devices: [],
            expire_at: Date.now() + 3 * 24 * 60 * 60 * 1000,
            created_at: Date.now()
          };
          await saveSubscriptions(env, subs);
        }
        const activeSub = findSubByTgUser(subs, from.username, tgId);
        const subUrl = `${origin}/${activeSub.id}`;
        await tgApi(token, "sendMessage", {
          chat_id: chatId,
          text:
            `🎁 Пробный доступ активирован!\n\n` +
            `Ссылка подписки:\n\`${subUrl}\`\n` +
            `Действует до: *${formatExpire(activeSub.expire_at)}*`,
          parse_mode: "Markdown",
          reply_markup: getMainKeyboard()
        });
      } else if (data === "menu_my_sub") {
        if (!userSub) {
          await tgApi(token, "sendMessage", {
            chat_id: chatId,
            text: "Подписка не найдена. Нажмите «Активировать пробный доступ» или выберите тариф.",
            reply_markup: {
              inline_keyboard: [
                [{ text: "🎁 Активировать пробный доступ (3 дня)", callback_data: "activate_trial" }],
                [{ text: "🛒 Купить подписку", callback_data: "menu_buy" }]
              ]
            }
          });
        } else {
          const subUrl = userSub.id === DEFAULT_SUB_ID ? `${origin}/` : `${origin}/${userSub.id}`;
          const devices = Array.isArray(userSub.devices) ? userSub.devices : [];
          const devText = devices.length
            ? devices.map((d, i) => `${i + 1}. ${escapeTgMarkdown(typeof d === "string" ? d : (d.label || d.ua || d.hwid))} ${d?.enabled === false ? "🔒" : "✅"}`).join("\n")
            : "Пока нет подключённых устройств";
          await tgApi(token, "sendMessage", {
            chat_id: chatId,
            text:
              `📋 *Моя подписка*\n` +
              `Тариф: *${escapeTgMarkdown(userSub.plan || userSub.name || "Основной")}*\n` +
              `Статус: *${userSub.enabled ? "Активна" : "Отключена"}*\n` +
              `Срок: *${formatExpire(userSub.expire_at)}*\n` +
              `Ссылка: \`${subUrl}\`\n\n` +
              `📱 Устройства:\n${devText}`,
            parse_mode: "Markdown",
            reply_markup: getMainKeyboard()
          });
        }
      }

      await appendWebhookLog(env, {
        ok: true,
        event: "callback_query",
        detail: `chatId=${chatId} user=${username || tgId} data=${data}`
      });
    } else {
      await appendWebhookLog(env, {
        ok: true,
        event: "message",
        detail: `chatId=${chatId} user=${username || tgId} data=${message?.text || ""}`
      });
    }

    return new Response("OK", { status: 200 });
  } catch (e) {
    await appendWebhookLog(env, {
      ok: false,
      event: "exception",
      detail: e && e.stack ? e.stack.slice(0, 400) : String(e)
    });
    console.error("TG Webhook error:", e && e.stack ? e.stack : e);
    return new Response("OK", { status: 200 });
  }
}

// ====== Ответ с 1 нерабочим сервером-сообщением ======
function createMessageResponse(msg) {
  const uri = `vless://00000000-0000-0000-0000-000000000000@127.0.0.1:443?type=tcp&security=none#${encodeURIComponent(msg)}`;
  const b64 = toBase64Utf8(uri + "\n");
  return new Response(b64, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": msg,
      "Subscription-Userinfo": "upload=0; download=0; total=0; expire=0"
    }
  });
}

// ====== Админ-панель и API ======
async function handleAdmin(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path.startsWith("/admin/api/")) {
    const authHeader = request.headers.get("Authorization") || "";
    const settings = await getSettings(env);

    if (path === "/admin/api/login" && method === "POST") {
      try {
        const body = await request.json();
        if (body.password === settings.admin_password) {
          return new Response(JSON.stringify({ success: true, token: settings.admin_password }), {
            headers: { "Content-Type": "application/json" }
          });
        }
        return new Response(JSON.stringify({ success: false, error: "Неверный пароль" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      } catch {
        return new Response(JSON.stringify({ success: false, error: "Bad request" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (authHeader !== `Bearer ${settings.admin_password}`) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (path === "/admin/api/data" && method === "GET") {
      const subs = await getSubscriptions(env);
      return new Response(JSON.stringify({ settings, subscriptions: subs, host: url.host }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (path === "/admin/api/settings" && method === "POST") {
      try {
        const body = await request.json();
        settings.global_enabled = Boolean(body.global_enabled);
        if (Array.isArray(body.sources)) {
          settings.sources = body.sources.filter(s => typeof s === "string" && s.trim().length > 0);
        }
        if (typeof body.tg_bot_token === "string") {
          settings.tg_bot_token = body.tg_bot_token.trim();
        }
        if (body.new_password && body.new_password.trim().length > 0) {
          settings.admin_password = body.new_password.trim();
        }
        await saveSettings(env, settings);
        // Сбрасываем кэш, чтобы новые источники применились при следующем запросе
        await env.DB.delete(CACHE_KEY);
        return new Response(JSON.stringify({ success: true, settings }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/tg/set-webhook" && method === "POST") {
      try {
        const token = (settings.tg_bot_token || "").trim();
        if (!token) {
          return new Response(JSON.stringify({ success: false, error: "Сначала сохраните токен бота" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const webhookUrl = `${url.origin}/tg/webhook`;
        const res = await tgApi(token, "setWebhook", { url: webhookUrl });
        return new Response(JSON.stringify({ success: Boolean(res?.ok), result: res, webhookUrl }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription" && method === "POST") {
      try {
        const body = await request.json();
        const name = (body.name || "").trim() || "Без имени";
        const max_devices = parseInt(body.max_devices, 10) || 5;
        const id = (body.id || "").trim() || "sub_" + Math.random().toString(36).substring(2, 9);

        const subs = await getSubscriptions(env);
        subs[id] = {
          id,
          name,
          max_devices,
          enabled: body.enabled !== false,
          devices: subs[id]?.devices || [],
          created_at: subs[id]?.created_at || Date.now()
        };
        await saveSubscriptions(env, subs);
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/toggle" && method === "POST") {
      try {
        const body = await request.json();
        const id = body.id;
        const subs = await getSubscriptions(env);
        if (subs[id]) {
          subs[id].enabled = !subs[id].enabled;
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/expire" && method === "POST") {
      try {
        const body = await request.json();
        const id = body.id;
        const days = Number(body.days) || 0;
        const subs = await getSubscriptions(env);
        if (subs[id]) {
          const now = Date.now();
          const currentExpire = subs[id].expire_at && Number(subs[id].expire_at) > now
            ? Number(subs[id].expire_at)
            : now;
          const nextExpire = currentExpire + days * 24 * 60 * 60 * 1000;
          subs[id].expire_at = nextExpire <= now ? now : nextExpire;
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/reset-devices" && method === "POST") {
      try {
        const body = await request.json();
        const id = body.id;
        const subs = await getSubscriptions(env);
        if (subs[id]) {
          subs[id].devices = [];
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/device/toggle" && method === "POST") {
      try {
        const body = await request.json();
        const { id, hwid } = body;
        const subs = await getSubscriptions(env);
        if (subs[id] && Array.isArray(subs[id].devices)) {
          subs[id].devices = subs[id].devices.map(d => {
            const dev = typeof d === "string" ? { hwid: d, enabled: true, ua: "—", last_seen: Date.now() } : d;
            if (dev.hwid === hwid) {
              return { ...dev, enabled: dev.enabled === false };
            }
            return dev;
          });
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/device/delete" && method === "POST") {
      try {
        const body = await request.json();
        const { id, hwid } = body;
        const subs = await getSubscriptions(env);
        if (subs[id] && Array.isArray(subs[id].devices)) {
          subs[id].devices = subs[id].devices.filter(d => (typeof d === "string" ? d : d.hwid) !== hwid);
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/admin/api/subscription/delete" && method === "POST") {
      try {
        const body = await request.json();
        const id = body.id;
        const subs = await getSubscriptions(env);
        if (subs[id]) {
          delete subs[id];
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  }

  return new Response(getAdminHtml(), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

// ====== Логика получения и объединения подписок ======

async function fetchSrc(url) {
  const u = new URL(url);
  u.searchParams.set("hwid", DEFAULT_HWID);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);

  try {
    let r = await fetch(u.toString(), {
      headers: {
        "User-Agent": DEFAULT_UA,
        "Accept": "*/*",
        "hwid": DEFAULT_HWID,
        "x-hwid": DEFAULT_HWID,
        "x-app-version": "3.9.9"
      },
      redirect: "manual",
      signal: ctrl.signal
    });

    if (r.status >= 300 && r.status < 400) {
      const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
      r = await fetch(u.toString(), {
        headers: {
          "User-Agent": DEFAULT_UA,
          "Accept": "*/*",
          "hwid": DEFAULT_HWID,
          "x-hwid": DEFAULT_HWID,
          "x-app-version": "3.9.9",
          ...(cookie ? { Cookie: cookie } : {})
        },
        redirect: "manual",
        signal: ctrl.signal
      });
    }

    if (!r.ok) return { text: "", userinfo: null };
    return {
      text: await r.text(),
      userinfo: r.headers.get("subscription-userinfo") || null
    };
  } catch (_) {
    return { text: "", userinfo: null };
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(env, sources) {
  const srcList = (sources && sources.length > 0) ? sources : DEFAULT_SOURCES;
  const results = await Promise.all(srcList.map(fetchSrc));
  const main = results[0] || { text: "", userinfo: null };
  const backup = results[1] || { text: "", userinfo: null };
  const data = { main, backup };
  if (main.text || backup.text) await env.DB.put(CACHE_KEY, JSON.stringify(data));
  return data;
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  const chunk = 0x2000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64Utf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function detectFormat(text) {
  if (!text) return { type: "empty" };
  const t = text.trim();
  if (t.startsWith("[")) { try { const v = JSON.parse(t); if (Array.isArray(v)) return { type: "json", value: v }; } catch (_) {} }
  if (t.startsWith("{")) { try { const v = JSON.parse(t); if (v && typeof v === "object") return { type: "json", value: [v] }; } catch (_) {} }

  const c = t.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(c) && c.length > 16) {
    try {
      const d = fromBase64Utf8(c).trim();
      if (d.startsWith("[") || d.startsWith("{")) {
        try { const v = JSON.parse(d); return { type: "json", value: Array.isArray(v) ? v : [v], wasB64: true }; } catch (_) {}
      }
      if (/:\/\//.test(d)) return { type: "uris", value: d.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: true };
    } catch (_) {}
  }
  if (/:\/\//.test(t)) return { type: "uris", value: t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: false };
  return { type: "unknown", value: t };
}

function handleSub(mainRes, backupRes, sub = null) {
  function getCleanName(item) {
    let s = typeof item === "string" ? (item.includes("#") ? decodeURIComponent(item.split("#").pop()) : "") : (item?.remarks || item?.tag || "");
    if (!s) return "";
    s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}]/gu, " ");
    s = s.replace(/[^\p{L}\p{N}\s]+/gu, " ");
    s = s.toLowerCase().replace(/\s+/g, " ").trim();
    const ignore = new Set(["lte", "антиглушилка", "youtube", "без", "рекламы", "для", "востока", "рф", "авто", "самый", "быстрый", "рекомендуем", "выбрать", "именно", "его", "vless", "tcp", "reality", "ws", "tls", "json", "xhttp", "сервер", "источник", "резервный", "основной", "подписка", "хопноде", "hopnode"]);
    return s.split(" ").filter(w => w.length > 1 && !ignore.has(w) && !/^\d+$/.test(w)).join(" ");
  }

  function getIdentity(item) {
    if (typeof item === "string") {
      const hash = item.indexOf("#");
      return hash !== -1 ? item.slice(0, hash) : item;
    }
    if (item?.outbounds) {
      const ob = item.outbounds.find(o => ["vless", "vmess", "trojan"].includes(o.protocol));
      if (ob?.settings?.vnext?.[0]) return ob.settings.vnext[0].address + ":" + ob.settings.vnext[0].port;
    }
    return JSON.stringify(item);
  }

  function xrayToVlessUri(cfg) {
    const ob = cfg?.outbounds?.find(o => o.protocol === "vless" && o.settings?.vnext?.[0]?.users?.[0]);
    if (!ob) return null;
    const v = ob.settings.vnext[0];
    const user = v.users[0];
    const ss = ob.streamSettings || {};
    const rs = ss.realitySettings || {};
    const p = new URLSearchParams({ type: ss.network || "tcp", security: ss.security || "none" });
    if (user.flow) p.set("flow", user.flow);
    if (rs.serverName) p.set("sni", rs.serverName);
    return `vless://${user.id}@${v.address}:${v.port}?${p.toString()}#${encodeURIComponent(cfg.remarks || "")}`;
  }

  function mergeLists(mainList, backupList) {
    const finalList = [...mainList];
    const backupsByName = new Map();
    backupList.forEach(b => {
      const name = getCleanName(b);
      if (name) {
        if (!backupsByName.has(name)) backupsByName.set(name, []);
        backupsByName.get(name).push(b);
      }
    });
    finalList.forEach(m => {
      const mName = getCleanName(m);
      if (mName && backupsByName.has(mName)) {
        backupsByName.get(mName).forEach(b => {
          if (!finalList.some(f => getIdentity(f) === getIdentity(b))) finalList.push(b);
        });
        backupsByName.delete(mName);
      }
    });
    return finalList;
  }

  function stripDescription(item) {
    if (typeof item === "string") return item.replace(/[?&]serverDescription=[^&#]*/gi, "");
    if (Array.isArray(item)) return item.map(stripDescription);
    if (item && typeof item === "object") {
      return Object.fromEntries(
        Object.entries(item)
          .filter(([k]) => k.toLowerCase() !== "serverdescription")
          .map(([k, v]) => [k, stripDescription(v)])
      );
    }
    return item;
  }

  const mainFmt = detectFormat(mainRes.text);
  const backupFmt = detectFormat(backupRes.text);
  let output, contentType;
  const isAuto = (item) => (typeof item === "string" ? decodeURIComponent(item.split("#").pop() || "") : (item.remarks || "")).toLowerCase().includes("auto");

  if (mainFmt.type === "uris") {
    const mainList = stripDescription(mainFmt.value);
    const backupList = backupFmt.type === "uris" ? backupFmt.value : (backupFmt.type === "json" ? backupFmt.value.map(xrayToVlessUri).filter(Boolean) : []);
    const merged = mergeLists(mainList, stripDescription(backupList).filter(l => !isAuto(l)));
    output = mainFmt.wasB64 ? toBase64Utf8(merged.join("\n") + "\n") : merged.join("\n") + "\n";
    contentType = "text/plain; charset=utf-8";
  } else {
    output = JSON.stringify(mainFmt.value, null, 2);
    contentType = "application/json; charset=utf-8";
  }

  // Формируем Subscription-Userinfo с expire в секундах из текущей подписки (если задан expire_at)
  const rawUserinfo = mainRes.userinfo || backupRes.userinfo || "";
  const baseUserinfo = rawUserinfo
    .split(";")
    .map(part => part.trim())
    .filter(part => part && !/^expire=/i.test(part));
  const expireSec = sub?.expire_at ? Math.floor(Number(sub.expire_at) / 1000) : 0;
  if (expireSec > 0) {
    baseUserinfo.push(`expire=${expireSec}`);
  }

  return new Response(output, {
    headers: {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "vpn",
      "Subscription-Userinfo": baseUserinfo.join("; ")
    }
  });
}

// ====== HTML дизайн админ-панели ======
function getAdminHtml() {
  return `<!DOCTYPE html>
<html lang="ru" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VPN Admin Panel</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: { brand: { 500: '#6366f1', 600: '#4f46e5' } }
                }
            }
        }
    </script>
    <style>
        .glass { background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.08); }
    </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans min-h-screen selection:bg-indigo-500 selection:text-white">

    <!-- Toast уведомление -->
    <div id="toast" class="fixed bottom-5 right-5 z-[100] hidden px-4 py-3 rounded-xl glass border border-indigo-500/40 text-sm text-white shadow-xl transition-all"></div>

    <!-- Экран входа -->
    <div id="loginScreen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md">
        <div class="glass p-8 rounded-2xl w-full max-w-md shadow-2xl border border-slate-800">
            <div class="text-center mb-6">
                <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
                    <i class="fa-solid fa-shield-halved text-white text-xl"></i>
                </div>
                <h1 class="text-2xl font-bold text-white">Админ-панель VPN</h1>
                <p class="text-slate-400 text-sm mt-1">Введите пароль для доступа</p>
            </div>
            <form id="loginForm" onsubmit="handleLogin(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Пароль</label>
                    <input type="password" id="adminPass" required class="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 transition-colors" placeholder="••••••••">
                </div>
                <div id="loginError" class="text-rose-400 text-xs hidden"></div>
                <button type="submit" class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold shadow-lg shadow-indigo-600/30 hover:opacity-95 transition-all">
                    Войти
                </button>
            </form>
        </div>
    </div>

    <!-- Основная панель -->
    <div id="dashboard" class="hidden min-h-screen flex flex-col">
        <header class="glass border-b border-slate-800 sticky top-0 z-30">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-md shadow-indigo-500/20">
                        <i class="fa-solid fa-network-wired text-white text-sm"></i>
                    </div>
                    <span class="font-bold text-lg text-white">VPN Control Center</span>
                </div>
                <div class="flex items-center gap-4">
                    <button onclick="logout()" class="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-colors">
                        <i class="fa-solid fa-right-from-bracket mr-1.5"></i> Выйти
                    </button>
                </div>
            </div>
        </header>

        <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full space-y-8">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="glass p-6 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                        <h3 class="text-white font-bold text-base">Главный рубильник (Выдача)</h3>
                        <p class="text-slate-400 text-xs mt-1">При выключении все подписки отдают «Подписка отключена»</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="globalToggle" onchange="toggleGlobal()" class="sr-only peer">
                        <div class="w-14 h-7 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                </div>

                <div class="glass p-6 rounded-2xl border border-slate-800">
                    <h3 class="text-white font-bold text-base mb-2">Источники (Ссылки)</h3>
                    <p class="text-slate-400 text-xs mb-4">Ссылки на конфигурации (по одной на строку)</p>
                    <form onsubmit="saveSourcesForm(event)" class="space-y-3">
                        <textarea id="sourcesInput" rows="2" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"></textarea>
                        <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-all">
                            Сохранить источники
                        </button>
                    </form>
                </div>
            </div>

            <div class="glass p-6 rounded-2xl border border-slate-800">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <h3 class="text-white font-bold text-lg">Управление подписками и лимитами</h3>
                        <p class="text-slate-400 text-xs mt-0.5">Основная подписка работает по корневой ссылке <code class="text-indigo-300">/</code> (лимит 5 устройств)</p>
                    </div>
                    <button onclick="openAddModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs shadow-lg shadow-indigo-600/20 hover:scale-105 transition-all flex items-center gap-2">
                        <i class="fa-solid fa-plus"></i> Создать подписку
                    </button>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-800 text-slate-400 text-xs font-semibold">
                                <th class="py-3 px-4">Имя подписки</th>
                                <th class="py-3 px-4">Ссылка / Токен</th>
                                <th class="py-3 px-4">Устройства (Лимит)</th>
                                <th class="py-3 px-4">Статус</th>
                                <th class="py-3 px-4 text-right">Действия</th>
                            </tr>
                        </thead>
                        <tbody id="subsTableBody" class="divide-y divide-slate-800/60 text-sm"></tbody>
                    </table>
                </div>
            </div>

            <div class="glass p-6 rounded-2xl border border-slate-800 max-w-md">
                <h3 class="text-white font-bold text-base mb-2">Сменить пароль администратора</h3>
                <form onsubmit="changePassword(event)" class="space-y-3">
                    <input type="password" id="newPassInput" required placeholder="Новый пароль" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500">
                    <button type="submit" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 transition-all">
                        Обновить пароль
                    </button>
                </form>
            </div>

            <div class="glass p-6 rounded-2xl border border-slate-800 max-w-xl">
                <h3 class="text-white font-bold text-base mb-1">Telegram-бот (API)</h3>
                <p class="text-slate-400 text-xs mb-3">Тарифы: 1м — 120₽, 3м — 340₽, 6м — 620₽, 1г — 860₽. Пробный доступ: 3 дня.</p>
                <form onsubmit="saveTgBot(event)" class="space-y-3">
                    <input type="text" id="tgTokenInput" placeholder="123456:ABC-DEF..." class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-indigo-500">
                    <div class="flex flex-wrap gap-2">
                        <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-all">
                            Сохранить токен
                        </button>
                        <button type="button" onclick="setTgWebhook()" class="px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30 transition-all">
                            Подключить Webhook
                        </button>
                    </div>
                </form>
            </div>
        </main>
    </div>

    <!-- Модальное окно создания подписки -->
    <div id="subModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm hidden">
        <div class="glass p-6 rounded-2xl w-full max-w-md border border-slate-800 shadow-2xl">
            <h3 class="text-lg font-bold text-white mb-4">Создать новую подписку</h3>
            <form onsubmit="saveSubscription(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Имя подписки / Клиент</label>
                    <input type="text" id="subName" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500" placeholder="Иван (Incy)">
                </div>
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Токен / Путь (оставьте пустым для автогенерации)</label>
                    <input type="text" id="subId" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono focus:outline-none focus:border-indigo-500" placeholder="ivan_sub_2026">
                </div>
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Лимит устройств</label>
                    <input type="number" id="subMaxDevices" min="1" max="100" value="5" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500">
                </div>
                <div class="flex items-center gap-2">
                    <input type="checkbox" id="subEnabled" checked class="w-4 h-4 rounded bg-slate-900 border-slate-800 text-indigo-600 focus:ring-indigo-500">
                    <label for="subEnabled" class="text-sm text-slate-300">Активна</label>
                </div>
                <div class="flex justify-end gap-3 pt-2">
                    <button type="button" onclick="closeSubModal()" class="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-800">Отмена</button>
                    <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500">Создать</button>
                </div>
            </form>
        </div>
    </div>

    <!-- Модальное окно управления устройствами -->
    <div id="devicesModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm hidden">
        <div class="glass p-6 rounded-2xl w-full max-w-2xl border border-slate-800 shadow-2xl">
            <div class="flex items-center justify-between mb-4">
                <div>
                    <h3 class="text-lg font-bold text-white">Устройства подписки</h3>
                    <p id="devicesModalSubtitle" class="text-xs text-slate-400 mt-0.5"></p>
                </div>
                <button onclick="closeDevicesModal()" class="text-slate-400 hover:text-white text-lg">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div id="devicesList" class="space-y-2 max-h-80 overflow-y-auto pr-1"></div>
            <div class="flex justify-between items-center pt-4 mt-4 border-t border-slate-800">
                <button id="modalResetBtn" class="px-3 py-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-medium transition-colors">
                    <i class="fa-solid fa-rotate-left mr-1"></i> Сбросить все
                </button>
                <button onclick="closeDevicesModal()" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700">Закрыть</button>
            </div>
        </div>
    </div>

    <script>
        let authToken = localStorage.getItem('vpn_admin_token') || '';
        let serverHost = location.host;
        let currentSubs = {};
        let activeDevicesSubId = null;
        const DEFAULT_SUB_ID = 'default_sub';

        function showToast(msg, isError = false) {
            const toast = document.getElementById('toast');
            toast.textContent = msg;
            toast.className = 'fixed bottom-5 right-5 z-[100] px-4 py-3 rounded-xl glass text-sm text-white shadow-xl border ' +
                (isError ? 'border-rose-500/50 text-rose-200' : 'border-emerald-500/50 text-emerald-200');
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('hidden'), 3000);
        }

        if (authToken) {
            checkAuthAndLoad();
        }

        async function handleLogin(e) {
            e.preventDefault();
            const pass = document.getElementById('adminPass').value;
            const errDiv = document.getElementById('loginError');
            errDiv.classList.add('hidden');

            try {
                const res = await fetch('/admin/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password: pass })
                });
                const data = await res.json();
                if (data.success) {
                    authToken = data.token;
                    localStorage.setItem('vpn_admin_token', authToken);
                    document.getElementById('loginScreen').classList.add('hidden');
                    document.getElementById('dashboard').classList.remove('hidden');
                    loadDashboardData();
                } else {
                    errDiv.textContent = data.error || 'Ошибка входа';
                    errDiv.classList.remove('hidden');
                }
            } catch {
                errDiv.textContent = 'Ошибка сети';
                errDiv.classList.remove('hidden');
            }
        }

        async function checkAuthAndLoad() {
            try {
                const res = await fetch('/admin/api/data', {
                    headers: { 'Authorization': 'Bearer ' + authToken }
                });
                if (res.ok) {
                    document.getElementById('loginScreen').classList.add('hidden');
                    document.getElementById('dashboard').classList.remove('hidden');
                    loadDashboardData();
                } else {
                    localStorage.removeItem('vpn_admin_token');
                    authToken = '';
                }
            } catch {
                localStorage.removeItem('vpn_admin_token');
            }
        }

        function logout() {
            localStorage.removeItem('vpn_admin_token');
            location.reload();
        }

        async function loadDashboardData() {
            try {
                const res = await fetch('/admin/api/data', {
                    headers: { 'Authorization': 'Bearer ' + authToken }
                });
                const data = await res.json();
                serverHost = data.host || location.host;
                document.getElementById('globalToggle').checked = data.settings.global_enabled;
                document.getElementById('sourcesInput').value = (data.settings.sources || []).join('\\n');
                document.getElementById('tgTokenInput').value = data.settings.tg_bot_token || '';
                renderSubsTable(data.subscriptions);
            } catch (err) {
                showToast('Ошибка загрузки данных', true);
            }
        }

        function getSourcesArray() {
            return document.getElementById('sourcesInput').value.split('\\n').map(s => s.trim()).filter(Boolean);
        }

        async function saveTgBot(e) {
            e.preventDefault();
            const tg_bot_token = document.getElementById('tgTokenInput').value.trim();
            const enabled = document.getElementById('globalToggle').checked;
            const res = await fetch('/admin/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ global_enabled: enabled, sources: getSourcesArray(), tg_bot_token })
            });
            const data = await res.json();
            if (data.success) showToast('Токен бота сохранён!');
        }

        async function setTgWebhook() {
            const res = await fetch('/admin/api/tg/set-webhook', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + authToken }
            });
            const data = await res.json();
            if (data.success) showToast('Webhook подключён: ' + data.webhookUrl);
            else showToast('Ошибка: ' + (data.error || 'не удалось подключить'), true);
        }

        async function changePassword(e) {
            e.preventDefault();
            const new_password = document.getElementById('newPassInput').value;
            const enabled = document.getElementById('globalToggle').checked;
            const res = await fetch('/admin/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ global_enabled: enabled, sources: getSourcesArray(), new_password })
            });
            const data = await res.json();
            if (data.success) {
                authToken = new_password;
                localStorage.setItem('vpn_admin_token', authToken);
                showToast('Пароль успешно изменён!');
                document.getElementById('newPassInput').value = '';
            }
        }

        function renderSubsTable(subs) {
            currentSubs = subs || {};
            const tbody = document.getElementById('subsTableBody');
            tbody.innerHTML = '';
            const keys = Object.keys(currentSubs);
            if (keys.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-500 text-xs">Нет подписок</td></tr>';
                return;
            }

            keys.forEach(id => {
                const sub = currentSubs[id];
                const devices = Array.isArray(sub.devices) ? sub.devices : [];
                const activeDevicesCount = devices.filter(d => typeof d === 'string' || d.enabled !== false).length;
                const maxDevices = sub.max_devices || 5;
                const isRoot = sub.id === DEFAULT_SUB_ID;
                const displayPath = isRoot ? '/' : '/' + sub.id;
                const subLink = isRoot ? ('https://' + serverHost + '/') : ('https://' + serverHost + '/' + sub.id);
                const expireText = sub.expire_at ? ('до ' + new Date(sub.expire_at).toLocaleDateString('ru-RU')) : 'безлимит';
                const tgBadge = sub.tg_username ? (' <span class="text-[11px] text-indigo-300 font-mono">' + escapeHtml(sub.tg_username) + '</span>') : '';

                const tr = document.createElement('tr');
                tr.className = 'hover:bg-slate-900/40 transition-colors';
                tr.innerHTML = \`
                    <td class="py-3 px-4 font-medium text-white">
                        \${escapeHtml(sub.name)}\${tgBadge}
                        <div class="text-[11px] text-slate-400">\${escapeHtml(sub.plan || 'Основной')} · \${expireText}</div>
                    </td>
                    <td class="py-3 px-4 text-xs font-mono \${activeDevicesCount >= maxDevices ? 'text-amber-400' : 'text-slate-300'}">
                        \${activeDevicesCount} / \${maxDevices} активных (\${devices.length} всего)
                        <button onclick="openDevicesModal('\${sub.id}')" class="ml-2 px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 text-[11px] font-sans transition-colors">
                            <i class="fa-solid fa-mobile-screen mr-1"></i>список
                        </button>
                    </td>
                    <td class="py-3 px-4">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium \${sub.enabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}">
                            <span class="w-1.5 h-1.5 rounded-full \${sub.enabled ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
                            \${sub.enabled ? 'Активна' : 'Отключена'}
                        </span>
                    </td>
                    <td class="py-3 px-4 text-right space-x-2">
                        <button onclick="adjustExpire('\${sub.id}', -7)" class="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs font-mono transition-colors" title="Убавить 7 дней">-7д</button>
                        <button onclick="adjustExpire('\${sub.id}', 30)" class="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-mono transition-colors" title="Продлить на 30 дней">+30д</button>
                        <button onclick="toggleSub('\${sub.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs transition-colors" title="Включить/Выключить">
                            <i class="fa-solid \${sub.enabled ? 'fa-toggle-on text-emerald-400' : 'fa-toggle-off text-slate-500'}"></i>
                        </button>
                        <button onclick="deleteSub('\${sub.id}')" class="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs transition-colors" title="Удалить">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                \`;
                tbody.appendChild(tr);
            });

            if (activeDevicesSubId && currentSubs[activeDevicesSubId]) {
                renderDevicesList(activeDevicesSubId);
            }
        }

        function openDevicesModal(subId) {
            activeDevicesSubId = subId;
            document.getElementById('modalResetBtn').onclick = () => resetDevices(subId);
            renderDevicesList(subId);
            document.getElementById('devicesModal').classList.remove('hidden');
        }

        function closeDevicesModal() {
            activeDevicesSubId = null;
            document.getElementById('devicesModal').classList.add('hidden');
        }

        function renderDevicesList(subId) {
            const sub = currentSubs[subId];
            if (!sub) return;
            document.getElementById('devicesModalSubtitle').textContent = sub.name + ' (лимит: ' + (sub.max_devices || 5) + ')';
            const listEl = document.getElementById('devicesList');
            const devices = Array.isArray(sub.devices) ? sub.devices : [];

            if (devices.length === 0) {
                listEl.innerHTML = '<div class="text-center text-slate-500 text-xs py-6">Устройств пока нет</div>';
                return;
            }

            listEl.innerHTML = devices.map(raw => {
                const dev = typeof raw === 'string' ? { hwid: raw, enabled: true, ua: '—', last_seen: null } : raw;
                const enabled = dev.enabled !== false;
                const safeHwid = escapeHtml(dev.hwid);
                const lastSeen = dev.last_seen ? new Date(dev.last_seen).toLocaleString('ru-RU') : '—';
                const jsHwid = JSON.stringify(dev.hwid);

                return \`
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                        <div class="min-w-0">
                            <div class="flex items-center gap-2">
                                <span class="w-2 h-2 rounded-full \${enabled ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
                                <span class="font-mono text-xs text-white truncate">\${safeHwid}</span>
                            </div>
                            <div class="text-[11px] text-slate-400 mt-1 truncate">\${escapeHtml(dev.ua || '—')} · \${lastSeen}</div>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <button onclick='toggleDevice(\${JSON.stringify(subId)}, \${jsHwid})' class="px-2.5 py-1 rounded-lg text-xs font-medium transition-colors \${enabled ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25' : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'}">
                                \${enabled ? 'Отключить' : 'Включить'}
                            </button>
                            <button onclick='deleteDevice(\${JSON.stringify(subId)}, \${jsHwid})' class="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs transition-colors" title="Удалить устройство">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </div>
                \`;
            }).join('');
        }

        async function toggleDevice(id, hwid) {
            const res = await fetch('/admin/api/subscription/device/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id, hwid })
            });
            const data = await res.json();
            if (data.success) {
                renderSubsTable(data.subscriptions);
                showToast('Статус устройства обновлён');
            }
        }

        async function deleteDevice(id, hwid) {
            const res = await fetch('/admin/api/subscription/device/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id, hwid })
            });
            const data = await res.json();
            if (data.success) {
                renderSubsTable(data.subscriptions);
                showToast('Устройство удалено');
            }
        }

        function copyLink(link) {
            navigator.clipboard.writeText(link).then(() => showToast('Ссылка скопирована!'));
        }

        function openAddModal() {
            document.getElementById('subName').value = '';
            document.getElementById('subId').value = '';
            document.getElementById('subMaxDevices').value = '5';
            document.getElementById('subEnabled').checked = true;
            document.getElementById('subModal').classList.remove('hidden');
        }

        function closeSubModal() {
            document.getElementById('subModal').classList.add('hidden');
        }

        async function saveSubscription(e) {
            e.preventDefault();
            const name = document.getElementById('subName').value;
            const id = document.getElementById('subId').value;
            const max_devices = document.getElementById('subMaxDevices').value;
            const enabled = document.getElementById('subEnabled').checked;

            const res = await fetch('/admin/api/subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ name, id, max_devices, enabled })
            });
            const data = await res.json();
            if (data.success) {
                closeSubModal();
                renderSubsTable(data.subscriptions);
                showToast('Подписка создана!');
            } else {
                showToast('Ошибка: ' + data.error, true);
            }
        }

        async function toggleSub(id) {
            const res = await fetch('/admin/api/subscription/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (data.success) renderSubsTable(data.subscriptions);
        }

        async function adjustExpire(id, days) {
            const res = await fetch('/admin/api/subscription/expire', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id, days })
            });
            const data = await res.json();
            if (data.success) {
                renderSubsTable(data.subscriptions);
                showToast(days >= 0 ? ('Продлено на ' + days + ' дн.') : ('Убавлено на ' + Math.abs(days) + ' дн.'));
            }
        }

        async function resetDevices(id) {
            const res = await fetch('/admin/api/subscription/reset-devices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (data.success) {
                renderSubsTable(data.subscriptions);
                showToast('Список устройств сброшен');
            }
        }

        async function deleteSub(id) {
            const res = await fetch('/admin/api/subscription/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (data.success) {
                renderSubsTable(data.subscriptions);
                showToast('Подписка удалена');
            }
        }

        function escapeHtml(str) {
            return String(str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        }
    </script>
</body>
</html>`;
}
