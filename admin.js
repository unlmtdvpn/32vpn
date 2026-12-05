const BRAND_NAME = "wlvpn";
const BRAND_TITLE = "WLVPN";
const SERVICE_DESCRIPTION = "wlvpn - быстрый и стабильный сервис. Сервера работают на мобильной связи.";
const DEFAULT_DEVICE_LIMIT = 6;
const DEFAULT_PUBLIC_URL = "https://wlnew.wlhosting.workers.dev";
const adminMemoryStore = new Map();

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

async function adminGet(kv, key, type) {
  try {
    if (kv && typeof kv.get === "function") {
      return await kv.get(key, type ? { type } : undefined);
    }
  } catch (e) {}
  const raw = adminMemoryStore.get(key);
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

async function adminPut(kv, key, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  adminMemoryStore.set(key, serialized);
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

function renderAdminHtml() {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${BRAND_TITLE} — Админ-панель</title>
  <style>
    body {
      margin: 0;
      padding: 20px;
      background: #07090d;
      color: #f3f4f6;
      font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .wrap { max-width: 780px; margin: 0 auto; }
    .card {
      background: #11161f;
      border: 1px solid #1f2937;
      border-radius: 14px;
      padding: 18px;
      margin-bottom: 14px;
    }
    h1 { margin: 0 0 6px; font-size: 20px; }
    .sub { color: #9ca3af; margin: 0 0 14px; }
    input, textarea, button {
      font: inherit;
      color: inherit;
      background: #090c11;
      border: 1px solid #283244;
      border-radius: 8px;
      padding: 8px 10px;
    }
    input, textarea { width: 100%; margin-bottom: 10px; }
    textarea { min-height: 110px; font-family: ui-monospace, monospace; }
    button { background: #38bdf8; color: #061018; border: none; font-weight: 700; cursor: pointer; }
    pre {
      background: #07090d;
      border: 1px solid #1f2937;
      border-radius: 10px;
      padding: 12px;
      overflow: auto;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>${BRAND_TITLE} — Управление подписками</h1>
      <p class="sub">${SERVICE_DESCRIPTION} · Лимит устройств по умолчанию: ${DEFAULT_DEVICE_LIMIT}</p>
      <label>Ключ доступа (Admin Key)</label>
      <input id="adminKey" type="password" placeholder="Введите ADMIN_KEY">
      <label>Токен подписки</label>
      <input id="token" type="text" placeholder="например: abc123token">
      <label>Срок действия (timestamp в мс или секундах, или ISO-дата)</label>
      <input id="expiresAt" type="text" placeholder="например: 1800000000 или 2027-01-01T00:00:00Z">
      <label>Лимит устройств (по умолчанию ${DEFAULT_DEVICE_LIMIT})</label>
      <input id="maxDevices" type="number" value="${DEFAULT_DEVICE_LIMIT}" min="1" max="50">
      <label>Конфиги (по одной ссылке на строку)</label>
      <textarea id="configs" placeholder="vless://..."></textarea>
      <button id="saveBtn">Сохранить подписку</button>
      <button id="loadBtn" style="margin-left:8px;background:#1f2937;color:#f3f4f6">Загрузить</button>
    </div>
    <div class="card">
      <strong>Ответ</strong>
      <pre id="out">Готово</pre>
    </div>
  </div>
  <script>
    const out = document.getElementById("out");
    function headers() {
      return {
        "Content-Type": "application/json",
        "X-Admin-Key": document.getElementById("adminKey").value.trim(),
      };
    }
    document.getElementById("saveBtn").onclick = async () => {
      const token = document.getElementById("token").value.trim();
      const expiresAt = document.getElementById("expiresAt").value.trim();
      const maxDevices = Number(document.getElementById("maxDevices").value || ${DEFAULT_DEVICE_LIMIT});
      const configs = document.getElementById("configs").value
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/admin/sub", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ token, expiresAt, maxDevices, configs }),
      });
      out.textContent = await res.text();
    };
    document.getElementById("loadBtn").onclick = async () => {
      const token = encodeURIComponent(document.getElementById("token").value.trim());
      const res = await fetch("/api/admin/sub?token=" + token, { headers: headers() });
      out.textContent = await res.text();
    };
  </script>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/admin") {
      return new Response(renderAdminHtml(), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    if (url.pathname.startsWith("/api/admin")) {
      const expectedKey = env?.ADMIN_KEY || "";
      const providedKey = request.headers.get("X-Admin-Key") || "";
      if (!expectedKey || providedKey !== expectedKey) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }

      const kv = getKv(env);

      if (request.method === "GET" && url.pathname === "/api/admin/sub") {
        const token = (url.searchParams.get("token") || "").trim();
        if (!token) {
          return new Response(JSON.stringify({ error: "Missing token" }), { status: 400 });
        }
        const raw = await adminGet(kv, `sub:${token}`, "json");
        if (!raw) {
          return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
        }
        const subUrl = `${DEFAULT_PUBLIC_URL}/sub/${token}`;
        return new Response(
          JSON.stringify({
            brand: BRAND_NAME,
            description: SERVICE_DESCRIPTION,
            subUrl,
            sub: { ...raw, subUrl, maxDevices: normalizeDeviceLimit(raw.maxDevices) },
          }, null, 2),
          { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }

      if (request.method === "POST" && url.pathname === "/api/admin/sub") {
        const body = await request.json();
        const token = String(body.token || "").trim();
        if (!token) {
          return new Response(JSON.stringify({ error: "Token is required" }), { status: 400 });
        }

        const existing = (await adminGet(kv, `sub:${token}`, "json")) || {};
        const maxDevices = normalizeDeviceLimit(body.maxDevices ?? existing.maxDevices);
        const devices = Array.isArray(body.devices)
          ? body.devices
          : Array.isArray(existing.devices)
            ? existing.devices
            : [];

        const subUrl = `${DEFAULT_PUBLIC_URL}/sub/${token}`;
        const record = {
          ...existing,
          token,
          subUrl,
          brand: BRAND_NAME,
          description: SERVICE_DESCRIPTION,
          expiresAt: body.expiresAt ?? existing.expiresAt ?? null,
          maxDevices,
          devices,
          hwidList: devices,
          configs: Array.isArray(body.configs) ? body.configs : (existing.configs || []),
          updatedAt: new Date().toISOString(),
        };

        await adminPut(kv, `sub:${token}`, JSON.stringify(record));
        return new Response(JSON.stringify({ ok: true, subUrl, sub: record }, null, 2), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};