export default {
  async fetch(request) {
    const SOURCE = "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ";
    const UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
    const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";

    // URL с HWID как у клиента INCY
    const sourceUrl = new URL(SOURCE);
    sourceUrl.searchParams.set("hwid", HWID);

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
    // ЗАПРОС К ИСТОЧНИКУ
    // ============================================

    let headers = {};
    let body = "";

    try {
      const first = await fetch(sourceUrl.toString(), {
        headers: INCY_HEADERS,
        redirect: "manual",
        cf: { cacheTtl: 0 }
      });

      let status = first.status;
      headers = Object.fromEntries(first.headers.entries());

      if (status >= 300 && status < 400) {
        const setCookie = first.headers.get("set-cookie") || "";
        const cookie = setCookie.split(";")[0];

        const second = await fetch(sourceUrl.toString(), {
          headers: {
            ...INCY_HEADERS,
            ...(cookie ? { "Cookie": cookie } : {})
          },
          redirect: "manual",
          cf: { cacheTtl: 0 }
        });

        status = second.status;
        headers = Object.fromEntries(second.headers.entries());
        body = await second.text();
      } else {
        body = await first.text();
      }

    } catch (e) {
      body = JSON.stringify({ error: "FETCH ERROR: " + e.message });
    }

    // ============================================
    // ДАТА ОКОНЧАНИЯ — 30 ОКТЯБРЯ
    // ============================================

    function getExpire() {
      const now = new Date();
      const y = now.getUTCFullYear();
      let d = Date.UTC(y, 9, 30, 0, 0, 0);
      if (d < now.getTime()) {
        d = Date.UTC(y + 1, 9, 30, 0, 0, 0);
      }
      return Math.floor(d / 1000);
    }

    const EXPIRE = getExpire();

    // ============================================
    // ПАРСИНГ TRAFFIC (для Subscription-Userinfo)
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

    const info = parseUserinfo(headers["subscription-userinfo"]);

    // ============================================
    // ОТДАЁМ СЫРОЙ ОТВЕТ КАК ЕСТЬ (JSON / base64 / что угодно)
    // ============================================

    const outHeaders = {
      "Content-Type": headers["content-type"] || "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": "6",
      "announce": "🏳 wlvpn - стабильный VPN сервис.",
      "Subscription-Userinfo":
        `upload=${info.upload}; download=${info.download}; ` +
        `total=${info.total}; expire=${EXPIRE}`
    };

    if (!body) {
      body = JSON.stringify({ servers: [], message: "Источник недоступен" });
    }

    return new Response(body, { headers: outHeaders });
  }
};
