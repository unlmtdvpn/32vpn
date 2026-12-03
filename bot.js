
const BOT_USERNAME = "wlvpnproxy_bot";
const CHANNEL = "@wlvpn_official";
const CHANNEL_URL = "https://t.me/wlvpn_official";
const SUPPORT = "@snokyu";

const AGREEMENT_URL =
  "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44";
const PRIVACY_URL =
  "https://telegra.ph/Politika-konfidencialnosti-12-01-75";

const ADMIN_IDS = [18032014];

const TRIAL_DAYS = 7;
const REFERRAL_BONUS_DAYS = 0;

const PLANS = {
  1: { months: 1, price: 80 },
  3: { months: 3, price: 200 },
  6: { months: 6, price: 350 },
  9: { months: 9, price: 500 },
  12: { months: 12, price: 680 }
};

const DAY = 86400000;

function getKV(env) {
  const kv = env.SUBS || env.KV;
  if (!kv) throw new Error("KV namespace SUBS/KV не подключён");
  return kv;
}

async function getData(env, key) {
  const value = await getKV(env).get(key);
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

async function saveData(env, key, value) {
  await getKV(env).put(key, JSON.stringify(value));
}

function userKey(id) {
  return `wlvpn_user:${id}`;
}

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

async function telegram(env, method, data = {}) {
  if (!env.BOT_TOKEN) throw new Error("BOT_TOKEN не задан");

  const response = await fetch(
    `https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }
  );

  const result = await response.json();

  if (!result.ok) {
    console.error("Telegram API:", method, result);
    throw new Error(result.description || "Telegram API error");
  }

  return result.result;
}

async function sendMessage(env, chatId, text, keyboard = null) {
  const data = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };

  if (keyboard) data.reply_markup = keyboard;

  return telegram(env, "sendMessage", data);
}

async function editMessage(env, chatId, messageId, text, keyboard = null) {
  const data = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true
  };

  if (keyboard) data.reply_markup = keyboard;

  return telegram(env, "editMessageText", data);
}

async function answerCallback(env, callbackId, text = "") {
  try {
    await telegram(env, "answerCallbackQuery", {
      callback_query_id: callbackId,
      text
    });
  } catch (e) {
    console.error("Callback answer:", e);
  }
}

function inlineKeyboard(rows) {
  return { inline_keyboard: rows };
}

function mainKeyboard() {
  return {
    keyboard: [
      [{ text: "🎁 Пробный доступ" }, { text: "💳 Купить подписку" }],
      [{ text: "👤 Моя подписка" }, { text: "👥 Рефералы" }],
      [{ text: "🆘 Поддержка" }]
    ],
    resize_keyboard: true
  };
}

function agreementKeyboard() {
  return inlineKeyboard([
    [
      { text: "📄 Пользовательское соглашение", url: AGREEMENT_URL }
    ],
    [
      { text: "🔒 Политика конфиденциальности", url: PRIVACY_URL }
    ],
    [
      { text: "✅ Принять", callback_data: "accept_terms" }
    ]
  ]);
}

function channelKeyboard() {
  return inlineKeyboard([
    [{ text: "📢 Подписаться на канал", url: CHANNEL_URL }],
    [{ text: "✅ Я подписался", callback_data: "check_channel" }]
  ]);
}

async function getUser(env, id) {
  return await getData(env, userKey(id));
}

async function saveUser(env, user) {
  await saveData(env, userKey(user.id), user);

  // Совместимость с существующим поиском пользователя в Worker.
  await getKV(env).put(
    `tg_user:${user.id}`,
    JSON.stringify({
      id: user.id,
      username: user.username || null,
      firstName: user.firstName || null
    })
  );

  await getKV(env).put(
    `tg:${user.id}`,
    JSON.stringify({
      id: user.id,
      username: user.username || null
    })
  );
}

async function ensureUser(env, tgUser, referrerId = null) {
  let user = await getUser(env, tgUser.id);

  if (user) {
    user.username = tgUser.username || user.username || null;
    user.firstName = tgUser.first_name || user.firstName || "";
    await saveUser(env, user);
    return user;
  }

  const referrer = Number(referrerId);

  user = {
    id: tgUser.id,
    username: tgUser.username || null,
    firstName: tgUser.first_name || "",
    acceptedTerms: false,
    channelVerified: false,
    trialUsed: false,
    createdAt: Date.now(),
    referrerId:
      referrer && referrer !== tgUser.id ? referrer : null
  };

  await saveUser(env, user);

  if (user.referrerId) {
    const refKey = `wlvpn_referrals:${user.referrerId}`;
    const referrals = (await getData(env, refKey)) || [];

    if (!referrals.includes(user.id)) {
      referrals.push(user.id);
      await saveData(env, refKey, referrals);
    }
  }

  return user;
}

async function isSubscribed(env, userId) {
  try {
    const member = await telegram(env, "getChatMember", {
      chat_id: CHANNEL,
      user_id: userId
    });

    return (
      member.status === "creator" ||
      member.status === "administrator" ||
      member.status === "member" ||
      (member.status === "restricted" && member.is_member === true)
    );
  } catch (e) {
    console.error("Channel verification:", e);
    return false;
  }
}

async function showAgreement(env, chatId) {
  await sendMessage(
    env,
    chatId,
    "🛡 <b>Добро пожаловать в WLVPN!</b>\n\n" +
    "Перед использованием сервиса необходимо ознакомиться с документами:\n\n" +
    "📄 Пользовательское соглашение\n" +
    "🔒 Политика конфиденциальности\n\n" +
    "Нажимая «Принять», вы подтверждаете ознакомление с документами.",
    agreementKeyboard()
  );
}

async function showChannelCheck(env, chatId) {
  await sendMessage(
    env,
    chatId,
    "📢 <b>Подписка на канал WLVPN</b>\n\n" +
    "Для продолжения подпишитесь на наш официальный канал и нажмите «Я подписался».",
    channelKeyboard()
  );
}

async function showMainMenu(env, chatId) {
  await sendMessage(
    env,
    chatId,
    "🛡 <b>WLVPN — главное меню</b>\n\n" +
    "Добро пожаловать! Выберите нужный раздел.",
    mainKeyboard()
  );
}

async function createSubscription(env, user, days, planType) {
  const token = randomToken();
  const now = Date.now();

  const existing = await getData(env, `tg:${user.id}`);
  const oldToken = existing?.token;

  let expiresAt = now + days * DAY;

  if (oldToken) {
    const oldSub = await getData(env, `sub:${oldToken}`);

    if (oldSub && oldSub.enabled !== false) {
      const oldExpiry = Number(oldSub.expiresAt || 0);

      if (oldExpiry > now) {
        expiresAt = oldExpiry + days * DAY;
      }
    }
  }

  const subscription = {
    token,
    tgUserId: user.id,
    username: user.username || "",
    firstName: user.firstName || "",
    planType,
    enabled: true,
    createdAt: now,
    expiresAt,
    deviceLimit: 6,
    blockedHwids: [],
    devices: []
  };

  await saveData(env, `sub:${token}`, subscription);

  await saveData(env, `tg:${user.id}`, {
    id: user.id,
    token,
    username: user.username || "",
    planType,
    expiresAt
  });

  await getKV(env).put(
    `tg_user:${user.id}`,
    JSON.stringify({
      id: user.id,
      username: user.username || "",
      token,
      planType,
      expiresAt
    })
  );

  return subscription;
}

function subscriptionURL(env, token) {
  const base = (env.PUBLIC_URL || "").replace(/\/+$/, "");
  return base ? `${base}/sub/${token}` : `/sub/${token}`;
}

async function showSubscription(env, chatId, user) {
  const data = await getData(env, `tg:${user.id}`);

  if (!data?.token) {
    await sendMessage(
      env,
      chatId,
      "У вас пока нет активной подписки.",
      mainKeyboard()
    );
    return;
  }

  const sub = await getData(env, `sub:${data.token}`);

  if (!sub) {
    await sendMessage(env, chatId, "Подписка не найдена.");
    return;
  }

  const expires = Number(sub.expiresAt || data.expiresAt || 0);
  const active = sub.enabled !== false && expires > Date.now();

  const date = expires
    ? new Date(expires).toLocaleString("ru-RU", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Europe/Moscow"
      })
    : "не указана";

  const url = subscriptionURL(env, data.token);

  await sendMessage(
    env,
    chatId,
    "👤 <b>Моя подписка WLVPN</b>\n\n" +
    `Статус: ${active ? "🟢 Активна" : "🔴 Неактивна"}\n` +
    `Тариф: ${escapeHTML(sub.planType || "WLVPN")}\n` +
    `Действует до: ${date}\n` +
    `Лимит устройств: ${sub.deviceLimit || 6}\n\n` +
    (active ? `🔗 <code>${escapeHTML(url)}</code>` : "Для продления выберите тариф в меню."),
    inlineKeyboard([
      [{ text: "🔗 Открыть подписку", url: url.startsWith("http") ? url : (env.PUBLIC_URL || CHANNEL_URL) }],
      [{ text: "💳 Продлить подписку", callback_data: "buy" }]
    ])
  );
}

async function showPlans(env, chatId) {
  const rows = Object.entries(PLANS).map(([key, plan]) => [{
    text: `${plan.months} мес. — ${plan.price} ₽`,
    callback_data: `plan:${key}`
  }]);

  rows.push([{ text: "⬅️ Назад", callback_data: "back_menu" }]);

  await sendMessage(
    env,
    chatId,
    "💳 <b>Тарифы WLVPN</b>\n\n" +
    "Чем дольше подписка, тем выгоднее стоимость месяца.\n\n" +
    "1 месяц — 80 ₽\n" +
    "3 месяца — 200 ₽\n" +
    "6 месяцев — 350 ₽\n" +
    "9 месяцев — 500 ₽\n" +
    "12 месяцев — 680 ₽\n\n" +
    "Выберите подходящий тариф:",
    inlineKeyboard(rows)
  );
}

async function createOrder(env, user, planKey, chatId) {
  const plan = PLANS[planKey];
  if (!plan) return;

  const orderId = randomToken().slice(0, 16);

  const order = {
    id: orderId,
    userId: user.id,
    username: user.username || "",
    months: plan.months,
    price: plan.price,
    status: "pending",
    createdAt: Date.now()
  };

  await saveData(env, `wlvpn_order:${orderId}`, order);

  const adminText =
    "💳 <b>Новая заявка WLVPN</b>\n\n" +
    `Номер: <code>${orderId}</code>\n` +
    `Пользователь: ${escapeHTML(user.firstName)}\n` +
    `Telegram ID: <code>${user.id}</code>\n` +
    `Username: @${escapeHTML(user.username || "не указан")}\n` +
    `Тариф: ${plan.months} месяцев\n` +
    `Сумма: <b>${plan.price} ₽</b>`;

  const keyboard = inlineKeyboard([
    [
      { text: "✅ Подтвердить оплату", callback_data: `approve:${orderId}` },
      { text: "❌ Отклонить", callback_data: `reject:${orderId}` }
    ]
  ]);

  for (const adminId of ADMIN_IDS) {
    try {
      await sendMessage(env, adminId, adminText, keyboard);
    } catch (e) {
      console.error("Admin notification:", e);
    }
  }

  await sendMessage(
    env,
    chatId,
    "✅ <b>Заявка создана!</b>\n\n" +
    `Тариф: ${plan.months} месяцев\n` +
    `К оплате: <b>${plan.price} ₽</b>\n\n` +
    "Для оплаты напишите в поддержку. Укажите номер заявки:\n" +
    `<code>${orderId}</code>\n\n` +
    `Поддержка: ${SUPPORT}`,
    inlineKeyboard([
      [{ text: "💬 Написать в поддержку", url: "https://t.me/snokyu" }],
      [{ text: "⬅️ Главное меню", callback_data: "back_menu" }]
    ])
  );
}

async function approveOrder(env, orderId, adminId) {
  if (!ADMIN_IDS.includes(Number(adminId))) return;

  const key = `wlvpn_order:${orderId}`;
  const order = await getData(env, key);

  if (!order || order.status !== "pending") return;

  const user = await getUser(env, order.userId);
  if (!user) return;

  const subscription = await createSubscription(
    env,
    user,
    order.months * 30,
    `${order.months} месяцев`
  );

  order.status = "approved";
  order.approvedAt = Date.now();
  order.approvedBy = adminId;
  await saveData(env, key, order);

  await sendMessage(
    env,
    order.userId,
    "🎉 <b>Оплата подтверждена!</b>\n\n" +
    `Ваш тариф: ${order.months} месяцев\n` +
    `Действует до: ${new Date(subscription.expiresAt).toLocaleDateString("ru-RU")}\n\n` +
    "Спасибо, что выбрали WLVPN!",
    mainKeyboard()
  );
}

async function rejectOrder(env, orderId, adminId) {
  if (!ADMIN_IDS.includes(Number(adminId))) return;

  const key = `wlvpn_order:${orderId}`;
  const order = await getData(env, key);

  if (!order || order.status !== "pending") return;

  order.status = "rejected";
  order.rejectedAt = Date.now();
  await saveData(env, key, order);

  await sendMessage(
    env,
    order.userId,
    "❌ Заявка отклонена.\n\n" +
    `Номер заявки: ${orderId}\n` +
    `Если это ошибка, обратитесь в поддержку ${SUPPORT}.`
  );
}

async function activateTrial(env, user, chatId) {
  if (user.trialUsed) {
    await sendMessage(
      env,
      chatId,
      "❌ Вы уже использовали пробный доступ.\n\n" +
      "Вы можете выбрать платный тариф в разделе «Купить подписку».",
      mainKeyboard()
    );
    return;
  }

  user.trialUsed = true;
  user.trialUsedAt = Date.now();
  await saveUser(env, user);

  const sub = await createSubscription(
    env,
    user,
    TRIAL_DAYS,
    "Пробный доступ"
  );

  await sendMessage(
    env,
    chatId,
    "🎁 <b>Пробный доступ активирован!</b>\n\n" +
    `Срок: ${TRIAL_DAYS} дней\n` +
    `До: ${new Date(sub.expiresAt).toLocaleDateString("ru-RU")}\n\n` +
    `Ссылка на подписку:\n<code>${escapeHTML(subscriptionURL(env, sub.token))}</code>`,
    mainKeyboard()
  );
}

async function showReferrals(env, chatId, user) {
  const referrals =
    (await getData(env, `wlvpn_referrals:${user.id}`)) || [];

  const botName = env.BOT_USERNAME || BOT_USERNAME;
  const link = `https://t.me/${botName}?start=ref_${user.id}`;

  let activated = 0;

  for (const id of referrals) {
    const subData = await getData(env, `tg:${id}`);

    if (subData?.token) {
      const sub = await getData(env, `sub:${subData.token}`);

      if (sub && sub.enabled !== false && Number(sub.expiresAt) > Date.now()) {
        activated++;
      }
    }
  }

  await sendMessage(
    env,
    chatId,
    "👥 <b>Реферальная программа WLVPN</b>\n\n" +
    "Приглашайте друзей по своей ссылке.\n\n" +
    `👤 Приглашено: ${referrals.length}\n` +
    `🟢 С активной подпиской: ${activated}\n\n` +
    "Ваша ссылка:\n" +
    `<code>${link}</code>\n\n` +
    "Поделитесь ссылкой с друзьями!",
    inlineKeyboard([
      [{ text: "📤 Поделиться", url: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Попробуй WLVPN!")}` }],
      [{ text: "⬅️ Назад", callback_data: "back_menu" }]
    ])
  );
}

async function routeMessage(env, message) {
  const chatId = message.chat.id;
  const tgUser = message.from;

  if (!tgUser || message.chat.type !== "private") return;

  const text = (message.text || "").trim();

  if (text.startsWith("/start")) {
    const args = text.split(/\s+/);
    const ref = args[1]?.startsWith("ref_")
      ? args[1].slice(4)
      : null;

    const user = await ensureUser(env, tgUser, ref);

    if (!user.acceptedTerms) {
      await showAgreement(env, chatId);
      return;
    }

    if (!user.channelVerified) {
      await showChannelCheck(env, chatId);
      return;
    }

    await showMainMenu(env, chatId);
    return;
  }

  const user = await getUser(env, tgUser.id);

  if (!user) {
    await sendMessage(env, chatId, "Для начала нажмите /start.");
    return;
  }

  if (!user.acceptedTerms) {
    await showAgreement(env, chatId);
    return;
  }

  if (!user.channelVerified) {
    await showChannelCheck(env, chatId);
    return;
  }

  if (text === "/menu" || text === "⬅️ Главное меню") {
    await showMainMenu(env, chatId);
  } else if (text === "🎁 Пробный доступ") {
    await activateTrial(env, user, chatId);
  } else if (text === "💳 Купить подписку") {
    await showPlans(env, chatId);
  } else if (text === "👤 Моя подписка") {
    await showSubscription(env, chatId, user);
  } else if (text === "👥 Рефералы") {
    await showReferrals(env, chatId, user);
  } else if (text === "🆘 Поддержка") {
    await sendMessage(
      env,
      chatId,
      `🆘 <b>Поддержка WLVPN</b>\n\nПо всем вопросам обращайтесь: ${SUPPORT}`,
      inlineKeyboard([
        [{ text: "💬 Написать в поддержку", url: "https://t.me/snokyu" }]
      ])
    );
  } else if (text === "/admin" && ADMIN_IDS.includes(tgUser.id)) {
    await sendMessage(
      env,
      chatId,
      "⚙️ <b>Администрирование</b>\n\n" +
      "Подтверждение и отклонение заявок доступно через кнопки в уведомлениях."
    );
  }
}

async function routeCallback(env, callback) {
  const callbackId = callback.id;
  const chatId = callback.message?.chat?.id;
  const messageId = callback.message?.message_id;
  const userId = callback.from.id;
  const data = callback.data || "";

  await answerCallback(env, callbackId);

  if (data === "accept_terms") {
    const user = await getUser(env, userId);
    if (!user) return;

    user.acceptedTerms = true;
    user.acceptedAt = Date.now();
    await saveUser(env, user);

    await showChannelCheck(env, chatId);
    return;
  }

  if (data === "check_channel") {
    const user = await getUser(env, userId);
    if (!user?.acceptedTerms) {
      await showAgreement(env, chatId);
      return;
    }

    const subscribed = await isSubscribed(env, userId);

    if (!subscribed) {
      await sendMessage(
        env,
        chatId,
        "❌ Подписка не найдена. Подпишитесь на канал и попробуйте ещё раз.",
        channelKeyboard()
      );
      return;
    }

    user.channelVerified = true;
    user.channelVerifiedAt = Date.now();
    await saveUser(env, user);

    await showMainMenu(env, chatId);
    return;
  }

  const user = await getUser(env, userId);

  if (data.startsWith("approve:")) {
    if (!ADMIN_IDS.includes(userId)) return;

    const orderId = data.slice(8);

    try {
      await approveOrder(env, orderId, userId);
      await editMessage(
        env,
        chatId,
        messageId,
        `✅ Заявка ${orderId} обработана.`
      );
    } catch (e) {
      console.error("Approve error:", e);
      await sendMessage(env, chatId, "Ошибка подтверждения заявки.");
    }
    return;
  }

  if (data.startsWith("reject:")) {
    if (!ADMIN_IDS.includes(userId)) return;

    const orderId = data.slice(7);

    await rejectOrder(env, orderId, userId);
    await editMessage(
      env,
      chatId,
      messageId,
      `❌ Заявка ${orderId} отклонена.`
    );
    return;
  }

  if (!user || !user.acceptedTerms || !user.channelVerified) {
    if (user && !user.acceptedTerms) {
      await showAgreement(env, chatId);
    } else {
      await showChannelCheck(env, chatId);
    }
    return;
  }

  if (data === "buy") {
    await showPlans(env, chatId);
    return;
  }

  if (data === "back_menu") {
    await showMainMenu(env, chatId);
    return;
  }

  if (data.startsWith("plan:")) {
    const planKey = data.slice(5);

    if (!PLANS[planKey]) return;

    await createOrder(env, user, planKey, chatId);
  }
}

export async function handleTelegramUpdate(update, env) {
  try {
    if (update.message) {
      await routeMessage(env, update.message);
    }

    if (update.callback_query) {
      await routeCallback(env, update.callback_query);
    }
  } catch (error) {
    console.error("WLVPN bot error:", error);

    const chatId =
      update.message?.chat?.id ||
      update.callback_query?.message?.chat?.id;

    if (chatId) {
      try {
        await sendMessage(
          env,
          chatId,
          "⚠️ Произошла ошибка. Попробуйте ещё раз или обратитесь в поддержку."
        );
      } catch {}
    }
  }
}

export async function scheduled(controller, env, ctx) {
  // Зарезервировано для фоновых задач.
}
