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

    const incomingUA = request.headers.get("User-Agent") || "";

    const isBrowser =
      /mozilla|chrome|safari|firefox|edg|opera|msie|trident/i.test(incomingUA);

    const isAllowed =
      /incy/i.test(incomingUA) ||
      /happ/i.test(incomingUA);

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
      body = "";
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

    const info = parseUserinfo(headers["subscription-userinfo"]);

    // ============================================
    // ХЕЛПЕРЫ ДЛЯ БРАУЗЕРНОЙ СТРАНИЦЫ
    // ============================================

    // Экранирование HTML
    function esc(s) {
      return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    // Если тело base64 — раскодируем, иначе оставляем как есть
    function tryDecode(b) {
      if (!b) return "";
      const trimmed = b.trim();
      if (!/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) return b;
      try {
        const decoded = atob(trimmed.replace(/\s+/g, ""));
        // Признак успешного декодирования — наличие схемы URI
        if (/^[a-z][a-z0-9+.-]*:\/\//im.test(decoded)) return decoded;
      } catch (_) {}
      return b;
    }

    const configs = tryDecode(body) || "Источник недоступен или пуст";

    // ============================================
    // БРАУЗЕР — ВЕБ-ИНТЕРФЕЙС С КОНФИГАМИ
    // ============================================

    if (isBrowser) {

      const fmt = (b) => {
        if (!b) return "0 B";
        const units = ["B", "KB", "MB", "GB", "TB"];
        let i = 0;
        while (b >= 1024 && i < units.length - 1) { b /= 1024; i++; }
        return b.toFixed(2) + " " + units[i];
      };

      const used = info.upload + info.download;
      const total = info.total || 0;
      const percent = total > 0 ? Math.min(100, (used / total) * 100) : 0;
      const expireDate = new Date(EXPIRE * 1000)
        .toISOString()
        .slice(0, 10)
        .split("-")
        .reverse()
        .join(".");

      const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>wlvpn</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #0b0f19;
    color: #e8ecf3;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    -webkit-font-smoothing: antialiased;
  }
  .card {
    width: 100%;
    max-width: 480px;
    background: linear-gradient(160deg, #151b2b 0%, #0f1420 100%);
    border: 1px solid #232b3d;
    border-radius: 24px;
    padding: 32px 28px;
    box-shadow: 0 20px 60px rgba(0,0,0,.5);
  }
  .logo { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; }
  .logo-icon {
    width: 44px; height: 44px;
    border-radius: 12px;
    background: linear-gradient(135deg, #4f7cff, #8b5cf6);
    display: flex; align-items: center; justify-content: center;
    font-size: 22px;
  }
  .logo-text { font-size: 22px; font-weight: 700; letter-spacing: -.5px; }
  .status {
    display: inline-flex; align-items: center; gap: 6px;
    background: rgba(74, 222, 128, .12);
    color: #4ade80;
    padding: 5px 12px; border-radius: 20px;
    font-size: 12px; font-weight: 600; margin-bottom: 24px;
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 8px #4ade80; }
  .section-label {
    font-size: 12px; color: #7a869e;
    text-transform: uppercase; letter-spacing: 1px;
    margin-bottom: 12px; font-weight: 600;
  }
  .traffic {
    background: #0e1320; border: 1px solid #1e2637;
    border-radius: 16px; padding: 20px; margin-bottom: 20px;
  }
  .traffic-main { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 14px; }
  .traffic-used { font-size: 24px; font-weight: 700; }
  .traffic-total { font-size: 13px; color: #7a869e; }
  .bar { height: 8px; background: #1a2133; border-radius: 100px; overflow: hidden; margin-bottom: 14px; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, #4f7cff, #8b5cf6); border-radius: 100px; }
  .traffic-row { display: flex; justify-content: space-between; font-size: 13px; color: #8b95ab; }
  .traffic-row b { color: #c9d2e3; font-weight: 600; }
  .expire {
    display: flex; justify-content: space-between; align-items: center;
    background: #0e1320; border: 1px solid #1e2637;
    border-radius: 16px; padding: 16px 20px; margin-bottom: 20px; font-size: 14px;
  }
  .expire-label { color: #7a869e; }
  .expire-value { color: #e8ecf3; font-weight: 600; }

  .config-box {
    background: #0e1320;
    border: 1px solid #1e2637;
    border-radius: 16px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .config-box textarea {
    width: 100%;
    min-height: 200px;
    background: transparent;
    border: none;
    color: #c9d2e3;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.55;
    resize: vertical;
    outline: none;
    word-break: break-all;
    white-space: pre;
  }
  .config-actions { display: flex; gap: 8px; margin-bottom: 20px; }
  .config-btn {
    flex: 1;
    padding: 11px;
    background: #0e1320;
    border: 1px solid #232b3d;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    color: #a5b9ff;
    cursor: pointer;
    text-align: center;
    font-family: inherit;
  }
  .config-btn:hover { background: #151b2b; }
  .config-btn:active { transform: scale(.98); }

  .notice {
    background: rgba(79, 124, 255, .08);
    border: 1px solid rgba(79, 124, 255, .25);
    border-radius: 16px; padding: 20px; margin-bottom: 20px;
  }
  .notice-title { font-weight: 700; font-size: 15px; margin-bottom: 8px; color: #a5b9ff; }
  .notice-text { font-size: 14px; line-height: 1.55; color: #b6c0d3; }
  .notice-text b { color: #e8ecf3; }
  .apps { display: flex; gap: 8px; margin-top: 14px; }
  .app {
    flex: 1; text-align: center; padding: 10px;
    background: #0e1320; border: 1px solid #232b3d;
    border-radius: 10px; font-size: 13px; font-weight: 600; color: #a5b9ff;
  }
  .footer { text-align: center; font-size: 12px; color: #55617a; }
</style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <div class="logo-icon">🛡</div>
      <div class="logo-text">wlvpn</div>
    </div>
    <div class="status"><span class="dot"></span> Подписка активна</div>

    <div class="section-label">Трафик</div>
    <div class="traffic">
      <div class="traffic-main">
        <div class="traffic-used">${fmt(used)}</div>
        <div class="traffic-total">из ${fmt(total)}</div>
      </div>
      <div class="bar"><div class="bar-fill" style="width: ${percent.toFixed(1)}%"></div></div>
      <div class="traffic-row">
        <span>↑ Загружено: <b>${fmt(info.upload)}</b></span>
        <span>↓ Скачано: <b>${fmt(info.download)}</b></span>
      </div>
    </div>

    <div class="expire">
      <span class="expire-label">Окончание подписки</span>
      <span class="expire-value">${expireDate}</span>
    </div>

    <div class="section-label">Конфигурация</div>
    <div class="config-box">
      <textarea id="cfg" readonly spellcheck="false">${esc(configs)}</textarea>
    </div>
    <div class="config-actions">
      <button class="config-btn" onclick="copyCfg(this)">📋 Копировать</button>
      <button class="config-btn" onclick="downloadCfg()">⬇ Скачать</button>
    </div>

    <div class="notice">
      <div class="notice-title">Как подключиться</div>
      <div class="notice-text">
        Вставьте эту ссылку в <b>Happ</b> или <b>Incy</b> как подписку.
        Конфиги также доступны выше — можно скопировать или скачать.
      </div>
      <div class="apps">
        <div class="app">Happ</div>
        <div class="app">Incy</div>
      </div>
    </div>

    <div class="footer">© wlvpn · стабильный VPN сервис</div>
  </div>

<script>
  function copyCfg(btn) {
    var ta = document.getElementById('cfg');
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var done = function () {
      var t = btn.textContent;
      btn.textContent = '✓ Скопировано';
      setTimeout(function () { btn.textContent = t; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ta.value).then(done).catch(function () {
        document.execCommand('copy'); done();
      });
    } else {
      document.execCommand('copy'); done();
    }
  }
  function downloadCfg() {
    var ta = document.getElementById('cfg');
    var blob = new Blob([ta.value], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'wlvpn.txt';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 100);
  }
</script>
</body>
</html>`;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache"
        }
      });
    }

    // ============================================
    // НЕ БРАУЗЕР И НЕ КЛИЕНТ — ЗАПРЕТ
    // ============================================

    if (!isAllowed) {
      return new Response(
        JSON.stringify({ servers: [], message: "Forbidden" }),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-cache"
          }
        }
      );
    }

    // ============================================
    // КЛИЕНТ (Incy / Happ) — только название + описание
    // ============================================

    const outHeaders = {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache",
      "Profile-Title": "wlvpn",
      "Profile-Update-Interval": "6",
      "announce": "🏳 wlvpn - стабильный VPN сервис.",
      "Subscription-Userinfo":
        `upload=${info.upload}; download=${info.download}; ` +
        `total=${info.total}; expire=${EXPIRE}`
    };

    return new Response("", { headers: outHeaders });
  }
};
