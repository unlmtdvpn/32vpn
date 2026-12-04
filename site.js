export const BASE_CSS = `
  :root {
    --bg: #ffffff;
    --bg2: #f7f7f7;
    --card: #ffffff;
    --bd: #e5e5e5;
    --fg: #0a0a0a;
    --mut: #6e6e73;
    --ac: #0a0a0a;
    --ac2: #404040;
    --err: #dc2626;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--bg);
    color: var(--fg);
    font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    line-height: 1.5;
  }
  .wrap {
    max-width: 860px;
    margin: 0 auto;
    padding: 36px 24px 72px;
  }
  .nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--bd);
    margin-bottom: 24px;
  }
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--fg);
    text-decoration: none;
  }
  .logo i { font-style: normal; }
  .card {
    background: var(--card);
    border: 1px solid var(--bd);
    border-radius: 14px;
    padding: 20px;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 11px 20px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    border: 1px solid var(--fg);
    transition: background .15s, color .15s;
  }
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
    margin-top: 32px;
    padding-top: 20px;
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
<title>MONO VPN — Минималистичный доступ</title>
<style>${BASE_CSS}
  nav {
    display: flex;
    gap: 24px;
    font-size: 14px;
  }
  nav a {
    color: var(--fg);
    text-decoration: none;
    border-bottom: 1px solid transparent;
    padding-bottom: 2px;
  }
  nav a:hover {
    border-bottom-color: var(--fg);
  }
  .hero {
    padding: 64px 0 56px;
    border-bottom: 1px solid var(--bd);
  }
  h1 {
    margin: 0 0 18px;
    font-size: clamp(34px, 6vw, 54px);
    line-height: 1.06;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .lead {
    margin: 0 0 32px;
    max-width: 560px;
    color: var(--mut);
    font-size: 17px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 28px;
    padding: 52px 0;
    border-bottom: 1px solid var(--bd);
  }
  .item-num {
    font-size: 12px;
    color: var(--mut);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    margin-bottom: 8px;
  }
  .item-title {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 6px;
  }
  .item-desc {
    margin: 0;
    font-size: 14px;
    color: var(--mut);
  }
  .clients {
    padding: 44px 0 12px;
  }
  .section-title {
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--mut);
    margin: 0 0 16px;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .tag {
    border: 1px solid var(--fg);
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
  }
  footer {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }
</style>
</head>
<body>
  <div class="wrap">
    <header class="nav">
      <a class="logo" href="/">MONO VPN</a>
      <nav>
        <a href="#features">Принципы</a>
        <a href="#clients">Клиенты</a>
        <a href="/adminn">Панель</a>
      </nav>
    </header>

    <section class="hero">
      <h1>Связь без шума и лишних деталей.</h1>
      <p class="lead">
        Чистая маршрутизация, автовыбор по задержке, безлимитный учёт трафика в подписке и точный контроль устройств.
      </p>
      <a class="btn pri" href="#clients">Поддерживаемые клиенты</a>
    </section>

    <section id="features" class="grid">
      <div>
        <div class="item-num">01</div>
        <h2 class="item-title">Автовыбор и балансировка</h2>
        <p class="item-desc">Динамический выбор узла по наименьшему пингу и готовые профили под задачи.</p>
      </div>
      <div>
        <div class="item-num">02</div>
        <h2 class="item-title">Без лимита трафика</h2>
        <p class="item-desc">Подписка отдаётся с нулевым ограничением объёма и точным сроком действия.</p>
      </div>
      <div>
        <div class="item-num">03</div>
        <h2 class="item-title">Контроль устройств</h2>
        <p class="item-desc">Привязка по HWID и понятный лимит активных устройств на каждую подписку.</p>
      </div>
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
      <span>MONO VPN</span>
      <span>Чёрно-белая архитектура на Cloudflare Workers</span>
    </footer>
  </div>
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