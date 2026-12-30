```javascript
// ====== Админ-панель и API (WLVPN, без пароля) ======
const PROMOS_KEY = "promo_codes_db";

export async function handleAdmin(request, env, deps) {
  const {
    getSettings,
    saveSettings,
    getSubscriptions,
    saveSubscriptions,
    tgApi,
    refreshCache,
    cacheKey,
    defaultSubId,
    supportBot
  } = deps;

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path.startsWith("/admin/api/")) {
    const settings = await getSettings(env);

    // Авторизация отключена — мгновенный вход
    if (path === "/admin/api/login" && method === "POST") {
      return new Response(JSON.stringify({ success: true, password_disabled: true }), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    // Получение настроек, подписок, промокодов, тикетов и сырого кэша
    if (path === "/admin/api/data" && method === "GET") {
      const subs = await getSubscriptions(env);
      const cached = await env.DB.get(cacheKey, "json").catch(() => null);
      const promos = (await env.DB.get(PROMOS_KEY, "json").catch(() => null)) || {};
      const tickets = supportBot && typeof supportBot.getTickets === "function"
        ? await supportBot.getTickets()
        : {};
      const supportToken = supportBot && typeof supportBot.getToken === "function"
        ? await supportBot.getToken(settings)
        : (settings.support_bot_token || "");
      const rawSub = cached && cached.main && typeof cached.main.text === "string"
        ? cached.main.text
        : "";
      return new Response(JSON.stringify({
        settings: { ...settings, support_bot_token: supportToken },
        subscriptions: subs,
        promos,
        tickets,
        host: url.host,
        rawSub
      }), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    // Сохранение настроек и сброс кэша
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
        if (typeof body.support_bot_token === "string") {
          settings.support_bot_token = body.support_bot_token.trim();
          if (supportBot && typeof supportBot.saveToken === "function") {
            await supportBot.saveToken(settings.support_bot_token);
          }
        }
        await saveSettings(env, settings);
        await env.DB.delete(cacheKey);
        return new Response(JSON.stringify({ success: true, settings }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Регистрация Webhook второго бота техподдержки
    if (path === "/admin/api/support/set-webhook" && method === "POST") {
      try {
        const token = supportBot && typeof supportBot.getToken === "function"
          ? await supportBot.getToken(settings)
          : (settings.support_bot_token || "");
        if (!token) {
          return new Response(JSON.stringify({ success: false, error: "Укажите токен бота поддержки" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const webhookUrl = url.origin + "/support/webhook";
        const res = await tgApi(token, "setWebhook", { url: webhookUrl });
        return new Response(JSON.stringify({ success: Boolean(res && res.ok), result: res, webhookUrl }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Ответ на тикет из админки
    if (path === "/admin/api/support/reply" && method === "POST") {
      try {
        const body = await request.json();
        const ticketId = String(body.ticketId || "").trim();
        const text = String(body.text || "").trim();
        if (!ticketId || !text) {
          return new Response(JSON.stringify({ success: false, error: "Введите текст ответа" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const tickets = supportBot ? await supportBot.getTickets() : {};
        const ticket = tickets[ticketId];
        if (!ticket) {
          return new Response(JSON.stringify({ success: false, error: "Тикет не найден" }), {
            status: 404,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const token = supportBot ? await supportBot.getToken(settings) : (settings.support_bot_token || "");
        const now = Date.now();
        ticket.messages = Array.isArray(ticket.messages) ? ticket.messages : [];
        ticket.messages.push({ from: "admin", text, ts: now });
        ticket.status = "open";
        ticket.updated_at = now;
        if (supportBot) await supportBot.saveTickets(env, tickets);

        let delivered = false;
        if (token && ticket.user_id) {
          const r = await tgApi(token, "sendMessage", {
            chat_id: ticket.user_id,
            text: "💬 *Ответ по тикету #" + ticket.id + ":*\n\n" + text,
            parse_mode: "Markdown"
          });
          delivered = Boolean(r && r.ok);
        }
        return new Response(JSON.stringify({ success: true, delivered, tickets }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Закрытие / открытие тикета из админки
    if (path === "/admin/api/support/status" && method === "POST") {
      try {
        const body = await request.json();
        const ticketId = String(body.ticketId || "").trim();
        const status = body.status === "closed" ? "closed" : "open";
        const tickets = supportBot ? await supportBot.getTickets() : {};
        const ticket = tickets[ticketId];
        if (!ticket) {
          return new Response(JSON.stringify({ success: false, error: "Тикет не найден" }), {
            status: 404,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        ticket.status = status;
        ticket.updated_at = Date.now();
        if (supportBot) await supportBot.saveTickets(env, tickets);
        return new Response(JSON.stringify({ success: true, tickets }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Регистрация Telegram Webhook
    if (path === "/admin/api/tg/set-webhook" && method === "POST") {
      try {
        const token = (settings.tg_bot_token || "").trim();
        if (!token) {
          return new Response(JSON.stringify({ success: false, error: "Сначала сохраните токен бота" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const webhookUrl = url.origin + "/tg/webhook";
        const res = await tgApi(token, "setWebhook", { url: webhookUrl });
        return new Response(JSON.stringify({ success: Boolean(res && res.ok), result: res, webhookUrl }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Рассылка в Telegram-бота по всем пользователям с tg_id
    if (path === "/admin/api/tg/broadcast" && method === "POST") {
      try {
        const token = (settings.tg_bot_token || "").trim();
        if (!token) {
          return new Response(JSON.stringify({ success: false, error: "Токен бота не задан" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const body = await request.json();
        const text = String(body.text || "").trim();
        if (!text) {
          return new Response(JSON.stringify({ success: false, error: "Введите текст рассылки" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const subs = await getSubscriptions(env);
        const chatIds = Array.from(new Set(
          Object.values(subs)
            .map(s => s && s.tg_id ? String(s.tg_id).trim() : "")
            .filter(Boolean)
        ));
        let sent = 0;
        let failed = 0;
        for (const chatId of chatIds) {
          const r = await tgApi(token, "sendMessage", { chat_id: chatId, text });
          if (r && r.ok) sent++;
          else failed++;
        }
        return new Response(JSON.stringify({ success: true, total: chatIds.length, sent, failed }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Принудительное обновление кэша подписки на сервере
    if (path === "/admin/api/refresh-cache" && method === "POST") {
      try {
        const data = typeof refreshCache === "function"
          ? await refreshCache(env, settings.sources)
          : null;
        const rawSub = data && data.main && typeof data.main.text === "string"
          ? data.main.text
          : "";
        const ok = Boolean(rawSub);
        return new Response(JSON.stringify({
          success: ok,
          error: ok ? null : "Не удалось получить данные от источника",
          length: rawSub.length,
          rawSub
        }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 500,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Создание или обновление подписки
    if (path === "/admin/api/subscription" && method === "POST") {
      try {
        const body = await request.json();
        const name = (body.name || "").trim() || "Без имени";
        const max_devices = Math.max(1, Math.min(100, parseInt(body.max_devices, 10) || 5));
        const id = (body.id || "").trim() || "sub_" + Math.random().toString(36).substring(2, 9);

        const subs = await getSubscriptions(env);
        const existing = subs[id] || {};
        subs[id] = {
          ...existing,
          id,
          name,
          max_devices,
          enabled: body.enabled !== false,
          devices: Array.isArray(existing.devices) ? existing.devices : [],
          expire_at: existing.expire_at || 0,
          created_at: existing.created_at || Date.now()
        };
        await saveSubscriptions(env, subs);
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Включение / выключение подписки
    if (path === "/admin/api/subscription/toggle" && method === "POST") {
      try {
        const body = await request.json();
        const subs = await getSubscriptions(env);
        if (subs[body.id]) {
          subs[body.id].enabled = !subs[body.id].enabled;
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Изменение срока действия подписки (в днях)
    if (path === "/admin/api/subscription/expire" && method === "POST") {
      try {
        const body = await request.json();
        const days = Number(body.days) || 0;
        const subs = await getSubscriptions(env);
        const sub = subs[body.id];
        if (sub) {
          const now = Date.now();
          const currentExpire = sub.expire_at && Number(sub.expire_at) > now ? Number(sub.expire_at) : now;
          const nextExpire = currentExpire + days * 24 * 60 * 60 * 1000;
          sub.expire_at = nextExpire <= now ? now : nextExpire;
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Сброс всех устройств подписки
    if (path === "/admin/api/subscription/reset-devices" && method === "POST") {
      try {
        const body = await request.json();
        const subs = await getSubscriptions(env);
        if (subs[body.id]) {
          subs[body.id].devices = [];
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Изменение лимита устройств подписки
    if (path === "/admin/api/subscription/max-devices" && method === "POST") {
      try {
        const body = await request.json();
        const max_devices = Math.max(1, Math.min(100, parseInt(body.max_devices, 10) || 5));
        const subs = await getSubscriptions(env);
        if (!subs[body.id]) {
          return new Response(JSON.stringify({ success: false, error: "Подписка не найдена" }), {
            status: 404,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        subs[body.id].max_devices = max_devices;
        await saveSubscriptions(env, subs);
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Переключение статуса конкретного устройства
    if (path === "/admin/api/subscription/device/toggle" && method === "POST") {
      try {
        const { id, hwid } = await request.json();
        const subs = await getSubscriptions(env);
        if (subs[id] && Array.isArray(subs[id].devices)) {
          subs[id].devices = subs[id].devices.map(d => {
            const dev = typeof d === "string"
              ? { hwid: d, label: "Устройство", enabled: true, ua: "", last_seen: Date.now() }
              : d;
            return dev.hwid === hwid ? { ...dev, enabled: dev.enabled === false } : dev;
          });
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Удаление конкретного устройства
    if (path === "/admin/api/subscription/device/delete" && method === "POST") {
      try {
        const { id, hwid } = await request.json();
        const subs = await getSubscriptions(env);
        if (subs[id] && Array.isArray(subs[id].devices)) {
          subs[id].devices = subs[id].devices.filter(d => (typeof d === "string" ? d : d.hwid) !== hwid);
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Удаление подписки
    if (path === "/admin/api/subscription/delete" && method === "POST") {
      try {
        const body = await request.json();
        if (body.id === defaultSubId) {
          return new Response(JSON.stringify({ success: false, error: "Нельзя удалить базовую подписку" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const subs = await getSubscriptions(env);
        if (subs[body.id]) {
          delete subs[body.id];
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Создание / обновление промокода
    if (path === "/admin/api/promo/save" && method === "POST") {
      try {
        const body = await request.json();
        const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "");
        const days = Math.max(1, Math.min(3650, parseInt(body.days, 10) || 1));
        if (!code) {
          return new Response(JSON.stringify({ success: false, error: "Укажите код промокода" }), {
            status: 400,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        const promos = (await env.DB.get(PROMOS_KEY, "json").catch(() => null)) || {};
        const existing = promos[code] || {};
        promos[code] = {
          code,
          days,
          used_by: Array.isArray(existing.used_by) ? existing.used_by : [],
          created_at: existing.created_at || Date.now()
        };
        await env.DB.put(PROMOS_KEY, JSON.stringify(promos));
        return new Response(JSON.stringify({ success: true, promos }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Удаление промокода
    if (path === "/admin/api/promo/delete" && method === "POST") {
      try {
        const body = await request.json();
        const code = String(body.code || "").toUpperCase();
        const promos = (await env.DB.get(PROMOS_KEY, "json").catch(() => null)) || {};
        if (promos[code]) {
          delete promos[code];
          await env.DB.put(PROMOS_KEY, JSON.stringify(promos));
        }
        return new Response(JSON.stringify({ success: true, promos }), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  return new Response(getAdminHtml(defaultSubId), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

function getAdminHtml(defaultSubId) {
  const safeDefaultSubId = JSON.stringify(String(defaultSubId || "default_sub"));
  const lines = [
    "<!DOCTYPE html>",
    "<html lang=\"ru\" class=\"dark\">",
    "<head>",
    "  <meta charset=\"UTF-8\">",
    "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">",
    "  <title>WLVPN Admin Panel</title>",
    "  <script src=\"https://cdn.tailwindcss.com\"></script>",
    "  <link rel=\"stylesheet\" href=\"https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css\">",
    "  <style>.glass{background:rgba(15,23,42,.82);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.08)}</style>",
    "</head>",
    "<body class=\"bg-slate-950 text-slate-100 font-sans min-h-screen\">",
    "  <div id=\"toast\" class=\"fixed bottom-5 right-5 z-[100] hidden px-4 py-3 rounded-xl glass border border-indigo-500/40 text-sm text-white shadow-xl\"></div>",
    "",
    "  <div id=\"dashboard\" class=\"min-h-screen flex flex-col\">",
    "    <header class=\"glass border-b border-slate-800 sticky top-0 z-30\">",
    "      <div class=\"max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3\">",
    "        <div class=\"flex items-center gap-3 min-w-0\">",
    "          <span class=\"font-bold text-lg text-white truncate\">WLVPN Control Center</span>",
    "          <a href=\"/webhook\" target=\"_blank\" class=\"px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-sky-300 text-xs hover:bg-slate-800\">Webhook Log</a>",
    "        </div>",
    "        <button type=\"button\" onclick=\"loadDashboard()\" class=\"px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs hover:bg-slate-800\">Обновить</button>",
    "      </div>",
    "    </header>",
    "",
    "    <main class=\"max-w-7xl mx-auto px-4 py-8 w-full space-y-8\">",
    "      <div class=\"grid grid-cols-2 lg:grid-cols-4 gap-4\">",
    "        <div class=\"glass p-4 rounded-2xl\"><div class=\"text-xs text-slate-400\">Всего подписок</div><div id=\"statTotalSubs\" class=\"text-2xl font-bold text-white mt-1\">0</div></div>",
    "        <div class=\"glass p-4 rounded-2xl\"><div class=\"text-xs text-slate-400\">Активных</div><div id=\"statActiveSubs\" class=\"text-2xl font-bold text-emerald-400 mt-1\">0</div></div>",
    "        <div class=\"glass p-4 rounded-2xl\"><div class=\"text-xs text-slate-400\">Устройств</div><div id=\"statDevices\" class=\"text-2xl font-bold text-indigo-300 mt-1\">0</div></div>",
    "        <div class=\"glass p-4 rounded-2xl\"><div class=\"text-xs text-slate-400\">Промокодов</div><div id=\"statPromos\" class=\"text-2xl font-bold text-amber-300 mt-1\">0</div></div>",
    "      </div>",
    "",
    "      <div class=\"grid grid-cols-1 md:grid-cols-2 gap-6\">",
    "        <div class=\"glass p-6 rounded-2xl flex items-center justify-between\">",
    "          <div>",
    "            <h3 class=\"text-white font-bold text-base\">Главный рубильник</h3>",
    "            <p class=\"text-slate-400 text-xs mt-1\">Отключает выдачу всех подписок</p>",
    "          </div>",
    "          <input type=\"checkbox\" id=\"globalToggle\" onchange=\"saveSettingsForm()\" class=\"w-6 h-6 accent-emerald-500\">",
    "        </div>",
    "",
    "        <div class=\"glass p-6 rounded-2xl\">",
    "          <h3 class=\"text-white font-bold text-base mb-2\">Источники</h3>",
    "          <textarea id=\"sourcesInput\" rows=\"2\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono\"></textarea>",
    "          <div class=\"mt-3 flex flex-wrap gap-2\">",
    "            <button type=\"button\" onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить источники</button>",
    "            <button type=\"button\" onclick=\"refreshServerSub()\" id=\"refreshSubBtn\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30 transition-all\">",
    "              <i class=\"fa-solid fa-rotate mr-1.5\"></i>Обновить подписку на сервере",
    "            </button>",
    "          </div>",
    "        </div>",
    "      </div>",
    "",
    "      <div class=\"glass p-6 rounded-2xl\">",
    "        <div class=\"flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4\">",
    "          <h3 class=\"text-white font-bold text-lg\">Подписки</h3>",
    "          <div class=\"flex flex-wrap gap-2\">",
    "            <input type=\"text\" id=\"subSearch\" oninput=\"renderSubsTable(currentSubs)\" placeholder=\"Поиск по имени / ID / @tg\" class=\"px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white w-56\">",
    "            <button type=\"button\" onclick=\"openAddModal()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">+ Создать</button>",
    "          </div>",
    "        </div>",
    "        <div class=\"overflow-x-auto\">",
    "          <table class=\"w-full text-left border-collapse\">",
    "            <thead>",
    "              <tr class=\"border-b border-slate-800 text-slate-400 text-xs\">",
    "                <th class=\"py-3 px-4\">Имя</th>",
    "                <th class=\"py-3 px-4\">Устройства</th>",
    "                <th class=\"py-3 px-4\">Статус</th>",
    "                <th class=\"py-3 px-4 text-right\">Действия</th>",
    "              </tr>",
    "            </thead>",
    "            <tbody id=\"subsTableBody\" class=\"divide-y divide-slate-800/60 text-sm\"></tbody>",
    "          </table>",
    "        </div>",
    "      </div>",
    "",
    "      <div class=\"glass p-6 rounded-2xl space-y-4\">",
    "        <div class=\"flex flex-col sm:flex-row sm:items-center justify-between gap-3\">",
    "          <h3 class=\"text-white font-bold text-lg\">Тикеты техподдержки</h3>",
    "          <div class=\"flex flex-wrap gap-2 items-center\">",
    "            <input type=\"text\" id=\"supportTokenInput\" placeholder=\"Support Bot Token\" class=\"px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono w-64\">",
    "            <button type=\"button\" onclick=\"saveSettingsForm()\" class=\"px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить токен</button>",
    "            <button type=\"button\" onclick=\"setSupportWebhook()\" class=\"px-3 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold\">Webhook поддержки</button>",
    "          </div>",
    "        </div>",
    "        <div id=\"ticketsList\" class=\"space-y-3\"></div>",
    "      </div>",
    "",
    "      <div class=\"grid grid-cols-1 lg:grid-cols-3 gap-6\">",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <h3 class=\"text-white font-bold text-base\">Telegram-бот</h3>",
    "          <input type=\"text\" id=\"tgTokenInput\" placeholder=\"Bot Token\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono\">",
    "          <div class=\"flex flex-wrap gap-2\">",
    "            <button type=\"button\" onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить</button>",
    "            <button type=\"button\" onclick=\"setTgWebhook()\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold\">Подключить Webhook</button>",
    "          </div>",
    "        </div>",
    "",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <h3 class=\"text-white font-bold text-base\">Рассылка в бота</h3>",
    "          <textarea id=\"broadcastText\" rows=\"3\" placeholder=\"Текст сообщения всем пользователям с tg_id...\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white\"></textarea>",
    "          <div class=\"flex items-center justify-between gap-2\">",
    "            <button type=\"button\" onclick=\"sendBroadcast()\" class=\"px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold\">Отправить рассылку</button>",
    "            <span id=\"broadcastResult\" class=\"text-xs text-slate-400\"></span>",
    "          </div>",
    "        </div>",
    "",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <div class=\"flex items-center justify-between\">",
    "            <h3 class=\"text-white font-bold text-base\">Сырой кэш подписки (RAW)</h3>",
    "            <button type=\"button\" onclick=\"copyRawSub()\" class=\"px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs\">Копировать</button>",
    "          </div>",
    "          <pre id=\"rawSubBox\" class=\"p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-200 max-h-56 overflow-auto whitespace-pre-wrap break-all\"></pre>",
    "        </div>",
    "      </div>",
    "    </main>",
    "  </div>",
    "",
    "  <div id=\"subModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-md space-y-4\">",
    "      <h3 class=\"text-lg font-bold text-white\">Новая подписка</h3>",
    "      <input type=\"text\" id=\"subName\" placeholder=\"Имя\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm\">",
    "      <input type=\"text\" id=\"subId\" placeholder=\"Токен (опционально)\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono\">",
    "      <input type=\"number\" id=\"subMaxDevices\" value=\"5\" min=\"1\" max=\"100\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm\">",
    "      <div class=\"flex justify-end gap-2\">",
    "        <button type=\"button\" onclick=\"closeSubModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button type=\"button\" onclick=\"saveSubscription()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Создать</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"devicesModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-2xl space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"devicesModalTitle\" class=\"text-lg font-bold text-white\">Устройства</h3>",
    "        <button type=\"button\" onclick=\"closeDevicesModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
    "      </div>",
    "      <div class=\"flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800\">",
    "        <span class=\"text-xs text-slate-300\">Лимит устройств:</span>",
    "        <input type=\"number\" id=\"modalMaxDevicesInput\" min=\"1\" max=\"100\" value=\"5\" class=\"w-20 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-mono\">",
    "        <button type=\"button\" onclick=\"saveMaxDevices()\" class=\"px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500\">Сохранить</button>",
    "        <div class=\"flex gap-1 ml-auto\">",
    "          <button type=\"button\" onclick=\"setQuickMaxDevices(1)\" class=\"px-2 py-1 rounded bg-slate-800 text-[11px]\">1</button>",
    "          <button type=\"button\" onclick=\"setQuickMaxDevices(3)\" class=\"px-2 py-1 rounded bg-slate-800 text-[11px]\">3</button>",
    "          <button type=\"button\" onclick=\"setQuickMaxDevices(5)\" class=\"px-2 py-1 rounded bg-slate-800 text-[11px]\">5</button>",
    "          <button type=\"button\" onclick=\"setQuickMaxDevices(10)\" class=\"px-2 py-1 rounded bg-slate-800 text-[11px]\">10</button>",
    "          <button type=\"button\" onclick=\"setQuickMaxDevices(20)\" class=\"px-2 py-1 rounded bg-slate-800 text-[11px]\">20</button>",
    "        </div>",
    "      </div>",
    "      <div id=\"devicesList\" class=\"space-y-2 max-h-80 overflow-y-auto\"></div>",
    "      <div class=\"flex justify-between\">",
    "        <button type=\"button\" id=\"modalResetBtn\" class=\"px-3 py-2 rounded-xl bg-rose-500/10 text-rose-400 text-xs\">Сбросить все</button>",
    "        <button type=\"button\" onclick=\"closeDevicesModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Закрыть</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"expireModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-md space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"expireModalTitle\" class=\"text-lg font-bold text-white\">Изменить срок</h3>",
    "        <button type=\"button\" onclick=\"closeExpireModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
    "      </div>",
    "      <div class=\"flex flex-wrap gap-2\">",
    "        <button type=\"button\" onclick=\"setExpirePreset(3)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+3д</button>",
    "        <button type=\"button\" onclick=\"setExpirePreset(7)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+7д</button>",
    "        <button type=\"button\" onclick=\"setExpirePreset(30)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+30д</button>",
    "        <button type=\"button\" onclick=\"setExpirePreset(90)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+90д</button>",
    "        <button type=\"button\" onclick=\"setExpirePreset(180)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+180д</button>",
    "        <button type=\"button\" onclick=\"setExpirePreset(365)\" class=\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\">+365д</button>",
    "      </div>",
    "      <input type=\"number\" id=\"expireDaysInput\" placeholder=\"Количество дней (можно отрицательное)\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono\">",
    "      <div class=\"flex justify-end gap-2\">",
    "        <button type=\"button\" onclick=\"closeExpireModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button type=\"button\" onclick=\"applyCustomExpire()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Применить</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <script>",
    "    const DEFAULT_SUB_ID = " + safeDefaultSubId + ";",
    "    let currentSubs = {};",
    "    let currentPromos = {};",
    "    let currentTickets = {};",
    "    let activeDevicesSubId = null;",
    "    let activeExpireSubId = null;",
    "",
    "    function showToast(msg, err) {",
    "      const t = document.getElementById(\"toast\");",
    "      t.textContent = msg;",
    "      t.className = \"fixed bottom-5 right-5 z-[100] px-4 py-3 rounded-xl glass text-sm shadow-xl border \" + (err ? \"border-rose-500/50 text-rose-200\" : \"border-emerald-500/50 text-emerald-200\");",
    "      t.classList.remove(\"hidden\");",
    "      setTimeout(function () { t.classList.add(\"hidden\"); }, 2800);",
    "    }",
    "",
    "    async function loadDashboard() {",
    "      try {",
    "        const res = await fetch(\"/admin/api/data\");",
    "        const data = await res.json();",
    "        if (!res.ok) throw new Error(data.error || \"Ошибка загрузки\");",
    "        document.getElementById(\"globalToggle\").checked = Boolean(data.settings && data.settings.global_enabled);",
    "        document.getElementById(\"sourcesInput\").value = ((data.settings && data.settings.sources) || []).join(\"\\n\");",
    "        document.getElementById(\"tgTokenInput\").value = (data.settings && data.settings.tg_bot_token) || \"\";",
    "        document.getElementById(\"supportTokenInput\").value = (data.settings && data.settings.support_bot_token) || \"\";",
    "        document.getElementById(\"rawSubBox\").textContent = data.rawSub || \"\";",
    "        renderPromos(data.promos || {});",
    "        renderTickets(data.tickets || {});",
    "        renderSubsTable(data.subscriptions || {});",
    "      } catch (e) {",
    "        showToast(e.message || \"Ошибка загрузки\", true);",
    "      }",
    "    }",
    "",
    "    async function saveSettingsForm() {",
    "      const sources = document.getElementById(\"sourcesInput\").value.split(/\\r?\\n/).map(function (s) { return s.trim(); }).filter(Boolean);",
    "      const res = await fetch(\"/admin/api/settings\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({",
    "          global_enabled: document.getElementById(\"globalToggle\").checked,",
    "          sources: sources,",
    "          tg_bot_token: document.getElementById(\"tgTokenInput\").value.trim(),",
    "          support_bot_token: document.getElementById(\"supportTokenInput\").value.trim()",
    "        })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) showToast(\"Сохранено\");",
    "      else showToast(data.error || \"Ошибка\", true);",
    "    }",
    "",
    "    async function setTgWebhook() {",
    "      const res = await fetch(\"/admin/api/tg/set-webhook\", { method: \"POST\" });",
    "      const data = await res.json();",
    "      showToast(data.success ? \"Webhook подключён\" : (data.error || \"Ошибка\"), !data.success);",
    "    }",
    "",
    "    async function setSupportWebhook() {",
    "      const res = await fetch(\"/admin/api/support/set-webhook\", { method: \"POST\" });",
    "      const data = await res.json();",
    "      showToast(data.success ? \"Webhook поддержки подключён\" : (data.error || \"Ошибка\"), !data.success);",
    "    }",
    "",
    "    function renderTickets(tickets) {",
    "      currentTickets = tickets || {};",
    "      const box = document.getElementById(\"ticketsList\");",
    "      const list = Object.values(currentTickets).sort(function (a, b) { return Number(b.updated_at || 0) - Number(a.updated_at || 0); });",
    "      if (!list.length) {",
    "        box.innerHTML = \"<div class=\\\"text-xs text-slate-500\\\">Тикетов пока нет</div>\";",
    "        return;",
    "      }",
    "      box.innerHTML = list.map(function (t) {",
    "        const isClosed = t.status === \"closed\";",
    "        const msgs = Array.isArray(t.messages) ? t.messages : [];",
    "        const history = msgs.slice(-4).map(function (m) {",
    "          return \"<div class=\\\"text-xs \\\" + (m.from === \"admin\" ? \"text-emerald-300\" : \"text-slate-200\") + \"\\\"><b>\" + (m.from === \"admin\" ? \"Админ\" : \"Клиент\") + \":</b> \" + esc(m.text) + \"</div>\";",
    "        }).join(\"\");",
    "        return \"<div class=\\\"p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2\\\">\" +",
    "          \"<div class=\\\"flex items-center justify-between gap-2\\\">\" +",
    "            \"<div class=\\\"text-sm font-bold text-white\\\">#\" + esc(t.id) + \" • \" + esc(t.username ? \"@\" + t.username : (t.name || t.user_id)) + \" <span class=\\\"text-xs \" + (isClosed ? \"text-slate-400\" : \"text-emerald-400\") + \"\\\">(\" + (isClosed ? \"Закрыт\" : \"Открыт\") + \")</span></div>\" +",
    "            \"<button type=\\\"button\\\" onclick=\\\"toggleTicketStatus(\" + JSON.stringify(t.id) + \", \" + JSON.stringify(isClosed ? \"open\" : \"closed\") + \")\\\" class=\\\"px-2.5 py-1 rounded-lg bg-slate-800 text-xs\\\">\" + (isClosed ? \"Открыть\" : \"Закрыть\") + \"</button>\" +",
    "          \"</div>\" +",
    "          \"<div class=\\\"space-y-1 bg-slate-950/60 p-2.5 rounded-lg\\\">\" + history + \"</div>\" +",
    "          \"<div class=\\\"flex gap-2\\\">\" +",
    "            \"<input id=\\\"replyInput_\" + esc(t.id) + \"\\\" type=\\\"text\\\" placeholder=\\\"Ответ пользователю...\\\" class=\\\"flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white\\\">\" +",
    "            \"<button type=\\\"button\\\" onclick=\\\"replyTicket(\" + JSON.stringify(t.id) + \")\\\" class=\\\"px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold\\\">Ответить</button>\" +",
    "          \"</div>\" +",
    "        \"</div>\";",
    "      }).join(\"\");",
    "    }",
    "",
    "    async function replyTicket(ticketId) {",
    "      const input = document.getElementById(\"replyInput_\" + ticketId);",
    "      const text = input ? input.value.trim() : \"\";",
    "      if (!text) return showToast(\"Введите текст ответа\", true);",
    "      const res = await fetch(\"/admin/api/support/reply\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ ticketId: ticketId, text: text })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) {",
    "        if (input) input.value = \"\";",
    "        renderTickets(data.tickets || {});",
    "        showToast(data.delivered ? \"Ответ отправлен\" : \"Сохранено (доставка в TG не подтверждена)\");",
    "      } else {",
    "        showToast(data.error || \"Ошибка\", true);",
    "      }",
    "    }",
    "",
    "    async function toggleTicketStatus(ticketId, status) {",
    "      const res = await fetch(\"/admin/api/support/status\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ ticketId: ticketId, status: status })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) { renderTickets(data.tickets || {}); showToast(\"Статус обновлён\"); }",
    "    }",
    "",
    "    async function refreshServerSub() {",
    "      const btn = document.getElementById(\"refreshSubBtn\");",
    "      const prev = btn.innerHTML;",
    "      btn.disabled = true;",
    "      btn.innerHTML = \"<i class=\\\"fa-solid fa-spinner fa-spin mr-1.5\\\"></i>Обновление...\";",
    "      try {",
    "        const res = await fetch(\"/admin/api/refresh-cache\", { method: \"POST\" });",
    "        const data = await res.json();",
    "        if (typeof data.rawSub === \"string\") document.getElementById(\"rawSubBox\").textContent = data.rawSub;",
    "        showToast(data.success ? \"Подписка на сервере обновлена!\" : (data.error || \"Ошибка обновления\"), !data.success);",
    "      } catch {",
    "        showToast(\"Ошибка сети при обновлении\", true);",
    "      } finally {",
    "        btn.disabled = false;",
    "        btn.innerHTML = prev;",
    "      }",
    "    }",
    "",
    "    async function copyRawSub() {",
    "      const text = document.getElementById(\"rawSubBox\").textContent || \"\";",
    "      if (!text) return;",
    "      await navigator.clipboard?.writeText(text);",
    "      showToast(\"RAW скопирован\");",
    "    }",
    "",
    "    function copySubLink(subId) {",
    "      const link = location.origin + \"/\" + encodeURIComponent(subId);",
    "      navigator.clipboard?.writeText(link);",
    "      showToast(\"Ссылка скопирована\");",
    "    }",
    "",
    "    function updateStats() {",
    "      const list = Object.values(currentSubs || {});",
    "      const now = Date.now();",
    "      const active = list.filter(function (s) { return s.enabled !== false && (!s.expire_at || Number(s.expire_at) > now); }).length;",
    "      const devs = list.reduce(function (acc, s) { return acc + (Array.isArray(s.devices) ? s.devices.length : 0); }, 0);",
    "      document.getElementById(\"statTotalSubs\").textContent = String(list.length);",
    "      document.getElementById(\"statActiveSubs\").textContent = String(active);",
    "      document.getElementById(\"statDevices\").textContent = String(devs);",
    "      document.getElementById(\"statPromos\").textContent = String(Object.keys(currentPromos || {}).length);",
    "    }",
    "",
    "    function renderSubsTable(subs) {",
    "      currentSubs = subs || {};",
    "      updateStats();",
    "      const q = (document.getElementById(\"subSearch\")?.value || \"\").trim().toLowerCase();",
    "      const tbody = document.getElementById(\"subsTableBody\");",
    "      tbody.innerHTML = \"\";",
    "      Object.values(currentSubs).filter(function (sub) {",
    "        if (!q) return true;",
    "        return String(sub.name || \"\").toLowerCase().includes(q) || String(sub.id || \"\").toLowerCase().includes(q) || String(sub.tg_username || \"\").toLowerCase().includes(q);",
    "      }).forEach(function (sub) {",
    "        const devices = Array.isArray(sub.devices) ? sub.devices : [];",
    "        const active = devices.filter(function (d) { return typeof d === \"string\" || d.enabled !== false; }).length;",
    "        const expireText = sub.expire_at ? (\"до \" + new Date(sub.expire_at).toLocaleDateString(\"ru-RU\")) : \"безлимит\";",
    "        const tr = document.createElement(\"tr\");",
    "        tr.innerHTML =",
    "          \"<td class=\\\"py-3 px-4 font-medium text-white\\\">\" + esc(sub.name) + \" <span class=\\\"text-xs text-indigo-300\\\">\" + esc(sub.tg_username || \"\") + \"</span><div class=\\\"text-[11px] font-mono text-slate-400\\\">\" + esc(sub.id) + \" • \" + esc(expireText) + \"</div></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs font-mono relative z-10\\\">\" + active + \"/\" + (sub.max_devices || 5) + \" <button type=\\\"button\\\" data-action=\\\"devices\\\" class=\\\"ml-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 cursor-pointer\\\">список</button></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs \" + (sub.enabled ? \"text-emerald-400\" : \"text-rose-400\") + \"\\\">\" + (sub.enabled ? \"Активна\" : \"Отключена\") + \"</td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-right space-x-1 relative z-10\\\">\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"link\\\" class=\\\"px-2 py-1 rounded bg-sky-500/15 text-sky-300 text-xs cursor-pointer\\\">link</button>\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"expire\\\" class=\\\"px-2 py-1 rounded bg-indigo-500/15 text-indigo-300 text-xs cursor-pointer\\\">срок</button>\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"minus7\\\" class=\\\"px-2 py-1 rounded bg-amber-500/15 text-amber-300 text-xs cursor-pointer\\\">-7д</button>\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"plus30\\\" class=\\\"px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 text-xs cursor-pointer\\\">+30д</button>\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"toggle\\\" class=\\\"px-2 py-1 rounded bg-slate-800 text-xs cursor-pointer\\\">toggle</button>\" +",
    "            \"<button type=\\\"button\\\" data-action=\\\"delete\\\" class=\\\"px-2 py-1 rounded bg-rose-500/15 text-rose-400 text-xs cursor-pointer\\\">del</button>\" +",
    "          \"</td>\";",
    "        tr.querySelector(\"[data-action='devices']\").addEventListener(\"click\", function (e) { e.stopPropagation(); openDevicesModal(sub.id); });",
    "        tr.querySelector(\"[data-action='link']\").addEventListener(\"click\", function (e) { e.stopPropagation(); copySubLink(sub.id); });",
    "        tr.querySelector(\"[data-action='expire']\").addEventListener(\"click\", function (e) { e.stopPropagation(); openExpireModal(sub.id); });",
    "        tr.querySelector(\"[data-action='minus7']\").addEventListener(\"click\", function (e) { e.stopPropagation(); adjustExpire(sub.id, -7); });",
    "        tr.querySelector(\"[data-action='plus30']\").addEventListener(\"click\", function (e) { e.stopPropagation(); adjustExpire(sub.id, 30); });",
    "        tr.querySelector(\"[data-action='toggle']\").addEventListener(\"click\", function (e) { e.stopPropagation(); toggleSub(sub.id); });",
    "        tr.querySelector(\"[data-action='delete']\").addEventListener(\"click\", function (e) { e.stopPropagation(); deleteSub(sub.id); });",
    "        tbody.appendChild(tr);",
    "      });",
    "      if (activeDevicesSubId && currentSubs[activeDevicesSubId]) renderDevicesList(activeDevicesSubId);",
    "    }",
    "",
    "    function renderPromos(promos) {",
    "      currentPromos = promos || {};",
    "      updateStats();",
    "      const box = document.getElementById(\"promosList\");",
    "      const list = Object.values(currentPromos);",
    "      if (!list.length) {",
    "        box.innerHTML = \"<div class=\\\"text-xs text-slate-500\\\">Промокодов пока нет</div>\";",
    "        return;",
    "      }",
    "      box.innerHTML = list.map(function (p) {",
    "        const used = Array.isArray(p.used_by) ? p.used_by.length : 0;",
    "        return \"<div class=\\\"p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2\\\">\" +",
    "          \"<div><div class=\\\"font-mono text-sm font-bold text-white\\\">\" + esc(p.code) + \"</div><div class=\\\"text-xs text-slate-400\\\">+\" + esc(p.days) + \" дн. • активаций: \" + used + \"</div></div>\" +",
    "          \"<button type=\\\"button\\\" onclick=\\\"deletePromo(\" + JSON.stringify(p.code) + \")\\\" class=\\\"px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs\\\">del</button>\" +",
    "        \"</div>\";",
    "      }).join(\"\");",
    "    }",
    "",
    "    async function savePromo() {",
    "      const code = document.getElementById(\"promoCodeInput\").value.trim();",
    "      const days = document.getElementById(\"promoDaysInput\").value;",
    "      const res = await fetch(\"/admin/api/promo/save\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ code: code, days: days })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) {",
    "        document.getElementById(\"promoCodeInput\").value = \"\";",
    "        renderPromos(data.promos);",
    "        showToast(\"Промокод сохранён\");",
    "      } else {",
    "        showToast(data.error || \"Ошибка\", true);",
    "      }",
    "    }",
    "",
    "    async function deletePromo(code) {",
    "      const res = await fetch(\"/admin/api/promo/delete\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ code: code })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) { renderPromos(data.promos); showToast(\"Удалено\"); }",
    "    }",
    "",
    "    function openAddModal() { document.getElementById(\"subModal\").classList.remove(\"hidden\"); }",
    "    function closeSubModal() { document.getElementById(\"subModal\").classList.add(\"hidden\"); }",
    "",
    "    function openExpireModal(subId) {",
    "      activeExpireSubId = subId;",
    "      const sub = currentSubs[subId];",
    "      document.getElementById(\"expireModalTitle\").textContent = \"Срок подписки: \" + ((sub && sub.name) || subId);",
    "      document.getElementById(\"expireDaysInput\").value = \"30\";",
    "      document.getElementById(\"expireModal\").classList.remove(\"hidden\");",
    "    }",
    "    function closeExpireModal() { activeExpireSubId = null; document.getElementById(\"expireModal\").classList.add(\"hidden\"); }",
    "    function setExpirePreset(days) { document.getElementById(\"expireDaysInput\").value = String(days); }",
    "    async function applyCustomExpire() {",
    "      if (!activeExpireSubId) return;",
    "      const days = Number(document.getElementById(\"expireDaysInput\").value);",
    "      if (!Number.isFinite(days) || days === 0) return showToast(\"Введите число дней\", true);",
    "      await adjustExpire(activeExpireSubId, days);",
    "      closeExpireModal();",
    "    }",
    "",
    "    async function saveSubscription() {",
    "      const res = await fetch(\"/admin/api/subscription\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({",
    "          name: document.getElementById(\"subName\").value,",
    "          id: document.getElementById(\"subId\").value,",
    "          max_devices: document.getElementById(\"subMaxDevices\").value,",
    "          enabled: true",
    "        })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) { closeSubModal(); renderSubsTable(data.subscriptions); showToast(\"Создано\"); }",
    "    }",
    "",
    "    async function toggleSub(id) {",
    "      const res = await fetch(\"/admin/api/subscription/toggle\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id }) });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function adjustExpire(id, days) {",
    "      const res = await fetch(\"/admin/api/subscription/expire\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id, days: days }) });",
    "      const data = await res.json();",
    "      if (data.success) { renderSubsTable(data.subscriptions); showToast((days >= 0 ? \"+\" : \"\") + days + \" дн.\"); }",
    "    }",
    "",
    "    async function deleteSub(id) {",
    "      const res = await fetch(\"/admin/api/subscription/delete\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id }) });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions); else showToast(data.error || \"Ошибка\", true);",
    "    }",
    "",
    "    function openDevicesModal(subId) {",
    "      activeDevicesSubId = subId;",
    "      const sub = currentSubs[subId];",
    "      const input = document.getElementById(\"modalMaxDevicesInput\");",
    "      if (input) input.value = String((sub && sub.max_devices) || 5);",
    "      document.getElementById(\"modalResetBtn\").onclick = function () { resetDevices(subId); };",
    "      renderDevicesList(subId);",
    "      document.getElementById(\"devicesModal\").classList.remove(\"hidden\");",
    "    }",
    "    function closeDevicesModal() { activeDevicesSubId = null; document.getElementById(\"devicesModal\").classList.add(\"hidden\"); }",
    "",
    "    function setQuickMaxDevices(n) {",
    "      const input = document.getElementById(\"modalMaxDevicesInput\");",
    "      if (input) input.value = String(n);",
    "    }",
    "",
    "    async function saveMaxDevices() {",
    "      if (!activeDevicesSubId) return;",
    "      const input = document.getElementById(\"modalMaxDevicesInput\");",
    "      const val = parseInt(input ? input.value : \"5\", 10);",
    "      if (!Number.isFinite(val) || val < 1 || val > 100) return showToast(\"Введите число от 1 до 100\", true);",
    "      const res = await fetch(\"/admin/api/subscription/max-devices\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ id: activeDevicesSubId, max_devices: val })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) {",
    "        renderSubsTable(data.subscriptions);",
    "        showToast(\"Лимит устройств обновлён: \" + val);",
    "      } else {",
    "        showToast(data.error || \"Ошибка\", true);",
    "      }",
    "    }",
    "",
    "    function renderDevicesList(subId) {",
    "      const sub = currentSubs[subId];",
    "      if (!sub) return;",
    "      document.getElementById(\"devicesModalTitle\").textContent = \"Устройства: \" + sub.name;",
    "      const devices = Array.isArray(sub.devices) ? sub.devices : [];",
    "      document.getElementById(\"devicesList\").innerHTML = devices.length ? devices.map(function (raw) {",
    "        const d = typeof raw === \"string\" ? { hwid: raw, label: \"Устройство\", ua: \"\", last_seen: null, enabled: true } : raw;",
    "        const en = d.enabled !== false;",
    "        const lastSeen = d.last_seen ? new Date(Number(d.last_seen)).toLocaleString(\"ru-RU\") : \"—\";",
    "        const rawUa = d.ua != null ? String(d.ua) : \"\";",
    "        return \"<div class=\\\"flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800\\\">\" +",
    "          \"<div class=\\\"min-w-0\\\">\" +",
    "            \"<div class=\\\"flex items-center gap-2\\\"><span class=\\\"w-2 h-2 rounded-full \" + (en ? \"bg-emerald-400\" : \"bg-rose-400\") + \"\\\"></span><span class=\\\"text-xs font-bold text-white truncate\\\">\" + esc(d.label || \"Устройство\") + \"</span></div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-indigo-300 break-all mt-1\\\">HWID: \" + esc(d.hwid || \"—\") + \"</div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-slate-300 break-all mt-0.5 select-all\\\">UA: \" + esc(rawUa) + \"</div>\" +",
    "            \"<div class=\\\"text-[10px] text-slate-500 mt-0.5\\\">Последняя активность: \" + esc(lastSeen) + \"</div>\" +",
    "          \"</div>\" +",
    "          \"<div class=\\\"space-x-2 shrink-0\\\">\" +",
    "            \"<button type=\\\"button\\\" onclick=\\\"toggleDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded text-xs \" + (en ? \"bg-amber-500/20 text-amber-300\" : \"bg-emerald-500/20 text-emerald-300\") + \"\\\">\" + (en ? \"Блок\" : \"Разблок\") + \"</button>\" +",
    "            \"<button type=\\\"button\\\" onclick=\\\"delDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-xs\\\">Удалить</button>\" +",
    "          \"</div>\" +",
    "        \"</div>\";",
    "      }).join(\"\") : \"<div class=\\\"text-xs text-slate-500 py-4 text-center\\\">Пусто</div>\";",
    "    }",
    "",
    "    async function toggleDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/toggle\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id, hwid: hwid }) });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "    async function delDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/delete\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id, hwid: hwid }) });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "    async function resetDevices(id) {",
    "      const res = await fetch(\"/admin/api/subscription/reset-devices\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ id: id }) });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    function esc(s) { return String(s || \"\").replace(/&/g, \"&amp;\").replace(/</g, \"&lt;\").replace(/>/g, \"&gt;\").replace(/\"/g, \"&quot;\"); }",
    "    loadDashboard();",
    "  </script>",
    "</body>",
    "</html>"
  ];
  return lines.join("\n");
}
```