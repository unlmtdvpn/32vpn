// Minimal Cloudflare Worker: paste a URL -> get RAW JSON (or decoded text)
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    // API proxy endpoint to bypass browser CORS and fetch raw content
    if (path === "/api/fetch") {
      const corsHeaders = {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      };

      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders });
      }

      let targetUrl = url.searchParams.get("url") || "";
      let userAgent = url.searchParams.get("ua") || "INCY/4.0.8/android";
      let hwid = url.searchParams.get("hwid") || "";

      if (request.method === "POST") {
        try {
          const body = await request.json();
          targetUrl = String(body.url || targetUrl).trim();
          userAgent = String(body.ua || userAgent).trim();
          hwid = String(body.hwid || hwid).trim();
        } catch {
          return new Response(JSON.stringify({ ok: false, error: "Invalid JSON body" }), {
            status: 400,
            headers: corsHeaders
          });
        }
      }

      if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        return new Response(JSON.stringify({ ok: false, error: "Введите корректную ссылку (http:// или https://)" }), {
          status: 400,
          headers: corsHeaders
        });
      }

      try {
        const u = new URL(targetUrl);
        if (hwid && !u.searchParams.has("hwid")) {
          u.searchParams.set("hwid", hwid);
        }

        const headers = {
          "User-Agent": userAgent || "Mozilla/5.0",
          "Accept": "*/*"
        };
        if (hwid) {
          headers["hwid"] = hwid;
          headers["x-hwid"] = hwid;
        }

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 20000);
        let upstream;
        try {
          upstream = await fetch(u.toString(), {
            headers,
            redirect: "follow",
            signal: ctrl.signal
          });
        } finally {
          clearTimeout(timer);
        }

        const rawText = await upstream.text();
        let jsonData = null;
        let isJson = false;

        // 1) Try direct JSON parse
        try {
          jsonData = JSON.parse(rawText);
          isJson = true;
        } catch {}

        // 2) Try Base64 decode -> JSON parse
        let decodedText = "";
        if (!isJson) {
          const compact = rawText.trim().replace(/\s+/g, "");
          if (/^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 16) {
            try {
              const binary = atob(compact);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
              decodedText = new TextDecoder().decode(bytes);
              try {
                jsonData = JSON.parse(decodedText);
                isJson = true;
              } catch {}
            } catch {}
          }
        }

        return new Response(
          JSON.stringify({
            ok: upstream.ok,
            status: upstream.status,
            contentType: upstream.headers.get("content-type") || "",
            userinfo: upstream.headers.get("subscription-userinfo") || "",
            isJson,
            raw: rawText,
            decoded: decodedText || null,
            json: jsonData
          }, null, 2),
          { status: 200, headers: corsHeaders }
        );
      } catch (e) {
        return new Response(
          JSON.stringify({ ok: false, error: e && e.message ? e.message : String(e) }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // Serve minimalist UI on "/"
    return new Response(getHtml(), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }
};

function getHtml() {
  return `<!DOCTYPE html>
<html lang="ru" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RAW JSON Fetcher</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', system-ui, sans-serif; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen flex flex-col">
  <main class="max-w-4xl w-full mx-auto px-4 py-8 space-y-5 flex-1">
    <header class="flex items-center justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">RAW JSON Fetcher</h1>
        <p class="text-xs sm:text-sm text-slate-400 mt-0.5">Вставь ссылку — получи RAW JSON ответ (с поддержкой Base64)</p>
      </div>
      <span id="statusBadge" class="hidden px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-slate-800 text-slate-300"></span>
    </header>

    <form id="fetchForm" class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
      <div class="flex flex-col sm:flex-row gap-2">
        <input
          id="urlInput"
          type="url"
          required
          placeholder="https://example.com/sub/..."
          class="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          id="submitBtn"
          type="submit"
          class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shrink-0 cursor-pointer"
        >
          Получить RAW
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          id="uaInput"
          type="text"
          value="INCY/4.0.8/android"
          placeholder="User-Agent (необязательно)"
          class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 font-mono placeholder-slate-600 focus:outline-none focus:border-indigo-500"
        />
        <input
          id="hwidInput"
          type="text"
          placeholder="HWID (необязательно)"
          class="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 font-mono placeholder-slate-600 focus:outline-none focus:border-indigo-500"
        />
      </div>
    </form>

    <section class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      <div class="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs">
          <button type="button" data-view="raw" class="view-btn px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer">RAW</button>
          <button type="button" data-view="json" class="view-btn px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer">Pretty JSON</button>
          <button type="button" data-view="decoded" class="view-btn px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer">Decoded</button>
        </div>
        <div class="flex items-center gap-2">
          <button id="copyBtn" type="button" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer">Копировать</button>
          <button id="clearBtn" type="button" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-400 cursor-pointer">Очистить</button>
        </div>
      </div>
      <pre id="output" class="p-4 text-xs font-mono text-emerald-300 overflow-auto max-h-[65vh] whitespace-pre-wrap break-all min-h-[240px]">// Результат появится здесь</pre>
    </section>
  </main>

  <div id="toast" class="fixed bottom-5 right-5 hidden px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white shadow-xl"></div>

  <script>
    let lastData = null;
    let activeView = "raw";

    function showToast(msg, isError = false) {
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.className = "fixed bottom-5 right-5 px-4 py-2.5 rounded-xl text-xs shadow-xl border " +
        (isError ? "bg-rose-950 border-rose-500/50 text-rose-200" : "bg-slate-800 border-emerald-500/50 text-emerald-200");
      t.classList.remove("hidden");
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => t.classList.add("hidden"), 2500);
    }

    function renderOutput() {
      const out = document.getElementById("output");
      if (!lastData) {
        out.textContent = "// Результат появится здесь";
        return;
      }
      if (activeView === "raw") {
        out.textContent = lastData.raw || JSON.stringify(lastData, null, 2);
      } else if (activeView === "json") {
        if (lastData.json !== null && lastData.json !== undefined) {
          out.textContent = JSON.stringify(lastData.json, null, 2);
        } else {
          out.textContent = JSON.stringify(lastData, null, 2);
        }
      } else if (activeView === "decoded") {
        out.textContent = lastData.decoded || lastData.raw || "// Нет данных Base64";
      }
    }

    document.querySelectorAll(".view-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        activeView = btn.dataset.view;
        document.querySelectorAll(".view-btn").forEach(b => {
          b.className = "view-btn px-2.5 py-1 rounded-lg cursor-pointer " +
            (b === btn ? "bg-indigo-600 text-white font-semibold" : "bg-slate-800 text-slate-300 hover:bg-slate-700");
        });
        renderOutput();
      });
    });

    document.getElementById("fetchForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = document.getElementById("urlInput").value.trim();
      const ua = document.getElementById("uaInput").value.trim();
      const hwid = document.getElementById("hwidInput").value.trim();
      const btn = document.getElementById("submitBtn");
      const badge = document.getElementById("statusBadge");

      if (!url) return;
      btn.disabled = true;
      btn.textContent = "Загрузка...";

      try {
        const res = await fetch("/api/fetch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, ua, hwid })
        });
        const data = await res.json();
        lastData = data;
        badge.classList.remove("hidden");
        badge.textContent = "HTTP " + (data.status || res.status) + (data.isJson ? " • JSON" : "");
        badge.className = "px-2.5 py-1 rounded-lg text-xs font-mono font-semibold " +
          (data.ok ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-rose-500/15 text-rose-300 border border-rose-500/30");
        renderOutput();
        if (!data.ok && data.error) showToast(data.error, true);
      } catch (err) {
        showToast(err.message || "Ошибка запроса", true);
      } finally {
        btn.disabled = false;
        btn.textContent = "Получить RAW";
      }
    });

    document.getElementById("copyBtn").addEventListener("click", () => {
      const text = document.getElementById("output").textContent || "";
      if (!text) return;
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast("Скопировано");
      } catch {
        showToast("Не удалось скопировать", true);
      }
      document.body.removeChild(ta);
    });

    document.getElementById("clearBtn").addEventListener("click", () => {
      lastData = null;
      document.getElementById("urlInput").value = "";
      document.getElementById("statusBadge").classList.add("hidden");
      renderOutput();
    });
  </script>
</body>
</html>`;
}
