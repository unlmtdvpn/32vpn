const ALLOWED_CLIENT_PATTERNS = [
  /happ/i,
  /incy/i,
  /v2raytun/i
];

const moduleCache = {
  servers: undefined,
  admin: undefined,
  site: undefined
};

async function loadOptionalModule(key, fileName) {
  if (moduleCache[key] !== undefined) {
    return moduleCache[key];
  }
  try {
    const spec = `./${fileName}`;
    const mod = await import(/* @vite-ignore */ spec);
    moduleCache[key] = mod || null;
  } catch (_) {
    moduleCache[key] = null;
  }
  return moduleCache[key];
}

function isAllowedClient(userAgent = "") {
  if (!userAgent) return false;
  return ALLOWED_CLIENT_PATTERNS.some((rx) => rx.test(userAgent));
}

function extractHwid(request) {
  const headers = request.headers;
  const candidateHeaders = [
    "x-hwid",
    "hwid",
    "x-device-id",
    "x-client-id",
    "x-machine-id",
    "x-verge-hwid"
  ];

  for (const name of candidateHeaders) {
    const val = headers.get(name);
    if (val && val.trim()) return val.trim();
  }

  const url = new URL(request.url);
  const queryHwid = url.searchParams.get("hwid") || url.searchParams.get("device_id");
  if (queryHwid && queryHwid.trim()) return queryHwid.trim();

  const ua = headers.get("user-agent") || "unknown";
  const acceptLang = headers.get("accept-language") || "";
  const ip = headers.get("cf-connecting-ip") || "";
  return `fallback:${ua}|${acceptLang}|${ip}`;
}

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function formatHeaderValue(text) {
  if (/[^\x20-\x7E]/.test(text)) {
    return `base64:${encodeBase64Utf8(text)}`;
  }
  return text;
}

function subUserinfo(sub) {
  const used = Math.round(Number(sub?.used) || 0);
  const expire = Math.round(
    Number(sub?.expire) || (Number(sub?.expireAt) ? Math.floor(Number(sub.expireAt) / 1000) : 0)
  );
  return `upload=0; download=${used}; total=0; expire=${expire}`;
}

function buildSubscriptionHeaders(sub, isExpiredOrDisabled, updateHours = 12) {
  const titleText = isExpiredOrDisabled
    ? "Подписка истекла 🚫"
    : "WLVPN";

  const descriptionText = isExpiredOrDisabled
    ? "Подписка истекла или отключена 🚫"
    : "WLVPN — стабильный быстрый VPN";

  return {
    "Content-Type": "application/json; charset=utf-8",
    "Profile-Title": formatHeaderValue(titleText),
    "Profile-Description": formatHeaderValue(descriptionText),
    "announce": formatHeaderValue(descriptionText),
    "Subscription-Userinfo": subUserinfo(sub),
    "Profile-Update-Interval": String(updateHours),
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "Access-Control-Allow-Origin": "*"
  };
}

function fallbackExpiredServer() {
  return [
    {
      "remarks": "Подписка истекла 🚫",
      "meta": {
        "serverDescription": "WLVPN"
      },
      "log": { "loglevel": "none" },
      "inbounds": [],
      "outbounds": [
        {
          "tag": "expired-null",
          "protocol": "vless",
          "settings": {
            "vnext": [
              {
                "address": "127.0.0.1",
                "port": 0,
                "users": [
                  {
                    "id": "00000000-0000-0000-0000-000000000000",
                    "encryption": "none"
                  }
                ]
              }
            ]
          }
        }
      ]
    }
  ];
}

