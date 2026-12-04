const FALLBACK_BASE_CSS = `
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: #ffffff;
  color: #0b0b0c;
  line-height: 1.5;
}
.wrap { max-width: 1120px; margin: 0 auto; padding: 24px 20px 64px; }
`;

let cachedSiteCss = null;

async function getAdminCss() {
  if (cachedSiteCss !== null) return cachedSiteCss;
  try {
    const siteMod = await import("./site.js");
    if (siteMod && typeof siteMod.BASE_CSS === "string" && siteMod.BASE_CSS.trim()) {
      cachedSiteCss = siteMod.BASE_CSS;
      return cachedSiteCss;
    }
  } catch (_) {
    // Используем резервные стили при отсутствии site.js
  }
  cachedSiteCss = FALLBACK_BASE_CSS;
  return cachedSiteCss;
}

function getProvidedKey(request) {
  const url = new URL(request.url);
  const queryKey = url.searchParams.get("key");
  if (queryKey) return queryKey.trim();

  const headerKey = request.headers.get("x-admin-key");
  if (headerKey) return headerKey.trim();

  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name === "admin_key") return decodeURIComponent(val);
  }
  return "";
}

function isAuthorized(request, env) {
  const expected = typeof env?.ADMIN_SECRET === "string" ? env.ADMIN_SECRET.trim() : "";
  if (!expected) {
    return false;
  }
  const provided = getProvidedKey(request);
  return provided.length > 0 && provided === expected;
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function normalizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/^sub:/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function generateToken() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function parseSubRecord(raw, token) {
  if (!raw) return null;
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== "object") return null;
    const cleanToken = normalizeToken(obj.token || token);
    if (!cleanToken) return null;
    const source = obj.source === "telegram" ? "telegram" : "manual";
    const expireNum = Number(obj.expire ?? obj.expiresAt ?? 0);
    const expireSec = Number.isFinite(expireNum)
      ? expireNum > 1e12
        ? Math.floor(expireNum / 1000)
        : Math.floor(expireNum)
      : 0;
    const usedNum = Number(obj.download ?? obj.usedBytes ?? 0);
    const limitNum = Number(obj.deviceLimit ?? 3);
    const devices = Array.isArray(obj.devices)
      ? obj.devices.filter((d) => d && typeof d === "object" && d.hwid)
      : [];

    return {
      token: cleanToken,
      label: typeof obj.label === "string" ? obj.label : "",
      source,
      enabled: obj.enabled !== false,
      expire: expireSec > 0 ? expireSec : 0,
      download: Number.isFinite(usedNum) && usedNum >= 0 ? usedNum : 0,
      deviceLimit: Number.isFinite(limitNum) && limitNum >= 0 ? Math.floor(limitNum) : 3,
      devices,
      createdAt: Number(obj.createdAt) || Math.floor(Date.now() / 1000),
      updatedAt: Number(obj.updatedAt) || Math.floor(Date.now() / 1000),
    };
  } catch (_) {
    return null;
  }
}

