// ====== Отдельный воркер бота техподдержки (bot2/botsupport.js) ======
const SUPPORT_TOKEN_KEY = "support_bot_token";
const TICKETS_KEY = "support_tickets_db";
const SUPPORT_STATE_PREFIX = "support_state_";
const DEFAULT_SUPPORT_TOKEN = "9193349271:AAE8itJd5007U5wB8iSS-HEBRCNA01iBnwE";
const SUPPORT_ADMIN_USERNAME = "snokyxyz";

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      if (path === "/health") {
        return new Response(JSON.stringify({ ok: true, service: "botsupport" }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }

      if (request.method === "POST") {
        return handleSupportWebhook(request, env, {
          tgApi,
          getSettings: (e) => getSettings(e),
          saveSettings: (e, s) => saveSettings(e, s),
          appendWebhookLog: (e, entry) => appendWebhookLog(e, entry)
        });
      }

      return new Response("WLVPN Support Bot Worker", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e?.message || String(e) }), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
  }
};

export function getDefaultSupportToken() {
  return DEFAULT_SUPPORT_TOKEN;
}

export async function tgApi(token, method, payload) {
  const url = "https://api.telegram.org/bot" + token + "/" + method;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  try {
    return await res.json();
  } catch {
    return { ok: false, description: "Invalid JSON from Telegram API" };
  }
}

async function getSettings(env) {
  try {
    const s = await env.DB.get("admin_settings", "json");
    return s && typeof s === "object" ? s : {};
  } catch {
    return {};
  }
}

async function saveSettings(env, settings) {
  await env.DB.put("admin_settings", JSON.stringify(settings));
}

async function appendWebhookLog(env, entry) {
  try {
    let logs = await env.DB.get("tg_webhook_logs", "json");
    if (!Array.isArray(logs)) logs = [];
    logs.unshift({ ts: new Date().toISOString(), ...entry });
    await env.DB.put("tg_webhook_logs", JSON.stringify(logs.slice(0, 50)));
  } catch (_) {}
}

export async function getSupportBotToken(env, settings = null) {
  try {
    const stored = await env.DB.get(SUPPORT_TOKEN_KEY);
    if (stored && String(stored).trim()) return String(stored).trim();
  } catch (_) {}
  if (settings && typeof settings.support_bot_token === "string" && settings.support_bot_token.trim()) {
    return settings.support_bot_token.trim();
  }
  return DEFAULT_SUPPORT_TOKEN;
}

export async function saveSupportBotToken(env, token) {
  const clean = String(token || "").trim();
  await env.DB.put(SUPPORT_TOKEN_KEY, clean || DEFAULT_SUPPORT_TOKEN);
}

export async function getTickets(env) {
  try {
    const db = await env.DB.get(TICKETS_KEY, "json");
    return db && typeof db === "object" ? db : {};
  } catch {
    return {};
  }
}

export async function saveTickets(env, tickets) {
  await env.DB.put(TICKETS_KEY, JSON.stringify(tickets));
}

async function getSupportState(env, tgId) {
  try {
    return await env.DB.get(SUPPORT_STATE_PREFIX + tgId, "json");
  } catch {
    return null;
  }
}

async function setSupportState(env, tgId, state) {
  await env.DB.put(SUPPORT_STATE_PREFIX + tgId, JSON.stringify(state), {
    expirationTtl: 1800
  });
}

async function clearSupportState(env, tgId) {
  await env.DB.delete(SUPPORT_STATE_PREFIX + tgId);
}

function isSupportAdmin(from, settings = null) {
  const uname = String(from?.username || "").replace(/^@/, "").toLowerCase();
  const configured = String(settings?.support_admin_username || SUPPORT_ADMIN_USERNAME)
    .replace(/^@/, "")
    .toLowerCase();
  if (uname && uname === configured) return true;
  const adminIds = Array.isArray(settings?.support_admin_ids)
    ? settings.support_admin_ids.map(String)
    : [];
  return from?.id && adminIds.includes(String(from.id));
}

function getAdminChatIds(tickets, settings = null) {
  const set = new Set();
  if (settings && settings.support_admin_chat_id) {
    set.add(String(settings.support_admin_chat_id).trim());
  }
  if (settings && Array.isArray(settings.support_admin_ids)) {
    for (const id of settings.support_admin_ids) {
      if (String(id).trim()) set.add(String(id).trim());
    }
  }
  for (const t of Object.values(tickets || {})) {
    if (t && Array.isArray(t.admin_chat_ids)) {
      for (const id of t.admin_chat_ids) {
        if (String(id).trim()) set.add(String(id).trim());
      }
    }
  }
  return Array.from(set);
}

