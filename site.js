export async function handleSiteRequest(request, env) {
  const url = new URL(request.url);
  const host = url.hostname || "WLVPN";
  const kvStatus = env && env.KV ? "KV: OK" : "KV: UNBOUND";

  if (url.pathname === "/" || url.pathname === "/index.html") {
    const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WLVPN</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #0b0f17;
      color: #f1f5f9;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .box {
      text-align: center;
      padding: 24px;
    }
    .brand {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .domain {
      margin-top: 8px;
      font-size: 16px;
      color: #94a3b8;
    }
    .kv {
      margin-top: 6px;
      font-size: 12px;
      color: #64748b;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
  </style>
</head>
<body>
  <div class="box">
    <div class="brand">WLVPN</div>
    <div class="domain">${host}</div>
    <div class="kv">${kvStatus}</div>
  </div>
</body>
</html>`;

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=120",
      },
    });
  }

  return new Response("Not Found", { status: 404 });
}