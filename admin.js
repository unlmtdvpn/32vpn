const FALLBACK_BASE_CSS = `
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
  }
  .btn.pri {
    background: var(--fg);
    color: var(--bg);
  }
  .btn.sec {
    background: var(--bg);
    color: var(--fg);
  }
  footer {
    margin-top: 32px;
    padding-top: 20px;
    border-top: 1px solid var(--bd);
    font-size: 13px;
    color: var(--mut);
  }
`;

let cachedBaseCss;
async function getBaseCss() {
  if (cachedBaseCss !== undefined) return cachedBaseCss;
  try {
    const spec = "./site.js";
    const mod = await import(/* @vite-ignore */ spec);
    cachedBaseCss = typeof mod?.BASE_CSS === "string" ? mod.BASE_CSS : FALLBACK_BASE_CSS;
  } catch (_) {
    cachedBaseCss = FALLBACK_BASE_CSS;
  }
  return cachedBaseCss;
}

function getAdminSecret(env) {
  return env.ADMIN_SECRET || "change-me-admin-key";
}

function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  const parts = raw.split(";").map((p) => p.trim());
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === name) {
      return decodeURIComponent(part.slice(eq + 1));
    }
  }
  return "";
}

function isAuthorized(request, env) {
  const expected = getAdminSecret(env);
  const url = new URL(request.url);
  const queryKey = url.searchParams.get("key") || "";
  const headerKey = request.headers.get("x-admin-key") || "";
  const cookieKey = getCookie(request, "admin_key");
  return queryKey === expected || headerKey === expected || cookieKey === expected;
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function generateToken(len = 16) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function computeStatus(sub) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (!sub.enabled) return "disabled";
  if (Number(sub.expire) > 0 && nowSec >= Number(sub.expire)) return "expired";
  if (Number(sub.total) > 0 && Number(sub.used) >= Number(sub.total)) return "limit";
  return "active";
}

function normalizeSub(rawObj, fallbackToken = "") {
  const token = rawObj.token || fallbackToken;
  const sub = {
    token,
    name: rawObj.name || `Подписка ${token.slice(0, 6)}`,
    enabled: rawObj.enabled !== undefined ? Boolean(rawObj.enabled) : !rawObj.disabled,
    expire: Number(rawObj.expire) || 0,
    total: Number(rawObj.total) || 0,
    used: Number(rawObj.used) || 0,
    deviceLimit: rawObj.deviceLimit !== undefined ? Number(rawObj.deviceLimit) : 6,
    devices: Array.isArray(rawObj.devices) ? rawObj.devices : [],
    createdAt: Number(rawObj.createdAt) || 0,
    tgUserId: rawObj.tgUserId || undefined,
    username: rawObj.username || undefined,
    planType: rawObj.planType || undefined
  };
  sub.status = computeStatus(sub);
  return sub;
}

async function listAllSubs(env) {
  const list = await env.SUBS_KV.list({ prefix: "sub:" });
  const subs = [];
  for (const keyObj of list.keys) {
    const raw = await env.SUBS_KV.get(keyObj.name);
    if (!raw) continue;
    try {
      const token = keyObj.name.slice(4);
      subs.push(normalizeSub(JSON.parse(raw), token));
    } catch (_) {}
  }
  subs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return subs;
}