function formatDate(ts) {
  if (!ts) return "—";
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function userKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "🎫 Создать тикет", callback_data: "sup_create" }],
      [{ text: "📋 Мои тикеты", callback_data: "sup_my" }]
    ]
  };
}

function adminMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📥 Открытые тикеты", callback_data: "adm_tickets_open" }],
      [{ text: "📚 Все тикеты", callback_data: "adm_tickets_all" }],
      [{ text: "🎫 Создать тикет", callback_data: "sup_create" }]
    ]
  };
}

function ticketAdminKeyboard(ticket) {
  const rows = [
    [{ text: "✉️ Ответить", callback_data: "adm_reply_" + ticket.id }]
  ];
  if (ticket.status !== "closed") {
    rows.push([{ text: "✅ Закрыть тикет", callback_data: "adm_close_" + ticket.id }]);
  } else {
    rows.push([{ text: "♻️ Открыть снова", callback_data: "adm_reopen_" + ticket.id }]);
  }
  rows.push([{ text: "⬅️ К списку", callback_data: "adm_tickets_open" }]);
  return { inline_keyboard: rows };
}

function buildTicketSummary(ticket) {
  const statusLabel = ticket.status === "closed" ? "Закрыт ✅" : "Открыт 🟢";
  const userLabel = ticket.username ? "@" + ticket.username : (ticket.name || "User " + ticket.user_id);
  const messages = Array.isArray(ticket.messages) ? ticket.messages : [];
  const tail = messages.slice(-6).map(m => {
    const who = m.from === "admin" ? "🛠 Админ" : "👤 Клиент";
    return who + " (" + formatDate(m.ts) + "):\n" + m.text;
  }).join("\n\n");

  return (
    "🎫 *Тикет #" + ticket.id + "* • " + statusLabel + "\n" +
    "От: *" + userLabel + "* (`" + ticket.user_id + "`)\n" +
    "Обновлён: " + formatDate(ticket.updated_at) + "\n\n" +
    (tail || "Сообщений пока нет")
  );
}

async function sendTicketsList(apiFn, token, chatId, tickets, mode = "open") {
  const list = Object.values(tickets || {})
    .filter(t => mode === "all" ? true : t.status !== "closed")
    .sort((a, b) => Number(b.updated_at || 0) - Number(a.updated_at || 0))
    .slice(0, 20);

  if (!list.length) {
    await apiFn(token, "sendMessage", {
      chat_id: chatId,
      text: mode === "all" ? "Тикетов пока нет." : "Открытых тикетов нет.",
      reply_markup: adminMenuKeyboard()
    });
    return;
  }

  const rows = list.map(t => {
    const icon = t.status === "closed" ? "✅" : "🟢";
    const who = t.username ? "@" + t.username : ("ID " + t.user_id);
    const preview = String(t.last_message || "").replace(/\s+/g, " ").slice(0, 28);
    return [{ text: icon + " #" + t.id + " • " + who + ": " + preview, callback_data: "adm_open_" + t.id }];
  });
  rows.push([
    { text: mode === "open" ? "📚 Все тикеты" : "📥 Открытые", callback_data: mode === "open" ? "adm_tickets_all" : "adm_tickets_open" }
  ]);

  await apiFn(token, "sendMessage", {
    chat_id: chatId,
    text: (mode === "all" ? "📚 *Все тикеты*" : "📥 *Открытые тикеты*") + " (" + list.length + "):",
    parse_mode: "Markdown",
    reply_markup: { inline_keyboard: rows }
  });
}