async function handleSubscription(request, env, token, options = {}) {
  const skipClientCheck = Boolean(options.skipClientCheck);
  const skipDeviceCheck = Boolean(options.skipDeviceCheck);

  try {
    if (!skipClientCheck) {
      const ua = request.headers.get("user-agent") || "";
      if (!isAllowedClient(ua)) {
        return new Response("Forbidden: client not allowed", {
          status: 403,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    }

    if (!token || token.length < 3) {
      return new Response("Subscription not found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    if (!env?.SUBS_KV) {
      return new Response("KV binding SUBS_KV is not configured", {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const kvKey = `sub:${token}`;
    const rawSub = await env.SUBS_KV.get(kvKey);
    if (!rawSub) {
      return new Response("Subscription not found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    let sub;
    try {
      sub = JSON.parse(rawSub);
    } catch (_) {
      return new Response("Corrupted subscription data", {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const expireSec = Number(sub.expire) || (Number(sub.expireAt) ? Math.floor(Number(sub.expireAt) / 1000) : 0);
    const isExpired = expireSec > 0 && nowSec >= expireSec;
    const isDisabled = sub.enabled !== undefined ? !Boolean(sub.enabled) : Boolean(sub.disabled);
    const serversMod = await loadOptionalModule("servers", "servers.js");

    if (isDisabled || isExpired) {
      const expiredPayload = serversMod && typeof serversMod.getExpiredServerArray === "function"
        ? serversMod.getExpiredServerArray()
        : fallbackExpiredServer();

      return new Response(JSON.stringify(expiredPayload, null, 2), {
        status: 200,
        headers: buildSubscriptionHeaders(sub, true, 1)
      });
    }

    if (!skipDeviceCheck) {
      const hwid = extractHwid(request);
      const maxDevices = Math.max(1, Number(sub.deviceLimit) || 1);
      const hwids = Array.isArray(sub.hwids) ? [...sub.hwids] : [];
      const nowMs = Date.now();
      let needSave = false;

      if (!hwids.includes(hwid)) {
        if (hwids.length >= maxDevices) {
          return new Response("Device limit exceeded", {
            status: 403,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
        }
        hwids.push(hwid);
        sub.hwids = hwids;
        sub.lastSeenAt = nowMs;
        needSave = true;
      } else if (!sub.lastSeenAt || nowMs - Number(sub.lastSeenAt) > 5 * 60 * 1000) {
        sub.lastSeenAt = nowMs;
        needSave = true;
      }

      if (needSave) {
        try {
          await env.SUBS_KV.put(kvKey, JSON.stringify(sub));
        } catch (kvErr) {
          console.error("KV put failed:", kvErr);
        }
      }
    }

    const serverList = serversMod && Array.isArray(serversMod.SERVERS)
      ? serversMod.SERVERS
      : [];

    return new Response(JSON.stringify(serverList, null, 2), {
      status: 200,
      headers: buildSubscriptionHeaders(sub, false, Number(sub.updateInterval) || 12)
    });
  } catch (err) {
    console.error("handleSubscription error:", err);
    return new Response("Internal Server Error", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/" || pathname === "/index.html") {
      const siteMod = await loadOptionalModule("site", "site.js");
      if (siteMod && typeof siteMod.handleSiteRequest === "function") {
        return siteMod.handleSiteRequest(request, env, ctx);
      }
      return new Response("OK", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    if (pathname === "/adminn" || pathname === "/adminn/" || pathname.startsWith("/api/admin/") || pathname.startsWith("/adminn/api/")) {
      const adminMod = await loadOptionalModule("admin", "admin.js");
      if (adminMod && typeof adminMod.handleAdminRequest === "function") {
        return adminMod.handleAdminRequest(request, env, ctx);
      }
      return new Response("Admin module not available", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const subGetMatch = pathname.match(/^\/sub\/([^/?#]+)\/get\/?$/);
    if (subGetMatch) {
      return handleSubscription(request, env, decodeURIComponent(subGetMatch[1]), {
        skipClientCheck: true,
        skipDeviceCheck: true
      });
    }

    const subMatch = pathname.match(/^\/sub\/([^/?#]+)\/?$/);
    if (subMatch) {
      return handleSubscription(request, env, decodeURIComponent(subMatch[1]));
    }

    return new Response("Not Found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
};