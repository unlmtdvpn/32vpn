// _worker.js — Cloudflare Pages advanced mode
// /        → логирует запрос, отдаёт заглушку vless://
// /get     → отдаёт заглушку vless:// (тоже логирует)
// /zapros  → таблица последних 10 запросов (text/html)

const MAX = 10;
const CACHE_URL = 'https://hwid-logger.internal/recent';

// ⬇⬇⬇ ЗАМЕНИ НА СВОЮ ЗАГЛУШКУ ⬇⬇⬇
const VLESS_STUB =
  'vless://00000000-0000-0000-0000-000000000000@stub.example.com:443?encryption=none&security=tls&sni=stub.example.com&type=ws&host=stub.example.com&path=%2Fstub#Stub';

let memoryLog = [];

async function readLog() {
  if (memoryLog.length) return memoryLog;
  try {
    const r = await caches.default.match(CACHE_URL);
    if (r) return await r.json();
  } catch {}
  return [];
}

async function writeLog(list) {
  memoryLog = list;
  try {
    await caches.default.put(
      CACHE_URL,
      new Response(JSON.stringify(list), {
        headers: {
          'content-type': 'application/json',
          'cache-control': 'max-age=120',
        },
      })
    );
  } catch {}
}

function extractHwid(request, url) {
  return (
    request.headers.get('x-hwid') ||
    url.searchParams.get('hwid') ||
    null
  );
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

// отдаём vless-ссылку как plain text (чтобы копировалась чисто)
function vless() {
  return new Response(VLESS_STUB, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function logRequest(request, url, path, ctx) {
  const entry = {
    hwid: extractHwid(request, url),
    userAgent: request.headers.get('user-agent') || 'unknown',
    method: request.method,
    path,
    ip: request.headers.get('cf-connecting-ip'),
    time: new Date().toISOString(),
  };
  const list = await readLog();
  list.unshift(entry);
  if (list.length > MAX) list.length = MAX;
  ctx.waitUntil(writeLog(list));
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // ===== /zapros — таблица последних 10 запросов =====
      if (path === '/zapros') {
        const list = await readLog();
        const rows = list
          .map(
            (r, i) => `<tr>
              <td>${i + 1}</td>
              <td>${escapeHtml(r.hwid ?? '—')}</td>
              <td>${escapeHtml(r.userAgent)}</td>
              <td>${escapeHtml(r.method)}</td>
              <td>${escapeHtml(r.path)}</td>
              <td>${escapeHtml(r.ip ?? '—')}</td>
              <td>${escapeHtml(r.time)}</td>
            </tr>`
          )
          .join('');

        return html(`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><title>zapros</title>
<style>
  body{font-family:monospace;padding:20px;background:#111;color:#eee}
  table{border-collapse:collapse}
  td,th{border:1px solid #444;padding:4px 8px;font-size:12px}
  th{background:#222}
  a{color:#6cf}
</style></head><body>
<h3>Последние ${list.length} запросов (из ${MAX})</h3>
<table>
  <thead><tr>
    <th>#</th><th>HWID</th><th>User-Agent</th>
    <th>Method</th><th>Path</th><th>IP</th><th>Time</th>
  </tr></thead>
  <tbody>${rows || '<tr><td colspan="7">пока пусто</td></tr>'}</tbody>
</table>
<p><a href="/">/</a> · <a href="/get">/get</a> · <a href="/zapros">/zapros</a></p>
</body></html>`);
      }

      // ===== /get — тоже логируем и отдаём vless-заглушку =====
      if (path === '/get') {
        await logRequest(request, url, path, ctx);
        return vless();
      }

      // ===== / и любой другой путь — логируем и отдаём vless-заглушку =====
      await logRequest(request, url, path, ctx);
      return vless();
    } catch (e) {
      return new Response('error: ' + String(e?.message || e), {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
  },
};
