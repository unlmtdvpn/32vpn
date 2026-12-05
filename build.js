const HTML = String.raw`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WLNEW — Панель сборки Cloudflare</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:16px;background:#0f1115;color:#e6e6e6;font:14px system-ui,sans-serif}
.wrap{max-width:1000px;margin:auto}
.card{background:#181b22;border:1px solid #2a2f3a;border-radius:10px;padding:12px;margin-bottom:12px}
h1{font-size:20px;margin:0 0 12px}h2{font-size:15px;margin:0 0 8px}
input,select,button,textarea{font:inherit;color:inherit;background:#0f1115;border:1px solid #343a46;border-radius:7px;padding:8px}
input,select{flex:1;min-width:140px}
button{cursor:pointer;background:#252a35}
button.main{background:#f6821f;border-color:#f6821f;color:#000;font-weight:600}
button:disabled{opacity:.4;cursor:default}
.row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;align-items:center}
textarea{width:100%;height:380px;font:13px ui-monospace,monospace;white-space:pre;tab-size:2}
.out{height:220px;overflow:auto;background:#07080a;border-radius:7px;padding:8px;font:12px ui-monospace,monospace;white-space:pre-wrap;word-break:break-word}
.err{color:#ff7b72}.ok{color:#7ee787}.warn{color:#e3b341}
.dep{border-top:1px solid #2a2f3a;padding:8px 0;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between}
</style>
</head>
<body>
<div class="wrap">
<h1>WLNEW — Панель Cloudflare Workers</h1>

<div class="card">
  <h2>1. API-токен и аккаунт</h2>
  <div class="row">
    <input id="token" type="password" placeholder="Вставьте API Token" autocomplete="off">
    <button id="connect" class="main">Подключить</button>
  </div>
  <div class="row"><select id="account"><option value="">— аккаунт —</option></select></div>
</div>

<div class="card">
  <h2>2. Воркер</h2>
  <div class="row">
    <select id="worker"><option value="">— воркер —</option></select>
    <button id="refresh">Обновить</button>
    <button id="create">+ Новый</button>
  </div>
</div>

<div class="card">
  <h2>3. Файлы</h2>
  <div class="row">
    <select id="file"></select>
    <button id="addFile">+ Файл</button>
    <button id="delFile">Удалить</button>
    <input id="upload" type="file" multiple>
  </div>
  <textarea id="editor" spellcheck="false" disabled></textarea>
  <div class="row"><button id="deploy" class="main" disabled>🚀 Deploy</button><span id="status"></span></div>
</div>

<div class="card">
  <h2>Деплои</h2>
  <div id="deps">Выберите воркер</div>
</div>

<div class="card">
  <h2>Консоль воркера (console.log, ошибки, запросы)</h2>
  <div class="row">
    <button id="tailStart">▶ Старт</button>
    <button id="tailStop" disabled>■ Стоп</button>
    <button id="clearCon">Очистить</button>
  </div>
  <div id="con" class="out"></div>
</div>

<div class="card">
  <h2>Лог панели</h2>
  <div id="log" class="out"></div>
</div>
</div>

<script>
var $ = function (id) { return document.getElementById(id); };
var token = '', files = [], current = -1, entry = '', isModule = true, isNew = false, loaded = false;
var tail = null, loadSeq = 0, busy = false;

function print(box, text, cls) {
  var d = document.createElement('div');
  d.textContent = '[' + new Date().toLocaleTimeString() + '] ' + text;
  if (cls) d.className = cls;
  $(box).appendChild(d);
  while ($(box).childNodes.length > 500) $(box).removeChild($(box).firstChild);
  $(box).scrollTop = $(box).scrollHeight;
}
function log(t, c) { print('log', t, c); }

async function raw(path, opt) {
  opt = opt || {};
  opt.headers = Object.assign({ Authorization: 'Bearer ' + token }, opt.headers || {});
  var res = await fetch('/api/buildcloudflare' + path, opt);
  if (!res.ok) {
    var text = await res.text();
    try { text = JSON.parse(text).errors.map(function (e) { return e.code + ': ' + e.message; }).join('; '); } catch (e) {}
    throw new Error('HTTP ' + res.status + ' ' + text);
  }
  return res;
}
async function api(path, opt) { return (await (await raw(path, opt)).json()).result; }
function json(method, body) {
  return { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
function base() { return '/accounts/' + $('account').value + '/workers/scripts'; }
function scriptPath() { return base() + '/' + encodeURIComponent($('worker').value); }

function fill(select, items, placeholder) {
  select.innerHTML = '';
  if (placeholder) select.add(new Option(placeholder, ''));
  items.forEach(function (i) { select.add(new Option(i[0], i[1])); });
}

async function connect() {
  token = $('token').value.trim();
  if (!token) return log('Вставьте токен', 'warn');
  reset();
  fill($('account'), [], '— аккаунт —');
  fill($('worker'), [], '— воркер —');
  var all = [], page = 1, part;
  do {
    part = await api('/accounts?per_page=50&page=' + page++);
    all = all.concat(part);
  } while (part.length === 50);
  if (!all.length) return log('Аккаунты не найдены. Проверьте права токена.', 'warn');
  fill($('account'), all.map(function (a) { return [a.name, a.id]; }), '— выберите аккаунт —');
  log('Подключено, аккаунтов: ' + all.length, 'ok');
  if (all.length === 1) { $('account').value = all[0].id; await loadWorkers(); }
}

async function loadWorkers(selected) {
  reset();
  fill($('worker'), [], '— воркер —');
  if (!$('account').value) return;
  var list = await api(base());
  fill($('worker'), list.map(function (w) { return [w.id, w.id]; }), '— выберите воркер —');
  log('Воркеров: ' + list.length, 'ok');
  if (selected) $('worker').value = selected;
}

function reset() {
  stopTail().catch(fail);
  loadSeq++;
  files = []; current = -1; entry = ''; isModule = true; isNew = false; loaded = false;
  renderFiles();
  $('deps').textContent = 'Выберите воркер';
  $('status').textContent = '';
}

function parseMultipart(bytes, boundary) {
  var s = '';
  for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  var toBytes = function (str) { return Uint8Array.from(str, function (c) { return c.charCodeAt(0); }); };
  var chunks = ('\r\n' + s).split('\r\n--' + boundary).slice(1);
  var out = [];
  chunks.forEach(function (chunk) {
    if (chunk.indexOf('--') === 0) return;
    var cut = chunk.indexOf('\r\n\r\n');
    if (cut < 0) return;
    var head = new TextDecoder().decode(toBytes(chunk.slice(0, cut)));
    var name = head.match(/filename="([^"]*)"/i) || head.match(/\bname="([^"]*)"/i);
    var type = head.match(/content-type:\s*([^\r\n]+)/i);
    if (name) out.push(makeFile(name[1], toBytes(chunk.slice(cut + 4)), type && type[1].trim()));
  });
  return out;
}

function guessType(name) {
  if (/\.(js|mjs)$/i.test(name)) return isModule ? 'application/javascript+module' : 'application/javascript';
  if (/\.cjs$/i.test(name)) return 'application/javascript';
  if (/\.py$/i.test(name)) return 'text/x-python';
  if (/\.wasm$/i.test(name)) return 'application/wasm';
  if (/\.map$/i.test(name)) return 'application/source-map';
  if (/\.(txt|html|css|json|sql|md)$/i.test(name)) return 'text/plain';
  return 'application/octet-stream';
}

function makeFile(name, bytes, type) {
  var text = null;
  if (!/wasm|octet-stream/.test(type || guessType(name))) {
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch (e) {}
  }
  return { name: name, type: type || guessType(name), bytes: bytes, text: text };
}

async function loadWorker() {
  reset();
  if (!$('worker').value) return;
  var seq = loadSeq, path = scriptPath();
  $('status').textContent = 'Загрузка…';
  loadDeployments().catch(fail);
  var res = await raw(path + '/content/v2');
  var ct = res.headers.get('content-type') || '';
  var bytes = new Uint8Array(await res.arrayBuffer());
  if (seq !== loadSeq) return;
  entry = res.headers.get('cf-entrypoint') || '';
  isModule = !!entry;
  var m = ct.match(/boundary="?([^";]+)"?/i);
  files = m ? parseMultipart(bytes, m[1]) : [makeFile('script.js', bytes, 'application/javascript')];
  if (!files.length) throw new Error('Не удалось прочитать файлы воркера');
  if (!isModule) entry = files[0].name;
  loaded = true;
  $('status').textContent = 'Главный файл: ' + entry;
  renderFiles(Math.max(0, files.findIndex(function (f) { return f.name === entry; })));
  log('Загружено файлов: ' + files.length, 'ok');
}

function renderFiles(index) {
  current = files.length ? (index || 0) : -1;
  fill($('file'), files.map(function (f, i) { return [f.name + (f.name === entry ? ' ★' : ''), i]; }));
  if (current >= 0) $('file').value = current;
  showFile();
  ['addFile', 'delFile', 'upload', 'deploy'].forEach(function (id) { $(id).disabled = !loaded || busy; });
}

function showFile() {
  var f = files[current];
  $('editor').disabled = !f || f.text === null;
  $('editor').value = !f ? '' : f.text === null ? 'Бинарный файл (' + f.bytes.length + ' байт): будет загружен без изменений' : f.text;
}

function putFile(file) {
  var i = files.findIndex(function (f) { return f.name === file.name; });
  if (i < 0) i = files.push(file) - 1; else files[i] = file;
  renderFiles(i);
}

async function deploy() {
  if (!loaded || busy) return;
  var name = $('worker').value, path = scriptPath(), creating = isNew;
  var account = $('account').selectedOptions[0].text;
  if (!confirm('Задеплоить «' + name + '» в аккаунт «' + account + '»? Код сразу пойдёт в прод.')) return;
  var meta = isModule ? { main_module: entry } : { body_part: entry };
  if (creating) meta.compatibility_date = new Date().toISOString().slice(0, 10);
  var form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  files.forEach(function (f) {
    var data = f.text === null ? f.bytes : f.text;
    form.append(f.name, new Blob([data], { type: f.type }), f.name);
  });
  setBusy(true);
  log('Деплой ' + name + '…');
  try {
    await api(creating ? path : path + '/content', { method: 'PUT', body: form });
    isNew = false;
    log('Деплой выполнен: ' + name, 'ok');
    $('status').textContent = '✅ Задеплоено';
    if (creating && confirm('Включить адрес workers.dev для нового воркера?')) {
      await api(path + '/subdomain', json('POST', { enabled: true }));
      log('Адрес workers.dev включён', 'ok');
    }
    await loadDeployments();
  } finally { setBusy(false); }
}

function setBusy(value) {
  busy = value;
  ['account', 'worker', 'refresh', 'create', 'connect', 'file', 'addFile', 'delFile', 'upload', 'deploy'].forEach(function (id) { $(id).disabled = value; });
  $('editor').readOnly = value;
}

async function loadDeployments() {
  if (isNew) return;
  var seq = loadSeq, path = scriptPath();
  var result = await api(path + '/deployments');
  if (seq !== loadSeq) return;
  var list = result.deployments || [];
  $('deps').textContent = list.length ? '' : 'Деплоев нет';
  list.forEach(function (d, i) {
    var row = document.createElement('div');
    row.className = 'dep';
    var info = document.createElement('span');
    var note = (d.annotations || {})['workers/message'] || '';
    info.textContent = (i === 0 ? '● активный  ' : '') + new Date(d.created_on).toLocaleString() + ' · ' + (d.source || '') + ' · ' + (d.author_email || '') + ' · ' +
      d.versions.map(function (v) { return v.version_id.slice(0, 8) + ' (' + v.percentage + '%)'; }).join(', ') + (note ? ' · ' + note : '');
    row.appendChild(info);
    if (i > 0) {
      var b = document.createElement('button');
      b.textContent = 'Откатить';
      b.onclick = function () {
        if (busy || !confirm('Вернуть эту версию в прод?')) return;
        api(path + '/deployments', json('POST', { strategy: 'percentage', versions: d.versions }))
          .then(function () { log('Откат выполнен', 'ok'); return loadWorker(); }).catch(fail);
      };
      row.appendChild(b);
    }
    $('deps').appendChild(row);
  });
}

function showEvent(e) {
  var ev = e.event || {};
  var what = ev.request ? ev.request.method + ' ' + ev.request.url : ev.cron ? 'cron ' + ev.cron : 'событие';
  print('con', what + ' → ' + e.outcome, e.outcome === 'ok' ? 'ok' : 'err');
  (e.logs || []).forEach(function (l) {
    var msg = [].concat(l.message).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' ');
    print('con', '  ' + l.level + ': ' + msg, l.level === 'error' ? 'err' : l.level === 'warn' ? 'warn' : '');
  });
  (e.exceptions || []).forEach(function (x) { print('con', '  ' + x.name + ': ' + x.message, 'err'); });
}

async function startTail() {
  if (!$('worker').value || isNew) return log('Сначала выберите задеплоенный воркер', 'warn');
  $('tailStart').disabled = true;
  var seq = loadSeq, path = scriptPath() + '/tails';
  try {
    var t = await api(path, json('POST', {}));
    if (seq !== loadSeq) return api(path + '/' + t.id, { method: 'DELETE' });
    var ws = new WebSocket(t.url, 'trace-v1');
    tail = { ws: ws, path: path + '/' + t.id };
    $('tailStop').disabled = false;
    ws.onopen = function () { ws.send(JSON.stringify({ debug: false })); print('con', 'Подключено. Откройте воркер, чтобы увидеть логи.', 'ok'); };
    ws.onmessage = async function (m) {
      try { showEvent(JSON.parse(typeof m.data === 'string' ? m.data : await m.data.text())); }
      catch (e) { fail(e); }
    };
    ws.onerror = function () { print('con', 'Ошибка WebSocket', 'err'); };
    ws.onclose = function () { if (tail && tail.ws === ws) stopTail().catch(fail); };
  } catch (e) { $('tailStart').disabled = false; throw e; }
}

async function stopTail() {
  var t = tail;
  tail = null;
  $('tailStart').disabled = false;
  $('tailStop').disabled = true;
  if (!t) return;
  t.ws.close();
  print('con', 'Консоль остановлена', 'warn');
  await api(t.path, { method: 'DELETE' });
}

function fail(e) { log(e.message || String(e), 'err'); $('status').textContent = '❌ Ошибка, смотрите лог'; }
function on(id, event, fn) {
  $(id).addEventListener(event, function (ev) { Promise.resolve().then(function () { return fn(ev); }).catch(fail); });
}

on('connect', 'click', connect);
on('account', 'change', function () { return loadWorkers(); });
on('worker', 'change', loadWorker);
on('refresh', 'click', async function () {
  var name = $('worker').value;
  if (loaded && !confirm('Перезагрузить? Несохранённые правки пропадут.')) return;
  await loadWorkers(name);
  await loadWorker();
});
on('create', 'click', function () {
  if (!$('account').value) return log('Сначала выберите аккаунт', 'warn');
  var name = (prompt('Имя нового воркера (a-z, 0-9, дефис):') || '').trim();
  if (!name) return;
  if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(name)) return log('Недопустимое имя', 'warn');
  if (Array.from($('worker').options).some(function (o) { return o.value === name; })) return log('Такой воркер уже есть', 'warn');
  reset();
  $('worker').add(new Option(name + ' (новый)', name));
  $('worker').value = name;
  entry = 'index.js'; loaded = true; isNew = true;
  var code = 'export default {\n  async fetch(request) {\n    console.log("запрос", request.url);\n    return new Response("Hello!");\n  }\n};\n';
  files = [makeFile(entry, new TextEncoder().encode(code))];
  $('deps').textContent = 'Ещё не задеплоен';
  renderFiles(0);
});
on('file', 'change', function () { current = Number($('file').value); showFile(); });
on('editor', 'input', function () { files[current].text = $('editor').value; $('status').textContent = 'Есть несохранённые изменения'; });
on('addFile', 'click', function () {
  var name = (prompt('Имя файла, например utils.js:') || '').trim();
  if (!name) return;
  if (name === 'metadata' || files.some(function (f) { return f.name === name; })) return log('Такое имя занято', 'warn');
  if (!isModule) return log('Воркер старого формата поддерживает только один скрипт', 'warn');
  putFile(makeFile(name, new Uint8Array(), guessType(name)));
});
on('delFile', 'click', function () {
  var f = files[current];
  if (!f) return;
  if (f.name === entry) return log('Главный файл удалить нельзя', 'warn');
  if (confirm('Удалить ' + f.name + '?')) { files.splice(current, 1); renderFiles(0); }
});
on('upload', 'change', async function () {
  for (var f of Array.from($('upload').files)) {
    var name = isModule ? f.name : entry;
    var old = files.find(function (x) { return x.name === name; });
    if (old && !confirm('Заменить ' + name + '?')) continue;
    putFile(makeFile(name, new Uint8Array(await f.arrayBuffer()), old ? old.type : guessType(name)));
  }
  $('upload').value = '';
});
on('deploy', 'click', deploy);
on('tailStart', 'click', startTail);
on('tailStop', 'click', stopTail);
on('clearCon', 'click', function () { $('con').textContent = ''; });
renderFiles();
</script>
</body>
</html>`;

const ALLOWED = /^\/accounts(\/[a-f0-9]{32}\/workers\/scripts(\/.*)?)?$/;
const API_PREFIX = "/api/buildcloudflare";

export async function handleBuildCloudflareRequest(request) {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (pathname.startsWith(API_PREFIX + "/") || pathname === API_PREFIX) {
    const apiPath = pathname.slice(API_PREFIX.length) || "/";
    const auth = request.headers.get("Authorization");
    if (!ALLOWED.test(apiPath) || !auth) {
      return new Response("Forbidden", { status: 403 });
    }

    const headers = { Authorization: auth };
    const type = request.headers.get("Content-Type");
    if (type) headers["Content-Type"] = type;

    const res = await fetch("https://api.cloudflare.com/client/v4" + apiPath + url.search, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
    });
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "no-store");
    return out;
  }

  if (pathname === "/buildcloudflare") {
    return new Response(HTML, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  return null;
}

export default {
  async fetch(request) {
    const handled = await handleBuildCloudflareRequest(request);
    if (handled) return handled;
    return new Response("Not Found", { status: 404 });
  },
};