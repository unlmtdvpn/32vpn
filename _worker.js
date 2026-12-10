export default {
  async fetch(request) {
    try {
      return await handle(request);
    } catch (e) {
      return new Response(
        JSON.stringify({
          error: "Worker exception: " + (e && e.message ? e.message : String(e))
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*"
          }
        }
      );
    }
  }
};

async function handle(request) {
  const reqUrl = new URL(request.url);
  const DEBUG = reqUrl.searchParams.get("debug") === "1";

  const UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
  const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";

  const MAIN_SOURCE  = "https://newsub.chkav-vpn.space/XZvfAUEp-uYkE9aB";
  const EXTRA_SOURCE = "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp";

  const BACKUP_LABEL = "Резервный источник 👇";
  const BACKUP_CONFIG =
    "vless://30f4ef2b-4316-4f36-a101-a9920b75ec7a@82.202.157.17:443" +
    "?flow=xtls-rprx-vision&type=tcp&security=reality&fp=edge" +
    "&sni=profitscheck.com" +
    "&pbk=vUqDEx0U33StHVKNQz11H_FsuwVmfqwUZlRNv0zmvzY" +
    "&sid=a7f3c91e2b6d0485" +
    "#" + encodeURIComponent(BACKUP_LABEL);

  const INCY_HEADERS = {
    "User-Agent": UA,
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Connection": "keep-alive",
    "x-hwid": HWID,
    "hwid": HWID,
    "x-device-os": "windows",
    "x-ver-os": "11",
    "x-device-model": "windows 11",
    "x-device-locale": "en-US",
    "x-ver-core": "21.0.12+8-LTS",
    "x-app-version": "3.9.9"
  };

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

  function parseUserinfo(str) {
    const out = { upload: 0, download: 0, total: 0 };
    if (!str) return out;
    for (const p of String(str).split(";")) {
      const i = p.indexOf("=");
      if (i === -1) continue;
      const k = p.slice(0, i).trim().toLowerCase();
      const v = parseInt(p.slice(i + 1).trim()) || 0;
      if (k === "upload") out.upload = v;
      if (k === "download") out.download = v;
      if (k === "total") out.total = v;
    }
    return out;
  }

  async function fetchSource(url) {
    const u = new URL(url);
    u.searchParams.set("hwid", HWID);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      let resp = await fetch(u.toString(), {
        headers: INCY_HEADERS,
        redirect: "manual",
        signal: controller.signal,
        cf: { cacheTtl: 0 }
      });

      let headers = Object.fromEntries(resp.headers.entries());

      if (resp.status >= 300 && resp.status < 400) {
        const cookie = (resp.headers.get("set-cookie") || "").split(";")[0];
        resp = await fetch(u.toString(), {
          headers: {
            ...INCY_HEADERS,
            ...(cookie ? { "Cookie": cookie } : {})
          },
          redirect: "manual",
          signal: controller.signal,
          cf: { cacheTtl: 0 }
        });
        headers = Object.fromEntries(resp.headers.entries());
      }

      const body = await resp.text();
      return {
        ok: resp.status >= 200 && resp.status < 300,
        status: resp.status,
        headers,
        body
      };
    } catch (e) {
      return {
        ok: false,
        status: 0,
        headers: {},
        body: "",
        error: (e && e.name ? e.name : "Error") + ": " + (e && e.message ? e.message : String(e))
      };
    } finally {
      clearTimeout(timer);
    }
  }

  function extractConfigs(raw) {
    if (!raw) return { lines: [], wasB64: false };
    const compact = String(raw).replace(/\s+/g, "");
    if (compact && /^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 8) {
      try {
        const decoded = fromBase64Utf8(compact);
        if (/:\/\//.test(decoded)) {
          return {
            lines: decoded.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
            wasB64: true
          };
        }
      } catch (_) {}
    }
    return {
      lines: String(raw).split(/\r?\n/).map(l => l.trim()).filter(Boolean),
      wasB64: false
    };
  }

  // Параллельный опрос источников с allSettled — упавший не валит воркер
  const [mainR, extraR] = await Promise.allSettled([
    fetchSource(MAIN_SOURCE),
    fetchSource(EXTRA_SOURCE)
  ]);

  const mainRes  = mainR.status  === "fulfilled" ? mainR.value  : { ok: false, status: 0, headers: {}, body: "", error: "Promise rejected" };
  const extraRes = extraR.status === "fulfilled" ? extraR.value : { ok: false, status: 0, headers: {}, body: "", error: "Promise rejected" };

  // Отладочный вывод: откройте ?debug=1 в браузере
  if (DEBUG) {
    return new Response(JSON.stringify({
      main: {
        ok: mainRes.ok,
        status: mainRes.status,
        error: mainRes.error || null,
        bodyLength: (mainRes.body || "").length,
        bodyPreview: (mainRes.body || "").slice(0, 300),
        headers: mainRes.headers
      },
      extra: {
        ok: extraRes.ok,
        status: extraRes.status,
        error: extraRes.error || null,
        bodyLength: (extraRes.body || "").length,
        bodyPreview: (extraRes.body || "").slice(0, 300),
        headers: extraRes.headers
      }
    }, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache"
      }
    });
  }

  // Используем только успешные ответы (2xx)
  const mainExtracted  = mainRes.ok  ? extractConfigs(mainRes.body)  : { lines: [], wasB64: false };
  const extraExtracted = extraRes.ok ? extractConfigs(extraRes.body) : { lines: [], wasB64: false };
  const mainB64   = mainExtracted.wasB64;
  const mainInfo  = parseUserinfo(mainRes.headers ? mainRes.headers["subscription-userinfo"] : null);

  const orderedLines = [];
  const seen = new Set();
  function pushLine(line) {
    if (!line || seen.has(line)) return;
    seen.add(line);
    orderedLines.push(line);
  }

  // 1) основная
  for (const l of mainExtracted.lines) pushLine(l);
  // 2) резервный VLESS
  pushLine(BACKUP_CONFIG);
  // 3) дополнительная
  for (const l of extraExtracted.lines) pushLine(l);

  const plainJoined = orderedLines.join("\n") + "\n";
  const output = mainB64 ? toBase64Utf8(plainJoined) : plainJoined;

  const outHeaders = {
    "Content-Type": (mainRes.headers && mainRes.headers["content-type"]) || "text/plain; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
    "Profile-Title": "wlvpn",
    "Profile-Update-Interval": "6",
    "announce": "🏳 wlvpn - стабильный VPN сервис."
  };

  if (mainInfo.upload || mainInfo.download || mainInfo.total) {
    outHeaders["Subscription-Userinfo"] =
      `upload=${mainInfo.upload}; download=${mainInfo.download}; total=${mainInfo.total}`;
  }

  return new Response(output, { headers: outHeaders });
}
