const PROMOS_KEY = "promo_codes_db";
const DAY_MS = 24 * 60 * 60 * 1000;

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function normalizeDevices(sub) {
  if (!sub || typeof sub !== "object") return [];
  const raw = sub.devices;
  if (Array.isArray(raw)) {
    return raw.map((d, i) => {
      if (typeof d === "string") {
        return { hwid: d, label: "Устройство " + (i + 1), enabled: true, last_seen: 0 };
      }
      return {
        hwid: String(d?.hwid || "dev_" + i),
        label: String(d?.label || d?.ua || "Устройство " + (i + 1)),
        enabled: d?.enabled !== false,
        ua: String(d?.ua || ""),
        last_seen: Number(d?.last_seen || 0)
      };
    });
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([k, v], i) => ({
      hwid: String(v?.hwid || k || "dev_" + i),
      label: String(v?.label || v?.ua || "Устройство " + (i + 1)),
      enabled: v?.enabled !== false,
      ua: String(v?.ua || ""),
      last_seen: Number(v?.last_seen || 0)
    }));
  }
  return [];
}

function isAuthorized(request, settings) {
  const expected = String(settings?.admin_password || "123321");
  const hdr = request.headers.get("x-admin-password") || "";
  if (hdr && hdr === expected) return true;

  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)admin_pass=([^;]+)/);
  if (match) {
    try {
      return decodeURIComponent(match[1]) === expected;
    } catch {
      return match[1] === expected;
    }
  }
  return false;
}

async function getPromos(env) {
  try {
    const db = await env.DB.get(PROMOS_KEY, "json");
    return db && typeof db === "object" ? db : {};
  } catch {
    return {};
  }
}

async function savePromos(env, promos) {
  await env.DB.put(PROMOS_KEY, JSON.stringify(promos));
}

