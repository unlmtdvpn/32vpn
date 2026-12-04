// ============================================================
// АДМИН-ПАНЕЛЬ ПОДПИСОК (совместимая с _worker.js и биндом KV)
// ============================================================

function getProvidedKey(request) {
  const url = new URL(request.url);
  const qKey = (url.searchParams.get("key") || "").trim();
  if (qKey) return qKey;

  const hKey = (request.headers.get("x-admin-key") || "").trim();
  if (hKey) return hKey;

  const cookie = request.headers.get("cookie") || "";
  for (const part of cookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === "admin_key") {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return "";
}

function isAuthorized(request, env) {
  const secret = typeof env?.ADMIN_SECRET === "string" ? env.ADMIN_SECRET.trim() : "";
  if (!secret) return true;
  return getProvidedKey(request) === secret;
}

function jsonRes(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function sanitizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/^sub:/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function genToken() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const buf = new Uint8Array(12);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < buf.length; i++) out += chars[buf[i] % chars.length];
  return out;
}

function resolveKv(request, env) {
  const url = new URL(request.url);
  const bindingName = (url.searchParams.get("kv") || env?.KV_BINDING || "KV").trim() || "KV";
  const candidate = env && typeof env === "object" ? env[bindingName] : null;
  const fallback =
    candidate && typeof candidate.get === "function"
      ? candidate
      : env?.KV && typeof env.KV.get === "function"
      ? env.KV
      : env?.SUBS_KV && typeof env.SUBS_KV.get === "function"
      ? env.SUBS_KV
      : null;

  return {
    kv: fallback,
    bindingName: candidate && typeof candidate.get === "function" ? bindingName : env?.KV ? "KV" : bindingName,
    ready: Boolean(fallback && typeof fallback.get === "function" && typeof fallback.put === "function"),
  };
}

function normalizeSub(raw, token) {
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

  const cleanToken = sanitizeToken(obj.token || token);
  if (!cleanToken) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const expRaw = Number(obj.expire ?? obj.expiresAt ?? 0);
  const expire =
    Number.isFinite(expRaw) && expRaw > 0
      ? expRaw > 1e12
        ? Math.floor(expRaw / 1000)
        : Math.floor(expRaw)
      : 0;

  const dlRaw = Number(obj.download ?? obj.usedBytes ?? obj.used ?? 0);
  const limRaw = Number(obj.deviceLimit ?? 6);

  return {
    token: cleanToken,
    name: typeof obj.name === "string" ? obj.name : typeof obj.label === "string" ? obj.label : "",
    label: typeof obj.label === "string" ? obj.label : "",
    source: obj.source === "telegram" ? "telegram" : "manual",
    enabled: obj.enabled !== false,
    expire,
    download: Number.isFinite(dlRaw) && dlRaw >= 0 ? Math.floor(dlRaw) : 0,
    deviceLimit: Number.isFinite(limRaw) && limRaw >= 0 ? Math.floor(limRaw) : 6,
    devices: Array.isArray(obj.devices) ? obj.devices : [],
    createdAt: Number(obj.createdAt) || nowSec,
    updatedAt: Number(obj.updatedAt) || nowSec,
  };
}