export async function handleSupportWebhook(request, env, deps) {
  const { tgApi: apiFn, getSettings: loadSettings, saveSettings: persistSettings, appendWebhookLog: logWebhook } = deps;
  const logFn = async (entry) => {
    if (typeof logWebhook === "function") await logWebhook(env, entry);
  };

  try {
    const settings = typeof loadSettings === "function" ? await loadSettings(env) : {};
    const token = await getSupportBotToken(env, settings);
    if (!token) {
      await logFn({ ok: false, event: "support_missing_token", detail: "no token" });
      return new Response("OK", { status: 200 });
    }

    const update = await request.json().catch(() => null);
    if (!update) return new Response("OK", { status: 200 });

    const tickets = await getTickets(env);
    let ticketsDirty = false;
    let settingsDirty = false;

    if (update.callback_query) {
      const cq = update.callback_query;
      const chatId = cq.message?.chat?.id;
      const from = cq.from || {};
      const tgId = String(from.id || chatId);
      const data = String(cq.data || "");

      await apiFn(token, "answerCallbackQuery", { callback_query_id: cq.id }).catch(() => {});
      if (!chatId) return new Response("OK", { status: 200 });

      const isAdmin = isSupportAdmin(from, settings);
      if (isAdmin && settings.support_admin_chat_id !== String(chatId)) {
        settings.support_admin_chat_id = String(chatId);
        settingsDirty = true;
      }

      if (data === "sup_create") {
        await setSupportState(env, tgId, { action: "awaiting_ticket_message" });
        await apiFn(token, "sendMessage", {
          chat_id: chatId,
          text: "✍️ Напишите ваше сообщение для техподдержки одним текстом. Мы сразу создадим тикет и передадим его оператору.",
          reply_markup: { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "sup_cancel" }]] }
        });
      } else if (data === "sup_cancel") {
        await clearSupportState(env, tgId);
        await apiFn(token, "sendMessage", {
          chat_id: chatId,
          text: "Действие отменено.",
          reply_markup: isAdmin ? adminMenuKeyboard() : userKeyboard()
        });
      } else if (data === "sup_my") {
        const mine = Object.values(tickets)
          .filter(t => String(t.user_id) === tgId)
          .sort((a, b) => Number(b.updated_at || 0) - Number(a.updated_at || 0))
          .slice(0, 10);
        if (!mine.length) {
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: "У вас пока нет тикетов.",
            reply_markup: userKeyboard()
          });
        } else {
          const text = mine.map(t =>
            "• #" + t.id + " (" + (t.status === "closed" ? "Закрыт" : "Открыт") + ") — " +
            String(t.last_message || "").slice(0, 60)
          ).join("\n");
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: "📋 *Ваши тикеты:*\n\n" + text,
            parse_mode: "Markdown",
            reply_markup: userKeyboard()
          });
        }
      } else if (data === "adm_tickets_open" && isAdmin) {
        await sendTicketsList(apiFn, token, chatId, tickets, "open");
      } else if (data === "adm_tickets_all" && isAdmin) {
        await sendTicketsList(apiFn, token, chatId, tickets, "all");
      } else if (data.startsWith("adm_open_") && isAdmin) {
        const ticketId = data.replace("adm_open_", "");
        const ticket = tickets[ticketId];
        if (!ticket) {
          await apiFn(token, "sendMessage", { chat_id: chatId, text: "Тикет не найден." });
        } else {
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: buildTicketSummary(ticket),
            parse_mode: "Markdown",
            reply_markup: ticketAdminKeyboard(ticket)
          });
        }
      } else if (data.startsWith("adm_reply_") && isAdmin) {
        const ticketId = data.replace("adm_reply_", "");
        const ticket = tickets[ticketId];
        if (!ticket) {
          await apiFn(token, "sendMessage", { chat_id: chatId, text: "Тикет не найден." });
        } else {
          await setSupportState(env, tgId, { action: "awaiting_admin_reply", ticketId });
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: "✉️ Напишите ответ для тикета #" + ticketId + ":",
            reply_markup: { inline_keyboard: [[{ text: "❌ Отмена", callback_data: "sup_cancel" }]] }
          });
        }
      } else if (data.startsWith("adm_close_") && isAdmin) {
        const ticketId = data.replace("adm_close_", "");
        const ticket = tickets[ticketId];
        if (ticket) {
          ticket.status = "closed";
          ticket.updated_at = Date.now();
          ticketsDirty = true;
          await apiFn(token, "sendMessage", {
            chat_id: ticket.user_id,
            text: "✅ Ваш тикет #" + ticket.id + " закрыт техподдержкой. Если понадобится помощь — нажмите «Создать тикет».",
            reply_markup: userKeyboard()
          }).catch(() => {});
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: buildTicketSummary(ticket),
            parse_mode: "Markdown",
            reply_markup: ticketAdminKeyboard(ticket)
          });
        }
      } else if (data.startsWith("adm_reopen_") && isAdmin) {
        const ticketId = data.replace("adm_reopen_", "");
        const ticket = tickets[ticketId];
        if (ticket) {
          ticket.status = "open";
          ticket.updated_at = Date.now();
          ticketsDirty = true;
          await apiFn(token, "sendMessage", {
            chat_id: chatId,
            text: buildTicketSummary(ticket),
            parse_mode: "Markdown",
            reply_markup: ticketAdminKeyboard(ticket)
          });
        }
      }

      if (ticketsDirty) await saveTickets(env, tickets);
      if (settingsDirty && typeof persistSettings === "function") await persistSettings(env, settings);
      return new Response("OK", { status: 200 });
    }

    const msg = update.message;
    if (!msg || !msg.text) return new Response("OK", { status: 200 });

    const chatId = msg.chat.id;
    const from = msg.from || {};
    const tgId = String(from.id || chatId);
    const username = from.username || "";
    const displayName = [from.first_name, from.last_name].filter(Boolean).join(" ") || (username ? "@" + username : "User " + tgId);
    const text = msg.text.trim();
    const isAdmin = isSupportAdmin(from, settings);

    if (isAdmin && settings.support_admin_chat_id !== String(chatId)) {
      settings.support_admin_chat_id = String(chatId);
      settingsDirty = true;
    }

    if (/^\/start\b/i.test(text)) {
      await clearSupportState(env, tgId);
      if (settingsDirty && typeof persistSettings === "function") await persistSettings(env, settings);
      await apiFn(token, "sendMessage", {
        chat_id: chatId,
        text: "👋 *Техподдержка WLVPN*\n\nНажмите кнопку ниже, чтобы создать тикет и описать вашу проблему.",
        parse_mode: "Markdown",
        reply_markup: isAdmin ? adminMenuKeyboard() : userKeyboard()
      });
      return new Response("OK", { status: 200 });
    }

    if (/^\/admin\b/i.test(text)) {
      if (!isAdmin) {
        await apiFn(token, "sendMessage", { chat_id: chatId, text: "⛔ Доступ только для администратора." });
        return new Response("OK", { status: 200 });
      }
      await clearSupportState(env, tgId);
      if (settingsDirty && typeof persistSettings === "function") await persistSettings(env, settings);
      await sendTicketsList(apiFn, token, chatId, tickets, "open");
      return new Response("OK", { status: 200 });
    }

    const state = await getSupportState(env, tgId);

    if (state?.action === "awaiting_admin_reply" && isAdmin) {
      const ticket = tickets[state.ticketId];
      await clearSupportState(env, tgId);
      if (!ticket) {
        await apiFn(token, "sendMessage", { chat_id: chatId, text: "Тикет не найден." });
        return new Response("OK", { status: 200 });
      }
      const now = Date.now();
      ticket.messages = Array.isArray(ticket.messages) ? ticket.messages : [];
      ticket.messages.push({ from: "admin", text, ts: now });
      ticket.status = "open";
      ticket.updated_at = now;
      await saveTickets(env, tickets);

      const sent = await apiFn(token, "sendMessage", {
        chat_id: ticket.user_id,
        text: "💬 *Ответ по тикету #" + ticket.id + ":*\n\n" + text,
        parse_mode: "Markdown",
        reply_markup: userKeyboard()
      });

      await apiFn(token, "sendMessage", {
        chat_id: chatId,
        text: sent?.ok
          ? "✅ Ответ отправлен пользователю по тикету #" + ticket.id
          : "⚠️ Не удалось доставить ответ пользователю (возможно, бот заблокирован).",
        reply_markup: ticketAdminKeyboard(ticket)
      });
      return new Response("OK", { status: 200 });
    }

    const now = Date.now();
    const ticketId = String(now).slice(-6) + "_" + Math.random().toString(36).slice(2, 5);
    const ticket = {
      id: ticketId,
      user_id: tgId,
      username,
      name: displayName,
      status: "open",
      created_at: now,
      updated_at: now,
      last_message: text,
      admin_chat_ids: [],
      messages: [{ from: "user", text, ts: now }]
    };

    const adminChats = getAdminChatIds(tickets, settings);
    const deliveredChats = [];
    for (const adminChatId of adminChats) {
      const r = await apiFn(token, "sendMessage", {
        chat_id: adminChatId,
        text:
          "🆕 *Новый тикет #" + ticketId + "*\n" +
          "От: *" + (username ? "@" + username : displayName) + "* (`" + tgId + "`)\n\n" +
          text,
        parse_mode: "Markdown",
        reply_markup: ticketAdminKeyboard(ticket)
      });
      if (r && r.ok) deliveredChats.push(String(adminChatId));
    }
    ticket.admin_chat_ids = deliveredChats;
    tickets[ticketId] = ticket;
    await saveTickets(env, tickets);
    if (settingsDirty && typeof persistSettings === "function") await persistSettings(env, settings);
    await clearSupportState(env, tgId);

    await apiFn(token, "sendMessage", {
      chat_id: chatId,
      text: "✅ Тикет *#" + ticketId + "* создан! Оператор скоро ответит здесь.",
      parse_mode: "Markdown",
      reply_markup: userKeyboard()
    });

    return new Response("OK", { status: 200 });
  } catch (e) {
    await logFn({ ok: false, event: "support_webhook_error", detail: e?.message || String(e) });
    return new Response("OK", { status: 200 });
  }
}