async function listSubscriptions(kv) {
  const items = [];
  let cursor = undefined;
  do {
    const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
    for (const keyObj of page.keys || []) {
      const token = normalizeToken(keyObj.name);
      if (!token) continue;
      const raw = await kv.get(keyObj.name);
      const parsed = parseSubRecord(raw, token);
      if (parsed) items.push(parsed);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return items;
}

function renderAdminHtml(baseCss, initialKey) {
  const safeKeyJson = JSON.stringify(initialKey || "");
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WLVPN — Админ-панель подписок</title>
  <style>
    ${baseCss}
    .adm-header {
      position: sticky;
      top: 0;
      z-index: 40;
      background: #fff;
      border-bottom: 1px solid #e2e2e5;
      padding: 14px 20px;
    }
    .adm-header-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .adm-title {
      font-weight: 700;
      font-size: 1.05rem;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .adm-badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.75rem;
      padding: 2px 8px;
      border: 1px solid #e2e2e5;
      border-radius: 6px;
      background: #f7f7f7;
    }
    .adm-auth-bar, .adm-filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .adm-input, .adm-select {
      padding: 8px 11px;
      border: 1px solid #d4d4d8;
      border-radius: 8px;
      background: #fff;
      color: #0b0b0c;
      font-size: 0.88rem;
    }
    .adm-btn {
      padding: 8px 12px;
      border: 1px solid #0b0b0c;
      border-radius: 8px;
      background: #0b0b0c;
      color: #fff;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }
    .adm-btn:hover { opacity: 0.88; }
    .adm-btn.sec {
      background: #fff;
      color: #0b0b0c;
      border-color: #d4d4d8;
    }
    .adm-btn.sec:hover {
      border-color: #0b0b0c;
      background: #f7f7f7;
    }
    .adm-btn.danger {
      background: #fff;
      color: #0b0b0c;
      border-color: #0b0b0c;
    }
    .adm-btn.xs {
      padding: 5px 9px;
      font-size: 0.78rem;
      border-radius: 6px;
    }
    .adm-panel {
      background: #f7f7f7;
      border: 1px solid #e2e2e5;
      border-radius: 12px;
      padding: 18px;
      margin-bottom: 20px;
    }
    .adm-form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 10px;
      margin-top: 12px;
    }
    .adm-field label {
      display: block;
      font-size: 0.76rem;
      color: #5c5f66;
      margin-bottom: 4px;
    }
    .adm-field input, .adm-field select {
      width: 100%;
    }
    .adm-table-wrap {
      overflow-x: auto;
      border: 1px solid #e2e2e5;
      border-radius: 12px;
      background: #fff;
    }
    table.adm-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.86rem;
    }
    .adm-table th, .adm-table td {
      padding: 11px 12px;
      border-bottom: 1px solid #ececef;
      text-align: left;
      vertical-align: top;
    }
    .adm-table th {
      background: #f7f7f7;
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #5c5f66;
    }
    .adm-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.8rem;
    }
    .adm-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .adm-dev-list {
      margin-top: 8px;
      padding: 8px 10px;
      background: #f7f7f7;
      border: 1px solid #e2e2e5;
      border-radius: 8px;
    }
    .adm-dev-item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 0;
      border-bottom: 1px dashed #dcdce0;
      font-size: 0.78rem;
    }
    .adm-dev-item:last-child {
      border-bottom: 0;
    }
    .adm-status {
      margin: 12px 0;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid #d4d4d8;
      background: #f7f7f7;
      font-size: 0.86rem;
    }
    .pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 0.74rem;
      border: 1px solid #d4d4d8;
      background: #fff;
    }
    .pill.on {
      background: #0b0b0c;
      color: #fff;
      border-color: #0b0b0c;
    }
  </style>
