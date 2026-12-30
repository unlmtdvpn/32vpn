// ====== Админ-панель и API (WLVPN) ======
export async function handleAdmin(request, env, deps) {
  const {
    getSettings,
    saveSettings,
    getSubscriptions,
    saveSubscriptions,
    tgApi,
    refreshCache,
    cacheKey,
    defaultSubId
  } = deps;

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path.startsWith("/admin/api/")) {
    const authHeader = request.headers.get("Authorization") || "";
    const settings = await getSettings(env);

    // Авторизация по паролю администратора
    if (path === "/admin/api/login" && method === "POST") {
      try {
        const body = await request.json();
        if (body.password === settings.admin_password) {
          return new Response(JSON.stringify({ success: true, token: settings.admin_password }), {
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        return new Response(JSON.stringify({ success: false, error: "Неверный пароль" }), {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch {
        return new Response(JSON.stringify({ success: false, error: "Bad request" }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Проверка Bearer-токена для всех остальных API-эндпоинтов
    if (authHeader !== "Bearer " + settings.admin_password) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    // Получение настроек, всех подписок и сырого кэша подписки
    if (path === "/admin/api/data" && method === "GET") {
      const subs = await getSubscriptions(env);
      const cached = await env.DB.get(cacheKey, "json").catch(() => null);
      const rawSub = cached && cached.main && typeof cached.main.text === "string"
        ? cached.main.text
        : "";
      return new Response(JSON.stringify({ settings, subscriptions: subs, host: url.host, rawSub }), {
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
        if (body.new_password && body.new_password.trim().length > 0) {
          settings.admin_password = body.new_password.trim();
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
        const max_devices = parseInt(body.max_devices, 10) || 5;
        const id = (body.id || "").trim() || "sub_" + Math.random().toString(36).substring(2, 9);

        const subs = await getSubscriptions(env);
        const existing = subs[id] || {};
        subs[id] = {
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
    "  <style>.glass{background:rgba(15,23,42,.8);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.08)}</style>",
    "</head>",
    "<body class=\"bg-slate-950 text-slate-100 font-sans min-h-screen\">",
    "  <div id=\"toast\" class=\"fixed bottom-5 right-5 z-[100] hidden px-4 py-3 rounded-xl glass border border-indigo-500/40 text-sm text-white shadow-xl\"></div>",
    "",
    "  <div id=\"loginScreen\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md\">",
    "    <div class=\"glass p-8 rounded-2xl w-full max-w-md shadow-2xl border border-slate-800\">",
    "      <h1 class=\"text-2xl font-bold text-white text-center mb-4\">Админ-панель WLVPN</h1>",
    "      <form onsubmit=\"handleLogin(event)\" class=\"space-y-4\">",
    "        <input type=\"password\" id=\"adminPass\" required class=\"w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white\" placeholder=\"Пароль\">",
    "        <div id=\"loginError\" class=\"text-rose-400 text-xs hidden\"></div>",
    "        <button type=\"submit\" class=\"w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500\">Войти</button>",
    "      </form>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"dashboard\" class=\"hidden min-h-screen flex flex-col\">",
    "    <header class=\"glass border-b border-slate-800 sticky top-0 z-30\">",
    "      <div class=\"max-w-7xl mx-auto px-4 h-16 flex items-center justify-between\">",
    "        <span class=\"font-bold text-lg text-white\">WLVPN Control Center</span>",
    "        <button onclick=\"logout()\" class=\"px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs\">Выйти</button>",
    "      </div>",
    "    </header>",
    "",
    "    <main class=\"max-w-7xl mx-auto px-4 py-8 w-full space-y-8\">",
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
    "            <button onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить источники</button>",
    "            <button onclick=\"refreshServerSub()\" id=\"refreshSubBtn\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30 transition-all\">",
    "              <i class=\"fa-solid fa-rotate mr-1.5\"></i>Обновить подписку на сервере",
    "            </button>",
    "          </div>",
    "        </div>",
    "      </div>",
    "",
    "      <div class=\"glass p-6 rounded-2xl\">",
    "        <div class=\"flex items-center justify-between mb-4\">",
    "          <h3 class=\"text-white font-bold text-lg\">Подписки</h3>",
    "          <button onclick=\"openAddModal()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">+ Создать</button>",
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
    "      <div class=\"grid grid-cols-1 lg:grid-cols-2 gap-6\">",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <h3 class=\"text-white font-bold text-base\">Telegram-бот</h3>",
    "          <input type=\"text\" id=\"tgTokenInput\" placeholder=\"Bot Token\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono\">",
    "          <div class=\"flex gap-2\">",
    "            <button onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить токен</button>",
    "            <button onclick=\"setTgWebhook()\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold\">Подключить Webhook</button>",
    "          </div>",
    "        </div>",
    "",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <div class=\"flex items-center justify-between\">",
    "            <h3 class=\"text-white font-bold text-base\">Сырой кэш подписки (RAW)</h3>",
    "            <button onclick=\"copyRawSub()\" class=\"px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs\">Копировать</button>",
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
    "        <button onclick=\"closeSubModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button onclick=\"saveSubscription()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Создать</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"devicesModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-2xl space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"devicesModalTitle\" class=\"text-lg font-bold text-white\">Устройства</h3>",
    "        <button onclick=\"closeDevicesModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
    "      </div>",
    "      <div id=\"devicesList\" class=\"space-y-2 max-h-80 overflow-y-auto\"></div>",
    "      <div class=\"flex justify-between\">",
    "        <button id=\"modalResetBtn\" class=\"px-3 py-2 rounded-xl bg-rose-500/10 text-rose-400 text-xs\">Сбросить все</button>",
    "        <button onclick=\"closeDevicesModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Закрыть</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"expireModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-md space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"expireModalTitle\" class=\"text-lg font-bold text-white\">Изменить срок</h3>",
    "        <button onclick=\"closeExpireModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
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
    "        <button onclick=\"closeExpireModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button onclick=\"applyCustomExpire()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Применить</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <script>",
    "    const DEFAULT_SUB_ID = " + safeDefaultSubId + ";",
    "    let authToken = localStorage.getItem(\"vpn_admin_token\") || \"\";",
    "    let currentSubs = {};",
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
    "    if (authToken) loadDashboard();",
    "",
    "    async function handleLogin(e) {",
    "      e.preventDefault();",
    "      const res = await fetch(\"/admin/api/login\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ password: document.getElementById(\"adminPass\").value })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) {",
    "        authToken = data.token;",
    "        localStorage.setItem(\"vpn_admin_token\", authToken);",
    "        loadDashboard();",
    "      } else {",
    "        const el = document.getElementById(\"loginError\");",
    "        el.textContent = data.error || \"Ошибка\";",
    "        el.classList.remove(\"hidden\");",
    "      }",
    "    }",
    "",
    "    function logout() {",
    "      localStorage.removeItem(\"vpn_admin_token\");",
    "      location.reload();",
    "    }",
    "",
    "    async function loadDashboard() {",
    "      const res = await fetch(\"/admin/api/data\", { headers: { Authorization: \"Bearer \" + authToken } });",
    "      if (!res.ok) return logout();",
    "      const data = await res.json();",
    "      document.getElementById(\"loginScreen\").classList.add(\"hidden\");",
    "      document.getElementById(\"dashboard\").classList.remove(\"hidden\");",
    "      document.getElementById(\"globalToggle\").checked = Boolean(data.settings && data.settings.global_enabled);",
    "      document.getElementById(\"sourcesInput\").value = ((data.settings && data.settings.sources) || []).join(\"\\n\");",
    "      document.getElementById(\"tgTokenInput\").value = (data.settings && data.settings.tg_bot_token) || \"\";",
    "      document.getElementById(\"rawSubBox\").textContent = data.rawSub || \"\";",
    "      renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function saveSettingsForm() {",
    "      const sources = document.getElementById(\"sourcesInput\").value.split(/\\r?\\n/).map(function (s) { return s.trim(); }).filter(Boolean);",
    "      const res = await fetch(\"/admin/api/settings\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({",
    "          global_enabled: document.getElementById(\"globalToggle\").checked,",
    "          sources: sources,",
    "          tg_bot_token: document.getElementById(\"tgTokenInput\").value.trim()",
    "        })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) showToast(\"Сохранено\");",
    "    }",
    "",
    "    async function setTgWebhook() {",
    "      const res = await fetch(\"/admin/api/tg/set-webhook\", {",
    "        method: \"POST\",",
    "        headers: { Authorization: \"Bearer \" + authToken }",
    "      });",
    "      const data = await res.json();",
    "      showToast(data.success ? \"Webhook подключён\" : (data.error || \"Ошибка\"), !data.success);",
    "    }",
    "",
    "    async function refreshServerSub() {",
    "      const btn = document.getElementById(\"refreshSubBtn\");",
    "      const prev = btn.innerHTML;",
    "      btn.disabled = true;",
    "      btn.innerHTML = \"<i class=\\\"fa-solid fa-spinner fa-spin mr-1.5\\\"></i>Обновление...\";",
    "      try {",
    "        const res = await fetch(\"/admin/api/refresh-cache\", {",
    "          method: \"POST\",",
    "          headers: { Authorization: \"Bearer \" + authToken }",
    "        });",
    "        const data = await res.json();",
    "        if (typeof data.rawSub === \"string\") {",
    "          document.getElementById(\"rawSubBox\").textContent = data.rawSub;",
    "        }",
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
    "      if (navigator.clipboard && navigator.clipboard.writeText) {",
    "        await navigator.clipboard.writeText(text);",
    "      }",
    "      showToast(\"RAW скопирован\");",
    "    }",
    "",
    "    function renderSubsTable(subs) {",
    "      currentSubs = subs || {};",
    "      const tbody = document.getElementById(\"subsTableBody\");",
    "      tbody.innerHTML = \"\";",
    "      Object.values(currentSubs).forEach(function (sub) {",
    "        const devices = Array.isArray(sub.devices) ? sub.devices : [];",
    "        const active = devices.filter(function (d) { return typeof d === \"string\" || d.enabled !== false; }).length;",
    "        const expireText = sub.expire_at ? (\"до \" + new Date(sub.expire_at).toLocaleDateString(\"ru-RU\")) : \"безлимит\";",
    "        const tr = document.createElement(\"tr\");",
    "        tr.innerHTML =",
    "          \"<td class=\\\"py-3 px-4 font-medium text-white\\\">\" + esc(sub.name) + \" <span class=\\\"text-xs text-indigo-300\\\">\" + esc(sub.tg_username || \"\") + \"</span><div class=\\\"text-xs text-slate-400\\\">\" + esc(expireText) + \"</div></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs font-mono\\\">\" + active + \"/\" + (sub.max_devices || 5) + \" <button onclick=\\\"openDevicesModal(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"ml-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300\\\">список</button></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs \" + (sub.enabled ? \"text-emerald-400\" : \"text-rose-400\") + \"\\\">\" + (sub.enabled ? \"Активна\" : \"Отключена\") + \"</td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-right space-x-1\\\">\" +",
    "            \"<button onclick=\\\"openExpireModal(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-indigo-500/15 text-indigo-300 text-xs\\\">срок</button>\" +",
    "            \"<button onclick=\\\"adjustExpire(\" + JSON.stringify(sub.id) + \", -7)\\\" class=\\\"px-2 py-1 rounded bg-amber-500/15 text-amber-300 text-xs\\\">-7д</button>\" +",
    "            \"<button onclick=\\\"adjustExpire(\" + JSON.stringify(sub.id) + \", 30)\\\" class=\\\"px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 text-xs\\\">+30д</button>\" +",
    "            \"<button onclick=\\\"toggleSub(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-slate-800 text-xs\\\">toggle</button>\" +",
    "            \"<button onclick=\\\"deleteSub(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-rose-500/15 text-rose-400 text-xs\\\">del</button>\" +",
    "          \"</td>\";",
    "        tbody.appendChild(tr);",
    "      });",
    "      if (activeDevicesSubId && currentSubs[activeDevicesSubId]) renderDevicesList(activeDevicesSubId);",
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
    "    function closeExpireModal() {",
    "      activeExpireSubId = null;",
    "      document.getElementById(\"expireModal\").classList.add(\"hidden\");",
    "    }",
    "    function setExpirePreset(days) {",
    "      document.getElementById(\"expireDaysInput\").value = String(days);",
    "    }",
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
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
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
    "      const res = await fetch(\"/admin/api/subscription/toggle\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function adjustExpire(id, days) {",
    "      const res = await fetch(\"/admin/api/subscription/expire\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, days: days })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) { renderSubsTable(data.subscriptions); showToast((days >= 0 ? \"+\" : \"\") + days + \" дн.\"); }",
    "    }",
    "",
    "    async function deleteSub(id) {",
    "      const res = await fetch(\"/admin/api/subscription/delete\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    function openDevicesModal(subId) {",
    "      activeDevicesSubId = subId;",
    "      document.getElementById(\"modalResetBtn\").onclick = function () { resetDevices(subId); };",
    "      renderDevicesList(subId);",
    "      document.getElementById(\"devicesModal\").classList.remove(\"hidden\");",
    "    }",
    "",
    "    function closeDevicesModal() {",
    "      activeDevicesSubId = null;",
    "      document.getElementById(\"devicesModal\").classList.add(\"hidden\");",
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
    "            \"<div class=\\\"flex items-center gap-2\\\">\" +",
    "              \"<span class=\\\"w-2 h-2 rounded-full \" + (en ? \"bg-emerald-400\" : \"bg-rose-400\") + \"\\\"></span>\" +",
    "              \"<span class=\\\"text-xs font-bold text-white truncate\\\">\" + esc(d.label || \"Устройство\") + \"</span>\" +",
    "            \"</div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-indigo-300 break-all mt-1\\\">HWID: \" + esc(d.hwid || \"—\") + \"</div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-slate-300 break-all mt-0.5 select-all\\\">UA: \" + esc(rawUa) + \"</div>\" +",
    "            \"<div class=\\\"text-[10px] text-slate-500 mt-0.5\\\">Последняя активность: \" + esc(lastSeen) + \"</div>\" +",
    "          \"</div>\" +",
    "          \"<div class=\\\"space-x-2 shrink-0\\\">\" +",
    "            \"<button onclick=\\\"toggleDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded text-xs \" + (en ? \"bg-amber-500/20 text-amber-300\" : \"bg-emerald-500/20 text-emerald-300\") + \"\\\">\" + (en ? \"Блок\" : \"Разблок\") + \"</button>\" +",
    "            \"<button onclick=\\\"delDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-xs\\\">Удалить</button>\" +",
    "          \"</div>\" +",
    "        \"</div>\";",
    "      }).join(\"\") : \"<div class=\\\"text-xs text-slate-500 py-4 text-center\\\">Пусто</div>\";",
    "    }",
    "",
    "    async function toggleDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/toggle\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, hwid: hwid })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function delDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/delete\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, hwid: hwid })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function resetDevices(id) {",
    "      const res = await fetch(\"/admin/api/subscription/reset-devices\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    function esc(s) {",
    "      return String(s || \"\").replace(/&/g, \"&amp;\").replace(/</g, \"&lt;\").replace(/>/g, \"&gt;\").replace(/\"/g, \"&quot;\");",
    "    }",
    "  </script>",
    "</body>",
    "</html>"
  ];
  return lines.join("\n");
}// ====== Админ-панель и API (WLVPN) ======
export async function handleAdmin(request, env, deps) {
  const {
    getSettings,
    saveSettings,
    getSubscriptions,
    saveSubscriptions,
    tgApi,
    refreshCache,
    cacheKey,
    defaultSubId
  } = deps;

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path.startsWith("/admin/api/")) {
    const authHeader = request.headers.get("Authorization") || "";
    const settings = await getSettings(env);

    // Авторизация по паролю администратора
    if (path === "/admin/api/login" && method === "POST") {
      try {
        const body = await request.json();
        if (body.password === settings.admin_password) {
          return new Response(JSON.stringify({ success: true, token: settings.admin_password }), {
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
        return new Response(JSON.stringify({ success: false, error: "Неверный пароль" }), {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      } catch {
        return new Response(JSON.stringify({ success: false, error: "Bad request" }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }
    }

    // Проверка Bearer-токена для всех остальных API-эндпоинтов
    if (authHeader !== "Bearer " + settings.admin_password) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    // Получение настроек, всех подписок и сырого кэша подписки
    if (path === "/admin/api/data" && method === "GET") {
      const subs = await getSubscriptions(env);
      const cached = await env.DB.get(cacheKey, "json").catch(() => null);
      const rawSub = cached && cached.main && typeof cached.main.text === "string"
        ? cached.main.text
        : "";
      return new Response(JSON.stringify({ settings, subscriptions: subs, host: url.host, rawSub }), {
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
        if (body.new_password && body.new_password.trim().length > 0) {
          settings.admin_password = body.new_password.trim();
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
        const max_devices = parseInt(body.max_devices, 10) || 5;
        const id = (body.id || "").trim() || "sub_" + Math.random().toString(36).substring(2, 9);

        const subs = await getSubscriptions(env);
        const existing = subs[id] || {};
        subs[id] = {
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
    "  <style>.glass{background:rgba(15,23,42,.8);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.08)}</style>",
    "</head>",
    "<body class=\"bg-slate-950 text-slate-100 font-sans min-h-screen\">",
    "  <div id=\"toast\" class=\"fixed bottom-5 right-5 z-[100] hidden px-4 py-3 rounded-xl glass border border-indigo-500/40 text-sm text-white shadow-xl\"></div>",
    "",
    "  <div id=\"loginScreen\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md\">",
    "    <div class=\"glass p-8 rounded-2xl w-full max-w-md shadow-2xl border border-slate-800\">",
    "      <h1 class=\"text-2xl font-bold text-white text-center mb-4\">Админ-панель WLVPN</h1>",
    "      <form onsubmit=\"handleLogin(event)\" class=\"space-y-4\">",
    "        <input type=\"password\" id=\"adminPass\" required class=\"w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white\" placeholder=\"Пароль\">",
    "        <div id=\"loginError\" class=\"text-rose-400 text-xs hidden\"></div>",
    "        <button type=\"submit\" class=\"w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500\">Войти</button>",
    "      </form>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"dashboard\" class=\"hidden min-h-screen flex flex-col\">",
    "    <header class=\"glass border-b border-slate-800 sticky top-0 z-30\">",
    "      <div class=\"max-w-7xl mx-auto px-4 h-16 flex items-center justify-between\">",
    "        <span class=\"font-bold text-lg text-white\">WLVPN Control Center</span>",
    "        <button onclick=\"logout()\" class=\"px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs\">Выйти</button>",
    "      </div>",
    "    </header>",
    "",
    "    <main class=\"max-w-7xl mx-auto px-4 py-8 w-full space-y-8\">",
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
    "            <button onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить источники</button>",
    "            <button onclick=\"refreshServerSub()\" id=\"refreshSubBtn\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30 transition-all\">",
    "              <i class=\"fa-solid fa-rotate mr-1.5\"></i>Обновить подписку на сервере",
    "            </button>",
    "          </div>",
    "        </div>",
    "      </div>",
    "",
    "      <div class=\"glass p-6 rounded-2xl\">",
    "        <div class=\"flex items-center justify-between mb-4\">",
    "          <h3 class=\"text-white font-bold text-lg\">Подписки</h3>",
    "          <button onclick=\"openAddModal()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">+ Создать</button>",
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
    "      <div class=\"grid grid-cols-1 lg:grid-cols-2 gap-6\">",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <h3 class=\"text-white font-bold text-base\">Telegram-бот</h3>",
    "          <input type=\"text\" id=\"tgTokenInput\" placeholder=\"Bot Token\" class=\"w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono\">",
    "          <div class=\"flex gap-2\">",
    "            <button onclick=\"saveSettingsForm()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Сохранить токен</button>",
    "            <button onclick=\"setTgWebhook()\" class=\"px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold\">Подключить Webhook</button>",
    "          </div>",
    "        </div>",
    "",
    "        <div class=\"glass p-6 rounded-2xl space-y-3\">",
    "          <div class=\"flex items-center justify-between\">",
    "            <h3 class=\"text-white font-bold text-base\">Сырой кэш подписки (RAW)</h3>",
    "            <button onclick=\"copyRawSub()\" class=\"px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs\">Копировать</button>",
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
    "        <button onclick=\"closeSubModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button onclick=\"saveSubscription()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Создать</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"devicesModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-2xl space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"devicesModalTitle\" class=\"text-lg font-bold text-white\">Устройства</h3>",
    "        <button onclick=\"closeDevicesModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
    "      </div>",
    "      <div id=\"devicesList\" class=\"space-y-2 max-h-80 overflow-y-auto\"></div>",
    "      <div class=\"flex justify-between\">",
    "        <button id=\"modalResetBtn\" class=\"px-3 py-2 rounded-xl bg-rose-500/10 text-rose-400 text-xs\">Сбросить все</button>",
    "        <button onclick=\"closeDevicesModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Закрыть</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <div id=\"expireModal\" class=\"fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 hidden\">",
    "    <div class=\"glass p-6 rounded-2xl w-full max-w-md space-y-4\">",
    "      <div class=\"flex justify-between items-center\">",
    "        <h3 id=\"expireModalTitle\" class=\"text-lg font-bold text-white\">Изменить срок</h3>",
    "        <button onclick=\"closeExpireModal()\" class=\"text-slate-400 hover:text-white\"><i class=\"fa-solid fa-xmark\"></i></button>",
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
    "        <button onclick=\"closeExpireModal()\" class=\"px-4 py-2 rounded-xl bg-slate-800 text-xs\">Отмена</button>",
    "        <button onclick=\"applyCustomExpire()\" class=\"px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold\">Применить</button>",
    "      </div>",
    "    </div>",
    "  </div>",
    "",
    "  <script>",
    "    const DEFAULT_SUB_ID = " + safeDefaultSubId + ";",
    "    let authToken = localStorage.getItem(\"vpn_admin_token\") || \"\";",
    "    let currentSubs = {};",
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
    "    if (authToken) loadDashboard();",
    "",
    "    async function handleLogin(e) {",
    "      e.preventDefault();",
    "      const res = await fetch(\"/admin/api/login\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\" },",
    "        body: JSON.stringify({ password: document.getElementById(\"adminPass\").value })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) {",
    "        authToken = data.token;",
    "        localStorage.setItem(\"vpn_admin_token\", authToken);",
    "        loadDashboard();",
    "      } else {",
    "        const el = document.getElementById(\"loginError\");",
    "        el.textContent = data.error || \"Ошибка\";",
    "        el.classList.remove(\"hidden\");",
    "      }",
    "    }",
    "",
    "    function logout() {",
    "      localStorage.removeItem(\"vpn_admin_token\");",
    "      location.reload();",
    "    }",
    "",
    "    async function loadDashboard() {",
    "      const res = await fetch(\"/admin/api/data\", { headers: { Authorization: \"Bearer \" + authToken } });",
    "      if (!res.ok) return logout();",
    "      const data = await res.json();",
    "      document.getElementById(\"loginScreen\").classList.add(\"hidden\");",
    "      document.getElementById(\"dashboard\").classList.remove(\"hidden\");",
    "      document.getElementById(\"globalToggle\").checked = Boolean(data.settings && data.settings.global_enabled);",
    "      document.getElementById(\"sourcesInput\").value = ((data.settings && data.settings.sources) || []).join(\"\\n\");",
    "      document.getElementById(\"tgTokenInput\").value = (data.settings && data.settings.tg_bot_token) || \"\";",
    "      document.getElementById(\"rawSubBox\").textContent = data.rawSub || \"\";",
    "      renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function saveSettingsForm() {",
    "      const sources = document.getElementById(\"sourcesInput\").value.split(/\\r?\\n/).map(function (s) { return s.trim(); }).filter(Boolean);",
    "      const res = await fetch(\"/admin/api/settings\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({",
    "          global_enabled: document.getElementById(\"globalToggle\").checked,",
    "          sources: sources,",
    "          tg_bot_token: document.getElementById(\"tgTokenInput\").value.trim()",
    "        })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) showToast(\"Сохранено\");",
    "    }",
    "",
    "    async function setTgWebhook() {",
    "      const res = await fetch(\"/admin/api/tg/set-webhook\", {",
    "        method: \"POST\",",
    "        headers: { Authorization: \"Bearer \" + authToken }",
    "      });",
    "      const data = await res.json();",
    "      showToast(data.success ? \"Webhook подключён\" : (data.error || \"Ошибка\"), !data.success);",
    "    }",
    "",
    "    async function refreshServerSub() {",
    "      const btn = document.getElementById(\"refreshSubBtn\");",
    "      const prev = btn.innerHTML;",
    "      btn.disabled = true;",
    "      btn.innerHTML = \"<i class=\\\"fa-solid fa-spinner fa-spin mr-1.5\\\"></i>Обновление...\";",
    "      try {",
    "        const res = await fetch(\"/admin/api/refresh-cache\", {",
    "          method: \"POST\",",
    "          headers: { Authorization: \"Bearer \" + authToken }",
    "        });",
    "        const data = await res.json();",
    "        if (typeof data.rawSub === \"string\") {",
    "          document.getElementById(\"rawSubBox\").textContent = data.rawSub;",
    "        }",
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
    "      if (navigator.clipboard && navigator.clipboard.writeText) {",
    "        await navigator.clipboard.writeText(text);",
    "      }",
    "      showToast(\"RAW скопирован\");",
    "    }",
    "",
    "    function renderSubsTable(subs) {",
    "      currentSubs = subs || {};",
    "      const tbody = document.getElementById(\"subsTableBody\");",
    "      tbody.innerHTML = \"\";",
    "      Object.values(currentSubs).forEach(function (sub) {",
    "        const devices = Array.isArray(sub.devices) ? sub.devices : [];",
    "        const active = devices.filter(function (d) { return typeof d === \"string\" || d.enabled !== false; }).length;",
    "        const expireText = sub.expire_at ? (\"до \" + new Date(sub.expire_at).toLocaleDateString(\"ru-RU\")) : \"безлимит\";",
    "        const tr = document.createElement(\"tr\");",
    "        tr.innerHTML =",
    "          \"<td class=\\\"py-3 px-4 font-medium text-white\\\">\" + esc(sub.name) + \" <span class=\\\"text-xs text-indigo-300\\\">\" + esc(sub.tg_username || \"\") + \"</span><div class=\\\"text-xs text-slate-400\\\">\" + esc(expireText) + \"</div></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs font-mono\\\">\" + active + \"/\" + (sub.max_devices || 5) + \" <button onclick=\\\"openDevicesModal(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"ml-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300\\\">список</button></td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-xs \" + (sub.enabled ? \"text-emerald-400\" : \"text-rose-400\") + \"\\\">\" + (sub.enabled ? \"Активна\" : \"Отключена\") + \"</td>\" +",
    "          \"<td class=\\\"py-3 px-4 text-right space-x-1\\\">\" +",
    "            \"<button onclick=\\\"openExpireModal(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-indigo-500/15 text-indigo-300 text-xs\\\">срок</button>\" +",
    "            \"<button onclick=\\\"adjustExpire(\" + JSON.stringify(sub.id) + \", -7)\\\" class=\\\"px-2 py-1 rounded bg-amber-500/15 text-amber-300 text-xs\\\">-7д</button>\" +",
    "            \"<button onclick=\\\"adjustExpire(\" + JSON.stringify(sub.id) + \", 30)\\\" class=\\\"px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 text-xs\\\">+30д</button>\" +",
    "            \"<button onclick=\\\"toggleSub(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-slate-800 text-xs\\\">toggle</button>\" +",
    "            \"<button onclick=\\\"deleteSub(\" + JSON.stringify(sub.id) + \")\\\" class=\\\"px-2 py-1 rounded bg-rose-500/15 text-rose-400 text-xs\\\">del</button>\" +",
    "          \"</td>\";",
    "        tbody.appendChild(tr);",
    "      });",
    "      if (activeDevicesSubId && currentSubs[activeDevicesSubId]) renderDevicesList(activeDevicesSubId);",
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
    "    function closeExpireModal() {",
    "      activeExpireSubId = null;",
    "      document.getElementById(\"expireModal\").classList.add(\"hidden\");",
    "    }",
    "    function setExpirePreset(days) {",
    "      document.getElementById(\"expireDaysInput\").value = String(days);",
    "    }",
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
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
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
    "      const res = await fetch(\"/admin/api/subscription/toggle\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function adjustExpire(id, days) {",
    "      const res = await fetch(\"/admin/api/subscription/expire\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, days: days })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) { renderSubsTable(data.subscriptions); showToast((days >= 0 ? \"+\" : \"\") + days + \" дн.\"); }",
    "    }",
    "",
    "    async function deleteSub(id) {",
    "      const res = await fetch(\"/admin/api/subscription/delete\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    function openDevicesModal(subId) {",
    "      activeDevicesSubId = subId;",
    "      document.getElementById(\"modalResetBtn\").onclick = function () { resetDevices(subId); };",
    "      renderDevicesList(subId);",
    "      document.getElementById(\"devicesModal\").classList.remove(\"hidden\");",
    "    }",
    "",
    "    function closeDevicesModal() {",
    "      activeDevicesSubId = null;",
    "      document.getElementById(\"devicesModal\").classList.add(\"hidden\");",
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
    "            \"<div class=\\\"flex items-center gap-2\\\">\" +",
    "              \"<span class=\\\"w-2 h-2 rounded-full \" + (en ? \"bg-emerald-400\" : \"bg-rose-400\") + \"\\\"></span>\" +",
    "              \"<span class=\\\"text-xs font-bold text-white truncate\\\">\" + esc(d.label || \"Устройство\") + \"</span>\" +",
    "            \"</div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-indigo-300 break-all mt-1\\\">HWID: \" + esc(d.hwid || \"—\") + \"</div>\" +",
    "            \"<div class=\\\"text-[11px] font-mono text-slate-300 break-all mt-0.5 select-all\\\">UA: \" + esc(rawUa) + \"</div>\" +",
    "            \"<div class=\\\"text-[10px] text-slate-500 mt-0.5\\\">Последняя активность: \" + esc(lastSeen) + \"</div>\" +",
    "          \"</div>\" +",
    "          \"<div class=\\\"space-x-2 shrink-0\\\">\" +",
    "            \"<button onclick=\\\"toggleDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded text-xs \" + (en ? \"bg-amber-500/20 text-amber-300\" : \"bg-emerald-500/20 text-emerald-300\") + \"\\\">\" + (en ? \"Блок\" : \"Разблок\") + \"</button>\" +",
    "            \"<button onclick=\\\"delDev(\" + JSON.stringify(subId) + \", \" + JSON.stringify(d.hwid) + \")\\\" class=\\\"px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-xs\\\">Удалить</button>\" +",
    "          \"</div>\" +",
    "        \"</div>\";",
    "      }).join(\"\") : \"<div class=\\\"text-xs text-slate-500 py-4 text-center\\\">Пусто</div>\";",
    "    }",
    "",
    "    async function toggleDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/toggle\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, hwid: hwid })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function delDev(id, hwid) {",
    "      const res = await fetch(\"/admin/api/subscription/device/delete\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id, hwid: hwid })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    async function resetDevices(id) {",
    "      const res = await fetch(\"/admin/api/subscription/reset-devices\", {",
    "        method: \"POST\",",
    "        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + authToken },",
    "        body: JSON.stringify({ id: id })",
    "      });",
    "      const data = await res.json();",
    "      if (data.success) renderSubsTable(data.subscriptions);",
    "    }",
    "",
    "    function esc(s) {",
    "      return String(s || \"\").replace(/&/g, \"&amp;\").replace(/</g, \"&lt;\").replace(/>/g, \"&gt;\").replace(/\"/g, \"&quot;\");",
    "    }",
    "  </script>",
    "</body>",
    "</html>"
  ];
  return lines.join("\n");
}