async function listSubs(kv) {
  const list = [];
  let cursor = undefined;
  do {
    const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
    for (const k of page.keys || []) {
      const tok = sanitizeToken(k.name);
      if (!tok) continue;
      const raw = await kv.get(k.name);
      const item = normalizeSub(raw, tok);
      if (item) list.push(item);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return list;
}

async function readBody(request) {
  try {
    const text = await request.text();
    return text ? JSON.parse(text) : {};
  } catch (_) {
    return null;
  }
}

function renderHtml(initialKey, initialKv) {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WLVPN — Админка</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #0b0f17;
      color: #f1f5f9;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .wrap { max-width: 920px; margin: 0 auto; display: grid; gap: 16px; }
    .bar, .box, .row {
      background: #141c2b;
      border: 1px solid #26334d;
      border-radius: 12px;
      padding: 14px;
    }
    .bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
    .group { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    input, button {
      font: inherit;
      border-radius: 8px;
      border: 1px solid #2e3d5c;
      padding: 8px 12px;
      background: #0c111b;
      color: #f1f5f9;
    }
    button { cursor: pointer; font-weight: 600; background: #1d2940; }
    button:hover { border-color: #60a5fa; }
    button.pri { background: #2563eb; border-color: #2563eb; color: #fff; }
    button.warn { border-color: #f59e0b; color: #fbbf24; }
    button.del { border-color: #ef4444; color: #f87171; }
    .list { display: grid; gap: 10px; }
    .row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
    .id { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; font-size: 15px; }
    .sub { font-size: 13px; color: #94a3b8; margin-top: 4px; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 99px;
      font-size: 12px;
      border: 1px solid #334155;
      margin-left: 8px;
    }
    .pill.ok { color: #34d399; border-color: #059669; }
    .pill.off { color: #f87171; border-color: #dc2626; }
    .msg { font-size: 13px; color: #93c5fd; min-height: 18px; }
    .err { color: #f87171; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="bar">
      <strong>WLVPN</strong>
      <div class="group">
        <input id="keyInput" type="password" placeholder="ADMIN_SECRET" value="${String(initialKey || "").replaceAll('"', "&quot;")}" />
        <input id="kvInput" type="text" placeholder="KV binding" value="${String(initialKv || "KV").replaceAll('"', "&quot;")}" style="width:130px" />
        <button id="saveCfgBtn" type="button">Сохранить KV / ключ</button>
        <button id="createBtn" type="button" class="pri">Создать подписку</button>
      </div>
    </div>

    <div class="msg" id="msg"></div>
    <div class="list" id="list">Загрузка...</div>
  </div>

  <script>
    (function () {
      const keyInput = document.getElementById("keyInput");
      const kvInput = document.getElementById("kvInput");
      const saveCfgBtn = document.getElementById("saveCfgBtn");
      const createBtn = document.getElementById("createBtn");
      const listEl = document.getElementById("list");
      const msgEl = document.getElementById("msg");

      try {
        if (!keyInput.value) keyInput.value = sessionStorage.getItem("wl_adm_key") || "";
        if (!kvInput.value) kvInput.value = sessionStorage.getItem("wl_adm_kv") || "KV";
      } catch (_) {}

      function getKey() { return (keyInput.value || "").trim(); }
      function getKv() { return (kvInput.value || "KV").trim() || "KV"; }

      function persistCfg() {
        const k = getKey();
        const v = getKv();
        try {
          sessionStorage.setItem("wl_adm_key", k);
          sessionStorage.setItem("wl_adm_kv", v);
        } catch (_) {}
        document.cookie = "admin_key=" + encodeURIComponent(k) + "; path=/; SameSite=Lax";
      }

      function setMsg(text, isErr) {
        msgEl.textContent = text || "";
        msgEl.className = "msg" + (isErr ? " err" : "");
      }

      function esc(s) {
        return String(s ?? "")
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;");
      }

      function daysLeft(expireSec) {
        if (!expireSec) return "∞";
        const diff = Math.ceil((expireSec - Math.floor(Date.now() / 1000)) / 86400);
        return diff > 0 ? diff + " дн." : "0 дн.";
      }

      async function api(action, payload) {
        const q = new URLSearchParams();
        if (getKey()) q.set("key", getKey());
        if (getKv()) q.set("kv", getKv());
        const res = await fetch("/admin2026/api/" + action + "?" + q.toString(), {
          method: payload ? "POST" : "GET",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": getKey(),
          },
          body: payload ? JSON.stringify(payload) : undefined,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          throw new Error(data.error || ("HTTP " + res.status));
        }
        return data;
      }

      function render(items) {
        if (!items.length) {
          listEl.innerHTML = '<div class="box">Подписок нет</div>';
          return;
        }
        listEl.innerHTML = items.map((s) => {
          const active = s.enabled !== false && (!s.expire || s.expire > Math.floor(Date.now() / 1000));
          return (
            '<div class="row" data-token="' + esc(s.token) + '">' +
              '<div>' +
                '<div class="id">ID: ' + esc(s.token) +
                  '<span class="pill ' + (active ? "ok" : "off") + '">' + (s.enabled !== false ? (active ? "Активна" : "Истекла") : "Заблокирована") + "</span>" +
                "</div>" +
                '<div class="sub">Осталось: ' + esc(daysLeft(s.expire)) + " · Устройств: " + (s.devices ? s.devices.length : 0) + "/" + (s.deviceLimit || 6) + "</div>" +
              "</div>" +
              '<div class="group">' +
                '<button type="button" data-act="add7">+7 дн.</button>' +
                '<button type="button" data-act="add30">+30 дн.</button>' +
                '<button type="button" class="warn" data-act="sub7">-7 дн.</button>' +
                '<button type="button" class="warn" data-act="toggle">' + (s.enabled !== false ? "Заблокировать" : "Разблокировать") + "</button>" +
                '<button type="button" class="del" data-act="del">Удалить</button>' +
              "</div>" +
            "</div>"
          );
        }).join("");
      }

      async function load() {
        try {
          persistCfg();
          const data = await api("list");
          render(data.items || []);
          setMsg("KV: " + (data.kvBinding || getKv()) + " · Подписок: " + ((data.items || []).length));
        } catch (err) {
          setMsg(err.message, true);
        }
      }

      saveCfgBtn.addEventListener("click", load);

      createBtn.addEventListener("click", async () => {
        try {
          const daysRaw = prompt("Срок действия в днях (0 = бессрочно):", "30");
          if (daysRaw === null) return;
          const days = Math.max(0, Number(daysRaw) || 0);
          const nowSec = Math.floor(Date.now() / 1000);
          const expire = days > 0 ? nowSec + days * 86400 : 0;
          await api("save", { enabled: true, expire, deviceLimit: 6, download: 0, devices: [] });
          setMsg("Подписка создана");
          await load();
        } catch (err) {
          setMsg(err.message, true);
        }
      });

      listEl.addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-act]");
        if (!btn) return;
        const row = btn.closest("[data-token]");
        const token = row ? row.getAttribute("data-token") : "";
        if (!token) return;
        const act = btn.getAttribute("data-act");

        try {
          if (act === "add7") await api("days", { token, deltaDays: 7 });
          if (act === "add30") await api("days", { token, deltaDays: 30 });
          if (act === "sub7") await api("days", { token, deltaDays: -7 });
          if (act === "toggle") await api("toggle", { token });
          if (act === "del") {
            if (!confirm("Удалить подписку " + token + "?")) return;
            await api("delete", { token });
          }
          await load();
        } catch (err) {
          setMsg(err.message, true);
        }
      });

      load();
    })();
  </script>
</body>
</html>`;
}

export async function handleAdminRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isApi = path.startsWith("/admin2026/api/") || path.startsWith("/adminn/api/");

  if (!isApi && (path === "/admin2026" || path === "/adminn")) {
    const qKey = url.searchParams.get("key");
    const { bindingName } = resolveKv(request, env);
    const headers = {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    };
    if (qKey) {
      headers["Set-Cookie"] = `admin_key=${encodeURIComponent(qKey)}; Path=/; SameSite=Lax`;
    }
    return new Response(renderHtml(qKey || "", bindingName), { status: 200, headers });
  }

  if (!isApi) {
    return new Response("Not Found", { status: 404 });
  }

  if (!isAuthorized(request, env)) {
    return jsonRes({ ok: false, error: "Unauthorized" }, 401);
  }

  const { kv, bindingName, ready } = resolveKv(request, env);
  if (!ready) {
    return jsonRes({ ok: false, error: `KV binding "${bindingName}" is not available` }, 500);
  }

  const action = path.replace(/^\/(admin2026|adminn)\/api\//, "");

  if (action === "list" && (request.method === "GET" || request.method === "POST")) {
    const items = await listSubs(kv);
    return jsonRes({ ok: true, kvBinding: bindingName, items });
  }

  const body = await readBody(request);
  if (body === null) {
    return jsonRes({ ok: false, error: "Invalid JSON" }, 400);
  }

  const nowSec = Math.floor(Date.now() / 1000);

  if (action === "save" && request.method === "POST") {
    const token = sanitizeToken(body.token) || genToken();
    const key = `sub:${token}`;
    const existing = normalizeSub(await kv.get(key), token);
    const record = {
      token,
      name: existing?.name || token,
      label: existing?.label || token,
      source: existing?.source || "manual",
      enabled: typeof body.enabled === "boolean" ? body.enabled : existing ? existing.enabled : true,
      expire:
        body.expire !== undefined
          ? Math.max(0, Math.floor(Number(body.expire) || 0))
          : existing?.expire || 0,
      download:
        body.download !== undefined
          ? Math.max(0, Math.floor(Number(body.download) || 0))
          : existing?.download || 0,
      deviceLimit:
        body.deviceLimit !== undefined
          ? Math.max(0, Math.floor(Number(body.deviceLimit) || 0))
          : existing?.deviceLimit ?? 6,
      devices: Array.isArray(body.devices) ? body.devices : existing?.devices || [],
      createdAt: existing?.createdAt || nowSec,
      updatedAt: nowSec,
    };
    await kv.put(key, JSON.stringify(record));
    return jsonRes({ ok: true, kvBinding: bindingName, item: record });
  }

  const token = sanitizeToken(body.token);
  if (!token) {
    return jsonRes({ ok: false, error: "Token required" }, 400);
  }

  const key = `sub:${token}`;
  const current = normalizeSub(await kv.get(key), token);

  if (action === "delete" && request.method === "POST") {
    if (typeof kv.delete === "function") {
      await kv.delete(key);
    } else {
      await kv.put(key, "");
    }
    return jsonRes({ ok: true, kvBinding: bindingName, deleted: token });
  }

  if (!current) {
    return jsonRes({ ok: false, error: "Subscription not found" }, 404);
  }

  if (action === "days" && request.method === "POST") {
    const deltaDays = Number(body.deltaDays || 0);
    const base = current.expire > nowSec ? current.expire : nowSec;
    current.expire = Math.max(0, base + Math.floor(deltaDays * 86400));
    if (current.expire > nowSec) current.enabled = true;
    current.updatedAt = nowSec;
    await kv.put(key, JSON.stringify(current));
    return jsonRes({ ok: true, kvBinding: bindingName, item: current });
  }

  if (action === "toggle" && request.method === "POST") {
    current.enabled = current.enabled === false ? true : false;
    current.updatedAt = nowSec;
    await kv.put(key, JSON.stringify(current));
    return jsonRes({ ok: true, kvBinding: bindingName, item: current });
  }

  return jsonRes({ ok: false, error: "Unknown action" }, 404);
}