</head>
<body>
  <header class="adm-header">
    <div class="adm-header-inner">
      <div class="adm-title">
        <a href="/">WLVPN</a>
        <span class="adm-badge">/adminn</span>
      </div>
      <div class="adm-auth-bar">
        <input type="password" id="adminKeyInput" class="adm-input" placeholder="ADMIN_SECRET ключ" />
        <button type="button" id="saveKeyBtn" class="adm-btn adm-btn-sm">Войти</button>
      </div>
    </div>
  </header>

  <main class="wrap">
    <div id="statusBox" class="adm-status">Введите ключ администратора и нажмите «Войти».</div>

    <section class="adm-panel">
      <strong>Создать или обновить подписку</strong>
      <div class="adm-form-grid">
        <div class="adm-field">
          <label for="fToken">Токен (пусто = авто)</label>
          <input id="fToken" class="adm-input" placeholder="например abc123xyz" />
        </div>
        <div class="adm-field">
          <label for="fLabel">Метка / пользователь</label>
          <input id="fLabel" class="adm-input" placeholder="User #1 / note" />
        </div>
        <div class="adm-field">
          <label for="fSource">Источник</label>
          <select id="fSource" class="adm-select">
            <option value="manual">manual (вручную)</option>
            <option value="telegram">telegram (из Telegram)</option>
          </select>
        </div>
        <div class="adm-field">
          <label for="fDays">Срок (дней от сейчас, 0 = без срока)</label>
          <input id="fDays" type="number" min="0" value="30" class="adm-input" />
        </div>
        <div class="adm-field">
          <label for="fLimit">Лимит устройств</label>
          <input id="fLimit" type="number" min="0" value="3" class="adm-input" />
        </div>
        <div class="adm-field">
          <label for="fEnabled">Статус</label>
          <select id="fEnabled" class="adm-select">
            <option value="true">Активна</option>
            <option value="false">Отключена</option>
          </select>
        </div>
      </div>
      <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" id="saveSubBtn" class="adm-btn">Сохранить подписку</button>
        <button type="button" id="clearFormBtn" class="adm-btn sec">Очистить форму</button>
      </div>
    </section>

    <div class="section-head" style="margin-bottom: 14px;">
      <div class="adm-filters">
        <button type="button" class="adm-btn sec adm-btn-sm" data-filter="all">Все</button>
        <button type="button" class="adm-btn sec adm-btn-sm" data-filter="telegram">Из Telegram</button>
        <button type="button" class="adm-btn sec adm-btn-sm" data-filter="manual">Добавленные вручную</button>
      </div>
      <button type="button" id="reloadListBtn" class="adm-btn sec adm-btn-sm">Обновить список</button>
    </div>

    <div class="adm-table-wrap">
      <table class="adm-table">
        <thead>
          <tr>
            <th>Подписка / Токен</th>
            <th>Статус и срок</th>
            <th>Трафик</th>
            <th>Устройства</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody id="subsTbody">
          <tr><td colspan="5" style="color:#5c5f66;">Список пока не загружен.</td></tr>
        </tbody>
      </table>
    </div>
  </main>

  <script>
    (function () {
      const initialKey = ${safeKeyJson};
      const keyInput = document.getElementById("adminKeyInput");
      const saveKeyBtn = document.getElementById("saveKeyBtn");
      const statusBox = document.getElementById("statusBox");
      const tbody = document.getElementById("subsTbody");
      const reloadListBtn = document.getElementById("reloadListBtn");
      const saveSubBtn = document.getElementById("saveSubBtn");
      const clearFormBtn = document.getElementById("clearFormBtn");

      let currentFilter = "all";
      let subsCache = [];

      function getKey() {
        const fromInput = (keyInput && keyInput.value.trim()) || "";
        if (fromInput) return fromInput;
        try {
          return sessionStorage.getItem("wlvpn_admin_key") || "";
        } catch (_) {
          return "";
        }
      }

      function setKey(k) {
        try {
          sessionStorage.setItem("wlvpn_admin_key", k);
        } catch (_) {}
        document.cookie = "admin_key=" + encodeURIComponent(k) + "; path=/; SameSite=Lax";
      }

      if (initialKey) {
        keyInput.value = initialKey;
        setKey(initialKey);
      } else {
        const saved = getKey();
        if (saved) keyInput.value = saved;
      }

      function setStatus(msg) {
        statusBox.textContent = msg;
      }

      function fmtBytes(bytes) {
        const n = Number(bytes || 0);
        if (!n) return "0 B";
        const units = ["B", "KB", "MB", "GB", "TB"];
        const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
        return (n / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2) + " " + units[i];
      }

      function fmtDate(sec) {
        const ts = Number(sec || 0);
        if (!ts) return "Без срока";
        return new Date(ts * 1000).toLocaleString("ru-RU");
      }

      function isExpired(sub) {
        if (!sub.expire) return false;
        return sub.expire <= Math.floor(Date.now() / 1000);
      }

      function esc(s) {
        return String(s ?? "")
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;");
      }

      async function apiCall(endpoint, payload) {
        const key = getKey();
        const url = "/adminn/api/" + endpoint + (key ? "?key=" + encodeURIComponent(key) : "");
        const res = await fetch(url, {
          method: payload ? "POST" : "GET",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": key,
          },
          body: payload ? JSON.stringify(payload) : undefined,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          throw new Error(data.error || ("HTTP " + res.status));
        }
        return data;
      }

      function renderTable() {
        const filtered = subsCache.filter((item) => {
          if (currentFilter === "telegram") return item.source === "telegram";
          if (currentFilter === "manual") return item.source !== "telegram";
          return true;
        });

        if (!filtered.length) {
          tbody.innerHTML = '<tr><td colspan="5" style="color:#5c5f66;">Подписки не найдены.</td></tr>';
          return;
        }

        tbody.innerHTML = filtered
          .map((sub) => {
            const exp = isExpired(sub);
            const statusText = !sub.enabled ? "Отключена" : exp ? "Истекла" : "Активна";
            const devs = Array.isArray(sub.devices) ? sub.devices : [];
            const devsHtml = devs.length
              ? '<div class="adm-dev-list">' +
                devs
                  .map(
                    (d) =>
                      '<div class="adm-dev-item">' +
                      '<div><div class="adm-mono">HWID: ' +
                      esc(d.hwid) +
                      "</div><div>" +
                      esc([d.client, d.os, d.model].filter(Boolean).join(" • ") || "Клиент") +
                      (d.ua ? " — " + esc(d.ua) : "") +
                      (d.lastSeenAt ? " (" + fmtDate(d.lastSeenAt) + ")" : "") +
                      "</div></div>" +
                      '<button type="button" class="adm-btn sec xs" data-act="dev-del" data-token="' +
                      esc(sub.token) +
                      '" data-hwid="' +
                      esc(d.hwid) +
                      '">Удалить</button>' +
                      "</div>"
                  )
                  .join("") +
                "</div>"
              : '<div style="color:#5c5f66;font-size:0.78rem;margin-top:4px;">Нет привязанных устройств</div>';

            return (
              "<tr>" +
              '<td><div class="adm-mono"><strong>' +
              esc(sub.token) +
              "</strong></div>" +
              "<div>" +
              esc(sub.label || "Без метки") +
              ' <span class="pill">' +
              esc(sub.source) +
              "</span></div></td>" +
              '<td><div><span class="pill ' +
              (sub.enabled && !exp ? "on" : "") +
              '">' +
              esc(statusText) +
              "</span></div>" +
              '<div style="font-size:0.78rem;color:#5c5f66;margin-top:4px;">До: ' +
              esc(fmtDate(sub.expire)) +
              "</div></td>" +
              '<td><div class="adm-mono">' +
              esc(fmtBytes(sub.download)) +
              "</div>" +
              '<button type="button" class="adm-btn sec xs" style="margin-top:6px;" data-act="reset-traffic" data-token="' +
              esc(sub.token) +
              '">Сбросить трафик</button></td>' +
              "<td><div>" +
              devs.length +
              " / " +
              (sub.deviceLimit === 0 ? "∞" : sub.deviceLimit) +
              "</div>" +
              devsHtml +
              (devs.length
                ? '<button type="button" class="adm-btn sec xs" style="margin-top:6px;" data-act="devs-clear" data-token="' +
                  esc(sub.token) +
                  '">Очистить устройства</button>'
                : "") +
              "</td>" +
              '<td><div class="adm-actions">' +
              '<button type="button" class="adm-btn sec xs" data-act="copy" data-token="' +
              esc(sub.token) +
              '">Копировать /sub</button>' +
              '<button type="button" class="adm-btn sec xs" data-act="edit" data-token="' +
              esc(sub.token) +
              '">Изменить</button>' +
              '<button type="button" class="adm-btn sec xs" data-act="toggle" data-token="' +
              esc(sub.token) +
              '">' +
              (sub.enabled ? "Отключить" : "Включить") +
              "</button>" +
              '<button type="button" class="adm-btn sec xs" data-act="extend" data-token="' +
              esc(sub.token) +
              '" data-days="30">+30 дн.</button>' +
              '<button type="button" class="adm-btn sec xs" data-act="extend" data-token="' +
              esc(sub.token) +
              '" data-days="90">+90 дн.</button>' +
              '<button type="button" class="adm-btn danger xs" data-act="delete" data-token="' +
              esc(sub.token) +
              '">Удалить</button>' +
              "</div></td>" +
              "</tr>"
            );
          })
          .join("");
      }

      async function loadList() {
        try {
          setStatus("Загрузка списка подписок...");
          const data = await apiCall("list");
          subsCache = Array.isArray(data.items) ? data.items : [];
          renderTable();
          setStatus("Загружено подписок: " + subsCache.length);
        } catch (err) {
          setStatus("Ошибка: " + err.message);
        }
      }

      saveKeyBtn.addEventListener("click", () => {
        setKey(keyInput.value.trim());
        loadList();
      });

      reloadListBtn.addEventListener("click", loadList);

      document.querySelectorAll("[data-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          currentFilter = btn.getAttribute("data-filter") || "all";
          renderTable();
        });
      });

      clearFormBtn.addEventListener("click", () => {
        document.getElementById("fToken").value = "";
        document.getElementById("fLabel").value = "";
        document.getElementById("fSource").value = "manual";
        document.getElementById("fDays").value = "30";
        document.getElementById("fLimit").value = "3";
        document.getElementById("fEnabled").value = "true";
      });

      saveSubBtn.addEventListener("click", async () => {
        try {
          const rawToken = document.getElementById("fToken").value.trim();
          const label = document.getElementById("fLabel").value.trim();
          const source = document.getElementById("fSource").value;
          const days = Math.max(0, Number(document.getElementById("fDays").value || 0));
          const deviceLimit = Math.max(0, Number(document.getElementById("fLimit").value || 0));
          const enabled = document.getElementById("fEnabled").value === "true";
          const nowSec = Math.floor(Date.now() / 1000);
          const expire = days > 0 ? nowSec + days * 86400 : 0;

          const existing = rawToken ? subsCache.find((s) => s.token === rawToken) : null;
          const payload = {
            token: rawToken || undefined,
            label,
            source,
            enabled,
            expire,
            deviceLimit,
            download: existing ? existing.download : 0,
            devices: existing ? existing.devices : [],
          };

          const res = await apiCall("save", payload);
          setStatus("Сохранена подписка: " + (res.item && res.item.token ? res.item.token : "OK"));
          await loadList();
        } catch (err) {
          setStatus("Ошибка сохранения: " + err.message);
        }
      });

      tbody.addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-act]");
        if (!btn) return;
        const act = btn.getAttribute("data-act");
        const token = btn.getAttribute("data-token");
        const sub = subsCache.find((s) => s.token === token);
        if (!sub) return;

        try {
          if (act === "copy") {
            const subUrl = location.origin + "/sub/" + encodeURIComponent(token);
            await navigator.clipboard.writeText(subUrl);
            setStatus("Скопировано: " + subUrl);
          } else if (act === "edit") {
            document.getElementById("fToken").value = sub.token;
            document.getElementById("fLabel").value = sub.label || "";
            document.getElementById("fSource").value = sub.source || "manual";
            document.getElementById("fLimit").value = String(sub.deviceLimit ?? 3);
            document.getElementById("fEnabled").value = String(sub.enabled !== false);
            const remDays = sub.expire
              ? Math.max(0, Math.ceil((sub.expire - Math.floor(Date.now() / 1000)) / 86400))
              : 0;
            document.getElementById("fDays").value = String(remDays);
            setStatus("Подписка " + token + " загружена в форму редактирования.");
          } else if (act === "toggle") {
            await apiCall("save", { ...sub, enabled: !sub.enabled });
            setStatus("Статус подписки " + token + " изменён.");
            await loadList();
          } else if (act === "extend") {
            const days = Number(btn.getAttribute("data-days") || 30);
            await apiCall("extend", { token, days });
            setStatus("Подписка " + token + " продлена на " + days + " дн.");
            await loadList();
          } else if (act === "reset-traffic") {
            await apiCall("save", { ...sub, download: 0 });
            setStatus("Трафик подписки " + token + " сброшен.");
            await loadList();
          } else if (act === "devs-clear") {
            await apiCall("devices-clear", { token });
            setStatus("Устройства подписки " + token + " очищены.");
            await loadList();
          } else if (act === "dev-del") {
            const hwid = btn.getAttribute("data-hwid");
            await apiCall("device-delete", { token, hwid });
            setStatus("Устройство " + hwid + " удалено.");
            await loadList();
          } else if (act === "delete") {
            await apiCall("delete", { token });
            setStatus("Подписка " + token + " удалена.");
            await loadList();
          }
        } catch (err) {
          setStatus("Ошибка операции: " + err.message);
        }
      });

      if (getKey()) {
        loadList();
      }
    })();
  </script>
