// ============================================================
// АДМИН-ПАНЕЛЬ ПОДПИСОК (/admin2026)
// ============================================================

const FALLBACK_BASE_CSS = `
:root{--bg:#0b0f17;--bg2:#121826;--card:#151d2e;--fg:#f1f5f9;--mut:#94a3b8;--bd:#263248;--ac:#3b82f6;--ac2:#06b6d4;--err:#f87171}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:980px;margin:0 auto;padding:20px 16px 64px}
.nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.logo{display:inline-flex;align-items:center;gap:8px;color:var(--fg);text-decoration:none;font-weight:700;font-size:17px}
.logo i{font-style:normal}
.card{background:var(--card);border:1px solid var(--bd);border-radius:16px}
.btn{padding:10px 16px;border-radius:12px;background:var(--bg2);color:var(--fg);border:1px solid var(--bd);font-weight:600}
.btn.pri{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}
footer{margin-top:32px;color:var(--mut);font-size:13px;text-align:center}
`;

let cachedBaseCss = null;

async function resolveBaseCss() {
  if (cachedBaseCss !== null) return cachedBaseCss;
  try {
    const mod = await import("./site.js");
    if (mod && typeof mod.BASE_CSS === "string" && mod.BASE_CSS.trim()) {
      cachedBaseCss = mod.BASE_CSS;
      return cachedBaseCss;
    }
  } catch (_) {
    // Работаем с fallback-стилями, если site.js недоступен
  }
  cachedBaseCss = FALLBACK_BASE_CSS;
  return cachedBaseCss;
}

