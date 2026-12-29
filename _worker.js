const DEFAULT_SOURCES = [
  "https://sub.node-green.ru/TZkqb2PJ-yPXE2qJ",
  "https://newsub.chkav-vpn.space/-psgceQX7b8YZfpp"
];
const DEFAULT_HWID = "B0C68E06-4B2B-D6FB-56DA-4131018AC445";
const DEFAULT_UA = "INCY/3.9.9/windows 11 Dalvik/21.0.12+8-LTS";
const CACHE_KEY = "sub_cache";
const SETTINGS_KEY = "admin_settings";
const SUBS_KEY = "subscriptions_db";

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // Handle Admin Panel & Admin API
      if (path.startsWith("/admin")) {
        return handleAdmin(request, env);
      }

      // Main subscription endpoint (/)
      const settings = await getSettings(env);
      
      // 1. Check Global Master Switch
      if (!settings.global_enabled) {
        return createDisabledResponse();
      }

      // 2. Check User-Agent (Must be Happ or Incy)
      const ua = request.headers.get("user-agent") || "";
      if (!/happ|incy/i.test(ua)) {
        return createDisabledResponse();
      }

      // 3. Check HWID
      const hwid = url.searchParams.get("hwid") || request.headers.get("hwid") || request.headers.get("x-hwid") || "";
      if (!hwid) {
        return createDisabledResponse();
      }

      const subs = await getSubscriptions(env);
      const sub = subs[hwid];
      if (!sub || !sub.enabled) {
        return createDisabledResponse();
      }

      // All checks passed, serve subscription
      let data = await env.DB.get(CACHE_KEY, "json");
      if (!data) data = await refresh(env, settings.sources);
      return handleSub(data.main, data.backup);
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
  },

  async scheduled(event, env, ctx) {
    const settings = await getSettings(env);
    ctx.waitUntil(refresh(env, settings.sources));
  }
};

// ====== Settings & Subscriptions Management in KV ======

async function getSettings(env) {
  try {
    let s = await env.DB.get(SETTINGS_KEY, "json");
    if (!s) {
      s = {
        global_enabled: true,
        sources: DEFAULT_SOURCES,
        admin_password: "admin123"
      };
      await env.DB.put(SETTINGS_KEY, JSON.stringify(s));
    }
    return s;
  } catch {
    return {
      global_enabled: true,
      sources: DEFAULT_SOURCES,
      admin_password: "admin123"
    };
  }
}

async function saveSettings(env, settings) {
  await env.DB.put(SETTINGS_KEY, JSON.stringify(settings));
}

async function getSubscriptions(env) {
  try {
    let subs = await env.DB.get(SUBS_KEY, "json");
    if (!subs) {
      // Default initial subscription with DEFAULT_HWID enabled
      subs = {
        [DEFAULT_HWID]: {
          hwid: DEFAULT_HWID,
          name: "Default Client (Incy)",
          enabled: true,
          created_at: Date.now()
        }
      };
      await env.DB.put(SUBS_KEY, JSON.stringify(subs));
    }
    return subs;
  } catch {
    return {};
  }
}

async function saveSubscriptions(env, subs) {
  await env.DB.put(SUBS_KEY, JSON.stringify(subs));
}

// ====== Disabled Response (1 empty server) ======
function createDisabledResponse() {
  const disabledUri = "vless://00000000-0000-0000-0000-000000000000@127.0.0.1:443?type=tcp&security=none#Подписка отключена";
  const b64 = toBase64Utf8(disabledUri + "\n");
  return new Response(b64, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "Подписка отключена",
      "Subscription-Userinfo": "upload=0; download=0; total=0; expire=0"
    }
  });
}

