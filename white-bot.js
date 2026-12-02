import { connect } from "cloudflare:sockets";
import { SERVERS } from "./servers.js";

const NOT_WORKING_ANSWERS = [
  "Если VPN перестал открывать сайты или пропал доступ, сначала проверьте, не истёк ли срок вашей подписки и не заблокировано ли текущее устройство в разделе управления устройствами. После этого полностью закройте VPN-клиент, обновите ссылку подписки и попробуйте переподключиться к другому узлу из списка. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Когда соединение не проходит, чаще всего помогает поочерёдное переключение между серверами разных стран и протоколов внутри клиента. Также убедитесь, что на устройстве выставлено корректное текущее время и дата, а локальный файрвол или антивирус не режет исходящий трафик. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Если перестал работать именно один конкретный сервер или узел, выберите другой регион или режим авто-выбора в клиенте и проверьте работу сети. При проблемах с доступом к отдельным площадкам переключитесь на подходящий профиль маршрутизации или белый список и обновите конфигурацию. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Перед обращением в поддержку проверьте стабильность обычного мобильного интернета или Wi-Fi без VPN, перезагрузите роутер или модем и очистите кэш приложения. Если проблема сохраняется на всех серверах и устройствах, проверьте настройки сети и приложения ещё раз. Если ничего не помогает обратитесь в поддержку @snokyu",
  "Временные сбои маршрутизации у провайдеров или сетевые ограничения могут вызывать обрывы связи даже при активной подписке. Попробуйте сменить сеть с Wi-Fi на мобильный интернет или наоборот, обновите подписку в клиенте и проверьте подключение на другом сервере. Если ничего не помогает обратитесь в поддержку @snokyu"
];

function extractTargetFromOutbound(outbound) {
  if (!outbound) return null;

  if (outbound.protocol === "vless") {
    const vnext = outbound.settings?.vnext?.[0];
    if (vnext?.address && vnext?.port) {
      return {
        address: String(vnext.address),
        port: Number(vnext.port),
        label: `VLESS ${vnext.address}:${vnext.port}`
      };
    }
  }

  if (outbound.protocol === "hysteria" && outbound.settings?.address && outbound.settings?.port) {
    return {
      address: String(outbound.settings.address),
      port: Number(outbound.settings.port),
      label: `HY2 ${outbound.settings.address}:${outbound.settings.port}`
    };
  }

  return null;
}

function getServerEndpoints(serverCfg) {
  const skipTags = new Set(["direct", "block", "dns-out", "incy-private-dns-block", "to-t5res"]);
  const targets = [];
  const seen = new Set();

  for (const ob of serverCfg.outbounds || []) {
    if (!ob || skipTags.has(ob.tag)) continue;
    const t = extractTargetFromOutbound(ob);
    if (!t) continue;
    const key = `${t.address}:${t.port}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push(t);
  }

  return targets;
}

async function probeTcpTarget(target, timeoutMs = 2000) {
  const startedAt = Date.now();
  let socket = null;
  let timer = null;

  try {
    socket = connect({ hostname: target.address, port: target.port });

    await Promise.race([
      socket.opened,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs);
      })
    ]);

    return {
      ok: true,
      ms: Date.now() - startedAt,
      target
    };
  } catch (err) {
    const elapsed = Date.now() - startedAt;
    const isTimeout = err?.message === "TIMEOUT" || elapsed >= timeoutMs;
    return {
      ok: false,
      ms: isTimeout ? null : elapsed,
      reason: isTimeout ? `таймаут >${timeoutMs} мс` : "ошибка соединения",
      target
    };
  } finally {
    if (timer) clearTimeout(timer);
    try {
      await socket?.close();
    } catch (_) {}
  }
}

async function probeServerConfig(serverCfg, timeoutMs = 2000) {
  const endpoints = getServerEndpoints(serverCfg);
  if (endpoints.length === 0) {
    return {
      remarks: serverCfg.remarks,
      ok: false,
      summary: "нет целей для проверки"
    };
  }

  const checks = await Promise.all(
    endpoints.map((ep) => probeTcpTarget(ep, timeoutMs))
  );

  const alive = checks.filter((c) => c.ok);
  if (alive.length > 0) {
    const minMs = Math.min(...alive.map((c) => c.ms));
    const suffix =
      checks.length > 1 ? ` (${alive.length}/${checks.length} узлов)` : "";
    return {
      remarks: serverCfg.remarks,
      ok: true,
      summary: `${minMs} мс${suffix}`
    };
  }

  const firstErr = checks[0]?.reason || "недоступен";
  return {
    remarks: serverCfg.remarks,
    ok: false,
    summary: firstErr
  };
}

export async function buildLiveServersStatusText(timeoutMs = 2000) {
  const results = await Promise.all(
    SERVERS.map((srv) => probeServerConfig(srv, timeoutMs))
  );

  const lines = results.map((r) => {
    const icon = r.ok ? "🟢" : "🔴";
    return `${icon} <b>${r.remarks}</b> — <code>${r.summary}</code>`;
  });

  return `<b>📡 Статус серверов (реальный запрос)</b>\n\n` + lines.join("\n");
}

export async function handleNotWorkingCommand(botToken, chatId, rawText, tgApi) {
  const normalized = String(rawText || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (normalized !== "не работает") {
    return false;
  }

  const answer =
    NOT_WORKING_ANSWERS[Math.floor(Math.random() * NOT_WORKING_ANSWERS.length)];

  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    text: answer
  });

  const statusText = await buildLiveServersStatusText(2000);
  await tgApi(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: statusText
  });

  return true;
}