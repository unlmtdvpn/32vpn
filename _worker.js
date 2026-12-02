import { LANDING_HTML, PANEL_HTML, subscriptionPage } from "./site.js";
import { ADMIN_HTML, devicesSection } from "./admin.js";
import { SERVERS, getFullServerConfigs } from "./servers.js";
import { handleTelegramUpdate, scheduled as botScheduled } from "./bot.js";

const DEFAULT_BOT_TOKEN = "9015410034:AAFrVSNV2Mi_RDhEq-FXDRPFk0g7dLjDuUE";
const ALLOWED_UA = /happ|incy/i;

const ADMIN_PATH = "/admin2026";
const DEAD_NAME = "⛔ Подписка истекла/отключена";
const LIMIT_NAME = "📵 Лимит устройств";
const BLOCKED_DEVICE_NAME = "🔒 Устройство заблокировано";
const DEFAULT_DEVICE_LIMIT = 6;

const HTML_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-cache"
};

function normalizeEnv(rawEnv) {
  const env = { ...(rawEnv || {}) };
  env.SUBS = env.SUBS || env.KV || null;
  env.KV = env.KV || env.SUBS || null;
  if (!env.BOT_TOKEN) {
    env.BOT_TOKEN = DEFAULT_BOT_TOKEN;
  }
  return env;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function jsonResponse(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extra
    }
  });
}