export async function handleAdmin(request, env, deps) {
  const {
    getSettings,
    saveSettings,
    getSubscriptions,
    saveSubscriptions,
    tgApi,
    refreshCache,
    cacheKey,
    rawCacheKey,
    defaultSubId
  } = deps;

  const url = new URL(request.url);
  const path = url.pathname;
  const settings = await getSettings(env);

  if (path === "/admin" || path === "/admin/") {
    return new Response(getAdminHtml(), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
      }
    });
  }

  if (path === "/admin/api/login" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const pass = String(body?.password || "");
    const expected = String(settings.admin_password || "123321");
    if (!pass || pass !== expected) {
      return jsonResp({ ok: false, error: "Неверный пароль" }, 401);
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": "admin_pass=" + encodeURIComponent(expected) + "; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=86400"
      }
    });
  }

  if (!isAuthorized(request, settings)) {
    return jsonResp({ ok: false, error: "Unauthorized" }, 401);
  }

  if (path === "/admin/api/state" && request.method === "GET") {
    const subs = await getSubscriptions(env);
    const promos = await getPromos(env);
    let cache = null;
    try {
      cache = await env.DB.get(cacheKey, "json");
    } catch {}
    return jsonResp({
      ok: true,
      settings: {
        global_enabled: settings.global_enabled !== false,
        sources: Array.isArray(settings.sources) ? settings.sources : [],
        admin_password: settings.admin_password || "123321",
        tg_bot_token: settings.tg_bot_token || ""
      },
      subs,
      promos,
      cache_updated_at: cache?.updated_at || null
    });
  }

  if (path === "/admin/api/settings" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const next = {
      ...settings,
      global_enabled: body.global_enabled !== false,
      sources: Array.isArray(body.sources) && body.sources.length ? body.sources : settings.sources,
      admin_password: String(body.admin_password || settings.admin_password || "123321").trim(),
      tg_bot_token: String(body.tg_bot_token ?? settings.tg_bot_token ?? "").trim()
    };
    await saveSettings(env, next);
    return jsonResp({ ok: true, settings: next });
  }

  if (path === "/admin/api/refresh-cache" && request.method === "POST") {
    const data = await refreshCache(env, settings.sources);
    return jsonResp({ ok: true, updated_at: data?.updated_at || Date.now() });
  }

  if (path === "/admin/api/webhook" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const token = String(body.tg_bot_token || settings.tg_bot_token || "").trim();
    if (!token) return jsonResp({ ok: false, error: "Не задан токен бота" }, 400);
    const action = body.action === "delete" ? "deleteWebhook" : "setWebhook";
    if (action === "setWebhook") {
      const webhookUrl = url.origin + "/tg/webhook";
      const res = await tgApi(token, "setWebhook", { url: webhookUrl });
      return jsonResp({ ok: Boolean(res?.ok), result: res });
    }
    const res = await tgApi(token, "deleteWebhook", { drop_pending_updates: false });
    return jsonResp({ ok: Boolean(res?.ok), result: res });
  }

  if (path === "/admin/api/sub/create" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const subs = await getSubscriptions(env);
    const rawId = String(body.id || "").trim();
    const id = rawId || ("sub_" + Date.now().toString(36));
    const days = Number(body.days || 0);
    const expireAt = body.expire_at
      ? Number(body.expire_at)
      : (days > 0 ? Date.now() + days * DAY_MS : 0);

    subs[id] = {
      id,
      name: String(body.name || id).trim(),
      tg_id: String(body.tg_id || "").trim(),
      tg_username: String(body.tg_username || "").replace(/^@/, "").trim(),
      enabled: body.enabled !== false,
      max_devices: Math.max(1, Number(body.max_devices || 5)),
      devices: [],
      expire_at: expireAt,
      created_at: Date.now()
    };
    await saveSubscriptions(env, subs);
    return jsonResp({ ok: true, id, sub: subs[id] });
  }

  if (path === "/admin/api/sub/update" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const subs = await getSubscriptions(env);
    const id = String(body.id || "");
    const sub = subs[id];
    if (!sub) return jsonResp({ ok: false, error: "Подписка не найдена" }, 404);

    if (typeof body.enabled === "boolean") sub.enabled = body.enabled;
    if (body.name !== undefined) sub.name = String(body.name);
    if (body.max_devices !== undefined) sub.max_devices = Math.max(1, Number(body.max_devices || 5));
    if (body.expire_at !== undefined) sub.expire_at = Number(body.expire_at || 0);
    if (body.add_days !== undefined) {
      const now = Date.now();
      const base = sub.expire_at && Number(sub.expire_at) > now ? Number(sub.expire_at) : now;
      sub.expire_at = Math.max(0, base + Number(body.add_days) * DAY_MS);
    }
    subs[id] = sub;
    await saveSubscriptions(env, subs);
    return jsonResp({ ok: true, sub });
  }

  if (path === "/admin/api/sub/delete" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const subs = await getSubscriptions(env);
    const id = String(body.id || "");
    if (!id || id === defaultSubId) {
      return jsonResp({ ok: false, error: "Нельзя удалить базовую подписку" }, 400);
    }
    delete subs[id];
    await saveSubscriptions(env, subs);
    return jsonResp({ ok: true });
  }

  if (path === "/admin/api/device" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const subs = await getSubscriptions(env);
    const id = String(body.sub_id || "");
    const sub = subs[id];
    if (!sub) return jsonResp({ ok: false, error: "Подписка не найдена" }, 404);

    const devices = normalizeDevices(sub);
    const idx = Number(body.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= devices.length) {
      return jsonResp({ ok: false, error: "Устройство не найдено" }, 404);
    }

    if (body.action === "toggle") {
      devices[idx].enabled = devices[idx].enabled === false;
    } else if (body.action === "rename") {
      devices[idx].label = String(body.label || devices[idx].label || "Устройство").slice(0, 64);
    } else if (body.action === "delete") {
      devices.splice(idx, 1);
    } else if (body.action === "clear") {
      devices.length = 0;
    }

    sub.devices = devices;
    await saveSubscriptions(env, subs);
    return jsonResp({ ok: true, devices });
  }

  if (path === "/admin/api/promo/save" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const code = String(body.code || "").toUpperCase().replace(/\s+/g, "");
    const days = Math.max(1, Number(body.days || 1));
    if (!code) return jsonResp({ ok: false, error: "Укажите код" }, 400);
    const promos = await getPromos(env);
    promos[code] = {
      code,
      days,
      used_by: Array.isArray(promos[code]?.used_by) ? promos[code].used_by : [],
      created_at: promos[code]?.created_at || Date.now()
    };
    await savePromos(env, promos);
    return jsonResp({ ok: true, promos });
  }

  if (path === "/admin/api/promo/delete" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const code = String(body.code || "").toUpperCase().replace(/\s+/g, "");
    const promos = await getPromos(env);
    delete promos[code];
    await savePromos(env, promos);
    return jsonResp({ ok: true, promos });
  }

  return jsonResp({ ok: false, error: "Not found" }, 404);
}