// ====== Admin Panel & API Handler ======
async function handleAdmin(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // Simple token/cookie or header check for API endpoints
  if (path.startsWith("/admin/api/")) {
    const authHeader = request.headers.get("Authorization") || "";
    const settings = await getSettings(env);
    
    if (path === "/admin/api/login" && method === "POST") {
      try {
        const body = await request.json();
        if (body.password === settings.admin_password) {
          return new Response(JSON.stringify({ success: true, token: settings.admin_password }), {
            headers: { "Content-Type": "application/json" }
          });
        }
        return new Response(JSON.stringify({ success: false, error: "Неверный пароль" }), { status: 401, headers: { "Content-Type": "application/json" } });
      } catch {
        return new Response(JSON.stringify({ success: false, error: "Bad request" }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
    }

    // Protect all other admin API endpoints
    if (authHeader !== `Bearer ${settings.admin_password}`) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    if (path === "/admin/api/data" && method === "GET") {
      const subs = await getSubscriptions(env);
      return new Response(JSON.stringify({ settings, subscriptions: subs }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (path === "/admin/api/settings" && method === "POST") {
      try {
        const body = await request.json();
        settings.global_enabled = Boolean(body.global_enabled);
        if (Array.isArray(body.sources)) {
          settings.sources = body.sources.filter(s => typeof s === 'string' && s.trim().length > 0);
        }
        if (body.new_password && body.new_password.trim().length > 0) {
          settings.admin_password = body.new_password.trim();
        }
        await saveSettings(env, settings);
        return new Response(JSON.stringify({ success: true, settings }), { headers: { "Content-Type": "application/json" } });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
    }

    if (path === "/admin/api/subscription" && method === "POST") {
      try {
        const body = await request.json();
        const hwid = (body.hwid || "").trim();
        const name = (body.name || "").trim() || "Без имени";
        if (!hwid) {
          return new Response(JSON.stringify({ success: false, error: "HWID обязателен" }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
        const subs = await getSubscriptions(env);
        subs[hwid] = {
          hwid,
          name,
          enabled: body.enabled !== false,
          created_at: subs[hwid]?.created_at || Date.now()
        };
        await saveSubscriptions(env, subs);
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), { headers: { "Content-Type": "application/json" } });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
    }

    if (path === "/admin/api/subscription/toggle" && method === "POST") {
      try {
        const body = await request.json();
        const hwid = body.hwid;
        const subs = await getSubscriptions(env);
        if (subs[hwid]) {
          subs[hwid].enabled = !subs[hwid].enabled;
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), { headers: { "Content-Type": "application/json" } });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
    }

    if (path === "/admin/api/subscription/delete" && method === "POST") {
      try {
        const body = await request.json();
        const hwid = body.hwid;
        const subs = await getSubscriptions(env);
        if (subs[hwid]) {
          delete subs[hwid];
          await saveSubscriptions(env, subs);
        }
        return new Response(JSON.stringify({ success: true, subscriptions: subs }), { headers: { "Content-Type": "application/json" } });
      } catch (e) {
        return new Response(JSON.stringify({ success: false, error: e.message }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: { "Content-Type": "application/json" } });
  }

  // Render Admin HTML UI
  return new Response(getAdminHtml(), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

// ====== Worker Subscription Logic ======

async function fetchSrc(url) {
  const u = new URL(url);
  u.searchParams.set("hwid", DEFAULT_HWID);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);

  try {
    let r = await fetch(u.toString(), {
      headers: {
        "User-Agent": DEFAULT_UA,
        "Accept": "*/*",
        "hwid": DEFAULT_HWID,
        "x-hwid": DEFAULT_HWID,
        "x-app-version": "3.9.9"
      },
      redirect: "manual",
      signal: ctrl.signal
    });

    if (r.status >= 300 && r.status < 400) {
      const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
      r = await fetch(u.toString(), {
        headers: {
          "User-Agent": DEFAULT_UA,
          "Accept": "*/*",
          "hwid": DEFAULT_HWID,
          "x-hwid": DEFAULT_HWID,
          "x-app-version": "3.9.9",
          ...(cookie ? { Cookie: cookie } : {})
        },
        redirect: "manual",
        signal: ctrl.signal
      });
    }

    if (!r.ok) return { text: "", userinfo: null };
    return {
      text: await r.text(),
      userinfo: r.headers.get("subscription-userinfo") || null
    };
  } catch (_) {
    return { text: "", userinfo: null };
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(env, sources) {
  const srcList = (sources && sources.length > 0) ? sources : DEFAULT_SOURCES;
  const [main, backup] = await Promise.all(srcList.map(fetchSrc));
  const data = { main, backup };
  if (main.text || backup.text) await env.DB.put(CACHE_KEY, JSON.stringify(data));
  return data;
}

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

function detectFormat(text) {
  if (!text) return { type: "empty" };
  const t = text.trim();
  if (t.startsWith("[")) { try { const v = JSON.parse(t); if (Array.isArray(v)) return { type: "json", value: v }; } catch (_) {} }
  if (t.startsWith("{")) { try { const v = JSON.parse(t); if (v && typeof v === "object") return { type: "json", value: [v] }; } catch (_) {} }

  const c = t.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(c) && c.length > 16) {
    try {
      const d = fromBase64Utf8(c).trim();
      if (d.startsWith("[") || d.startsWith("{")) {
        try { const v = JSON.parse(d); return { type: "json", value: Array.isArray(v) ? v : [v], wasB64: true }; } catch (_) {}
      }
      if (/:\/\//.test(d)) return { type: "uris", value: d.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: true };
    } catch (_) {}
  }
  if (/:\/\//.test(t)) return { type: "uris", value: t.split(/\r?\n/).map(l => l.trim()).filter(Boolean), wasB64: false };
  return { type: "unknown", value: t };
}

function handleSub(mainRes, backupRes) {
  function getCleanName(item) {
    let s = typeof item === 'string' ? (item.includes('#') ? decodeURIComponent(item.split('#').pop()) : "") : (item?.remarks || item?.tag || "");
    if (!s) return "";
    s = s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}]/gu, ' ');
    s = s.replace(/[^\p{L}\p{N}\s]+/gu, ' ');
    s = s.toLowerCase().replace(/\s+/g, ' ').trim();
    const ignore = new Set(['lte', 'антиглушилка', 'youtube', 'без', 'рекламы', 'для', 'востока', 'рф', 'авто', 'самый', 'быстрый', 'рекомендуем', 'выбрать', 'именно', 'его', 'vless', 'tcp', 'reality', 'ws', 'tls', 'json', 'xhttp', 'сервер', 'источник', 'резервный', 'основной', 'подписка', 'хопноде', 'hopnode']);
    return s.split(' ').filter(w => w.length > 1 && !ignore.has(w) && !/^\d+$/.test(w)).join(' ');
  }

  function getIdentity(item) {
    if (typeof item === 'string') {
      const hash = item.indexOf('#');
      return hash !== -1 ? item.slice(0, hash) : item;
    }
    if (item?.outbounds) {
      const ob = item.outbounds.find(o => ['vless', 'vmess', 'trojan'].includes(o.protocol));
      if (ob?.settings?.vnext?.[0]) return ob.settings.vnext[0].address + ":" + ob.settings.vnext[0].port;
    }
    return JSON.stringify(item);
  }

  function xrayToVlessUri(cfg) {
    const ob = cfg?.outbounds?.find(o => o.protocol === "vless" && o.settings?.vnext?.[0]?.users?.[0]);
    if (!ob) return null;
    const v = ob.settings.vnext[0];
    const user = v.users[0];
    const ss = ob.streamSettings || {};
    const rs = ss.realitySettings || {};
    const p = new URLSearchParams({ type: ss.network || "tcp", security: ss.security || "none" });
    if (user.flow) p.set("flow", user.flow);
    if (rs.serverName) p.set("sni", rs.serverName);
    return `vless://${user.id}@${v.address}:${v.port}?${p.toString()}#${encodeURIComponent(cfg.remarks || "")}`;
  }

  function mergeLists(mainList, backupList) {
    const finalList = [...mainList];
    const backupsByName = new Map();
    backupList.forEach(b => {
      const name = getCleanName(b);
      if (name) {
        if (!backupsByName.has(name)) backupsByName.set(name, []);
        backupsByName.get(name).push(b);
      }
    });
    finalList.forEach(m => {
      const mName = getCleanName(m);
      if (mName && backupsByName.has(mName)) {
        backupsByName.get(mName).forEach(b => {
          if (!finalList.some(f => getIdentity(f) === getIdentity(b))) finalList.push(b);
        });
        backupsByName.delete(mName);
      }
    });
    return finalList;
  }

  function stripDescription(item) {
    if (typeof item === "string") return item.replace(/[?&]serverDescription=[^&#]*/gi, "");
    if (Array.isArray(item)) return item.map(stripDescription);
    if (item && typeof item === "object") return Object.fromEntries(Object.entries(item).filter(([k]) => k.toLowerCase() !== "serverdescription").map(([k, v]) => [k, stripDescription(v)]));
    return item;
  }

  const mainFmt = detectFormat(mainRes.text), backupFmt = detectFormat(backupRes.text);
  let output, contentType;
  const isAuto = (item) => (typeof item === 'string' ? decodeURIComponent(item.split('#').pop() || "") : (item.remarks || "")).toLowerCase().includes('auto');

  if (mainFmt.type === "uris") {
    const mainList = stripDescription(mainFmt.value);
    const backupList = backupFmt.type === "uris" ? backupFmt.value : (backupFmt.type === "json" ? backupFmt.value.map(xrayToVlessUri).filter(Boolean) : []);
    const merged = mergeLists(mainList, stripDescription(backupList).filter(l => !isAuto(l)));
    output = mainFmt.wasB64 ? toBase64Utf8(merged.join("\n") + "\n") : merged.join("\n") + "\n";
    contentType = "text/plain; charset=utf-8";
  } else {
    output = JSON.stringify(mainFmt.value, null, 2);
    contentType = "application/json; charset=utf-8";
  }

  return new Response(output, { 
    headers: { 
      "Content-Type": contentType, 
      "Access-Control-Allow-Origin": "*",
      "Profile-Title": "vpn",
      "Subscription-Userinfo": (mainRes.userinfo || backupRes.userinfo || "").replace(/expire=\d+/i, "")
    } 
  });
}

// ====== Admin Panel HTML Design (Tailwind CSS, Glassmorphism) ======
function getAdminHtml() {
  return `<!DOCTYPE html>
<html lang="ru" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VPN Admin Panel</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        brand: { 500: '#6366f1', 600: '#4f46e5' }
                    }
                }
            }
        }
    </script>
    <style>
        .glass { background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.08); }
    </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans min-h-screen selection:bg-indigo-500 selection:text-white">

    <!-- Login Modal / Screen -->
    <div id="loginScreen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md">
        <div class="glass p-8 rounded-2xl w-full max-w-md shadow-2xl border border-slate-800">
            <div class="text-center mb-6">
                <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
                    <i class="fa-solid fa-shield-halved text-white text-xl"></i>
                </div>
                <h1 class="text-2xl font-bold text-white">Админ-панель VPN</h1>
                <p class="text-slate-400 text-sm mt-1">Введите пароль для доступа</p>
            </div>
            <form id="loginForm" onsubmit="handleLogin(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Пароль</label>
                    <input type="password" id="adminPass" required class="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 transition-colors" placeholder="••••••••">
                </div>
                <div id="loginError" class="text-rose-400 text-xs hidden"></div>
                <button type="submit" class="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold shadow-lg shadow-indigo-600/30 hover:opacity-95 transition-all">
                    Войти
                </button>
            </form>
        </div>
    </div>

    <!-- Main Admin Dashboard -->
    <div id="dashboard" class="hidden min-h-screen flex flex-col">
        <!-- Header -->
        <header class="glass border-b border-slate-800 sticky top-0 z-30">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-md shadow-indigo-500/20">
                        <i class="fa-solid fa-network-wired text-white text-sm"></i>
                    </div>
                    <span class="font-bold text-lg text-white">VPN Control Center</span>
                </div>
                <div class="flex items-center gap-4">
                    <button onclick="logout()" class="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-colors">
                        <i class="fa-solid fa-right-from-bracket mr-1.5"></i> Выйти
                    </button>
                </div>
            </div>
        </header>

        <!-- Content -->
        <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full space-y-8">
            
            <!-- Top Controls Grid -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Global Master Switch Card -->
                <div class="glass p-6 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                        <h3 class="text-white font-bold text-base">Главный рубильник (Выдача по /)</h3>
                        <p class="text-slate-400 text-xs mt-1">При выключении все клиенты получат пустой сервер «Подписка отключена»</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="globalToggle" onchange="toggleGlobal()" class="sr-only peer">
                        <div class="w-14 h-7 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                </div>

                <!-- Sources Management Card -->
                <div class="glass p-6 rounded-2xl border border-slate-800">
                    <h3 class="text-white font-bold text-base mb-2">Источники (Ссылки)</h3>
                    <p class="text-slate-400 text-xs mb-4">Укажите ссылки на конфигурации (по одной на строку)</p>
                    <form onsubmit="saveSourcesForm(event)" class="space-y-3">
                        <textarea id="sourcesInput" rows="2" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"></textarea>
                        <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-all">
                            Сохранить источники
                        </button>
                    </form>
                </div>
            </div>

            <!-- Subscriptions Section -->
            <div class="glass p-6 rounded-2xl border border-slate-800">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <h3 class="text-white font-bold text-lg">Управление подписками (HWID)</h3>
                        <p class="text-slate-400 text-xs mt-0.5">Только клиенты Happ или Incy с разрешенным HWID могут получать конфиги</p>
                    </div>
                    <button onclick="openAddModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs shadow-lg shadow-indigo-600/20 hover:scale-105 transition-all flex items-center gap-2">
                        <i class="fa-solid fa-plus"></i> Добавить подписку
                    </button>
                </div>

                <!-- Subscriptions Table -->
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-800 text-slate-400 text-xs font-semibold">
                                <th class="py-3 px-4">Имя / Описание</th>
                                <th class="py-3 px-4">HWID</th>
                                <th class="py-3 px-4">Статус</th>
                                <th class="py-3 px-4">Создано</th>
                                <th class="py-3 px-4 text-right">Действия</th>
                            </tr>
                        </thead>
                        <tbody id="subsTableBody" class="divide-y divide-slate-800/60 text-sm">
                            <!-- Populated via JS -->
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Settings / Password Section -->
            <div class="glass p-6 rounded-2xl border border-slate-800 max-w-md">
                <h3 class="text-white font-bold text-base mb-2">Сменить пароль администратора</h3>
                <form onsubmit="changePassword(event)" class="space-y-3">
                    <input type="password" id="newPassInput" required placeholder="Новый пароль" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500">
                    <button type="submit" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 transition-all">
                        Обновить пароль
                    </button>
                </form>
            </div>
        </main>
    </div>

    <!-- Add/Edit Subscription Modal -->
    <div id="subModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm hidden">
        <div class="glass p-6 rounded-2xl w-full max-w-md border border-slate-800 shadow-2xl">
            <h3 id="modalTitle" class="text-lg font-bold text-white mb-4">Добавить подписку</h3>
            <form onsubmit="saveSubscription(event)" class="space-y-4">
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">Имя / Устройство</label>
                    <input type="text" id="subName" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500" placeholder="Телефон Ивана (Incy)">
                </div>
                <div>
                    <label class="block text-xs font-medium text-slate-400 mb-1">HWID</label>
                    <input type="text" id="subHwid" required class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono focus:outline-none focus:border-indigo-500" placeholder="B0C68E06-4B2B-D6FB-56DA-4131018AC445">
                </div>
                <div class="flex items-center gap-2">
                    <input type="checkbox" id="subEnabled" checked class="w-4 h-4 rounded bg-slate-900 border-slate-800 text-indigo-600 focus:ring-indigo-500">
                    <label for="subEnabled" class="text-sm text-slate-300">Активна (разрешать выдачу)</label>
                </div>
                <div class="flex justify-end gap-3 pt-2">
                    <button type="button" onclick="closeSubModal()" class="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-800">Отмена</button>
                    <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500">Сохранить</button>
                </div>
            </form>
        </div>
    </div>

    <script>
        let authToken = localStorage.getItem('vpn_admin_token') || '';

        if (authToken) {
            checkAuthAndLoad();
        }

        async function handleLogin(e) {
            e.preventDefault();
            const pass = document.getElementById('adminPass').value;
            const errDiv = document.getElementById('loginError');
            errDiv.classList.add('hidden');

            try {
                const res = await fetch('/admin/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password: pass })
                });
                const data = await res.json();
                if (data.success) {
                    authToken = data.token;
                    localStorage.setItem('vpn_admin_token', authToken);
                    document.getElementById('loginScreen').classList.add('hidden');
                    document.getElementById('dashboard').classList.remove('hidden');
                    loadDashboardData();
                } else {
                    errDiv.textContent = data.error || 'Ошибка входа';
                    errDiv.classList.remove('hidden');
                }
            } catch (err) {
                errDiv.textContent = 'Ошибка сети';
                errDiv.classList.remove('hidden');
            }
        }

        async function checkAuthAndLoad() {
            try {
                const res = await fetch('/admin/api/data', {
                    headers: { 'Authorization': 'Bearer ' + authToken }
                });
                if (res.ok) {
                    document.getElementById('loginScreen').classList.add('hidden');
                    document.getElementById('dashboard').classList.remove('hidden');
                    loadDashboardData();
                } else {
                    localStorage.removeItem('vpn_admin_token');
                    authToken = '';
                }
            } catch {
                localStorage.removeItem('vpn_admin_token');
            }
        }

        function logout() {
            localStorage.removeItem('vpn_admin_token');
            location.reload();
        }

        async function loadDashboardData() {
            try {
                const res = await fetch('/admin/api/data', {
                    headers: { 'Authorization': 'Bearer ' + authToken }
                });
                const data = await res.json();
                
                // Set global toggle
                document.getElementById('globalToggle').checked = data.settings.global_enabled;
                
                // Set sources
                document.getElementById('sourcesInput').value = (data.settings.sources || []).join('\\n');

                // Render subscriptions table
                renderSubsTable(data.subscriptions);
            } catch (err) {
                console.error(err);
            }
        }

        async function toggleGlobal() {
            const enabled = document.getElementById('globalToggle').checked;
            try {
                const res = await fetch('/admin/api/settings', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ global_enabled: enabled, sources: getSourcesArray() })
                });
                const data = await res.json();
                if (!data.success) alert('Ошибка сохранения');
            } catch (err) {
                alert('Ошибка сети');
            }
        }

        async function saveSourcesForm(e) {
            e.preventDefault();
            const sources = getSourcesArray();
            const enabled = document.getElementById('globalToggle').checked;
            try {
                const res = await fetch('/admin/api/settings', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ global_enabled: enabled, sources })
                });
                const data = await res.json();
                if (data.success) {
                    alert('Источники успешно сохранены!');
                } else {
                    alert('Ошибка: ' + data.error);
                }
            } catch {
                alert('Ошибка сети');
            }
        }

        function getSourcesArray() {
            return document.getElementById('sourcesInput').value.split('\\n').map(s => s.trim()).filter(Boolean);
        }

        async function changePassword(e) {
            e.preventDefault();
            const new_password = document.getElementById('newPassInput').value;
            const enabled = document.getElementById('globalToggle').checked;
            try {
                const res = await fetch('/admin/api/settings', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ global_enabled: enabled, sources: getSourcesArray(), new_password })
                });
                const data = await res.json();
                if (data.success) {
                    authToken = new_password;
                    localStorage.setItem('vpn_admin_token', authToken);
                    alert('Пароль успешно изменен!');
                    document.getElementById('newPassInput').value = '';
                } else {
                    alert('Ошибка');
                }
            } catch {
                alert('Ошибка сети');
            }
        }

        function renderSubsTable(subs) {
            const tbody = document.getElementById('subsTableBody');
            tbody.innerHTML = '';
            const keys = Object.keys(subs);
            if (keys.length === 0) {
                tbody.innerHTML = \`<tr><td colspan="5" class="py-6 text-center text-slate-500 text-xs">Нет добавленных подписок</td></tr>\`;
                return;
            }

            keys.forEach(hwid => {
                const sub = subs[hwid];
                const dateStr = new Date(sub.created_at || Date.now()).toLocaleDateString();
                const tr = document.createElement('tr');
                tr.className = 'hover:bg-slate-900/40 transition-colors';
                tr.innerHTML = \`
                    <td class="py-3 px-4 font-medium text-white">\${escapeHtml(sub.name)}</td>
                    <td class="py-3 px-4 font-mono text-xs text-indigo-300">\${escapeHtml(sub.hwid)}</td>
                    <td class="py-3 px-4">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium \${sub.enabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}">
                            <span class="w-1.5 h-1.5 rounded-full \${sub.enabled ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
                            \${sub.enabled ? 'Активна' : 'Отключена'}
                        </span>
                    </td>
                    <td class="py-3 px-4 text-xs text-slate-400">\${dateStr}</td>
                    <td class="py-3 px-4 text-right space-x-2">
                        <button onclick="toggleSub('\${sub.hwid}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs transition-colors" title="Включить/Выключить">
                            <i class="fa-solid \${sub.enabled ? 'fa-toggle-on text-emerald-400' : 'fa-toggle-off text-slate-500'}"></i>
                        </button>
                        <button onclick="deleteSub('\${sub.hwid}')" class="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs transition-colors" title="Удалить">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                \`;
                tbody.appendChild(tr);
            });
        }

        function openAddModal() {
            document.getElementById('subName').value = '';
            document.getElementById('subHwid').value = '';
            document.getElementById('subEnabled').checked = true;
            document.getElementById('subModal').classList.remove('hidden');
        }

        function closeSubModal() {
            document.getElementById('subModal').classList.add('hidden');
        }

        async function saveSubscription(e) {
            e.preventDefault();
            const name = document.getElementById('subName').value;
            const hwid = document.getElementById('subHwid').value;
            const enabled = document.getElementById('subEnabled').checked;

            try {
                const res = await fetch('/admin/api/subscription', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ name, hwid, enabled })
                });
                const data = await res.json();
                if (data.success) {
                    closeSubModal();
                    renderSubsTable(data.subscriptions);
                } else {
                    alert('Ошибка: ' + data.error);
                }
            } catch {
                alert('Ошибка сети');
            }
        }

        async function toggleSub(hwid) {
            try {
                const res = await fetch('/admin/api/subscription/toggle', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ hwid })
                });
                const data = await res.json();
                if (data.success) {
                    renderSubsTable(data.subscriptions);
                }
            } catch {
                alert('Ошибка сети');
            }
        }

        async function deleteSub(hwid) {
            if (!confirm('Удалить эту подписку?')) return;
            try {
                const res = await fetch('/admin/api/subscription/delete', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + authToken
                    },
                    body: JSON.stringify({ hwid })
                });
                const data = await res.json();
                if (data.success) {
                    renderSubsTable(data.subscriptions);
                }
            } catch {
                alert('Ошибка сети');
            }
        }

        function escapeHtml(str) {
            return (str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(0, "&#039;");
        }
    </script>
</body>
</html>`;
}