</body>
</html>`;
}

async function readJsonBody(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}

export async function handleAdminRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isApi = path.startsWith("/adminn/api/") || path.startsWith("/api/admin/");

  if (!isApi && (path === "/adminn" || path === "/api/admin")) {
    const css = await getAdminCss();
    const initialKey = isAuthorized(request, env) ? getProvidedKey(request) : "";
    return new Response(renderAdminHtml(css, initialKey), {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!isApi) {
    return new Response("Not Found", { status: 404 });
  }

  if (!isAuthorized(request, env)) {
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  const kv = env?.SUBS_KV;
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") {
    return jsonResponse({ ok: false, error: "SUBS_KV is not configured" }, 500);
  }

  const action = path.replace(/^\/(adminn\/api|api\/admin)\//, "");

  if (action === "list" && (request.method === "GET" || request.method === "POST")) {
    const items = await listSubscriptions(kv);
    return jsonResponse({ ok: true, items });
  }

  const body = await readJsonBody(request);
  if (body === null) {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const token = normalizeToken(body.token || url.searchParams.get("token")) || (action === "save" ? generateToken() : "");

  if (action === "save" && request.method === "POST") {
    const existingRaw = await kv.get(`sub:${token}`);
    const existing = parseSubRecord(existingRaw, token);
    const nowSec = Math.floor(Date.now() / 1000);

    const expireNum = Number(body.expire ?? (existing ? existing.expire : 0));
    const expire =
      Number.isFinite(expireNum) && expireNum > 0
        ? expireNum > 1e12
          ? Math.floor(expireNum / 1000)
          : Math.floor(expireNum)
        : 0;

    const downloadNum = Number(body.download ?? (existing ? existing.download : 0));
    const limitNum = Number(body.deviceLimit ?? (existing ? existing.deviceLimit : 3));

    const record = {
      token,
      label: typeof body.label === "string" ? body.label.trim() : existing?.label || "",
      source: body.source === "telegram" ? "telegram" : existing?.source || "manual",
      enabled: typeof body.enabled === "boolean" ? body.enabled : existing?.enabled !== false,
      expire,
      download: Number.isFinite(downloadNum) && downloadNum >= 0 ? Math.floor(downloadNum) : 0,
      deviceLimit: Number.isFinite(limitNum) && limitNum >= 0 ? Math.floor(limitNum) : 3,
      devices: Array.isArray(body.devices)
        ? body.devices
        : Array.isArray(existing?.devices)
        ? existing.devices
        : [],
      createdAt: existing?.createdAt || nowSec,
      updatedAt: nowSec,
    };

    await kv.put(`sub:${token}`, JSON.stringify(record));
    return jsonResponse({ ok: true, item: record });
  }

  if (!token) {
    return jsonResponse({ ok: false, error: "Token is required" }, 400);
  }

  const kvKey = `sub:${token}`;
  const current = parseSubRecord(await kv.get(kvKey), token);

  if (action === "extend" && request.method === "POST") {
    if (!current) {
      return jsonResponse({ ok: false, error: "Subscription not found" }, 404);
    }
    const days = Math.max(1, Number(body.days || 30));
    const nowSec = Math.floor(Date.now() / 1000);
    const baseTime = current.expire && current.expire > nowSec ? current.expire : nowSec;
    current.expire = baseTime + days * 86400;
    current.enabled = true;
    current.updatedAt = nowSec;
    await kv.put(kvKey, JSON.stringify(current));
    return jsonResponse({ ok: true, item: current });
  }

  if (action === "delete" && request.method === "POST") {
    if (typeof kv.delete === "function") {
      await kv.delete(kvKey);
    } else {
      await kv.put(kvKey, "");
    }
    return jsonResponse({ ok: true, deleted: token });
  }

  if (action === "device-delete" && request.method === "POST") {
    if (!current) {
      return jsonResponse({ ok: false, error: "Subscription not found" }, 404);
    }
    const targetHwid = String(body.hwid || "").trim();
    if (!targetHwid) {
      return jsonResponse({ ok: false, error: "hwid is required" }, 400);
    }
    current.devices = (current.devices || []).filter((d) => String(d.hwid) !== targetHwid);
    current.updatedAt = Math.floor(Date.now() / 1000);
    await kv.put(kvKey, JSON.stringify(current));
    return jsonResponse({ ok: true, item: current });
  }

  if (action === "devices-clear" && request.method === "POST") {
    if (!current) {
      return jsonResponse({ ok: false, error: "Subscription not found" }, 404);
    }
    current.devices = [];
    current.updatedAt = Math.floor(Date.now() / 1000);
    await kv.put(kvKey, JSON.stringify(current));
    return jsonResponse({ ok: true, item: current });
  }

  return jsonResponse({ ok: false, error: "Unknown admin action" }, 404);
}