function clientResponse(servers, userinfo, updateHours) {
  const normalizedServers = (Array.isArray(servers) ? servers : []).map((srv, idx) => {
    const obj = srv && typeof srv === "object" ? srv : {};
    const outbounds = Array.isArray(obj.outbounds) ? obj.outbounds : [];
    const primaryOb = outbounds.find((o) => o && (o.protocol === "vless" || o.protocol === "hysteria" || o.protocol === "vmess" || o.protocol === "trojan" || o.protocol === "shadowsocks")) || outbounds[0] || {};
    const vnextFirst = primaryOb?.settings?.vnext?.[0] || null;
    const resolvedAddress = obj.address || vnextFirst?.address || primaryOb?.settings?.address || "127.0.0.1";
    const resolvedPort = Number(obj.port || vnextFirst?.port || primaryOb?.settings?.port || 443) || 443;
    const resolvedProtocol = obj.protocol || primaryOb?.protocol || "vless";
    const fallbackRemark =
      obj.remarks ||
      obj.name ||
      primaryOb?.tag ||
      `Сервер #${idx + 1}`;

    return {
      ...obj,
      remarks: fallbackRemark,
      name: obj.name || fallbackRemark,
      address: resolvedAddress,
      port: resolvedPort,
      protocol: resolvedProtocol,
      meta: {
        ...(obj.meta && typeof obj.meta === "object" ? obj.meta : {}),
        serverDescription: "WLVPN",
        serverName: obj.meta?.serverName || fallbackRemark,
        name: obj.meta?.name || fallbackRemark
      }
    };
  });

  return new Response(JSON.stringify(normalizedServers, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": String(updateHours),
      "Subscription-Userinfo": userinfo,
      "announce": "wlvpn — быстрый и стабильный VPN сервис. Получить бесплатные дни @snokyu",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

async function fetchWithTimeout(url, options, timeout = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildHeaders(ua) {
  return {
    "User-Agent": ua,
    "Accept": "*/*",
    "X-Hwid": HWID
  };
}

async function fetchSubscription(url) {
  for (const ua of USER_AGENTS) {
    const res = await fetchWithTimeout(url, { headers: buildHeaders(ua), cf: { cacheTtl: 0 } }, 8000);
    if (res && res.ok) {
      const body = await res.text();
      if (body && body.trim()) {
        return {
          body,
          ua,
          userinfo: res.headers.get("Subscription-Userinfo") || ""
        };
      }
    }
  }
  return null;
}

function decodeBase64(str) {
  const clean = str.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function extractConfigs(body) {
  const text = body.trim();
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const json = JSON.parse(text);
      return { type: "json", configs: Array.isArray(json) ? json : [json] };
    } catch (_) {}
  }

  let plain = text;
  if (!text.includes("://")) {
    try {
      plain = decodeBase64(text);
    } catch (_) {}
  }

  const links = plain
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => LINK_RE.test(l));
  return { type: "links", configs: links };
}

function parseVlessToJson(urlStr) {
  try {
    const parsed = new URL(urlStr);
    const params = parsed.searchParams;
    const remarkName = parsed.hash ? decodeURIComponent(parsed.hash.slice(1)).replace(/\+/g, " ") : "⚡ Сервер";

    const ob = {
      tag: "proxy",
      protocol: "vless",
      settings: {
        vnext: [
          {
            address: parsed.hostname,
            port: parseInt(parsed.port, 10) || 443,
            users: [
              {
                id: parsed.username,
                encryption: "none",
                flow: params.get("flow") || ""
              }
            ]
          }
        ]
      },
      streamSettings: {
        network: params.get("type") || "tcp",
        security: params.get("security") || "reality",
        realitySettings: {
          serverName: params.get("sni") || parsed.hostname,
          publicKey: params.get("pbk") || "",
          shortId: params.get("sid") || "",
          fingerprint: params.get("fp") || "chrome"
        }
      }
    };

    const netType = params.get("type") || "tcp";
    if (netType === "xhttp") {
      ob.streamSettings.xhttpSettings = {
        mode: "auto",
        path: params.get("path") || "/"
      };
    } else if (netType === "grpc") {
      ob.streamSettings.grpcSettings = {
        serviceName: params.get("serviceName") || "",
        authority: "",
        multiMode: false
      };
    }

    return {
      dns: { servers: ["1.1.1.1", "1.0.0.1"], queryStrategy: "UseIP" },
      routing: { domainStrategy: "AsIs" },
      inbounds: [
        {
          tag: "socks",
          port: 10808,
          listen: "127.0.0.1",
          protocol: "socks",
          settings: { udp: true, auth: "noauth" }
        }
      ],
      outbounds: [ob],
      remarks: remarkName
    };
  } catch (_) {
    return null;
  }
}

async function handleGet(url) {
  const jsonHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-cache",
    "Access-Control-Allow-Origin": "*"
  };

  if (GET_TOKEN && url.searchParams.get("token") !== GET_TOKEN) {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: jsonHeaders });
  }

  const custom = (url.searchParams.get("url") || "").trim();
  if (custom && !/^https?:\/\//i.test(custom)) {
    return new Response(JSON.stringify({ error: "Нужна ссылка http(s)://..." }), { status: 400, headers: jsonHeaders });
  }

  const sub = await fetchSubscription(custom || SOURCE_URL);
  if (!sub) {
    return new Response(JSON.stringify({ error: "Источник не отдал подписку" }), { status: 502, headers: jsonHeaders });
  }

  const { type, configs } = extractConfigs(sub.body);
  const wantFull = url.searchParams.get("full") === "1" || url.searchParams.get("raw") === "1";
  const remarkFilter = (url.searchParams.get("remark") || "").trim();
  const tagFilter = (url.searchParams.get("tag") || "").trim();

  if (wantFull || remarkFilter || tagFilter) {
    const fullConfigs = getFullServerConfigs({ remark: remarkFilter, tag: tagFilter });
    return new Response(
      JSON.stringify(
        {
          count: fullConfigs.length,
          configs: fullConfigs
        },
        null,
        2
      ),
      { status: 200, headers: jsonHeaders }
    );
  }

  if (url.searchParams.get("format") !== "text" || type === "json") {
    const items =
      type === "links"
        ? configs.map((link) => ({ link, config: link.startsWith("vless://") ? parseVlessToJson(link) : null }))
        : configs;

    return new Response(
      JSON.stringify(
        {
          userAgent: sub.ua,
          userinfo: sub.userinfo,
          type,
          count: items.length,
          configs: items
        },
        null,
        2
      ),
      { status: 200, headers: jsonHeaders }
    );
  }

  return new Response(configs.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Subscription-Userinfo": sub.userinfo,
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function getStore(env) {
  return env?.SUBS || env?.KV || null;
}

async function getSub(env, token) {
  const kv = getStore(env);
  if (!kv || !/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  return kv.get("sub:" + token, "json");
}

async function listSubs(env) {
  const kv = getStore(env);
  if (!kv) return [];
  const keys = [];
  let cursor;
  do {
    const res = await kv.list({ prefix: "sub:", cursor });
    keys.push(...(res.keys || []));
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);

  const items = await Promise.all(
    keys.map(async (k) => {
      const v = await kv.get(k.name, "json");
      return v ? { token: k.name.slice(4), ...v } : null;
    })
  );
  return items.filter(Boolean).sort((a, b) => (b.created || 0) - (a.created || 0));
}

function subStatus(sub) {
  if (!sub.enabled) return "disabled";
  if (sub.expire && sub.expire * 1000 < Date.now()) return "expired";
  if (sub.total && (sub.used || 0) >= sub.total) return "limit";
  return "active";
}

function subUserinfo(sub) {
  return (
    "upload=0; download=" +
    Math.round(sub.used || 0) +
    "; total=" +
    Math.round(sub.total || 0) +
    "; expire=" +
    Math.round(sub.expire || 0)
  );
}

function deviceLimitOf(sub) {
  return Number.isFinite(sub.deviceLimit) ? sub.deviceLimit : DEFAULT_DEVICE_LIMIT;
}

function readDevice(request) {
  const h = request.headers;
  const hwid = (h.get("x-hwid") || "").trim().slice(0, 128);
  if (!hwid) return null;
  const ua = (h.get("user-agent") || "").slice(0, 160);
  const app = /incy/i.test(ua) ? "INCY" : /happ/i.test(ua) ? "Happ" : "Другое";
  const rawOs = ((h.get("x-device-os") || "") + " " + ua).toLowerCase();
  const os = rawOs.includes("android")
    ? "Android"
    : /ios|iphone|ipad|darwin/.test(rawOs)
    ? "iOS"
    : (h.get("x-device-os") || "").trim().slice(0, 30);

  return {
    hwid,
    ua,
    app,
    os,
    model: (h.get("x-device-model") || "").trim().slice(0, 60),
    osVer: (h.get("x-ver-os") || "").trim().slice(0, 30)
  };
}

function deadServer(name = DEAD_NAME) {
  return {
    remarks: name,
    meta: { serverDescription: "wlvpn" },
    log: { loglevel: "none" },
    inbounds: [
      {
        tag: "socks",
        port: 10808,
        listen: "127.0.0.1",
        protocol: "socks",
        settings: { udp: true, auth: "noauth" }
      }
    ],
    outbounds: [
      {
        tag: "proxy",
        protocol: "vless",
        settings: {
          vnext: [
            {
              address: "127.0.0.1",
              port: 1,
              users: [{ id: "00000000-0000-0000-0000-000000000000", encryption: "none", flow: "" }]
            }
          ]
        },
        streamSettings: { network: "tcp", security: "none" }
      }
    ],
    routing: {
      domainStrategy: "AsIs",
      rules: [{ type: "field", network: "tcp,udp", outboundTag: "proxy" }]
    }
  };
}

function cleanUsername(raw) {
  if (!raw) return null;
  const s = String(raw).trim().replace(/^@+/, "").toLowerCase();
  return /^[a-z0-9_]{3,32}$/.test(s) ? s : null;
}

async function lookupUsernameById(env, rawId) {
  const id = String(rawId || "").trim();
  if (!/^-?\d{4,20}$/.test(id)) {
    return { ok: false, id, error: "Укажите корректный числовой Telegram ID" };
  }
  const kv = getStore(env);
  if (!kv) {
    return { ok: false, id, error: "Не подключено хранилище KV (SUBS)" };
  }

  const profile = await kv.get(`tg_user:${id}`, "json");
  let username = cleanUsername(profile?.username);
  let firstName = profile?.first_name || "";

  if (!username) {
    const token = await kv.get(`tg:${id}`);
    if (token) {
      const sub = await kv.get(`sub:${token}`, "json");
      username = cleanUsername(sub?.username);
      if (!firstName && sub?.name && !sub.name.startsWith("@") && !sub.name.startsWith("ID ")) {
        firstName = sub.name;
      }
    }
  }

  return {
    ok: true,
    id,
    username: username || null,
    mention: username ? `@${username}` : null,
    firstName
  };
}

function idLookupHtml(initialId, result) {
  const safeId = escapeHtml(initialId || "");
  let resultBlock = "";

  if (result && !result.ok) {
    resultBlock = `<div class="err">${escapeHtml(result.error)}</div>`;
  } else if (result && result.ok) {
    if (result.username) {
      const u = escapeHtml(result.username);
      resultBlock = `
        <div class="card ok">
          <div class="row"><span>ID:</span><strong>${escapeHtml(result.id)}</strong></div>
          <div class="row"><span>Юзернейм:</span><strong class="accent">@${u}</strong></div>
          ${result.firstName ? `<div class="row"><span>Имя:</span><span>${escapeHtml(result.firstName)}</span></div>` : ""}
          <div class="actions">
            <a class="btn" href="https://t.me/${u}" target="_blank" rel="noopener">Открыть в Telegram</a>
            <button class="btn ghost" type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText('@${u}');this.textContent='Скопировано'">Копировать @${u}</button>
          </div>
        </div>`;
    } else {
      resultBlock = `
        <div class="card warn">
          <div class="row"><span>ID:</span><strong>${escapeHtml(result.id)}</strong></div>
          <p class="muted">Юзернейм для этого ID в базе не найден.</p>
        </div>`;
    }
  }

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ID в юзернейм — WLVPN</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; font-family: system-ui, -apple-system, sans-serif; background: #0b0f17; color: #f3f4f6; }
    .box { width: 100%; max-width: 460px; background: #111827; border: 1px solid #1f2937; border-radius: 16px; padding: 24px; }
    h1 { margin: 0 0 6px; font-size: 20px; }
    p.sub { margin: 0 0 18px; color: #9ca3af; font-size: 13px; }
    form { display: flex; gap: 8px; }
    input { flex: 1; padding: 11px 13px; border-radius: 10px; border: 1px solid #374151; background: #0b0f17; color: #fff; font-size: 15px; outline: none; }
    input:focus { border-color: #3b82f6; }
    button.main { padding: 11px 16px; border-radius: 10px; border: 0; background: #2563eb; color: #fff; font-weight: 600; font-size: 14px; cursor: pointer; }
    button.main:hover { background: #1d4ed8; }
    .card { margin-top: 18px; padding: 16px; border-radius: 12px; border: 1px solid #1f2937; background: #0b0f17; }
    .card.ok { border-color: rgba(34, 197, 94, .4); }
    .card.warn { border-color: rgba(245, 158, 11, .4); }
    .err { margin-top: 16px; padding: 12px 14px; border-radius: 10px; background: rgba(239, 68, 68, .15); border: 1px solid rgba(239, 68, 68, .4); color: #fca5a5; font-size: 13px; }
    .row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 14px; }
    .row span { color: #9ca3af; }
    .accent { color: #60a5fa; font-size: 16px; }
    .muted { margin: 8px 0 0; color: #9ca3af; font-size: 13px; line-height: 1.45; }
    .actions { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
    .btn { padding: 9px 12px; border-radius: 9px; border: 1px solid #2563eb; background: #2563eb; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; cursor: pointer; }
    .btn.ghost { background: transparent; border-color: #374151; color: #e5e7eb; }
  </style>
</head>
<body>
  <div class="box">
    <h1>🔎 ID в юзернейм</h1>
    <p class="sub">Поиск сохранённого @username по Telegram ID</p>
    <form method="GET" action="/id">
      <input type="text" name="id" value="${safeId}" placeholder="Например: 8580212778" autofocus />
      <button class="main" type="submit">Найти</button>
    </form>
    ${resultBlock}
  </div>
</body>
</html>`;
}

async function handleIdLookup(request, url, env) {
  const parts = url.pathname.split("/").filter(Boolean);
  const rawId = url.searchParams.get("id") || url.searchParams.get("user_id") || parts[1] || "";
  const isJson =
    url.searchParams.get("format") === "json" || (request.headers.get("Accept") || "").includes("application/json");

  if (!rawId) {
    if (isJson) {
      return jsonResponse({ error: "Укажите параметр ?id=..." }, 400);
    }
    return new Response(idLookupHtml("", null), { status: 200, headers: HTML_HEADERS });
  }

  const info = await lookupUsernameById(env, rawId);
  if (isJson) {
    return jsonResponse(info, info.ok ? 200 : 400, { "Access-Control-Allow-Origin": "*" });
  }
  return new Response(idLookupHtml(rawId, info), { status: 200, headers: HTML_HEADERS });
}

function connectAppsSection(subUrl) {
  const encoded = encodeURIComponent(subUrl);
  const incyUrl = `incy://add/${encoded}`;
  const happUrl = `happ://add/${encoded}`;

  return `
<section style="max-width:560px;margin:20px auto;padding:18px;border-radius:16px;background:rgba(17,24,39,.92);border:1px solid rgba(59,130,246,.35);color:#f3f4f6;">
  <div style="font-size:16px;font-weight:700;margin-bottom:6px;">⚡ Быстрое подключение</div>
  <div style="font-size:13px;color:#9ca3af;margin-bottom:14px;">Нажмите на ваше приложение, чтобы импортировать подписку автоматически:</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
    <a href="${incyUrl}" style="display:block;text-align:center;padding:12px 14px;border-radius:12px;background:#2563eb;color:#fff;font-weight:600;text-decoration:none;">⚡ Открыть в INCY</a>
    <a href="${happUrl}" style="display:block;text-align:center;padding:12px 14px;border-radius:12px;background:#16a34a;color:#fff;font-weight:600;text-decoration:none;">Открыть в Happ</a>
  </div>
  <div style="display:flex;gap:8px;align-items:center;">
    <input id="wl-sub-url" type="text" readonly value="${escapeHtml(subUrl)}" style="flex:1;padding:9px 10px;border-radius:10px;border:1px solid #374151;background:#0b0f17;color:#93c5fd;font-size:12px;" />
    <button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('wl-sub-url').value);this.textContent='Скопировано';" style="padding:9px 12px;border-radius:10px;border:1px solid #4b5563;background:#1f2937;color:#fff;font-size:12px;cursor:pointer;">Копировать</button>
  </div>
</section>`;
}

async function handleAdmin(request, url, env) {
  const path = url.pathname.replace(/\/+$/, "");

  if (path === ADMIN_PATH) {
    const webhookPanel = `
<div id="wl-webhook-widget" style="max-width:920px;margin:16px auto;padding:16px;border-radius:14px;background:#111827;border:1px solid #1f2937;color:#f3f4f6;font-family:system-ui,-apple-system,sans-serif;">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
    <strong style="font-size:15px;">📡 Вебхук Telegram-бота</strong>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" id="wl-wh-check" style="padding:7px 12px;border-radius:8px;border:1px solid #374151;background:#1f2937;color:#fff;cursor:pointer;font-size:13px;">Проверить вебхук</button>
      <button type="button" id="wl-wh-set" style="padding:7px 12px;border-radius:8px;border:0;background:#2563eb;color:#fff;cursor:pointer;font-size:13px;font-weight:600;">Привязать вебхук</button>
    </div>
  </div>
  <pre id="wl-wh-out" style="margin:0;padding:10px;border-radius:10px;background:#0b0f17;color:#93c5fd;font-size:12px;overflow:auto;">Нажмите «Проверить вебхук» или «Привязать вебхук».</pre>
</div>
<script>
(function(){
  const out = document.getElementById("wl-wh-out");
  const apiBase = ${JSON.stringify(ADMIN_PATH + "/api/webhook")};
  async function callWh(action) {
    out.textContent = "Выполняется...";
    try {
      const res = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const data = await res.json();
      out.textContent = JSON.stringify(data, null, 2);
    } catch (e) {
      out.textContent = "Ошибка: " + String(e);
    }
  }
  document.getElementById("wl-wh-check")?.addEventListener("click", () => callWh("info"));
  document.getElementById("wl-wh-set")?.addEventListener("click", () => callWh("set"));
})();
</script>`;
    const htmlWithWidget = String(ADMIN_HTML || "").includes("</body>")
      ? String(ADMIN_HTML || "").replace("</body>", webhookPanel + "</body>")
      : String(ADMIN_HTML || "") + webhookPanel;

    return new Response(htmlWithWidget, {
      status: 200,
      headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex, nofollow" }
    });
  }
  if (!path.startsWith(ADMIN_PATH + "/api/")) {
    return new Response("Not Found", { status: 404 });
  }

  const kv = getStore(env);
  if (!kv) {
    return jsonResponse(
      { error: "Не подключено хранилище KV. Привяжи KV-namespace к воркеру с именем переменной SUBS." },
      500
    );
  }

  const route = path.slice((ADMIN_PATH + "/api/").length);

  if (request.method === "GET" && route === "list") {
    const subs = (await listSubs(env)).map((s) => ({
      ...s,
      status: subStatus(s),
      deviceLimit: deviceLimitOf(s),
      devices: s.devices || []
    }));
    return jsonResponse({ subs });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Некорректный JSON" }, 400);
  }

  if (route === "webhook") {
    const botToken = env?.BOT_TOKEN || DEFAULT_BOT_TOKEN;
    const action = body?.action === "set" ? "set" : "info";
    const targetUrl = typeof body?.url === "string" && /^https:\/\/\S+/i.test(body.url.trim())
      ? body.url.trim()
      : `${url.origin}/webhook`;

    if (!botToken) {
      return jsonResponse({ ok: false, error: "BOT_TOKEN не задан" }, 400);
    }

    if (action === "set") {
      const setRes = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl })
      });
      const setData = await setRes.json().catch(() => ({ ok: false }));
      return jsonResponse({ action: "set", targetUrl, telegram: setData }, setData?.ok ? 200 : 502);
    }

    const infoRes = await fetch(`https://api.telegram.org/bot${botToken}/getWebhookInfo`);
    const infoData = await infoRes.json().catch(() => ({ ok: false }));
    return jsonResponse({ action: "info", expectedUrl: `${url.origin}/webhook`, telegram: infoData }, infoData?.ok ? 200 : 502);
  }

  const num = (v, d = 0) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);

  if (route === "save") {
    const token = body.token || null;
    let sub = token ? await getSub(env, token) : null;
    if (token && !sub) return jsonResponse({ error: "Подписка не найдена" }, 404);

    const isNew = !sub;
    sub = sub || { name: "", enabled: true, total: 0, used: 0, expire: 0, created: Date.now() };
    if (typeof body.name === "string") sub.name = body.name.trim().slice(0, 80);
    if (typeof body.enabled === "boolean") sub.enabled = body.enabled;
    if ("total" in body) sub.total = Math.round(num(body.total));
    if ("used" in body) sub.used = Math.round(num(body.used));
    if ("expire" in body) sub.expire = Math.round(num(body.expire));
    if ("deviceLimit" in body) sub.deviceLimit = Math.round(num(body.deviceLimit));
    if (!sub.name) return jsonResponse({ error: "Укажи название" }, 400);

    const key = isNew ? newToken() : token;
    await kv.put("sub:" + key, JSON.stringify(sub));
    return jsonResponse({ ok: true, token: key });
  }

  if (route === "extend") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    const days = num(body.days);
    if (!days) return jsonResponse({ error: "Укажи число дней" }, 400);
    const nowSec = Math.floor(Date.now() / 1000);
    const base = sub.expire && sub.expire > nowSec ? sub.expire : nowSec;
    sub.expire = base + Math.round(days * 86400);
    await kv.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true, expire: sub.expire });
  }

  if (route === "device-delete" || route === "devices-clear") {
    const sub = await getSub(env, body.token);
    if (!sub) return jsonResponse({ error: "Подписка не найдена" }, 404);
    sub.devices = route === "devices-clear" ? [] : (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await kv.put("sub:" + body.token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  if (route === "delete") {
    if (!(await getSub(env, body.token))) return jsonResponse({ error: "Подписка не найдена" }, 404);
    await kv.delete("sub:" + body.token);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Not Found" }, 404);
}

async function handleSub(request, url, env) {
  const kv = getStore(env);
  const parts = url.pathname.split("/").filter(Boolean);
  const token = parts[1] ? decodeURIComponent(parts[1]) : "";
  const sub = token ? await getSub(env, token) : null;
  const status = sub ? subStatus(sub) : "unknown";

  if (parts[2] === "device-delete" && request.method === "POST") {
    const origin = request.headers.get("Origin");
    if (!kv || !sub || (origin && origin !== url.origin)) {
      return jsonResponse({ error: "Forbidden" }, 403);
    }
    let body;
    try {
      body = await request.json();
    } catch (_) {
      return jsonResponse({ error: "Некорректный JSON" }, 400);
    }
    sub.devices = (sub.devices || []).filter((d) => d.hwid !== body.hwid);
    await kv.put("sub:" + token, JSON.stringify(sub));
    return jsonResponse({ ok: true });
  }

  const isClient = ALLOWED_UA.test(request.headers.get("User-Agent") || "");

  if (!isClient) {
    if (sub && status !== "disabled") {
      const subUrl = `${url.origin}/sub/${encodeURIComponent(token)}`;
      const extraBlocks = connectAppsSection(subUrl) + devicesSection(sub.devices || [], deviceLimitOf(sub));
      const baseHtml = subscriptionPage(subUserinfo(sub));
      const page = baseHtml.includes("<footer>") ? baseHtml.replace("<footer>", extraBlocks + "<footer>") : baseHtml + extraBlocks;
      return new Response(page, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
    }
    return new Response(LANDING_HTML, { status: 200, headers: { ...HTML_HEADERS, "X-Robots-Tag": "noindex" } });
  }

  if (sub && status === "active") {
    const dev = readDevice(request);
    const blockedHwids = Array.isArray(sub.blockedHwids) ? sub.blockedHwids : [];
    if (dev && blockedHwids.includes(dev.hwid)) {
      return clientResponse([deadServer(BLOCKED_DEVICE_NAME)], subUserinfo(sub), 1);
    }
    if (dev) {
      const limit = deviceLimitOf(sub);
      const list = sub.devices || (sub.devices = []);
      const now = Date.now();
      const found = list.find((d) => d.hwid === dev.hwid);
      if (found) {
        const changed =
          found.ua !== dev.ua ||
          found.os !== dev.os ||
          found.model !== dev.model ||
          now - (found.last || 0) > 6 * 3600 * 1000;
        if (changed) {
          Object.assign(found, dev, { last: now });
          if (kv) await kv.put("sub:" + token, JSON.stringify(sub));
        }
      } else if (limit && list.length >= limit) {
        return clientResponse([deadServer(LIMIT_NAME)], subUserinfo(sub), 1);
      } else {
        list.push({ ...dev, first: now, last: now });
        if (kv) await kv.put("sub:" + token, JSON.stringify(sub));
      }
    }
    return clientResponse(getFullServerConfigs(), subUserinfo(sub), 6);
  }

  return clientResponse([deadServer()], sub ? subUserinfo(sub) : "upload=0; download=0; total=0; expire=0", 1);
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = normalizeEnv(rawEnv);
    const url = new URL(request.url);

    if (url.pathname === "/webhook" || url.pathname === "/webhook/") {
      if (request.method !== "POST") {
        return new Response("OK", { status: 200 });
      }
      const update = await request.json().catch(() => null);
      if (update) {
        const task = handleTelegramUpdate(env, update, url.origin).catch(() => {});
        if (ctx && typeof ctx.waitUntil === "function") {
          ctx.waitUntil(task);
        } else {
          await task;
        }
      }
      return new Response("OK", { status: 200 });
    }

    if (url.pathname === "/id" || url.pathname.startsWith("/id/")) {
      return handleIdLookup(request, url, env);
    }

    if (url.pathname === ADMIN_PATH || url.pathname.startsWith(ADMIN_PATH + "/")) {
      return handleAdmin(request, url, env);
    }

    if (url.pathname === "/get" || url.pathname === "/get/") {
      return new Response(PANEL_HTML, { status: 200, headers: HTML_HEADERS });
    }

    if (url.pathname === "/") {
      return new Response(LANDING_HTML, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" }
      });
    }

    if (url.pathname === "/sub" || url.pathname.startsWith("/sub/")) {
      return handleSub(request, url, env);
    }

    return new Response("Not Found", { status: 404 });
  },

  async scheduled(event, rawEnv, ctx) {
    const env = normalizeEnv(rawEnv);
    if (typeof botScheduled === "function") {
      await botScheduled(event, env, ctx);
    }
  }
};