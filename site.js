// ============================================================
// САЙТ — ЧЁРНО-БЕЛО-КРАСНАЯ ТЕМА (лендинг, /get, подписка)
// ============================================================

export const TG_URL = "https://t.me/snokyu";
export const TG_NAME = "@snokyu";
export const PRICE = "80 ₽";

export const BASE_CSS = `
:root{
  --bg:#0b0b0d;
  --bg2:#141418;
  --card:rgba(255,255,255,.04);
  --bd:rgba(255,255,255,.14);
  --fg:#ffffff;
  --mut:#b3b3ba;
  --ac:#e11d48;
  --ac2:#be123c;
  --ok:#ffffff;
  --err:#ff4d6d;
}
@media(prefers-color-scheme:light){
  :root{
    --bg:#ffffff;
    --bg2:#f3f4f6;
    --card:rgba(11,11,13,.03);
    --bd:rgba(11,11,13,.14);
    --fg:#0b0b0d;
    --mut:#52525b;
    --ac:#dc2626;
    --ac2:#b91c1c;
    --ok:#0b0b0d;
    --err:#dc2626;
  }
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;
  background:var(--bg);
  color:var(--fg);
  font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  -webkit-font-smoothing:antialiased;
  min-height:100vh;
  overflow-x:hidden;
}
body:before{
  content:"";
  position:fixed;
  inset:0;
  z-index:-1;
  background:
    radial-gradient(58vw 46vh at 14% -6%,color-mix(in srgb,var(--ac) 22%,transparent),transparent 70%),
    radial-gradient(52vw 42vh at 92% 8%,color-mix(in srgb,var(--ac2) 16%,transparent),transparent 70%),
    linear-gradient(180deg,var(--bg),var(--bg2));
}
a{color:inherit;text-decoration:none}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.btn{
  display:inline-flex;
  align-items:center;
  gap:8px;
  padding:14px 24px;
  border-radius:12px;
  font-weight:700;
  border:1px solid var(--bd);
  transition:transform .15s,background-color .15s,border-color .15s;
  cursor:pointer;
}
.btn:hover{transform:translateY(-2px);border-color:var(--ac)}
.btn.pri{
  background:var(--ac);
  color:#fff;
  border-color:var(--ac);
  box-shadow:0 12px 32px -10px color-mix(in srgb,var(--ac) 65%,transparent);
}
.btn.pri:hover{background:var(--ac2);border-color:var(--ac2)}
.btn.sec{background:var(--card);color:var(--fg)}
.card{
  background:var(--card);
  border:1px solid var(--bd);
  border-radius:18px;
  padding:24px;
}
header.nav{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:22px 0;
  border-bottom:1px solid var(--bd);
}
.logo{
  font-weight:800;
  font-size:20px;
  letter-spacing:.4px;
  display:flex;
  align-items:center;
  gap:10px;
}
.logo i{
  width:30px;
  height:30px;
  border-radius:8px;
  background:var(--ac);
  color:#fff;
  display:inline-grid;
  place-items:center;
  font-style:normal;
  font-size:15px;
}
.grad{color:var(--ac)}
footer{
  padding:40px 0 50px;
  margin-top:32px;
  border-top:1px solid var(--bd);
  color:var(--mut);
  font-size:14px;
  text-align:center;
}
`;