function getAdminHtml() {
  return `<!doctype html>
<html lang="ru" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>WLVPN Admin</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
  <div id="loginScreen" class="min-h-screen flex items-center justify-center p-4">
    <form id="loginForm" class="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
      <h1 class="text-xl font-bold text-white">WLVPN Admin</h1>
      <input id="loginPassword" type="password" required placeholder="Пароль администратора" class="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm" />
      <p id="loginError" class="text-xs text-rose-400 hidden"></p>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm">Войти</button>
    </form>
  </div>

  <div id="appScreen" class="hidden max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
    <header class="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <div>
        <h1 class="text-lg font-bold text-white">WLVPN Админка</h1>
        <p id="cacheMeta" class="text-xs text-slate-400">Кэш: —</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button id="btnRefreshCache" type="button" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold">Обновить кэш</button>
        <button id="btnReloadState" type="button" class="px-3 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold">Обновить список</button>
      </div>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-bold text-white">Подписки</h2>
          <input id="subSearch" type="text" placeholder="Поиск по имени, ID, @username..." class="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs w-64" />
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs text-slate-400 border-b border-slate-800">
                <th class="py-2.5 px-4">Подписка</th>
                <th class="py-2.5 px-4">Устройства</th>
                <th class="py-2.5 px-4">Статус</th>
                <th class="py-2.5 px-4 text-right">Действия</th>
              </tr>
            </thead>
            <tbody id="subsTableBody" class="divide-y divide-slate-800/70 text-sm"></tbody>
          </table>
        </div>
      </div>

      <div class="space-y-4">
        <form id="createSubForm" class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 class="text-sm font-bold text-white">Создать подписку</h2>
          <input id="newSubName" type="text" required placeholder="Имя / описание" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
          <input id="newSubId" type="text" placeholder="ID (необязательно)" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
          <div class="grid grid-cols-2 gap-2">
            <input id="newSubDays" type="number" min="0" value="30" placeholder="Дней" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
            <input id="newSubMaxDev" type="number" min="1" value="5" placeholder="Лимит устройств" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
          </div>
          <button type="submit" class="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold">Создать</button>
        </form>

        <form id="promoForm" class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 class="text-sm font-bold text-white">Промокоды</h2>
          <div class="flex gap-2">
            <input id="promoCode" type="text" required placeholder="CODE" class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs uppercase font-mono" />
            <input id="promoDays" type="number" min="1" value="7" class="w-20 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
          </div>
          <button type="submit" class="w-full py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold">Сохранить промокод</button>
          <div id="promosList" class="space-y-1.5 text-xs"></div>
        </form>

        <form id="settingsForm" class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 class="text-sm font-bold text-white">Настройки</h2>
          <label class="flex items-center gap-2 text-xs">
            <input id="globalEnabled" type="checkbox" class="rounded" />
            <span>Глобально включено</span>
          </label>
          <textarea id="sourcesText" rows="2" placeholder="Источники (по одному на строку)" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono"></textarea>
          <input id="tgBotToken" type="text" placeholder="Telegram Bot Token" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono" />
          <input id="adminPasswordInput" type="text" placeholder="Пароль админки" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono" />
          <div class="flex gap-2">
            <button type="submit" class="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold">Сохранить</button>
            <button id="btnSetWebhook" type="button" class="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold">Webhook</button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <!-- Devices Modal -->
  <div id="devicesModal" class="fixed inset-0 z-50 hidden bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <h3 id="devicesModalTitle" class="text-base font-bold text-white">Устройства</h3>
        <button id="btnCloseDevices" type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs">Закрыть</button>
      </div>
      <div id="devicesList" class="space-y-2 max-h-80 overflow-y-auto"></div>
      <div class="flex justify-between items-center pt-2 border-t border-slate-800">
        <button id="btnClearDevices" type="button" class="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold">Очистить все</button>
        <span id="devicesStatusMsg" class="text-xs text-slate-400"></span>
      </div>
    </div>
  </div>

  <!-- Expire Modal -->
  <div id="expireModal" class="fixed inset-0 z-50 hidden bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4">
      <h3 class="text-base font-bold text-white">Изменить срок</h3>
      <input id="expireInput" type="datetime-local" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs" />
      <div class="flex justify-end gap-2">
        <button id="btnCancelExpire" type="button" class="px-3 py-1.5 rounded-xl bg-slate-800 text-xs">Отмена</button>
        <button id="btnSaveExpire" type="button" class="px-3 py-1.5 rounded-xl bg-indigo-500 text-white text-xs font-semibold">Сохранить</button>
      </div>
    </div>
  </div>

  <div id="toast" class="fixed bottom-5 right-5 z-50 hidden px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-white shadow-xl"></div>

  <script>
    (function () {
      let adminPass = "";
      let currentSubs = {};
      let currentPromos = {};
      let activeDevicesSubId = null;
      let activeExpireSubId = null;

      function esc(str) {
        return String(str ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      function toast(msg) {
        const el = document.getElementById("toast");
        el.textContent = msg;
        el.classList.remove("hidden");
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add("hidden"), 2500);
      }

      async function api(path, opts = {}) {
        const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
        if (adminPass) headers["x-admin-password"] = adminPass;
        const res = await fetch(path, Object.assign({}, opts, { headers }));
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          throw new Error(data.error || "Ошибка запроса");
        }
        return data;
      }

      function normalizeDevicesClient(sub) {
        if (!sub || typeof sub !== "object") return [];
        const raw = sub.devices;
        if (Array.isArray(raw)) {
          return raw.map((d, i) => typeof d === "string"
            ? { hwid: d, label: "Устройство " + (i + 1), enabled: true, last_seen: 0 }
            : Object.assign({ hwid: "dev_" + i, label: "Устройство " + (i + 1), enabled: true, last_seen: 0 }, d));
        }
        if (raw && typeof raw === "object") {
          return Object.entries(raw).map(([k, v], i) => Object.assign({ hwid: k, label: "Устройство " + (i + 1), enabled: true, last_seen: 0 }, v));
        }
        return [];
      }

      async function loadState() {
        const data = await api("/admin/api/state");
        currentSubs = data.subs || {};
        currentPromos = data.promos || {};
        document.getElementById("cacheMeta").textContent = "Кэш: " + (data.cache_updated_at ? new Date(data.cache_updated_at).toLocaleString("ru-RU") : "—");
        document.getElementById("globalEnabled").checked = data.settings.global_enabled !== false;
        document.getElementById("sourcesText").value = (data.settings.sources || []).join("\n");
        document.getElementById("tgBotToken").value = data.settings.tg_bot_token || "";
        document.getElementById("adminPasswordInput").value = data.settings.admin_password || "";
        renderSubs();
        renderPromos();
      }

      function renderSubs() {
        const q = (document.getElementById("subSearch")?.value || "").trim().toLowerCase();
        const tbody = document.getElementById("subsTableBody");
        tbody.innerHTML = "";

        Object.values(currentSubs)
          .filter(sub => {
            if (!q) return true;
            return String(sub.name || "").toLowerCase().includes(q)
              || String(sub.id || "").toLowerCase().includes(q)
              || String(sub.tg_username || "").toLowerCase().includes(q);
          })
          .forEach(sub => {
            const devices = normalizeDevicesClient(sub);
            const active = devices.filter(d => d.enabled !== false).length;
            const expireText = sub.expire_at ? ("до " + new Date(Number(sub.expire_at)).toLocaleDateString("ru-RU")) : "безлимит";
            const subId = String(sub.id || "");
            const tr = document.createElement("tr");
            tr.className = "relative";
            tr.innerHTML =
              "<td class=\"py-3 px-4 font-medium text-white\">" + esc(sub.name) + " <span class=\"text-xs text-indigo-300\">" + esc(sub.tg_username || "") + "</span><div class=\"text-[11px] font-mono text-slate-400\">" + esc(subId) + " • " + esc(expireText) + "</div></td>" +
              "<td class=\"py-3 px-4 text-xs font-mono relative z-10 whitespace-nowrap\">" + active + "/" + (sub.max_devices || 5) + " <button type=\"button\" data-action=\"devices\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"ml-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 cursor-pointer\">список</button></td>" +
              "<td class=\"py-3 px-4 text-xs " + (sub.enabled !== false ? "text-emerald-400" : "text-rose-400") + "\">" + (sub.enabled !== false ? "Активна" : "Отключена") + "</td>" +
              "<td class=\"py-3 px-4 text-right space-x-1 relative z-10 whitespace-nowrap\">" +
                "<button type=\"button\" data-action=\"link\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-sky-500/15 text-sky-300 text-xs\">link</button>" +
                "<button type=\"button\" data-action=\"expire\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-indigo-500/15 text-indigo-300 text-xs\">срок</button>" +
                "<button type=\"button\" data-action=\"sub7\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-amber-500/15 text-amber-300 text-xs\">-7д</button>" +
                "<button type=\"button\" data-action=\"add30\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 text-xs\">+30д</button>" +
                "<button type=\"button\" data-action=\"toggle\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-slate-800 text-xs\">toggle</button>" +
                "<button type=\"button\" data-action=\"delete\" data-sub-id=\"" + encodeURIComponent(subId) + "\" class=\"px-2 py-1 rounded bg-rose-500/15 text-rose-400 text-xs\">del</button>" +
              "</td>";
            tbody.appendChild(tr);
          });

        if (!tbody.dataset.boundActions) {
          tbody.dataset.boundActions = "1";
          tbody.addEventListener("click", async function (ev) {
            const btn = ev.target.closest("button[data-action]");
            if (!btn) return;
            ev.preventDefault();
            ev.stopPropagation();
            const action = btn.dataset.action;
            const rawId = btn.dataset.subId || "";
            let subId = rawId;
            try { subId = decodeURIComponent(rawId); } catch (_) {}
            if (!subId) return;

            try {
              if (action === "devices") openDevicesModal(subId);
              else if (action === "link") {
                const link = location.origin + "/" + encodeURIComponent(subId);
                await navigator.clipboard?.writeText(link).catch(() => {});
                toast("Ссылка скопирована");
              } else if (action === "expire") openExpireModal(subId);
              else if (action === "sub7") { await api("/admin/api/sub/update", { id: subId, add_days: -7 }); await loadState(); toast("-7 дней"); }
              else if (action === "add30") { await api("/admin/api/sub/update", { id: subId, add_days: 30 }); await loadState(); toast("+30 дней"); }
              else if (action === "toggle") {
                const cur = currentSubs[subId]?.enabled !== false;
                await api("/admin/api/sub/update", { id: subId, enabled: !cur });
                await loadState();
                toast("Статус обновлён");
              } else if (action === "delete") {
                await api("/admin/api/sub/delete", { id: subId });
                await loadState();
                toast("Удалено");
              }
            } catch (e) {
              toast(e.message);
            }
          });
        }

        if (activeDevicesSubId && currentSubs[activeDevicesSubId]) {
          renderDevicesList(activeDevicesSubId);
        }
      }

      function openDevicesModal(subId) {
        activeDevicesSubId = subId;
        renderDevicesList(subId);
        document.getElementById("devicesModal").classList.remove("hidden");
      }

      function renderDevicesList(subId) {
        const sub = currentSubs[subId];
        if (!sub) return;
        document.getElementById("devicesModalTitle").textContent = "Устройства: " + (sub.name || subId);
        const devices = normalizeDevicesClient(sub);
        document.getElementById("devicesStatusMsg").textContent = "Всего: " + devices.length + " / " + (sub.max_devices || 5);
        document.getElementById("devicesList").innerHTML = devices.length
          ? devices.map((d, i) =>
              "<div class=\"rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2\">" +
                "<div class=\"min-w-0\">" +
                  "<div class=\"text-xs font-bold text-white truncate\">" + (d.enabled === false ? "🔴" : "🟢") + " " + esc(d.label || "Устройство") + "</div>" +
                  "<div class=\"text-[11px] font-mono text-slate-400 truncate\">" + esc(d.hwid || "") + "</div>" +
                "</div>" +
                "<div class=\"flex gap-1.5 shrink-0\">" +
                  "<button type=\"button\" data-dev-idx=\"" + i + "\" data-dev-act=\"toggle\" class=\"px-2 py-1 rounded bg-slate-800 text-xs\">" + (d.enabled === false ? "Вкл" : "Выкл") + "</button>" +
                  "<button type=\"button\" data-dev-idx=\"" + i + "\" data-dev-act=\"delete\" class=\"px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-xs\">🗑</button>" +
                "</div>" +
              "</div>"
            ).join("")
          : "<div class=\"rounded-xl bg-slate-950 border border-slate-800 p-4 text-center text-xs text-slate-400\">Устройств пока нет</div>";
      }

      function openExpireModal(subId) {
        activeExpireSubId = subId;
        const ts = Number(currentSubs[subId]?.expire_at || Date.now());
        const d = new Date(ts);
        const pad = n => String(n).padStart(2, "0");
        document.getElementById("expireInput").value = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
        document.getElementById("expireModal").classList.remove("hidden");
      }

      function renderPromos() {
        const box = document.getElementById("promosList");
        const entries = Object.values(currentPromos);
        box.innerHTML = entries.length
          ? entries.map(p =>
              "<div class=\"flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5\">" +
                "<span class=\"font-mono text-white\">" + esc(p.code) + " <span class=\"text-emerald-400\">+" + esc(p.days) + "д</span></span>" +
                "<button type=\"button\" data-promo-del=\"" + esc(p.code) + "\" class=\"text-rose-400 hover:underline\">удалить</button>" +
              "</div>"
            ).join("")
          : "<div class=\"text-slate-500\">Промокодов нет</div>";
      }

      document.getElementById("loginForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        const pass = document.getElementById("loginPassword").value.trim();
        const errEl = document.getElementById("loginError");
        errEl.classList.add("hidden");
        try {
          await api("/admin/api/login", { method: "POST", body: JSON.stringify({ password: pass }) });
          adminPass = pass;
          document.getElementById("loginScreen").classList.add("hidden");
          document.getElementById("appScreen").classList.remove("hidden");
          try {
            await loadState();
          } catch (loadErr) {
            toast("Вошли, но ошибка загрузки данных: " + loadErr.message);
          }
        } catch (err) {
          errEl.textContent = err.message || "Ошибка входа";
          errEl.classList.remove("hidden");
        }
      });

      document.getElementById("subSearch").addEventListener("input", renderSubs);
      document.getElementById("btnReloadState").addEventListener("click", () => loadState().then(() => toast("Обновлено")));
      document.getElementById("btnRefreshCache").addEventListener("click", async () => {
        try { await api("/admin/api/refresh-cache", { method: "POST" }); await loadState(); toast("Кэш обновлён"); }
        catch (e) { toast(e.message); }
      });

      document.getElementById("createSubForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          await api("/admin/api/sub/create", {
            method: "POST",
            body: JSON.stringify({
              name: document.getElementById("newSubName").value.trim(),
              id: document.getElementById("newSubId").value.trim(),
              days: Number(document.getElementById("newSubDays").value || 0),
              max_devices: Number(document.getElementById("newSubMaxDev").value || 5)
            })
          });
          this.reset();
          await loadState();
          toast("Подписка создана");
        } catch (err) { toast(err.message); }
      });

      document.getElementById("promoForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          await api("/admin/api/promo/save", {
            method: "POST",
            body: JSON.stringify({
              code: document.getElementById("promoCode").value.trim(),
              days: Number(document.getElementById("promoDays").value || 1)
            })
          });
          this.reset();
          await loadState();
          toast("Промокод сохранён");
        } catch (err) { toast(err.message); }
      });

      document.getElementById("promosList").addEventListener("click", async function (e) {
        const btn = e.target.closest("[data-promo-del]");
        if (!btn) return;
        try {
          await api("/admin/api/promo/delete", { method: "POST", body: JSON.stringify({ code: btn.dataset.promoDel }) });
          await loadState();
          toast("Промокод удалён");
        } catch (err) { toast(e.message); }
      });

      document.getElementById("settingsForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          await api("/admin/api/settings", {
            method: "POST",
            body: JSON.stringify({
              global_enabled: document.getElementById("globalEnabled").checked,
              sources: document.getElementById("sourcesText").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
              tg_bot_token: document.getElementById("tgBotToken").value.trim(),
              admin_password: document.getElementById("adminPasswordInput").value.trim()
            })
          });
          adminPass = document.getElementById("adminPasswordInput").value.trim();
          await loadState();
          toast("Настройки сохранены");
        } catch (err) { toast(e.message); }
      });

      document.getElementById("btnSetWebhook").addEventListener("click", async function () {
        try {
          await api("/admin/api/webhook", {
            method: "POST",
            body: JSON.stringify({ action: "set", tg_bot_token: document.getElementById("tgBotToken").value.trim() })
          });
          toast("Webhook установлен");
        } catch (err) { toast(e.message); }
      });

      document.getElementById("btnCloseDevices").addEventListener("click", () => {
        activeDevicesSubId = null;
        document.getElementById("devicesModal").classList.add("hidden");
      });

      document.getElementById("devicesList").addEventListener("click", async function (e) {
        const btn = e.target.closest("button[data-dev-act]");
        if (!btn || !activeDevicesSubId) return;
        try {
          await api("/admin/api/device", {
            method: "POST",
            body: JSON.stringify({
              sub_id: activeDevicesSubId,
              index: Number(btn.dataset.devIdx),
              action: btn.dataset.devAct
            })
          });
          await loadState();
          toast("Устройство обновлено");
        } catch (err) { toast(e.message); }
      });

      document.getElementById("btnClearDevices").addEventListener("click", async function () {
        if (!activeDevicesSubId) return;
        try {
          await api("/admin/api/device", {
            method: "POST",
            body: JSON.stringify({ sub_id: activeDevicesSubId, index: 0, action: "clear" })
          });
          await loadState();
          toast("Устройства очищены");
        } catch (err) { toast(e.message); }
      });

      document.getElementById("btnCancelExpire").addEventListener("click", () => {
        activeExpireSubId = null;
        document.getElementById("expireModal").classList.add("hidden");
      });

      document.getElementById("btnSaveExpire").addEventListener("click", async function () {
        if (!activeExpireSubId) return;
        const val = document.getElementById("expireInput").value;
        const ts = val ? new Date(val).getTime() : 0;
        try {
          await api("/admin/api/sub/update", { method: "POST", body: JSON.stringify({ id: activeExpireSubId, expire_at: ts }) });
          document.getElementById("expireModal").classList.add("hidden");
          await loadState();
          toast("Срок обновлён");
        } catch (err) { toast(e.message); }
      });

      loadState().catch(() => {});
    })();
  </script>
</body>
</html>`;
}
