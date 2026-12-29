// ... existing code ...
export const REFERRAL_BONUS_DAYS = 3;
const TG_STATE_PREFIX = "tg_state_";
const PROMOS_KEY = "promo_codes_db";

const MENU_IMAGES = {
// ... existing code ...
function isBotAdmin(from) {
  const uname = String(from?.username || "").toLowerCase().replace(/^@/, "");
  return uname === BOT_ADMIN_USERNAME.toLowerCase();
}

async function getPromos(env) {
  try {
    const raw = await env?.DB?.get(PROMOS_KEY, "json");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

async function savePromos(env, promos) {
  if (!env?.DB) return;
  await env.DB.put(PROMOS_KEY, JSON.stringify(promos || {}));
}

function getBotAdminKeyboard(settings) {
  const globalOn = settings?.global_enabled !== false;
  return {
    inline_keyboard: [
      [
        {
          text: globalOn ? "🟢 Рубильник: ВКЛ" : "🔴 Рубильник: ВЫКЛ",
          callback_data: "adm_toggle_global"
        },
        { text: "🔄 Сбросить кэш", callback_data: "adm_clear_cache" }
      ],
      [
        { text: "👥 Список пользователей (0)", callback_data: "adm_users_0" },
        { text: "🎟 Промокоды", callback_data: "adm_promos" }
      ],
      [{ text: "🏠 В меню", callback_data: "menu_home" }]
    ]
  };
}

function buildAdminDashboardView(subs, settings, page = 0, promosCount = 0) {
  const entries = Object.values(subs || {});
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const slice = entries.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const activeSubs = entries.filter(s => s.enabled !== false).length;
  const totalDevices = entries.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0);

  const lines = [
    `🛠 *Админ-панель ${BRAND_NAME}*`,
    `Рубильник: *${settings?.global_enabled !== false ? "ВКЛ ✅" : "ВЫКЛ 🔒"}*`,
    `Пользователей/подписок: *${entries.length}* (активных: *${activeSubs}*), устройств: *${totalDevices}*, промокодов: *${promosCount}*`,
    ""
  ];

  if (!slice.length) {
    lines.push("Список пользователей пуст.");
  } else {
    slice.forEach((s, i) => {
      const idx = safePage * pageSize + i + 1;
      const devs = Array.isArray(s.devices) ? s.devices : [];
      const activeDevs = devs.filter(d => typeof d === "string" || d.enabled !== false).length;
      const uname = s.tg_username ? ` (${s.tg_username})` : "";
      lines.push(
        `${idx}. *${escapeTgMarkdown(s.name || s.id)}*${escapeTgMarkdown(uname)} — ` +
        `${s.enabled !== false ? "✅" : "🔒"} · ${activeDevs}/${s.max_devices || 5} · ${formatExpire(s.expire_at)}`
      );
    });
  }

  const rows = [
    [
      {
        text: settings?.global_enabled !== false ? "🟢 Рубильник: ВКЛ" : "🔴 Рубильник: ВЫКЛ",
        callback_data: "adm_toggle_global"
      },
      { text: "🔄 Сбросить кэш", callback_data: "adm_clear_cache" }
    ],
    [{ text: `🎟 Промокоды (${promosCount})`, callback_data: "adm_promos" }]
  ];

  slice.forEach(s => {
// ... existing code ...
  rows.push([{ text: "🏠 В меню", callback_data: "menu_home" }]);
  return { text: lines.join("\n"), replyMarkup: { inline_keyboard: rows } };
}

function buildAdminPromosView(promos) {
  const list = Object.values(promos || {});
  const lines = [
    `🎟 *Промокоды ${BRAND_NAME}*`,
    `Всего: *${list.length}*`,
    ""
  ];

  const rows = [
    [{ text: "➕ Создать промокод", callback_data: "adm_promo_create" }]
  ];

  if (!list.length) {
    lines.push("Промокодов пока нет.");
  } else {
    list.slice(0, 12).forEach((p, i) => {
      const used = Array.isArray(p.used_by) ? p.used_by.length : 0;
      const maxUses = Number(p.max_uses) > 0 ? Number(p.max_uses) : "∞";
      lines.push(
        `${i + 1}. \`${escapeTgMarkdown(p.code)}\` — *+${Number(p.days) || 0} дн.* (${used}/${maxUses})`
      );
      rows.push([
        { text: `🗑 Удалить ${p.code}`, callback_data: `adm_promo_del_${encodeURIComponent(p.code).slice(0, 32)}` }
      ]);
    });
  }

  rows.push([{ text: "⬅️ В админ-панель", callback_data: "adm_users_0" }]);
  return { text: lines.join("\n"), replyMarkup: { inline_keyboard: rows } };
}

function buildAdminSubView(sub, page = 0) {
// ... existing code ...
// ====== Клавиатуры ======
function getMainKeyboard(hasSub) {
  const rows = [];
  if (!hasSub) {
    rows.push([{ text: "🎁 Попробовать бесплатно (3 дня)", callback_data: "activate_trial" }]);
  }
  rows.push([
    { text: "🛒 Тарифы", callback_data: "menu_buy" },
    { text: "📋 Моя подписка", callback_data: "menu_my_sub" }
  ]);
  rows.push([
    { text: "🎟 Промокоды", callback_data: "menu_promo" },
    { text: "👥 Реферальная система", callback_data: "menu_ref" }
  ]);
  rows.push([
    { text: "💬 Поддержка", url: `https://t.me/${TG_SUPPORT_USERNAME}` },
    { text: "📄 Пользовательское соглашение", callback_data: "menu_terms" }
  ]);
  return { inline_keyboard: rows };
}

function getPlansKeyboard() {
// ... existing code ...
    const subs = await getSubscriptions(env);
    const promos = await getPromos(env);
    const userSub = findSubByTgUser(subs, from.username, tgId);

    // 1. Текстовый ввод (переименование устройства / промокоды / админ-создание промокода)
    if (message?.text && !message.text.startsWith("/start") && !message.text.startsWith("/admin")) {
      const state = await getUserState(env, tgId);
      if (state?.action === "rename_device" && userSub) {
        const newLabel = message.text.trim().slice(0, 32);
        const devices = normalizeSubDevices(userSub);
        const dev = devices[state.deviceIndex];
        if (dev && newLabel) {
          dev.label = newLabel;
          await saveSubscriptions(env, subs);
          await clearUserState(env, tgId);
          await renderScreen(
            token,
            chatId,
            state.messageId || null,
            `✅ Устройство переименовано в *${escapeTgMarkdown(newLabel)}*.`,
            getDeviceActionKeyboard(state.deviceIndex, dev.enabled !== false)
          );
          return new Response("OK", { status: 200 });
        }
      }

      if (state?.action === "create_promo" && isBotAdmin(from)) {
        // Формат: КОД ДНИ [ЛИМИТ_ИСПОЛЬЗОВАНИЙ], например: NEWYEAR 14 50
        const parts = message.text.trim().split(/\s+/);
        const code = String(parts[0] || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
        const days = parseInt(parts[1] || "", 10);
        const maxUses = parts[2] ? Math.max(0, parseInt(parts[2], 10) || 0) : 0;

        if (!code || !Number.isFinite(days) || days <= 0) {
          await renderScreen(
            token,
            chatId,
            null,
            "❌ Неверный формат. Напишите: `КОД ДНИ ЛИМИТ` (например: `WINTER 14 100`).",
            { inline_keyboard: [[{ text: "⬅️ Назад к промокодам", callback_data: "adm_promos" }]] }
          );
          return new Response("OK", { status: 200 });
        }

        promos[code] = {
          code,
          days,
          max_uses: maxUses,
          used_by: [],
          created_at: Date.now()
        };
        await savePromos(env, promos);
        await clearUserState(env, tgId);
        const view = buildAdminPromosView(promos);
        await renderScreen(
          token,
          chatId,
          null,
          `✅ Промокод \`${escapeTgMarkdown(code)}\` (+${days} дн.) создан.\n\n` + view.text,
          view.replyMarkup
        );
        return new Response("OK", { status: 200 });
      }

      if (state?.action === "redeem_promo") {
        const code = message.text.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
        const promo = promos[code];
        if (!promo) {
          await renderScreen(
            token,
            chatId,
            null,
            "❌ Промокод не найден. Проверьте написание и попробуйте ещё раз.",
            {
              inline_keyboard: [
                [{ text: "⬅️ В меню", callback_data: "menu_home" }]
              ]
            }
          );
          return new Response("OK", { status: 200 });
        }

        const usedBy = Array.isArray(promo.used_by) ? promo.used_by : [];
        if (usedBy.map(String).includes(String(tgId))) {
          await renderScreen(
            token,
            chatId,
            null,
            "⚠️ Вы уже активировали этот промокод.",
            { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_home" }]] }
          );
          return new Response("OK", { status: 200 });
        }

        if (Number(promo.max_uses) > 0 && usedBy.length >= Number(promo.max_uses)) {
          await renderScreen(
            token,
            chatId,
            null,
            "❌ Лимит активаций этого промокода исчерпан.",
            { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_home" }]] }
          );
          return new Response("OK", { status: 200 });
        }

        const days = Number(promo.days) || 0;
        const now = Date.now();
        let targetSub = userSub;
        if (!targetSub) {
          const subId = "tg_" + tgId + "_" + Math.random().toString(36).slice(2, 6);
          targetSub = {
            id: subId,
            name: displayName,
            plan: `Промокод ${code}`,
            tg_id: tgId,
            tg_username: username,
            enabled: true,
            max_devices: 5,
            devices: [],
            expire_at: now + days * 24 * 60 * 60 * 1000,
            created_at: now
          };
          subs[subId] = targetSub;
        } else {
          const base = targetSub.expire_at && Number(targetSub.expire_at) > now ? Number(targetSub.expire_at) : now;
          targetSub.expire_at = base + days * 24 * 60 * 60 * 1000;
          targetSub.enabled = true;
        }

        promo.used_by = [...usedBy, String(tgId)];
        await savePromos(env, promos);
        await saveSubscriptions(env, subs);
        await clearUserState(env, tgId);

        await renderScreen(
          token,
          chatId,
          null,
          `🎉 Промокод \`${escapeTgMarkdown(code)}\` активирован!\n` +
          `Начислено: *+${days} дн.*\n` +
          `Подписка действует до: *${formatExpire(targetSub.expire_at)}*`,
          getMySubKeyboard()
        );
        return new Response("OK", { status: 200 });
      }
    }

    // 2. Команда /start и /admin
    if (message?.text && message.text.startsWith("/admin")) {
      if (!isBotAdmin(from)) {
        await appendWebhookLog(env, {
          ok: false,
          event: "admin_denied",
          detail: `chatId=${chatId} user=${username || tgId}`
        });
        return new Response("OK", { status: 200 });
      }
      await clearUserState(env, tgId);
      const view = buildAdminDashboardView(subs, settings, 0, Object.keys(promos).length);
      await renderScreen(token, chatId, null, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
      return new Response("OK", { status: 200 });
    }

    if (message?.text && message.text.startsWith("/start")) {
// ... existing code ...
        if (data === "adm_toggle_global") {
          settings.global_enabled = settings.global_enabled === false;
          if (typeof deps.saveSettings === "function") {
            await deps.saveSettings(env, settings);
          } else if (env?.DB && deps.settingsKey) {
            await env.DB.put(deps.settingsKey, JSON.stringify(settings));
          }
          const view = buildAdminDashboardView(subs, settings, 0, Object.keys(promos).length);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data === "adm_clear_cache") {
          if (env?.DB && deps.cacheKey) {
            await env.DB.delete(deps.cacheKey);
          }
          await tgApi(token, "answerCallbackQuery", { callback_query_id: cb.id, text: "Кэш очищен", show_alert: false });
          const view = buildAdminDashboardView(subs, settings, 0, Object.keys(promos).length);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data === "adm_promos") {
          await clearUserState(env, tgId);
          const view = buildAdminPromosView(promos);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data === "adm_promo_create") {
          await setUserState(env, tgId, { action: "create_promo", messageId: cbMessageId });
          await renderScreen(
            token,
            chatId,
            cbMessageId,
            `➕ *Создание промокода*\n\n` +
            `Отправьте одним сообщением: \`КОД ДНИ ЛИМИТ\`\n` +
            `Например: \`WINTER 14 100\` (0 или без лимита = безлимит).`,
            {
              inline_keyboard: [[{ text: "⬅️ Отмена", callback_data: "adm_promos" }]]
            }
          );
        } else if (data.startsWith("adm_promo_del_")) {
          const code = decodeURIComponent(data.replace("adm_promo_del_", "")).toUpperCase();
          if (promos[code]) {
            delete promos[code];
            await savePromos(env, promos);
          }
          const view = buildAdminPromosView(promos);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data.startsWith("adm_users_")) {
          const page = Number(data.replace("adm_users_", "")) || 0;
          const view = buildAdminDashboardView(subs, settings, page, Object.keys(promos).length);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        } else if (data.startsWith("adm_sub_")) {
// ... existing code ...
          const view = buildAdminDashboardView(subs, settings, 0, Object.keys(promos).length);
          await renderScreen(token, chatId, cbMessageId, view.text, view.replyMarkup, "Markdown", null, env, appendWebhookLog);
        }

        await appendWebhookLog(env, {
          ok: true,
          event: "bot_admin",
          detail: `chatId=${chatId} user=${username || tgId} data=${data}`
        });
        return new Response("OK", { status: 200 });
      }

      if (data === "menu_promo") {
        await setUserState(env, tgId, { action: "redeem_promo", messageId: cbMessageId });
        await renderScreen(
          token,
          chatId,
          cbMessageId,
          `🎟 *Активация промокода ${BRAND_NAME}*\n\n` +
          `Отправьте промокод одним сообщением, чтобы продлить подписку или получить бонусные дни.`,
          {
            inline_keyboard: [[{ text: "⬅️ Назад в меню", callback_data: "menu_home" }]]
          }
        );
      } else if (data === "menu_home") {
// ... existing code ...
