export default {
  async fetch(request) {
    try {
      return await handle(request);
    } catch (e) {
      return new Response(
        JSON.stringify({ error: "Worker exception: " + (e && e.message ? e.message : String(e)) }),
        { status: 500, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" } }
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

  const BACKUP_URI =
    "vless://30f4ef2b-4316-4f36-a101-a9920b75ec7a@82.202.157.17:443" +
    "?flow=xtls-rprx-vision&type=tcp&security=reality&fp=edge" +
    "&sni=profitscheck.com" +
    "&pbk=vUqDEx0U33StHVKNQz11H_FsuwVmfqwUZlRNv0zmvzY" +
    "&sid=a7f3c91e2b6d0485" +
    "#" + encodeURIComponent("Резервный источник 👇");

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

  // ====== base64 / userinfo helpers ======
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

  // ====== fetch ======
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
          headers: { ...INCY_HEADERS, ...(cookie ? { "Cookie": cookie } : {}) },
          redirect: "manual",
          signal: controller.signal,
          cf: { cacheTtl: 0 }
        });
        headers = Object.fromEntries(resp.headers.entries());
      }
      const body = await resp.text();
      return { ok: resp.status >= 200 && resp.status < 300, status: resp.status, headers, body };
    } catch (e) {
      return { ok: false, status: 0, headers: {}, body: "", error: (e && e.name ? e.name : "Error") + ": " + (e && e.message ? e.message : String(e)) };
    } finally {
      clearTimeout(timer);
    }
  }

  // ====== VLESS URI → xray JSON ======
  function parseVlessUri(uri) {
    const rest = uri.slice("vless://".length);
    const hashIdx = rest.indexOf("#");
    const fragment = hashIdx !== -1 ? rest.slice(hashIdx + 1) : "";
    const mainPart = hashIdx !== -1 ? rest.slice(0, hashIdx) : rest;
    const qIdx = mainPart.indexOf("?");
    const userHost = qIdx !== -1 ? mainPart.slice(0, qIdx) : mainPart;
    const query = qIdx !== -1 ? mainPart.slice(qIdx + 1) : "";
    const atIdx = userHost.lastIndexOf("@");
    if (atIdx === -1) throw new Error("Invalid vless URI");
    const uuid = userHost.slice(0, atIdx);
    const hostPort = userHost.slice(atIdx + 1);

    let address, port;
    if (hostPort.startsWith("[")) {
      const end = hostPort.indexOf("]");
      address = hostPort.slice(1, end);
      port = parseInt(hostPort.slice(end + 2), 10);
    } else {
      const ci = hostPort.lastIndexOf(":");
      address = hostPort.slice(0, ci);
      port = parseInt(hostPort.slice(ci + 1), 10);
    }

    const p = new URLSearchParams(query);
    return {
      uuid, address, port,
      remarks: fragment ? decodeURIComponent(fragment) : "",
      flow: p.get("flow") || "",
      type: p.get("type") || "tcp",
      security: p.get("security") || "none",
      sni: p.get("sni") || "",
      pbk: p.get("pbk") || "",
      sid: p.get("sid") || "",
      fp: p.get("fp") || "chrome"
    };
  }

  function buildBackupOutbound(v) {
    const ob = {
      tag: "proxy",
      protocol: "vless",
      settings: {
        vnext: [{
          address: v.address,
          port: v.port,
          users: [{ id: v.uuid, encryption: "none", flow: v.flow }]
        }]
      },
      streamSettings: {
        network: v.type,
        security: v.security
      }
    };
    if (v.security === "reality") {
      ob.streamSettings.realitySettings = {
        serverName: v.sni,
        publicKey: v.pbk,
        shortId: v.sid,
        fingerprint: v.fp
      };
    }
    return ob;
  }

  const PROXY_PROTOCOLS = new Set(["vless", "vmess", "trojan", "shadowsocks", "socks", "http"]);

  function buildBackupConfig(v, template) {
    const outbound = buildBackupOutbound(v);
    const remarks = v.remarks || "Резервный источник 👇";

    if (template && typeof template === "object") {
      const cfg = JSON.parse(JSON.stringify(template));
      cfg.remarks = remarks;

      // Определяем tag, который ожидают balancer/routing
      let targetTag = null;
      if (cfg.routing && Array.isArray(cfg.routing.balancers)) {
        for (const bal of cfg.routing.balancers) {
          if (bal && Array.isArray(bal.selector) && bal.selector.length) { targetTag = bal.selector[0]; break; }
        }
      }
      if (!targetTag && cfg.routing && Array.isArray(cfg.routing.rules) && Array.isArray(cfg.outbounds)) {
        const proxyTags = new Set(cfg.outbounds.filter(o => o && PROXY_PROTOCOLS.has(o.protocol)).map(o => o.tag));
        for (const r of cfg.routing.rules) {
          if (r && r.outboundTag && proxyTags.has(r.outboundTag)) { targetTag = r.outboundTag; break; }
        }
      }
      if (!targetTag && Array.isArray(cfg.outbounds)) {
        for (const o of cfg.outbounds) {
          if (o && PROXY_PROTOCOLS.has(o.protocol) && o.tag) { targetTag = o.tag; break; }
        }
      }
      outbound.tag = targetTag || "proxy";

      // Оставляем один proxy-outbound (наш) + direct/block/dns-out, остальные proxy удаляем
      if (Array.isArray(cfg.outbounds) && cfg.outbounds.length) {
        const cleaned = [];
        let placed = false;
        for (const o of cfg.outbounds) {
          if (!o) continue;
          if (PROXY_PROTOCOLS.has(o.protocol)) {
            if (!placed) { cleaned.push(outbound); placed = true; }
          } else {
            cleaned.push(o);
          }
        }
        if (!placed) cleaned.unshift(outbound);
        cfg.outbounds = cleaned;
      } else {
        cfg.outbounds = [outbound, { tag: "direct", protocol: "freedom" }, { tag: "block", protocol: "blackhole" }];
      }
      return cfg;
    }

    // Минимальный self-contained конфиг
    return {
      remarks,
      inbounds: [
        { tag: "socks", port: 10808, listen: "127.0.0.1", protocol: "socks", settings: { udp: true, auth: "noauth" } },
        { tag: "http", port: 10809, listen: "127.0.0.1", protocol: "http" }
      ],
      outbounds: [
        outbound,
        { tag: "direct", protocol: "freedom" },
        { tag: "block", protocol: "blackhole" }
      ]
    };
  }

  // ====== автоопределение формата источника ======
  function detectAndParse(str) {
    if (!str) return { type: "empty" };
    const trimmed = str.trim();

    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return { type: "json-array", value: parsed };
      } catch (_) {}
    }
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") return { type: "json-object", value: parsed };
      } catch (_) {}
    }

    // пробуем base64
    const compact = trimmed.replace(/\s+/g, "");
    if (compact && /^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 16) {
      try {
        const decoded = fromBase64Utf8(compact);
        const dTrimmed = decoded.trim();
        if (dTrimmed.startsWith("[")) {
          try {
            const parsed = JSON.parse(dTrimmed);
            if (Array.isArray(parsed)) return { type: "json-array", value: parsed };
          } catch (_) {}
        }
        if (dTrimmed.startsWith("{")) {
          try {
            const parsed = JSON.parse(dTrimmed);
            if (parsed && typeof parsed === "object") return { type: "json-object", value: parsed };
          } catch (_) {}
        }
        if (/:\/\//.test(decoded)) {
          return { type: "uris", value: decoded.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: true };
        }
      } catch (_) {}
    }

    return { type: "uris", value: trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: false };
  }

  // ====== оба источника параллельно ======
  const [mainR, extraR] = await Promise.allSettled([fetchSource(MAIN_SOURCE), fetchSource(EXTRA_SOURCE)]);
  const mainRes  = mainR.status  === "fulfilled" ? mainR.value  : { ok: false, status: 0, headers: {}, body: "", error: "Promise rejected" };
  const extraRes = extraR.status === "fulfilled" ? extraR.value : { ok: false, status: 0, headers: {}, body: "", error: "Promise rejected" };

  if (DEBUG) {
    return new Response(JSON.stringify({
      main:  { ok: mainRes.ok,  status: mainRes.status,  error: mainRes.error  || null, bodyPreview: (mainRes.body  || "").slice(0, 500) },
      extra: { ok: extraRes.ok, status: extraRes.status, error: extraRes.error || null, bodyPreview: (extraRes.body || "").slice(0, 500) }
    }, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache" }
    });
  }

  const mainParsed  = detectAndParse(mainRes.body  || "");
  const extraParsed = detectAndParse(extraRes.body || "");
  const info = parseUserinfo(mainRes.headers && mainRes.headers["subscription-userinfo"]);

  const commonHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
    "Profile-Title": "wlvpn",
    "Profile-Update-Interval": "6",
    "announce": "🏳 wlvpn - стабильный VPN сервис."
  };
  if (info.upload || info.download || info.total) {
    commonHeaders["Subscription-Userinfo"] = `upload=${info.upload}; download=${info.download}; total=${info.total}`;
  }

  // ====== JSON-режим ======
  if (mainParsed.type === "json-array" || mainParsed.type === "json-object") {
    const mainConfigs = (mainParsed.type === "json-array" ? mainParsed.value : [mainParsed.value]).slice();
    const template = mainConfigs[0] || null;

    let backupConfig;
    try {
      backupConfig = buildBackupConfig(parseVlessUri(BACKUP_URI), template);
    } catch (e) {
      // на всякий случай — минимальный fallback
      backupConfig = buildBackupConfig({
        uuid: "30f4ef2b-4316-4f36-a101-a9920b75ec7a",
        address: "82.202.157.17", port: 443,
        remarks: "Резервный источник 👇",
        flow: "xtls-rprx-vision", type: "tcp", security: "reality",
        sni: "profitscheck.com", pbk: "vUqDEx0U33StHVKNQz11H_FsuwVmfqwUZlRNv0zmvzY",
        sid: "a7f3c91e2b6d0485", fp: "edge"
      }, template);
    }

    let extraConfigs = [];
    if (extraParsed.type === "json-array")  extraConfigs = extraParsed.value.slice();
    else if (extraParsed.type === "json-object") extraConfigs = [extraParsed.value];
    else if (extraParsed.type === "uris") {
      extraConfigs = extraParsed.value
        .filter(l => l.startsWith("vless://"))
        .map(l => { try { return buildBackupConfig(parseVlessUri(l), template); } catch (_) { return null; } })
        .filter(Boolean);
    }

    const result = [...mainConfigs, backupConfig, ...extraConfigs];

    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...commonHeaders, "Content-Type": "application/json; charset=utf-8" }
    });
  }

  // ====== URI/base64-режим (fallback) ======
  if (mainParsed.type === "uris") {
    const seen = new Set();
    const allLines = [];
    const push = (l) => { if (l && !seen.has(l)) { seen.add(l); allLines.push(l); } };

    for (const l of mainParsed.value) push(l);
    push(BACKUP_URI);
    if (extraParsed.type === "uris") for (const l of extraParsed.value) push(l);

    const joined = allLines.join("\n") + "\n";
    const output = mainParsed.wasB64 ? toBase64Utf8(joined) : joined;

    return new Response(output, {
      headers: { ...commonHeaders, "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  return new Response("", { headers: { ...commonHeaders, "Content-Type": "text/plain; charset=utf-8" } });
}
