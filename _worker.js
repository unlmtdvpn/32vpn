export default {
  async fetch() {
    try {
      return await handle();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: String((e && e.message) || e) }),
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

async function handle() {
  const HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
  const UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";

  // Только два источника, без VLESS-разделителя
  const SOURCES = [
    "https://newsub.chkav-vpn.space/XZvfAUEp-uYkE9aB",
    "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
  ];

  const HEADERS = {
    "User-Agent": UA,
    "Accept": "*/*",
    "x-hwid": HWID,
    "hwid": HWID,
    "x-device-os": "windows",
    "x-ver-os": "11",
    "x-device-model": "windows 11",
    "x-device-locale": "en-US",
    "x-ver-core": "21.0.12+8-LTS",
    "x-app-version": "3.9.9"
  };

  async function fetchSrc(url) {
    const u = new URL(url);
    u.searchParams.set("hwid", HWID);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);

    try {
      let r = await fetch(u.toString(), {
        headers: HEADERS,
        redirect: "manual",
        signal: ctrl.signal
      });

      if (r.status >= 300 && r.status < 400) {
        const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
        r = await fetch(u.toString(), {
          headers: { ...HEADERS, ...(cookie ? { Cookie: cookie } : {}) },
          redirect: "manual",
          signal: ctrl.signal
        });
      }

      if (!r.ok) return { text: null, userinfo: null };
      return {
        text: await r.text(),
        userinfo: r.headers.get("subscription-userinfo") || null
      };
    } catch (_) {
      return { text: null, userinfo: null };
    } finally {
      clearTimeout(timer);
    }
  }

  // Параллельно забираем оба источника
  const [r1, r2] = await Promise.all([fetchSrc(SOURCES[0]), fetchSrc(SOURCES[1])]);

  // Снимаем внешние [ ] у JSON-массива — без JSON.parse
  function stripArr(s) {
    if (!s) return null;
    const t = s.trim();
    if (!t.startsWith("[") || !t.endsWith("]")) return null;
    return t.slice(1, -1).trim();
  }

  const i1 = stripArr(r1.text);
  const i2 = stripArr(r2.text);

  // Склейка строк — быстрая и безопасная
  let body;
  if (i1 !== null && i2 !== null) {
    const parts = [i1, i2].filter(x => x.length > 0);
    body = "[" + parts.join(",") + "]";
  } else if (i1 !== null) {
    body = "[" + i1 + "]";
  } else if (i2 !== null) {
    body = "[" + i2 + "]";
  } else {
    // ни один не JSON — отдаём как есть (или пустой массив)
    body = r1.text || r2.text || "[]";
  }

  const outHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
    "Profile-Title": "wlvpn",
    "Profile-Update-Interval": "6"
  };

  // Subscription-Userinfo без expire (только трафик)
  const uh = r1.userinfo || r2.userinfo;
  if (uh) {
    const cleaned = uh
      .split(";")
      .map(s => s.trim())
      .filter(s => s && !/^expire\s*=/i.test(s))
      .join("; ");
    if (cleaned) outHeaders["Subscription-Userinfo"] = cleaned;
  }

  return new Response(body, { headers: outHeaders });
}