export function buildAdminHtml(baseCss = FALLBACK_BASE_CSS) {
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
.tab.active{background:var(--ac);border-color:var(--ac);color:#fff}
.tab .cnt{padding:1px 7px;border-radius:99px;font-size:12px;background:rgba(255,255,255,.12)}
.tab.active .cnt{background:rgba(0,0,0,.22);color:#fff}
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
  var r = await fetch("/admin2026/api/"+path, {method: body?"POST":"GET", headers: body?{"Content-Type":"application/json"}:{}, body: body?JSON.stringify(body):undefined});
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
  var st = STATUS[s.status] || STATUS.active;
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
  try { var j = await api("list"); subs = j.subs || []; showErr(""); render(); }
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

export const ADMIN_HTML = buildAdminHtml(FALLBACK_BASE_CSS);

function isAuthorized(request, env) {
  const secret = typeof env?.ADMIN_SECRET === "string" ? env.ADMIN_SECRET.trim() : "";
  const password = typeof env?.ADMIN_PASSWORD === "string" ? env.ADMIN_PASSWORD.trim() : "";
  const validKeys = [secret, password].filter(Boolean);
  if (validKeys.length === 0) return true;
  const url = new URL(request.url);
  const qKey = (url.searchParams.get("key") || "").trim();
  const hKey = (request.headers.get("x-admin-key") || "").trim();
  let cKey = "";
  const cookie = request.headers.get("cookie") || "";
  for (const part of cookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === "admin_key") {
      cKey = decodeURIComponent(part.slice(eq + 1).trim());
      break;
    }
  }
  return (
    validKeys.includes(qKey) ||
    validKeys.includes(hKey) ||
    validKeys.includes(cKey)
  );
}

function getKv(env) {
  if (env && typeof env.KV === "object" && typeof env.KV.get === "function") {
    return env.KV;
  }
  if (env && typeof env.SUBS_KV === "object" && typeof env.SUBS_KV.get === "function") {
    return env.SUBS_KV;
  }
  return null;
}

function jsonRes(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function sanitizeToken(raw) {
  return String(raw || "")
    .trim()
    .replace(/^sub:/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

function genToken() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  let s = "";
  for (let i = 0; i < buf.length; i++) s += chars[buf[i] % chars.length];
  return s;
}

function computeStatus(sub, nowSec) {
  if (sub.enabled === false) return "disabled";
  if (sub.expire > 0 && sub.expire <= nowSec) return "expired";
  if (sub.total > 0 && sub.used >= sub.total) return "limit";
  return "active";
}

function normalizeRecord(raw, fallbackToken = "") {
  if (!raw) return null;
  let obj = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }
  if (!obj || typeof obj !== "object") return null;

  const token = sanitizeToken(obj.token || fallbackToken);
  if (!token) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const expireRaw = Number(obj.expire ?? obj.expiresAt ?? 0);
  const expire =
    Number.isFinite(expireRaw) && expireRaw > 0
      ? expireRaw > 1e12
        ? Math.floor(expireRaw / 1000)
        : Math.floor(expireRaw)
      : 0;

  const totalRaw = Number(obj.total ?? obj.trafficLimit ?? 0);
  const usedRaw = Number(obj.used ?? obj.download ?? obj.usedBytes ?? 0);
  const limitRaw = Number(obj.deviceLimit ?? 6);

  const rec = {
    token,
    name:
      typeof obj.name === "string" && obj.name.trim()
        ? obj.name.trim()
        : typeof obj.label === "string" && obj.label.trim()
        ? obj.label.trim()
        : token,
    enabled: obj.enabled !== false,
    expire,
    total: Number.isFinite(totalRaw) && totalRaw > 0 ? Math.floor(totalRaw) : 0,
    used: Number.isFinite(usedRaw) && usedRaw > 0 ? Math.floor(usedRaw) : 0,
    deviceLimit: Number.isFinite(limitRaw) && limitRaw >= 0 ? Math.floor(limitRaw) : 6,
    devices: Array.isArray(obj.devices) ? obj.devices : [],
    tgUserId: obj.tgUserId ?? null,
    username: typeof obj.username === "string" ? obj.username.replace(/^@/, "") : "",
    planType: typeof obj.planType === "string" ? obj.planType : "",
    updatedAt: Number(obj.updatedAt) || nowSec,
  };
  rec.status = computeStatus(rec, nowSec);
  return rec;
}

async function listAllSubs(kv) {
  const out = [];
  let cursor = undefined;
  do {
    const page = await kv.list({ prefix: "sub:", cursor, limit: 200 });
    for (const k of page.keys || []) {
      const tok = sanitizeToken(k.name);
      if (!tok) continue;
      const raw = await kv.get(k.name);
      const item = normalizeRecord(raw, tok);
      if (item) out.push(item);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return out;
}

async function readBody(request) {
  try {
    const txt = await request.text();
    return txt ? JSON.parse(txt) : {};
  } catch (_) {
    return null;
  }
}

export async function handleAdminRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isApi = path.startsWith("/admin2026/api/") || path.startsWith("/adminn/api/");

  if (!isApi && (path === "/admin2026" || path === "/adminn")) {
    const css = await resolveBaseCss();
    const html = buildAdminHtml(css);
    const qKey = url.searchParams.get("key");
    const headers = {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    };
    if (qKey) {
      headers["Set-Cookie"] = `admin_key=${encodeURIComponent(qKey)}; Path=/; SameSite=Lax`;
    }
    return new Response(html, { status: 200, headers });
  }

  if (!isApi) {
    return new Response("Not Found", { status: 404 });
  }

  if (!isAuthorized(request, env)) {
    return jsonRes({ error: "Доступ запрещён" }, 401);
  }

  const kv = getKv(env);
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") {
    return jsonRes({ error: "Хранилище KV не подключено" }, 500);
  }

  const action = path.replace(/^\/(admin2026|adminn)\/api\//, "");

  if (action === "list" && (request.method === "GET" || request.method === "POST")) {
    const subs = await listAllSubs(kv);
    const ids = subs.map((s) => ({
      token: s.token,
      name: s.name,
      tgUserId: s.tgUserId ?? null,
      username: s.username || "",
      status: s.status,
      expire: s.expire,
      enabled: s.enabled,
    }));
    return jsonRes({ ok: true, subs, ids });
  }

  const body = await readBody(request);
  if (body === null) {
    return jsonRes({ error: "Некорректный JSON" }, 400);
  }

  const nowSec = Math.floor(Date.now() / 1000);

  if (action === "save" && request.method === "POST") {
    const token = sanitizeToken(body.token) || genToken();
    const key = `sub:${token}`;
    const existing = normalizeRecord(await kv.get(key), token);

    const record = {
      token,
      name:
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim()
          : existing?.name || token,
      enabled:
        typeof body.enabled === "boolean"
          ? body.enabled
          : existing
          ? existing.enabled
          : true,
      expire:
        body.expire !== undefined
          ? Math.max(0, Math.floor(Number(body.expire) || 0))
          : existing?.expire || 0,
      total:
        body.total !== undefined
          ? Math.max(0, Math.floor(Number(body.total) || 0))
          : existing?.total || 0,
      used:
        body.used !== undefined
          ? Math.max(0, Math.floor(Number(body.used) || 0))
          : existing?.used || 0,
      deviceLimit:
        body.deviceLimit !== undefined
          ? Math.max(0, Math.floor(Number(body.deviceLimit) || 0))
          : existing?.deviceLimit ?? 6,
      devices: Array.isArray(body.devices) ? body.devices : existing?.devices || [],
      tgUserId: existing?.tgUserId ?? null,
      username: existing?.username || "",
      planType: existing?.planType || "",
      updatedAt: nowSec,
    };
    record.status = computeStatus(record, nowSec);

    await kv.put(key, JSON.stringify(record));
    return jsonRes({ ok: true, sub: record });
  }

  const token = sanitizeToken(body.token);
  if (!token) {
    return jsonRes({ error: "Не указан токен подписки" }, 400);
  }
  const key = `sub:${token}`;
  const current = normalizeRecord(await kv.get(key), token);

  if (action === "delete" && request.method === "POST") {
    if (typeof kv.delete === "function") {
      await kv.delete(key);
    } else {
      await kv.put(key, "");
    }
    return jsonRes({ ok: true, deleted: token });
  }

  if (!current) {
    return jsonRes({ error: "Подписка не найдена" }, 404);
  }

  if (action === "extend" && request.method === "POST") {
    const days = Math.max(1, Math.floor(Number(body.days) || 30));
    const base = current.expire > nowSec ? current.expire : nowSec;
    current.expire = base + days * 86400;
    current.enabled = true;
    current.updatedAt = nowSec;
    current.status = computeStatus(current, nowSec);
    await kv.put(key, JSON.stringify(current));
    return jsonRes({ ok: true, sub: current });
  }

  if (action === "device-delete" && request.method === "POST") {
    const hwid = String(body.hwid || "").trim();
    if (!hwid) return jsonRes({ error: "Не указан HWID" }, 400);
    current.devices = current.devices.filter((d) => String(d?.hwid) !== hwid);
    current.updatedAt = nowSec;
    current.status = computeStatus(current, nowSec);
    await kv.put(key, JSON.stringify(current));
    return jsonRes({ ok: true, sub: current });
  }

  if (action === "devices-clear" && request.method === "POST") {
    current.devices = [];
    current.updatedAt = nowSec;
    current.status = computeStatus(current, nowSec);
    await kv.put(key, JSON.stringify(current));
    return jsonRes({ ok: true, sub: current });
  }

  return jsonRes({ error: "Неизвестное действие" }, 404);
}

// ============================================================
// БЛОК «УСТРОЙСТВА» НА СТРАНИЦЕ ПОДПИСКИ (/sub/ТОКЕН в браузере)
// ============================================================
function escHtml(str) {
  return String(str).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

export function devicesSection(devices, limit) {
  const list = devices || [];
  const icon = (os) => {
    const o = String(os || "").toLowerCase();
    return o.includes("android") ? "🤖" : o.includes("ios") ? "🍎" : "💻";
  };
  const items = list
    .map((d) => {
      const last = d.last
        ? new Date(d.last).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
        : "—";
      return `<div class="dv"><div class="dvi">
      <b>${icon(d.os)} ${escHtml(d.app || "?")} · ${escHtml(d.os || "неизвестно")}${
        d.model ? " · " + escHtml(d.model) : ""
      }</b>
      <div class="dvm">HWID: ${escHtml(d.hwid)}</div>
      <div class="dvu">Агент: ${escHtml(d.ua || "—")}</div>
      <div class="dvu">Последний запрос: ${escHtml(last)}</div>
    </div><button class="btn sec dvb" data-hwid="${escHtml(
      d.hwid
    )}" type="button">Удалить</button></div>`;
    })
    .join("");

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
<div class="dvh"><h3>Устройства</h3><span>${
    list.length
  }${limit ? " из " + limit : " · без лимита"}</span></div>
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