async function handleAdminApi(request, env) {
  if (!isAuthorized(request, env)) {
    return jsonResp({ error: "Неверный ключ доступа. Открой /adminn?key=ТВОЙ_КЛЮЧ" }, 401);
  }

  const url = new URL(request.url);
  const action = url.pathname.replace(/^\/adminn\/api\//, "");

  if (action === "list" && request.method === "GET") {
    const subs = await listAllSubs(env);
    return jsonResp({ subs });
  }

  if (request.method !== "POST") {
    return jsonResp({ error: "Method not allowed" }, 405);
  }

  const body = await request.json().catch(() => ({}));

  if (action === "save") {
    const isEdit = Boolean(body.token);
    const token = isEdit ? String(body.token).trim() : generateToken(16);
    const kvKey = `sub:${token}`;
    const existingRaw = await env.SUBS_KV.get(kvKey);

    if (isEdit && !existingRaw) {
      return jsonResp({ error: "Подписка не найдена" }, 404);
    }

    const base = existingRaw
      ? normalizeSub(JSON.parse(existingRaw), token)
      : {
          token,
          name: "Новая подписка",
          enabled: true,
          expire: 0,
          total: 0,
          used: 0,
          deviceLimit: 6,
          devices: [],
          createdAt: Math.floor(Date.now() / 1000)
        };

    if (typeof body.name === "string" && body.name.trim()) base.name = body.name.trim();
    if (typeof body.enabled === "boolean") base.enabled = body.enabled;
    if (body.total !== undefined) base.total = Math.max(0, Number(body.total) || 0);
    if (body.used !== undefined) base.used = Math.max(0, Number(body.used) || 0);
    if (body.deviceLimit !== undefined) base.deviceLimit = Math.max(0, Math.round(Number(body.deviceLimit) || 0));
    if (body.expire !== undefined) base.expire = Math.max(0, Math.floor(Number(body.expire) || 0));

    base.status = computeStatus(base);
    await env.SUBS_KV.put(kvKey, JSON.stringify(base));
    return jsonResp({ ok: true, sub: base });
  }

  if (action === "extend") {
    const token = String(body.token || "").trim();
    const days = Number(body.days) || 0;
    const kvKey = `sub:${token}`;
    const raw = await env.SUBS_KV.get(kvKey);
    if (!raw) return jsonResp({ error: "Подписка не найдена" }, 404);

    const sub = normalizeSub(JSON.parse(raw), token);
    const nowSec = Math.floor(Date.now() / 1000);
    const startSec = sub.expire > nowSec ? sub.expire : nowSec;
    sub.expire = startSec + Math.round(days * 86400);
    sub.status = computeStatus(sub);

    await env.SUBS_KV.put(kvKey, JSON.stringify(sub));
    return jsonResp({ ok: true, sub });
  }

  if (action === "delete") {
    const token = String(body.token || "").trim();
    if (!token) return jsonResp({ error: "Не указан токен" }, 400);
    await env.SUBS_KV.delete(`sub:${token}`);
    return jsonResp({ ok: true });
  }

  if (action === "device-delete") {
    const token = String(body.token || "").trim();
    const hwid = String(body.hwid || "");
    const kvKey = `sub:${token}`;
    const raw = await env.SUBS_KV.get(kvKey);
    if (!raw) return jsonResp({ error: "Подписка не найдена" }, 404);

    const sub = normalizeSub(JSON.parse(raw), token);
    sub.devices = (sub.devices || []).filter((d) => d.hwid !== hwid);
    await env.SUBS_KV.put(kvKey, JSON.stringify(sub));
    return jsonResp({ ok: true, sub });
  }

  if (action === "devices-clear") {
    const token = String(body.token || "").trim();
    const kvKey = `sub:${token}`;
    const raw = await env.SUBS_KV.get(kvKey);
    if (!raw) return jsonResp({ error: "Подписка не найдена" }, 404);

    const sub = normalizeSub(JSON.parse(raw), token);
    sub.devices = [];
    await env.SUBS_KV.put(kvKey, JSON.stringify(sub));
    return jsonResp({ ok: true, sub });
  }

  return jsonResp({ error: "Unknown API action" }, 404);
}

function buildAdminHtml(baseCss) {
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>WLVPN — админ-панель</title>
<style>${baseCss}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:6px 0 18px}
.top h1{margin:0;font-size:26px;letter-spacing:-.5px}
.stats{display:flex;gap:10px;flex-wrap:wrap;color:var(--mut);font-size:14px;margin-bottom:14px}
.stats b{color:var(--fg)}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.tab{padding:8px 14px;border-radius:12px;border:1px solid var(--bd);background:var(--card);color:var(--mut);font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.tab:hover{border-color:var(--ac);color:var(--fg)}
.tab.active{background:var(--ac);border-color:var(--ac);color:var(--bg)}
.tab .cnt{padding:1px 7px;border-radius:99px;font-size:12px;background:rgba(255,255,255,.12)}
.tab.active .cnt{background:rgba(0,0,0,.18);color:var(--bg)}
.sec-title{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:20px 0 10px;font-size:16px;font-weight:700;color:var(--fg)}
.sec-title:first-child{margin-top:0}
.sec-title span{color:var(--mut);font-size:13px;font-weight:600}
.list{display:grid;gap:14px}
.item{padding:18px 20px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}
.title-wrap{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.name{font-weight:700;font-size:18px;word-break:break-word}
.src-badge{padding:3px 9px;border-radius:99px;font-size:12px;font-weight:600;border:1px solid var(--bd)}
.src-tg{color:#60a5fa;border-color:#60a5fa55;background:#60a5fa1a}
.src-man{color:#c084fc;border-color:#c084fc55;background:#c084fc1a}
.tg-sub{font-size:13px;color:var(--mut);margin-top:4px}
.tg-sub a{color:#60a5fa;text-decoration:none}
.tg-sub a:hover{text-decoration:underline}
.badge{padding:4px 12px;border-radius:99px;font-size:13px;font-weight:700;border:1px solid var(--bd)}
.b-active{color:#34d399;border-color:#34d39966;background:#34d3991a}
.b-off,.b-expired,.b-limit{color:#f87171;border-color:#f8717166;background:#f871711a}
.link{display:flex;gap:8px;margin:12px 0}
.link input{flex:1;min-width:0;padding:9px 11px;border:1px solid var(--bd);border-radius:10px;background:var(--bg);color:var(--fg);font:13px ui-monospace,Menlo,Consolas,monospace}
.meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;font-size:14px}
.meta span{display:block;color:var(--mut);font-size:12px}
.bar{height:7px;border-radius:99px;background:var(--bd);overflow:hidden;margin:12px 0 4px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--ac),var(--ac2))}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
button,.sbtn{font:inherit;cursor:pointer}
.sbtn{padding:8px 13px;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:var(--fg);font-size:14px;font-weight:600}
.sbtn:hover{border-color:var(--ac)}
.sbtn.danger{color:#f87171}
.btn{cursor:pointer;border:0}
dialog{border:1px solid var(--bd);border-radius:20px;background:var(--bg2);color:var(--fg);padding:0;max-width:460px;width:calc(100% - 32px)}
dialog::backdrop{background:rgba(0,0,0,.6);backdrop-filter:blur(4px)}
form.dlg{padding:24px;display:grid;gap:14px}
form.dlg h3{margin:0}
form.dlg label{display:grid;gap:5px;font-size:14px;color:var(--mut)}
form.dlg input[type=text],form.dlg input[type=number],form.dlg input[type=date]{padding:11px 12px;border:1px solid var(--bd);border-radius:10px;background:var(--bg);color:var(--fg);font:inherit}
form.dlg .chk{display:flex;align-items:center;gap:10px;color:var(--fg)}
.hint{font-size:12px;color:var(--mut)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dact{display:flex;gap:10px;justify-content:flex-end;margin-top:4px}
.devs{margin-top:12px;border-top:1px solid var(--bd);padding-top:10px}
.devs summary{cursor:pointer;font-weight:600;font-size:14px}
.dev{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--bd);font-size:13px}
.dev:last-of-type{border-bottom:0}
.dev b{font-size:14px}
.dev .mono{font:12px ui-monospace,Menlo,Consolas,monospace;word-break:break-all;color:var(--mut)}
.dev .ua{color:var(--mut);word-break:break-all}
.empty{text-align:center;color:var(--mut);padding:32px 10px}
#err{color:#f87171;font-weight:600;margin:0 0 12px;white-space:pre-wrap}
#toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--fg);color:var(--bg);padding:10px 18px;border-radius:12px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s}
#toast.on{opacity:1}
</style></head><body><div class="wrap">
<header class="nav"><a class="logo" href="/"><i>🛡</i>WLVPN · админка</a></header>
<div class="top"><h1>Подписки</h1><button class="btn pri" id="new">＋ Новая подписка</button></div>
<div id="err" hidden></div>
<div class="stats" id="stats"></div>
<div class="tabs" id="tabs"></div>
<div class="list" id="list"><div class="empty">Загрузка…</div></div>
<footer>Трафик в панели вводится вручную: воркер не видит, сколько реально прошло через серверы.</footer>
</div>

<dialog id="dlg"><form class="dlg" id="form" method="dialog">
<h3 id="dtitle">Подписка</h3>
<label>Название (кто это)<input type="text" id="f-name" placeholder="Например: Вася" maxlength="80" required></label>
<div class="row2">
<label>Лимит трафика, ГБ<input type="number" id="f-limit" min="0" step="any" value="0"><span class="hint">0 — безлимит</span></label>
<label>Использовано, ГБ<input type="number" id="f-used" min="0" step="any" value="0"></label>
</div>
<label>Лимит устройств<input type="number" id="f-dev" min="0" step="1" value="6"><span class="hint">0 — без лимита. По умолчанию 6</span></label>
<label>Действует до<input type="date" id="f-exp"><span class="hint">Пусто — бессрочно</span></label>
<label class="chk"><input type="checkbox" id="f-on" checked> Подписка включена</label>
<div class="dact"><button type="button" class="sbtn" id="cancel">Отмена</button><button class="btn pri" id="save" style="padding:10px 20px">Сохранить</button></div>
</form></dialog>
<div id="toast"></div>

<script>
const GB = 1073741824;
const $ = (s) => document.querySelector(s);
let subs = [], origin = location.origin, editing = null, currentTab = "all";

function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(b){if(!isFinite(b)||b<0)return"—";var u=["Б","КБ","МБ","ГБ","ТБ"],i=0;while(b>=1024&&i<4){b/=1024;i++}return b.toFixed(i?1:0).replace(".",",")+" "+u[i]}
function dateStr(sec){return new Date(sec*1000).toLocaleDateString("ru-RU",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Moscow"})}
function toInputDate(sec){if(!sec)return"";var d=new Date(sec*1000+3*3600*1000);return d.toISOString().slice(0,10)}
function toast(t){var el=$("#toast");el.textContent=t;el.classList.add("on");setTimeout(function(){el.classList.remove("on")},1800)}
function showErr(t){var e=$("#err");e.hidden=!t;e.textContent=t||""}

function isTelegramSub(s){
  return Boolean(s && (s.tgUserId || s.username || s.planType));
}

async function api(path, body){
  var r = await fetch("/adminn/api/"+path, {method: body?"POST":"GET", headers: body?{"Content-Type":"application/json"}:{}, body: body?JSON.stringify(body):undefined});
  var j = null; try { j = await r.json(); } catch(_) {}
  if(!r.ok) throw new Error((j && j.error) || ("Ошибка "+r.status));
  return j;
}

function devIcon(os){os=(os||"").toLowerCase();return os.indexOf("android")>=0?"🤖":(os.indexOf("ios")>=0?"🍎":"💻")}
function devHtml(d,t){
  return '<div class="dev"><div><b>'+devIcon(d.os)+' '+esc(d.app||"?")+' · '+esc(d.os||"неизвестно")+(d.model?' · '+esc(d.model):'')+'</b>'
   + '<div class="mono">HWID: '+esc(d.hwid)+'</div><div class="ua">Агент: '+esc(d.ua||"—")+'</div>'
   + '<div class="hint">Последний запрос: '+(d.last?new Date(d.last).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"}):"—")+'</div></div>'
   + '<button class="sbtn danger" data-a="deldev" data-t="'+t+'" data-h="'+esc(d.hwid)+'">Удалить</button></div>';
}
var openSet = {};
var STATUS = {active:["Активна","b-active"], disabled:["Отключена","b-off"], expired:["Истекла","b-expired"], limit:["Трафик исчерпан","b-limit"]};

function renderItem(s){
  var st = STATUS[s.status];
  var link = origin + "/sub/" + s.token;
  var pct = s.total ? Math.min(100, Math.round(s.used / s.total * 100)) : 0;
  var fromTg = isTelegramSub(s);
  var srcBadge = fromTg
    ? '<span class="src-badge src-tg">✈️ Telegram' + (s.planType === "trial" ? " · триал" : "") + '</span>'
    : '<span class="src-badge src-man">✍️ Вручную</span>';

  var tgDetails = "";
  if(fromTg){
    var parts = [];
    if(s.username) parts.push('<a href="https://t.me/'+esc(s.username)+'" target="_blank" rel="noopener">@'+esc(s.username)+'</a>');
    if(s.tgUserId) parts.push('ID: <code>'+esc(s.tgUserId)+'</code>');
    if(parts.length) tgDetails = '<div class="tg-sub">'+parts.join(" · ")+'</div>';
  }

  return '<div class="card item">'
   + '<div class="head"><div><div class="title-wrap"><div class="name">'+esc(s.name)+'</div>'+srcBadge+'</div>'+tgDetails+'</div><span class="badge '+st[1]+'">'+st[0]+'</span></div>'
   + '<div class="link"><input readonly value="'+esc(link)+'" onclick="this.select()"><button class="sbtn" data-a="copy" data-t="'+s.token+'">Копировать</button></div>'
   + '<div class="meta">'
   + '<div><span>Действует до</span>'+(s.expire?dateStr(s.expire):"Бессрочно")+'</div>'
   + '<div><span>Трафик</span>'+fmt(s.used)+(s.total?" из "+fmt(s.total):" · безлимит")+'</div>'
   + '<div><span>Устройства</span>'+(s.devices||[]).length+(s.deviceLimit?" из "+s.deviceLimit:" · без лимита")+'</div>'
   + '</div>'
   + (s.total ? '<div class="bar"><i style="width:'+pct+'%"></i></div>' : '')
   + '<details class="devs" data-t="'+s.token+'"'+(openSet[s.token]?' open':'')+'><summary>Устройства ('+(s.devices||[]).length+')</summary>'
   + ((s.devices||[]).length ? (s.devices||[]).map(function(d){return devHtml(d,s.token)}).join("") + '<div style="margin-top:10px"><button class="sbtn danger" data-a="clrdev" data-t="'+s.token+'">Удалить все устройства</button></div>' : '<div class="hint" style="margin-top:8px">Пока ни одного устройства</div>')
   + '</details>'
   + '<div class="acts">'
   + '<button class="sbtn" data-a="toggle" data-t="'+s.token+'">'+(s.enabled?"Отключить":"Включить")+'</button>'
   + '<button class="sbtn" data-a="ext" data-d="30" data-t="'+s.token+'">+30 дн.</button>'
   + '<button class="sbtn" data-a="ext" data-d="90" data-t="'+s.token+'">+90 дн.</button>'
   + '<button class="sbtn" data-a="reset" data-t="'+s.token+'">Сбросить трафик</button>'
   + '<button class="sbtn" data-a="edit" data-t="'+s.token+'">Изменить</button>'
   + '<button class="sbtn danger" data-a="del" data-t="'+s.token+'">Удалить</button>'
   + '</div></div>';
}

function render(){
  var tgSubs = subs.filter(isTelegramSub);
  var manSubs = subs.filter(function(s){return !isTelegramSub(s)});
  var active = subs.filter(function(s){return s.status==="active"}).length;

  $("#stats").innerHTML = "Всего: <b>"+subs.length+"</b> · Из Telegram: <b>"+tgSubs.length+"</b> · Вручную: <b>"+manSubs.length+"</b> · Активных: <b>"+active+"</b>";

  var tabDefs = [
    ["all", "Все", subs.length],
    ["tg", "✈️ Из Telegram", tgSubs.length],
    ["manual", "✍️ Добавленные вручную", manSubs.length]
  ];
  $("#tabs").innerHTML = tabDefs.map(function(t){
    return '<button type="button" class="tab'+(currentTab===t[0]?' active':'')+'" data-tab="'+t[0]+'">'+t[1]+'<span class="cnt">'+t[2]+'</span></button>';
  }).join("");

  if(!subs.length){
    $("#list").innerHTML = '<div class="empty card">Подписок пока нет. Нажми «Новая подписка».</div>';
    return;
  }

  if(currentTab === "tg"){
    $("#list").innerHTML = tgSubs.length
      ? tgSubs.map(renderItem).join("")
      : '<div class="empty card">Подписок из Telegram пока нет.</div>';
    return;
  }

  if(currentTab === "manual"){
    $("#list").innerHTML = manSubs.length
      ? manSubs.map(renderItem).join("")
      : '<div class="empty card">Подписок, добавленных вручную, пока нет.</div>';
    return;
  }

  var html = "";
  if(tgSubs.length){
    html += '<div class="sec-title">✈️ Из Telegram <span>'+tgSubs.length+'</span></div>' + tgSubs.map(renderItem).join("");
  }
  if(manSubs.length){
    html += '<div class="sec-title">✍️ Добавленные вручную <span>'+manSubs.length+'</span></div>' + manSubs.map(renderItem).join("");
  }
  $("#list").innerHTML = html;
}

async function load(){
  try { var j = await api("list"); subs = j.subs; showErr(""); render(); }
  catch(e){ $("#list").innerHTML = ""; showErr(e.message); }
}

function openDlg(s){
  editing = s ? s.token : null;
  $("#dtitle").textContent = s ? "Изменить подписку" : "Новая подписка";
  $("#f-name").value = s ? s.name : "";
  $("#f-limit").value = s ? +(s.total/GB).toFixed(3) : 0;
  $("#f-used").value = s ? +(s.used/GB).toFixed(3) : 0;
  var def = Math.floor(Date.now()/1000) + 30*86400;
  $("#f-exp").value = toInputDate(s ? s.expire : def);
  $("#f-on").checked = s ? s.enabled : true;
  $("#f-dev").value = s ? (s.deviceLimit||0) : 6;
  $("#dlg").showModal();
}

$("#tabs").addEventListener("click", function(e){
  var b = e.target.closest("button[data-tab]"); if(!b) return;
  currentTab = b.dataset.tab;
  render();
});

$("#new").onclick = function(){ openDlg(null); };
$("#cancel").onclick = function(){ $("#dlg").close(); };
$("#form").addEventListener("submit", async function(e){
  e.preventDefault();
  var d = $("#f-exp").value;
  var body = {
    token: editing,
    name: $("#f-name").value.trim(),
    enabled: $("#f-on").checked,
    total: Math.round((+$("#f-limit").value||0) * GB),
    used: Math.round((+$("#f-used").value||0) * GB),
    deviceLimit: Math.max(0, Math.round(+$("#f-dev").value||0)),
    expire: d ? Math.floor(new Date(d+"T23:59:59+03:00").getTime()/1000) : 0
  };
  try { await api("save", body); $("#dlg").close(); toast("Сохранено"); load(); }
  catch(err){ showErr(err.message); $("#dlg").close(); }
});

$("#list").addEventListener("click", async function(e){
  var sum = e.target.closest("summary");
  if(sum){ var det = sum.parentElement; openSet[det.dataset.t] = !det.open; return; }
  var b = e.target.closest("button[data-a]"); if(!b) return;
  var t = b.dataset.t, a = b.dataset.a, s = subs.find(function(x){return x.token===t});
  try {
    if(a==="copy"){ await navigator.clipboard.writeText(origin+"/sub/"+t); toast("Ссылка скопирована"); return; }
    if(a==="edit"){ openDlg(s); return; }
    if(a==="del"){ if(!confirm("Удалить подписку «"+s.name+"»? Ссылка перестанет работать.")) return; await api("delete",{token:t}); toast("Удалено"); }
    if(a==="toggle"){ await api("save",{token:t,enabled:!s.enabled}); toast(s.enabled?"Отключена":"Включена"); }
    if(a==="ext"){ await api("extend",{token:t,days:+b.dataset.d}); toast("Продлено на "+b.dataset.d+" дн."); }
    if(a==="deldev"){ if(!confirm("Удалить это устройство?")) return; await api("device-delete",{token:t,hwid:b.dataset.h}); toast("Устройство удалено"); }
    if(a==="clrdev"){ if(!confirm("Удалить все устройства подписки?")) return; await api("devices-clear",{token:t}); toast("Устройства удалены"); }
    if(a==="reset"){ await api("save",{token:t,used:0}); toast("Трафик сброшен"); }
    showErr(""); load();
  } catch(err){ showErr(err.message); }
});

load();
</script></body></html>`;
}

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function devicesSection(devices, limit) {
  const list = devices || [];
  const icon = (os) => { const o = String(os || "").toLowerCase(); return o.includes("android") ? "🤖" : o.includes("ios") ? "🍎" : "💻"; };
  const items = list.map((d) => {
    const last = d.last ? new Date(d.last).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" }) : "—";
    return `<div class="dv"><div class="dvi">
      <b>${icon(d.os)} ${escHtml(d.app || "?")} · ${escHtml(d.os || "неизвестно")}${d.model ? " · " + escHtml(d.model) : ""}</b>
      <div class="dvm">HWID: ${escHtml(d.hwid)}</div>
      <div class="dvu">Агент: ${escHtml(d.ua || "—")}</div>
      <div class="dvu">Последний запрос: ${escHtml(last)}</div>
    </div><button class="btn sec dvb" data-hwid="${escHtml(d.hwid)}" type="button">Удалить</button></div>`;
  }).join("");

  return `<div class="box card" style="margin-top:16px">
<style>
.dvh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px}
.dvh h3{margin:0;font-size:18px}.dvh span{color:var(--mut);font-size:14px}
.dv{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--bd)}
.dvi{min-width:0}.dvi b{font-size:15px}
.dvm{font:12px ui-monospace,Menlo,Consolas,monospace;word-break:break-all;margin-top:4px}
.dvu{font-size:12px;color:var(--mut);word-break:break-all;margin-top:2px}
.dvb{padding:8px 14px;font-size:14px;cursor:pointer;flex:none;color:var(--err)}
.dve{color:var(--mut);font-size:14px;padding:10px 0}
</style>
<div class="dvh"><h3>Устройства</h3><span>${list.length}${limit ? " из " + limit : " · без лимита"}</span></div>
${items || '<div class="dve">Пока ни одно устройство не подключалось.</div>'}
<p style="color:var(--mut);font-size:13px;margin:12px 0 0">Когда лимит устройств достигнут, новое устройство получает сервер «Лимит устройств». Удали ненужное, и место освободится.</p>
<script>
document.addEventListener("click", async function (e) {
  var b = e.target.closest(".dvb"); if (!b) return;
  if (!confirm("Удалить это устройство?")) return;
  try {
    var r = await fetch(location.pathname.replace(/\\/+$/, "") + "/device-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hwid: b.dataset.hwid }) });
    if (r.ok) location.reload(); else alert("Не удалось удалить устройство");
  } catch (_) { alert("Ошибка сети"); }
});
</script>
</div>`;
}

export async function handleAdminRequest(request, env) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/adminn/api/") || url.pathname.startsWith("/api/admin/")) {
    return handleAdminApi(request, env);
  }

  const queryKey = url.searchParams.get("key") || "";
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (queryKey && queryKey === getAdminSecret(env)) {
    headers["Set-Cookie"] = `admin_key=${encodeURIComponent(queryKey)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
  }

  const baseCss = await getBaseCss();
  return new Response(buildAdminHtml(baseCss), { status: 200, headers });
}