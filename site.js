export const BASE_CSS = `
  :root {
    --bg: #ffffff;
    --bg2: #f5f5f7;
    --card: #ffffff;
    --bd: #e5e5e7;
    --fg: #09090b;
    --mut: #666670;
    --ac: #09090b;
    --ac2: #3f3f46;
    --err: #dc2626;
  }
  * { box-sizing: border-box; }
  html {
    scroll-behavior: smooth;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--bg);
    color: var(--fg);
    font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    line-height: 1.5;
  }
  .wrap {
    max-width: 900px;
    margin: 0 auto;
    padding: 28px 24px 76px;
  }
  .nav {
    position: sticky;
    top: 12px;
    z-index: 20;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding: 14px 20px;
    border: 1px solid var(--bd);
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.88);
    backdrop-filter: blur(12px);
    margin-bottom: 32px;
  }
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--fg);
    text-decoration: none;
  }
  .logo i { font-style: normal; }
  .card {
    background: var(--card);
    border: 1px solid var(--bd);
    border-radius: 16px;
    padding: 20px;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 22px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    border: 1px solid var(--fg);
    cursor: pointer;
    transition: transform .15s ease, background .15s ease, color .15s ease;
  }
  .btn:active { transform: scale(0.98); }
  .btn.pri {
    background: var(--fg);
    color: var(--bg);
  }
  .btn.pri:hover {
    background: var(--bg);
    color: var(--fg);
  }
  .btn.sec {
    background: var(--bg);
    color: var(--fg);
  }
  .btn.sec:hover {
    background: var(--fg);
    color: var(--bg);
  }
  footer {
    margin-top: 48px;
    padding-top: 22px;
    border-top: 1px solid var(--bd);
    font-size: 13px;
    color: var(--mut);
  }
`;

