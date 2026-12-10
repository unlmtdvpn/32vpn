export default {
  async fetch(request) {
    const UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
    const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";

    // ============================================
    // ИСТОЧНИКИ
    // ============================================
    const MAIN_SOURCE = "https://newsub.chkav-vpn.space/XZvfAUEp-uYkE9aB";
    const EXTRA_SOURCE = "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp";

    // ============================================
    // РЕЗЕРВНЫЙ VLESS — вставляется между основной и дополнительной
    // ============================================
    const BACKUP_LABEL = "Резервный источник 👇";
    const BACKUP_CONFIG =
      "vless://30f4ef2b-4316-4f36-a101-a9920b75ec7a@82.202.157.17:443" +
      "?flow=xtls-rprx-vision&type=tcp&security=reality&fp=edge" +
      "&sni=profitscheck.com" +
      "&pbk=vUqDEx0U33StHVKNQz11H_FsuwVmfqwUZlRNv0zmvzY" +
      "&sid=a7f3c91e2b6d0485" +
      "#" + encodeURIComponent(BACKUP_LABEL);

    // Полный набор заголовков INCY 3.9.9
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

    // ============================================
    // UTF-8 <-> Base64 (безопасно для кириллицы и эмодзи)
    // ============================================

    function toBase64Utf8(str) {
      const bytes = new TextEncoder().encode(str);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    }

    function fromBase64Utf8(b64) {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder().decode(bytes);
    }

    // ============================================
    // ПАРСИНГ TRAFFIC
    // ============================================

    function parseUserinfo(str) {
      const out = { upload: 0, download: 0, total: 0 };
      if (!str) return out;
      for (const p of str.split(";")) {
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

    // ============================================
    // ЗАПРОС К ОДНОМУ ИСТОЧНИКУ
    // ============================================

    async function fetchSource(url) {
      const u = new URL(url);
      u.searchParams.set("hwid", HWID);

      try {
        const first = await fetch(u.toString(), {
          headers: INCY_HEADERS,
          redirect: "manual",
          cf: { cacheTtl: 0 }
        });

        let status = first.status;
        let h = Object.fromEntries(first.headers.entries());
        let b = "";

        if (status >= 300 && status < 400) {
          const setCookie = first.headers.get("set-cookie") || "";
          const cookie = setCookie.split(";")[0];

          const second = await fetch(u.toString(), {
            headers: {
              ...INCY_HEADERS,
              ...(cookie ? { "Cookie": cookie } : {})
            },
            redirect: "manual",
            cf: { cacheTtl: 0 }
          });

          status = second.status;
          h = Object.fromEntries(second.headers.entries());
          b = await second.text();
        } else {
          b = await first.text();
        }

        return { headers: h, body: b };
      } catch (_) {
        return { headers: {}, body: "" };
      }
    }

    // ============================================
    // ДОСТАЁМ КОНФИГИ ИЗ ОТВЕТА (base64 или plain)
    // ============================================

    function extractConfigs(raw) {
      if (!raw) return { lines: [], wasB64: false };
      const compact = String(raw).replace(/\s+/g, "");

      if (compact && /^[A-Za-z0-9+/=]+$/.test(compact)) {
        try {
          const decoded = fromBase64Utf8(compact);
          if (/:\/\//.test(decoded)) {
            return {
              lines: decoded.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
              wasB64: true
            };
          }
        } catch (_) { /* не base64 — идём дальше */ }
      }

      return {
        lines: String(raw).split(/\r?\n/).map(l => l.trim()).filter(Boolean),
        wasB64: false
      };
    }

    // ============================================
    // 1) ОСНОВНАЯ ПОДПИСКА
    // ============================================

    const mainRes = await fetchSource(MAIN_SOURCE);
    const mainExtracted = extractConfigs(mainRes.body);
    const mainB64 = mainExtracted.wasB64;
    const mainHeaders = mainRes.headers;
    const mainInfo = parseUserinfo(mainRes.headers["subscription-userinfo"]);

    const orderedLines = [];
    const seen = new Set();

    function pushLine(line) {
      if (!line) return;
      if (seen.has(line)) return;
      seen.add(line);
      orderedLines.push(line);
    }

    // порядок: конфиги основной подписки
    for (const line of mainExtracted.lines) pushLine(line);

    // ============================================
    // 2) РЕЗЕРВНЫЙ VLESS
    // ============================================

    pushLine(BACKUP_CONFIG);

    // ============================================
    // 3) ДОПОЛНИТЕЛЬНАЯ ПОДПИСКА
    // ============================================

    const extraRes = await fetchSource(EXTRA_SOURCE);
    const extraExtracted = extractConfigs(extraRes.body);
    for (const line of extraExtracted.lines) pushLine(line);

    // ============================================
    // СОБИРАЕМ ОТВЕТ В ФОРМАТЕ ОСНОВНОЙ ПОДПИСКИ
    // ============================================

    const plainJoined = orderedLines.join("\n") + "\n";
    const output = mainB64 ? toBase64Utf8(plainJoined) : plainJoined;

    // ============================================
    // ЗАГОЛОВКИ ОТВЕТА (без expire)
    // ============================================

    const outHeaders = {
      "Content-Type": mainHeaders["content-type"] || "text/plain; charset=utf-8",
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
};