export const LANDING_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WLVPN — быстрый VPN за 80 ₽ в месяц</title>
<meta name="description" content="WLVPN — VPN с серверами в нескольких странах, автоматическим выбором самого быстрого сервера и обходом белых списков. 80 ₽ в месяц.">
<style>${BASE_CSS}
.hero{
  display:grid;
  grid-template-columns:1.15fr .85fr;
  gap:40px;
  align-items:center;
  padding:52px 0 64px;
}
.pill{
  display:inline-flex;
  align-items:center;
  gap:8px;
  padding:7px 14px;
  border:1px solid var(--bd);
  border-radius:99px;
  background:var(--card);
  font-size:13px;
  color:var(--fg);
}
.pill b{
  width:8px;
  height:8px;
  border-radius:50%;
  background:var(--ac);
  box-shadow:0 0 0 4px color-mix(in srgb,var(--ac) 28%,transparent);
}
h1{
  font-size:clamp(34px,6vw,60px);
  line-height:1.06;
  margin:18px 0 16px;
  letter-spacing:-1px;
}
.lead{
  font-size:18px;
  color:var(--mut);
  max-width:520px;
  margin:0 0 28px;
}
.cta{display:flex;gap:12px;flex-wrap:wrap}
.shield{
  position:relative;
  aspect-ratio:1;
  max-width:340px;
  margin:0 auto;
  width:100%;
}
.shield .ring{
  position:absolute;
  inset:0;
  border-radius:50%;
  border:1px solid var(--bd);
  animation:spin 28s linear infinite;
}
.shield .ring:nth-child(2){
  inset:13%;
  animation-duration:20s;
  animation-direction:reverse;
  border-style:dashed;
  border-color:color-mix(in srgb,var(--ac) 50%,var(--bd));
}
.shield .ring:nth-child(3){
  inset:27%;
  animation-duration:14s;
}
.shield .core{
  position:absolute;
  inset:37%;
  border-radius:24%;
  background:var(--ac);
  color:#fff;
  display:grid;
  place-items:center;
  font-size:clamp(28px,6vw,48px);
  box-shadow:0 0 64px -8px var(--ac);
  animation:pulse 3s ease-in-out infinite;
}
.dot{
  position:absolute;
  width:11px;
  height:11px;
  border-radius:50%;
  background:var(--fg);
}
.shield .ring:nth-child(1) .dot{top:-5.5px;left:50%}
.shield .ring:nth-child(2) .dot{bottom:-5.5px;left:28%;background:var(--ac)}
.shield .ring:nth-child(3) .dot{top:20%;right:-5.5px;background:var(--ac)}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{transform:scale(1.05)}}
section{padding:34px 0}
h2{font-size:clamp(26px,4vw,38px);margin:0 0 8px;letter-spacing:-.5px}
.sub{color:var(--mut);margin:0 0 24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.feat .ic{
  width:40px;
  height:40px;
  border-radius:10px;
  background:color-mix(in srgb,var(--ac) 14%,transparent);
  border:1px solid color-mix(in srgb,var(--ac) 35%,var(--bd));
  color:var(--ac);
  display:grid;
  place-items:center;
  font-size:20px;
  margin-bottom:14px;
}
.feat h3{margin:0 0 6px;font-size:18px}
.feat p{margin:0;color:var(--mut);font-size:15px}
.steps{counter-reset:s}
.step{position:relative;padding-top:58px}
.step:before{
  counter-increment:s;
  content:counter(s);
  position:absolute;
  top:20px;
  left:24px;
  width:30px;
  height:30px;
  border-radius:8px;
  background:var(--ac);
  color:#fff;
  display:grid;
  place-items:center;
  font-weight:800;
}
.step h3{margin:0 0 6px}
.step p{margin:0;color:var(--mut);font-size:15px}
.price{
  max-width:460px;
  margin:0 auto;
  text-align:center;
  padding:36px 28px;
  border-color:color-mix(in srgb,var(--ac) 55%,var(--bd));
}
.amount{font-size:64px;font-weight:800;letter-spacing:-2px;line-height:1}
.amount small{font-size:18px;color:var(--mut);font-weight:500;letter-spacing:0}
.price ul{
  list-style:none;
  padding:0;
  margin:22px 0 26px;
  text-align:left;
  display:grid;
  gap:10px;
}
.price li:before{
  content:"✓";
  color:var(--ac);
  font-weight:800;
  margin-right:10px;
}
.price .btn{width:100%;justify-content:center}
.countries{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.countries span{
  padding:8px 14px;
  border:1px solid var(--bd);
  border-radius:10px;
  background:var(--card);
  font-size:15px;
}
@media(max-width:820px){
  .hero{grid-template-columns:1fr;padding-top:24px}
  .shield{max-width:240px;order:-1}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head><body>
<div class="wrap">
<header class="nav">
  <div class="logo"><i>W</i>WLVPN</div>
  <a class="btn sec" href="${TG_URL}" style="padding:10px 18px">Подключиться</a>
</header>

<div class="hero">
  <div>
    <span class="pill"><b></b>Сервис работает</span>
    <h1>VPN, который <span class="grad">просто работает</span></h1>
    <p class="lead">Быстрое подключение, серверы в нескольких странах и автоматический выбор самого быстрого узла. Обход белых списков — в комплекте. Всего ${PRICE} в месяц.</p>
    <div class="cta">
      <a class="btn pri" href="${TG_URL}">Подключиться в Telegram →</a>
      <a class="btn sec" href="#how">Как это работает</a>
    </div>
  </div>
  <div class="shield" aria-hidden="true">
    <div class="ring"><span class="dot"></span></div>
    <div class="ring"><span class="dot"></span></div>
    <div class="ring"><span class="dot"></span></div>
    <div class="core">WL</div>
  </div>
</div>

<section>
  <h2>Почему WLVPN</h2>
  <p class="sub">Современные протоколы и ничего лишнего.</p>
  <div class="grid">
    <div class="card feat"><div class="ic">⚡</div><h3>Автовыбор сервера</h3><p>Балансировщик по пингу сам подключает к самому быстрому серверу из доступных.</p></div>
    <div class="card feat"><div class="ic">🧱</div><h3>Белые списки</h3><p>Отдельный режим для работы, когда обычные VPN блокируются.</p></div>
    <div class="card feat"><div class="ic">🛰</div><h3>VLESS, REALITY, Hysteria2</h3><p>Современные протоколы, которые трудно распознать и заблокировать.</p></div>
    <div class="card feat"><div class="ic">▶</div><h3>YouTube без рекламы</h3><p>Отдельные серверы для комфортного просмотра видео.</p></div>
  </div>
</section>

<section>
  <h2>Серверы</h2>
  <p class="sub">Выбирай страну вручную или доверься автоподбору.</p>
  <div class="countries">
    <span>🇫🇮 Финляндия</span>
    <span>🇳🇱 Нидерланды</span>
    <span>🇩🇪 Германия</span>
    <span>🇵🇱 Польша</span>
    <span>🇪🇸 Испания</span>
    <span>🇷🇺 YouTube без рекламы</span>
    <span>🇪🇺 Белый список</span>
  </div>
</section>

<section id="how">
  <h2>Подключение за 3 шага</h2>
  <p class="sub">Займёт пару минут.</p>
  <div class="grid steps">
    <div class="card step"><h3>Напиши нам</h3><p>Открой Telegram и напиши ${TG_NAME} — оформим подписку.</p></div>
    <div class="card step"><h3>Получи ссылку</h3><p>Пришлём персональную ссылку на подписку.</p></div>
    <div class="card step"><h3>Добавь в приложение</h3><p>Вставь ссылку в Happ или INCY — серверы подтянутся сами.</p></div>
  </div>
</section>

<section>
  <h2>Тариф</h2>
  <p class="sub">Один понятный тариф без скрытых платежей.</p>
  <div class="card price">
    <div class="amount">${PRICE} <small>/ месяц</small></div>
    <ul>
      <li>Все серверы и страны</li>
      <li>Автовыбор самого быстрого сервера</li>
      <li>Режим белых списков</li>
      <li>Работает в Happ и INCY</li>
    </ul>
    <a class="btn pri" href="${TG_URL}">Оформить в Telegram ${TG_NAME}</a>
  </div>
</section>

<footer>© WLVPN · Поддержка и оплата: <a href="${TG_URL}" style="text-decoration:underline">${TG_NAME}</a></footer>
</div></body></html>`;

export const PANEL_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Доставатель конфигов</title>
<style>
:root{
  --bg:#0b0b0d;
  --card:#141418;
  --fg:#ffffff;
  --mut:#a1a1aa;
  --bd:rgba(255,255,255,.14);
  --ac:#e11d48;
  --ac2:#be123c;
  --code:#09090b;
  --codefg:#f4f4f5;
  --err:#ff4d6d;
}
@media(prefers-color-scheme:light){
  :root{
    --bg:#f4f4f5;
    --card:#ffffff;
    --fg:#0b0b0d;
    --mut:#52525b;
    --bd:rgba(11,11,13,.14);
    --ac:#dc2626;
    --ac2:#b91c1c;
    --code:#0b0b0d;
    --codefg:#fafafa;
    --err:#dc2626;
  }
}
*{box-sizing:border-box}
body{
  margin:0;
  background:var(--bg);
  color:var(--fg);
  font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  padding:16px;
}
main{max-width:860px;margin:0 auto}
h1{font-size:22px;margin:8px 0 4px}
p.sub{color:var(--mut);margin:0 0 16px}
.card{
  background:var(--card);
  border:1px solid var(--bd);
  border-radius:12px;
  padding:16px;
}
label{display:block;font-weight:600;margin-bottom:6px}
.row{display:flex;gap:8px;flex-wrap:wrap}
input[type=url]{
  flex:1 1 320px;
  min-width:0;
  padding:11px 12px;
  border:1px solid var(--bd);
  border-radius:8px;
  background:var(--bg);
  color:var(--fg);
  font:inherit;
}
input:focus{outline:2px solid var(--ac);outline-offset:1px}
button{
  padding:11px 16px;
  border:0;
  border-radius:8px;
  background:var(--ac);
  color:#fff;
  font:inherit;
  font-weight:600;
  cursor:pointer;
}
button:hover{background:var(--ac2)}
button.sec{
  background:transparent;
  color:var(--fg);
  border:1px solid var(--bd);
}
button.sec:hover{border-color:var(--ac)}
button:disabled{opacity:.6;cursor:wait}
.hint{color:var(--mut);font-size:13px;margin-top:8px}
#meta{
  margin:16px 0 8px;
  display:flex;
  gap:8px;
  flex-wrap:wrap;
  align-items:center;
  color:var(--mut);
  font-size:13px;
}
#meta b{color:var(--fg)}
.tools{margin-left:auto;display:flex;gap:8px}
pre{
  margin:0;
  background:var(--code);
  color:var(--codefg);
  border:1px solid var(--bd);
  border-radius:10px;
  padding:14px;
  overflow:auto;
  max-height:65vh;
  font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  white-space:pre-wrap;
  word-break:break-all;
}
.err{color:var(--err);font-weight:600}
[hidden]{display:none!important}
</style></head><body><main>
<h1>Доставатель конфигов</h1>
<p class="sub">Вставь ссылку подписки — получишь конфиги в JSON.</p>
<form class="card" id="f">
<label for="u">Ссылка подписки</label>
<div class="row">
<input id="u" type="url" placeholder="https://example.com/sub/token" autocomplete="off" required>
<button id="go" type="submit">Достать</button>
</div>
<div class="hint">Опрашивается как INCY, Happ и v2rayNG по очереди — берётся первый удачный ответ.</div>
</form>
<div id="meta" hidden>
<span>Клиент: <b id="m-ua"></b></span><span>Конфигов: <b id="m-n"></b></span><span>Трафик: <b id="m-ui"></b></span>
<span class="tools"><button class="sec" id="cp" type="button">Копировать</button><button class="sec" id="dl" type="button">Скачать</button></span>
</div>
<pre id="out" hidden></pre>
</main>
<script>
const $=id=>document.getElementById(id);
const token=new URLSearchParams(location.search).get("token");
try{const s=localStorage.getItem("lastUrl");if(s)$("u").value=s}catch(_){}
let last="";
function fmt(b){if(!isFinite(b))return"?";const u=["Б","КБ","МБ","ГБ","ТБ"];let i=0;while(b>=1024&&i<4){b/=1024;i++}return b.toFixed(i?1:0)+" "+u[i]}
function ui(s){if(!s)return"—";const o={};s.split(";").forEach(x=>{const[k,v]=x.trim().split("=");o[k]=+v});
const used=(o.upload||0)+(o.download||0);return o.total?fmt(used)+" / "+fmt(o.total):fmt(used)}
$("f").addEventListener("submit",async e=>{
 e.preventDefault();
 const u=$("u").value.trim();
 try{localStorage.setItem("lastUrl",u)}catch(_){}
 const q=new URLSearchParams({format:"json",url:u});if(token)q.set("token",token);
 $("go").disabled=true;$("go").textContent="Загрузка…";
 const out=$("out");out.hidden=false;out.className="";out.textContent="Запрашиваю…";$("meta").hidden=true;
 try{
  const r=await fetch("/get?"+q);const t=await r.text();
  let j;try{j=JSON.parse(t)}catch(_){j=null}
  if(!r.ok){out.className="err";out.textContent=(j&&j.error)||("Ошибка "+r.status);last="";return}
  last=j?JSON.stringify(j,null,2):t;out.textContent=last;
  if(j&&j.userAgent){$("m-ua").textContent=j.userAgent;$("m-n").textContent=j.count;$("m-ui").textContent=ui(j.userinfo);$("meta").hidden=false}
 }catch(err){out.className="err";out.textContent="Сеть: "+err.message}
 finally{$("go").disabled=false;$("go").textContent="Достать"}
});
$("cp").onclick=async()=>{if(!last)return;try{await navigator.clipboard.writeText(last);$("cp").textContent="Скопировано";setTimeout(()=>$("cp").textContent="Копировать",1200)}catch(_){}};
$("dl").onclick=()=>{if(!last)return;const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([last],{type:"application/json"}));a.download="configs.json";a.click()};
</script></body></html>`;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function formatBytes(b) {
  if (!isFinite(b) || b < 0) return "—";
  const u = ["Б", "КБ", "МБ", "ГБ", "ТБ"];
  let i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return b.toFixed(i ? 1 : 0).replace(".", ",") + " " + u[i];
}

function parseUserinfo(str) {
  const o = { upload: 0, download: 0, total: 0, expire: 0 };
  String(str || "").split(";").forEach((part) => {
    const [k, v] = part.split("=").map((x) => (x || "").trim());
    if (k in o) o[k] = Number(v) || 0;
  });
  return o;
}

export function subscriptionPage(userinfo) {
  const ui = parseUserinfo(userinfo);
  const used = ui.upload + ui.download;
  const unlimited = !ui.total;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / ui.total) * 100));
  const expMs = ui.expire * 1000;
  const expired = ui.expire > 0 && expMs < Date.now();
  const expText = ui.expire
    ? new Date(expMs).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow" })
    : "Бессрочно";
  const daysLeft = ui.expire ? Math.ceil((expMs - Date.now()) / 86400000) : null;
  const status = expired ? "Подписка истекла" : "Подписка активна";
  const statusColor = expired ? "var(--err)" : "var(--ac)";

  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>WLVPN — данные подписки</title>
<style>${BASE_CSS}
.box{max-width:520px;margin:30px auto 0}
.status{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px;margin-bottom:22px}
.status b{
  width:10px;
  height:10px;
  border-radius:50%;
  background:${statusColor};
  box-shadow:0 0 0 4px color-mix(in srgb,${statusColor} 28%,transparent);
}
.row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--bd)}
.row span{color:var(--mut)}.row strong{text-align:right}
.bar{height:10px;border-radius:99px;background:var(--bd);overflow:hidden;margin:6px 0 14px}
.bar i{display:block;height:100%;width:${pct}%;background:var(--ac);border-radius:99px}
.note{color:var(--mut);font-size:14px;margin:18px 0 0}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}
</style></head><body><div class="wrap">
<header class="nav"><a class="logo" href="/"><i>W</i>WLVPN</a></header>
<div class="box card">
  <div class="status"><b></b>${status}</div>
  <div class="row"><span>Действует до</span><strong>${escapeHtml(expText)}</strong></div>
  ${daysLeft !== null && !expired ? `<div class="row"><span>Осталось дней</span><strong>${daysLeft}</strong></div>` : ""}
  <div class="row"><span>Использовано</span><strong>${formatBytes(used)}${unlimited ? "" : " из " + formatBytes(ui.total)}</strong></div>
  ${unlimited ? `<div class="row"><span>Лимит трафика</span><strong>Безлимит</strong></div>` : `<div class="bar"><i></i></div>`}
  <div class="row"><span>Загружено</span><strong>${formatBytes(ui.download)}</strong></div>
  <div class="row"><span>Отправлено</span><strong>${formatBytes(ui.upload)}</strong></div>
  <p class="note">Это ссылка подписки. Добавь её в приложение <b>Happ</b> или <b>INCY</b> — в браузере серверы не показываются.</p>
  <div class="actions"><a class="btn pri" href="${TG_URL}">Продлить / поддержка</a><a class="btn sec" href="/">На сайт</a></div>
</div>
<footer>© WLVPN</footer>
</div></body></html>`;
}