const SITE_HTML = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>WLVPN — Чистый доступ и маршрутизация</title>
<style>${BASE_CSS}
  section[id] {
    scroll-margin-top: 92px;
  }
  nav {
    display: flex;
    gap: 22px;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 500;
  }
  nav a {
    color: var(--mut);
    text-decoration: none;
    transition: color .15s ease;
  }
  nav a:hover {
    color: var(--fg);
  }
  .hero {
    padding: 44px 0 56px;
    border-bottom: 1px solid var(--bd);
  }
  .kicker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--mut);
    border: 1px solid var(--bd);
    background: var(--bg2);
    padding: 6px 12px;
    border-radius: 999px;
    margin-bottom: 20px;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--fg);
  }
  h1 {
    margin: 0 0 18px;
    font-size: clamp(36px, 6.2vw, 58px);
    line-height: 1.04;
    font-weight: 700;
    letter-spacing: -0.035em;
  }
  .lead {
    margin: 0 0 32px;
    max-width: 580px;
    color: var(--mut);
    font-size: 17px;
  }
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 18px;
    padding: 52px 0;
    border-bottom: 1px solid var(--bd);
  }
  .feature-card {
    background: var(--bg2);
    border: 1px solid var(--bd);
    border-radius: 16px;
    padding: 22px;
    transition: border-color .15s ease, background .15s ease;
  }
  .feature-card:hover {
    border-color: var(--fg);
    background: var(--bg);
  }
  .item-num {
    font-size: 12px;
    color: var(--mut);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    margin-bottom: 10px;
  }
  .item-title {
    font-size: 17px;
    font-weight: 700;
    margin: 0 0 8px;
    letter-spacing: -0.015em;
  }
  .item-desc {
    margin: 0;
    font-size: 14px;
    color: var(--mut);
  }
  .servers-sec {
    padding: 52px 0;
    border-bottom: 1px solid var(--bd);
  }
  .sec-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 22px;
  }
  .section-title {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--mut);
    margin: 0 0 6px;
    font-weight: 700;
  }
  .sec-sub {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.025em;
  }
  .ping-btn {
    padding: 9px 14px;
    border-radius: 10px;
    border: 1px solid var(--bd);
    background: var(--bg2);
    color: var(--fg);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background .15s ease, color .15s ease, border-color .15s ease;
  }
  .ping-btn:hover {
    background: var(--fg);
    color: var(--bg);
    border-color: var(--fg);
  }
  .srv-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 12px;
  }
  .srv-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 13px 16px;
    border: 1px solid var(--bd);
    border-radius: 12px;
    background: var(--bg);
    transition: border-color .15s ease, transform .15s ease;
  }
  .srv-item:hover {
    border-color: var(--fg);
    transform: translateY(-1px);
  }
  .srv-name {
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .srv-ping {
    flex: none;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
    padding: 4px 9px;
    border-radius: 999px;
    border: 1px solid var(--bd);
    background: var(--bg2);
    color: var(--fg);
  }
  .clients {
    padding: 48px 0 12px;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .tag {
    border: 1px solid var(--fg);
    padding: 7px 15px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    background: var(--bg);
  }
  footer {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }
  @media (max-width: 600px) {
    .nav { padding: 12px 14px; }
    nav { gap: 14px; }
  }
</style>
</head>
<body>
  <div class="wrap">
    <header class="nav">
      <a class="logo" href="#top">WLVPN</a>
      <nav>
        <a href="#features">Принципы</a>
        <a href="#servers">Локации</a>
        <a href="#clients">Клиенты</a>
        <a href="/adminn">Панель</a>
      </nav>
    </header>

    <section id="top" class="hero">
      <div class="kicker"><span class="dot"></span> WLVPN · Автовыбор и балансировка</div>
      <h1>Связь без шума и лишних деталей.</h1>
      <p class="lead">
        Гибкая маршрутизация, балансировщик по задержке, безлимитный учёт трафика в подписке и точный контроль устройств по HWID.
      </p>
      <div class="hero-actions">
        <a class="btn pri" href="#servers">Смотреть локации</a>
        <a class="btn sec" href="#clients">Поддерживаемые клиенты</a>
      </div>
    </section>

    <section id="features" class="grid">
      <div class="feature-card">
        <div class="item-num">01 / ROUTING</div>
        <h2 class="item-title">Автовыбор и балансировка</h2>
        <p class="item-desc">Динамический выбор узла и готовые профили под разные сценарии подключения.</p>
      </div>
      <div class="feature-card">
        <div class="item-num">02 / UNLIMITED</div>
        <h2 class="item-title">Без лимита трафика</h2>
        <p class="item-desc">Подписка отдаётся с нулевым ограничением объёма и точным сроком действия.</p>
      </div>
      <div class="feature-card">
        <div class="item-num">03 / HWID</div>
        <h2 class="item-title">Контроль устройств</h2>
        <p class="item-desc">Учёт активных устройств по HWID с заданным лимитом на каждую подписку.</p>
      </div>
    </section>

    <section id="servers" class="servers-sec">
      <div class="sec-head">
        <div>
          <div class="section-title">Узлы и направления</div>
          <h2 class="sec-sub">Доступные локации</h2>
        </div>
        <button class="ping-btn" type="button" id="refresh-ping">Обновить пинг</button>
      </div>
      <div class="srv-grid" id="srv-grid"></div>
    </section>

    <section id="clients" class="clients">
      <div class="section-title">Совместимые клиенты</div>
      <div class="tags">
        <span class="tag">Happ</span>
        <span class="tag">INCY</span>
        <span class="tag">v2RayTun</span>
      </div>
    </section>

    <footer>
      <span>WLVPN</span>
      <span>Чёрно-белый минимализм · Cloudflare Workers</span>
    </footer>
  </div>

  <script>
    const LOCATIONS = [
      "⚡ Автовыбор",
      "🇩🇪 Германия",
      "🇳🇱 Нидерланды",
      "🇵🇱 Польша",
      "🇫🇮 Финляндия",
      "🇷🇺 Россия",
      "🇸🇪 Швеция",
      "🇯🇵 Япония",
      "🇨🇳 Китай",
      "Белый список #1",
      "Белый список #2",
      "Белый список #3",
      "Белый список #4",
      "Белый список #5",
      "Белый список #6"
    ];

    function randomPingMs() {
      return Math.floor(Math.random() * (90 - 10 + 1)) + 10;
    }

    function escapeText(str) {
      return String(str).replace(/[&<>"']/g, function (m) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
      });
    }

    function renderServers() {
      const grid = document.getElementById("srv-grid");
      if (!grid) return;
      grid.innerHTML = LOCATIONS.map(function (name) {
        const ms = randomPingMs();
        return '<div class="srv-item">'
          + '<span class="srv-name" title="' + escapeText(name) + '">' + escapeText(name) + '</span>'
          + '<span class="srv-ping">' + ms + ' ms</span>'
          + '</div>';
      }).join("");
    }

    document.getElementById("refresh-ping")?.addEventListener("click", renderServers);
    renderServers();
  </script>
</body>
</html>`;

export async function handleSiteRequest() {
  return new Response(SITE_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}