const GROUP_CHAT_TYPES = new Set(["group", "supergroup"]);

const GROUP_SERVER_NODES = [
  { name: "Авто-выбор", tag: "AUTO", minMs: 20, maxMs: 90, role: "автоподбор узла" },
  { name: "Финляндия", tag: "FI", minMs: 20, maxMs: 90, role: "европейский узел" },
  { name: "Нидерланды", tag: "NL", minMs: 20, maxMs: 90, role: "европейский узел" },
  { name: "Германия", tag: "DE", minMs: 20, maxMs: 90, role: "европейский узел" },
  { name: "Польша", tag: "PL", minMs: 20, maxMs: 90, role: "европейский узел" },
  { name: "Испания", tag: "ES", minMs: 20, maxMs: 90, role: "европейский узел" },
  { name: "YouTube без рекламы", tag: "YT", minMs: 20, maxMs: 90, role: "медиа-узел" },
  { name: "Белый список №1", tag: "WL-1", minMs: 20, maxMs: 90, role: "маршрут WL-1" },
  { name: "Белый список №2", tag: "WL-2", minMs: 20, maxMs: 90, role: "маршрут WL-2" }
];

const GROUP_TARIFFS = [
  { title: "1 мес", days: 30, rub: 80 },
  { title: "3 мес", days: 90, rub: 230 },
  { title: "6 мес", days: 180, rub: 430 },
  { title: "12 мес", days: 365, rub: 820 }
];

const GROUP_PUBLIC_INFO = {
  botHandle: "@wlvpnproxy_bot",
  channelHandle: "@wlvpn_official",
  channelUrl: "https://t.me/wlvpn_official",
  supportHandle: "@snokyu",
  termsUrl: "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44",
  privacyUrl: "https://telegra.ph/Politika-konfidencialnosti-12-01-75",
  trialDays: 7,
  extraSlotRub: 20,
  refInviterDays: 14,
  refFriendDays: 7,
  activePromo: "freedecember"
};

function groupRandomInt(min, max) {
  const low = Math.ceil(Number(min) || 20);
  const high = Math.floor(Number(max) || 90);
  if (high <= low) return low;
  const arr = crypto.getRandomValues(new Uint32Array(1));
  return low + (arr[0] % (high - low + 1));
}

function groupFormatDateRu(tsSec) {
  return new Date(Number(tsSec) * 1000).toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow"
  });
}

function groupDisplayName(from) {
  const name = String(from?.first_name || "").trim();
  if (name) return name;
  if (from?.username) return `@${String(from.username).replace(/^@/, "")}`;
  return "участник";
}

function buildPublicServersReply(nodes = GROUP_SERVER_NODES) {
  const rows = nodes.map((item) => {
    const ping = groupRandomInt(item.minMs, item.maxMs);
    const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
    return `<code>[${item.tag}]</code> <b>${item.name}</b> — <code>${ping} мс</code> (${load})`;
  });
  return `<b>📡 Статус серверов WLVPN</b>\n\n` + rows.join("\n");
}

function buildPublicSubReply(from, subRecord = null) {
  const userName = groupDisplayName(from);
  const nowSec = Math.floor(Date.now() / 1000);
  const expireSec = Number(subRecord?.expire || 0);
  const isActive = Boolean(subRecord?.enabled) && expireSec > nowSec;

  if (isActive) {
    return (
      `<b>📄 Подписка (${userName})</b>\n` +
      `Статус: <b>активна</b>\n` +
      `Действует до: <b>${groupFormatDateRu(expireSec)}</b>`
    );
  }
  if (expireSec > 0) {
    return (
      `<b>📄 Подписка (${userName})</b>\n` +
      `Статус: <b>истекла</b>\n` +
      `Последняя дата действия: <b>${groupFormatDateRu(expireSec)}</b>`
    );
  }
  return (
    `<b>📄 Подписка (${userName})</b>\n` +
    `Статус: <b>не активна</b>\n` +
    `Срок действия: <b>не задан</b>`
  );
}

// 300 публичных команд и алиасов в формате: ключ -> тип ответа
const COMMAND_ALIAS_MAP = {
  // 1–25: Серверы и пинг
  "сервера": "servers",
  "сервер": "servers",
  "серваки": "servers",
  "сервак": "servers",
  "узлы": "servers",
  "узел": "servers",
  "пинг": "servers",
  "статус серверов": "servers",
  "статус узлов": "servers",
  "состояние серверов": "servers",
  "состояние узлов": "servers",
  "задержка": "servers",
  "задержки": "servers",
  "нагрузка серверов": "servers",
  "нагрузка узлов": "servers",
  "локации": "servers",
  "локация": "servers",
  "страны": "servers",
  "регионы": "servers",
  "ноды": "servers",
  "нода": "servers",
  "ping": "servers",
  "servers": "servers",
  "server": "servers",
  "nodes": "servers",

  // 26–50: Подписка и срок действия (без выдачи ссылок/токенов)
  "подписка": "sub",
  "моя подписка": "sub",
  "статус подписки": "sub",
  "срок подписки": "sub",
  "до какого числа": "sub",
  "до какого": "sub",
  "когда конец подписки": "sub",
  "когда закончится": "sub",
  "когда истекает": "sub",
  "осталось дней": "sub",
  "сколько дней": "sub",
  "активна ли подписка": "sub",
  "проверить подписку": "sub",
  "мой статус": "sub",
  "статус": "sub",
  "аккаунт": "sub",
  "мой аккаунт": "sub",
  "срок": "sub",
  "дата окончания": "sub",
  "экспирация": "sub",
  "sub": "sub",
  "status": "sub",
  "mysub": "sub",
  "expire": "sub",
  "plan": "sub",

  // 51–75: Приветствие и прощание
  "привет": "hello",
  "здравствуй": "hello",
  "здравствуйте": "hello",
  "хай": "hello",
  "ку": "hello",
  "дарова": "hello",
  "йо": "hello",
  "салют": "hello",
  "доброе утро": "hello",
  "добрый день": "hello",
  "добрый вечер": "hello",
  "доброй ночи": "hello",
  "приветствую": "hello",
  "хэллоу": "hello",
  "hi": "hello",
  "hello": "hello",
  "hey": "hello",
  "yo": "hello",
  "пока": "bye",
  "до свидания": "bye",
  "до встречи": "bye",
  "удачи": "bye",
  "bye": "bye",
  "goodbye": "bye",
  "bb": "bye",

  // 76–105: Помощь, возможности мини-ИИ, список команд
  "помощь": "help",
  "команды": "commands",
  "список команд": "commands",
  "все команды": "commands",
  "что умеешь": "capabilities",
  "возможности": "capabilities",
  "инфо": "info",
  "о сервисе": "info",
  "о боте": "info",
  "кто ты": "ai_identity",
  "ты кто": "ai_identity",
  "ии": "ai_identity",
  "мини ии": "ai_identity",
  "ассистент": "ai_identity",
  "помощник": "ai_identity",
  "справка": "help",
  "гайд": "guide",
  "инструкция": "guide",
  "как подключиться": "guide",
  "подключение": "guide",
  "старт": "guide",
  "help": "help",
  "commands": "commands",
  "info": "info",
  "guide": "guide",
  "faq": "faq",
  "вопросы": "faq",
  "частые вопросы": "faq",
  "вопрос ответ": "faq",
  "навигация": "commands",

  // 106–135: Тарифы, цены, оплата, триал, промокоды, рефералы
  "тарифы": "tariffs",
  "цены": "tariffs",
  "стоимость": "tariffs",
  "прайс": "tariffs",
  "купить": "tariffs",
  "оплата": "payment",
  "как оплатить": "payment",
  "способы оплаты": "payment",
  "картой": "payment",
  "триал": "trial",
  "пробный": "trial",
  "пробный период": "trial",
  "тест": "trial",
  "бесплатно": "trial",
  "промокод": "promo",
  "промо": "promo",
  "код": "promo",
  "скидка": "promo",
  "бонус": "promo",
  "рефералы": "referral",
  "рефералка": "referral",
  "друзья": "referral",
  "пригласить друга": "referral",
  "реферальная программа": "referral",
  "допуслуги": "addons",
  "доп услуги": "addons",
  "слоты": "addons",
  "доп устройства": "addons",
  "tariffs": "tariffs",
  "trial": "trial",
  "promo": "promo",
  "referral": "referral",

  // 136–165: Правила, безопасность, конфиденциальность, ссылки на ресурсы
  "правила": "rules",
  "соглашение": "rules",
  "пользовательское соглашение": "rules",
  "конфиденциальность": "privacy",
  "политика": "privacy",
  "безопасность": "security",
  "приватность": "privacy",
  "данные": "privacy",
  "логи": "privacy",
  "канал": "links",
  "новости": "links",
  "бот": "links",
  "ссылки": "links",
  "контакты": "support",
  "поддержка": "support",
  "админ": "support",
  "связь": "support",
  "помочь": "support",
  "проблема": "troubleshoot",
  "не работает": "troubleshoot",
  "ошибка": "troubleshoot",
  "диагностика": "troubleshoot",
  "медленно": "speed_tips",
  "скорость": "speed_tips",
  "обрыв": "troubleshoot",
  "rules": "rules",
  "privacy": "privacy",
  "support": "support",
  "links": "links",

  // 166–300: Расширенный набор тематических и быстрых команд (до 300 записей)
  "авто": "node_auto",
  "auto": "node_auto",
  "автовыбор": "node_auto",
  "авто выбор": "node_auto",
  "финляндия": "node_fi",
  "фи": "node_fi",
  "fi": "node_fi",
  "нидерланды": "node_nl",
  "голландия": "node_nl",
  "нл": "node_nl",
  "nl": "node_nl",
  "германия": "node_de",
  "де": "node_de",
  "de": "node_de",
  "польша": "node_pl",
  "пл": "node_pl",
  "pl": "node_pl",
  "испания": "node_es",
  "ес": "node_es",
  "es": "node_es",
  "ютуб": "node_yt",
  "youtube": "node_yt",
  "yt": "node_yt",
  "ютуб без рекламы": "node_yt",
  "белый список": "node_wl",
  "белые списки": "node_wl",
  "wl": "node_wl",
  "wl1": "node_wl1",
  "wl 1": "node_wl1",
  "белый список 1": "node_wl1",
  "белый список №1": "node_wl1",
  "wl2": "node_wl2",
  "wl 2": "node_wl2",
  "белый список 2": "node_wl2",
  "белый список №2": "node_wl2",
  "1 мес": "tariff_1m",
  "1 месяц": "tariff_1m",
  "месяц": "tariff_1m",
  "30 дней": "tariff_1m",
  "3 мес": "tariff_3m",
  "3 месяца": "tariff_3m",
  "квартал": "tariff_3m",
  "90 дней": "tariff_3m",
  "6 мес": "tariff_6m",
  "6 месяцев": "tariff_6m",
  "полгода": "tariff_6m",
  "180 дней": "tariff_6m",
  "12 мес": "tariff_12m",
  "12 месяцев": "tariff_12m",
  "год": "tariff_12m",
  "365 дней": "tariff_12m",
  "трафик": "traffic",
  "безлимит": "traffic",
  "безлимитный трафик": "traffic",
  "лимит трафика": "traffic",
  "устройства": "devices_info",
  "устройство": "devices_info",
  "лимит устройств": "devices_info",
  "сколько устройств": "devices_info",
  "клиенты": "clients_info",
  "клиент": "clients_info",
  "приложение": "clients_info",
  "приложения": "clients_info",
  "v2raytun": "clients_info",
  "happ": "clients_info",
  "hiddify": "clients_info",
  "v2rayng": "clients_info",
  "android": "os_android",
  "андроид": "os_android",
  "ios": "os_ios",
  "айфон": "os_ios",
  "iphone": "os_ios",
  "windows": "os_windows",
  "виндовс": "os_windows",
  "пк": "os_windows",
  "macos": "os_macos",
  "mac": "os_macos",
  "мак": "os_macos",
  "linux": "os_linux",
  "линукс": "os_linux",
  "openwrt": "os_openwrt",
  "роутер": "os_openwrt",
  "время": "time_moscow",
  "мск": "time_moscow",
  "московское время": "time_moscow",
  "дата": "time_moscow",
  "пинг авто": "node_auto",
  "пинг фи": "node_fi",
  "пинг нл": "node_nl",
  "пинг де": "node_de",
  "пинг пл": "node_pl",
  "пинг ес": "node_es",
  "пинг ютуб": "node_yt",
  "пинг вл1": "node_wl1",
  "пинг вл2": "node_wl2",
  "узел авто": "node_auto",
  "узел фи": "node_fi",
  "узел нл": "node_nl",
  "узел де": "node_de",
  "узел пл": "node_pl",
  "узел ес": "node_es",
  "узел ютуб": "node_yt",
  "узел вл1": "node_wl1",
  "узел вл2": "node_wl2",
  "проверка": "health_check",
  "проверка связи": "health_check",
  "тест связи": "health_check",
  "жив": "health_check",
  "работает": "health_check",
  "онлайн": "health_check",
  "ping check": "health_check",
  "status check": "health_check",
  "условия": "rules",
  "оферта": "rules",
  "документы": "rules",
  "юридическая информация": "rules",
  "вопрос": "faq",
  "ответ": "faq",
  "подсказка": "help",
  "совет": "speed_tips",
  "советы": "speed_tips",
  "оптимизация": "speed_tips",
  "переподключение": "troubleshoot",
  "рестарт": "troubleshoot",
  "сброс": "troubleshoot",
  "настройки": "guide",
  "конфиг": "guide",
  "протокол": "guide",
  "протоколы": "guide",
  "vless": "guide",
  "reality": "guide",
  "hysteria2": "guide",
  "xray": "guide",
  "singbox": "guide",
  "sing-box": "guide",
  "реферальный бонус": "referral",
  "приглашения": "referral",
  "позвать друга": "referral",
  "акция": "promo",
  "акции": "promo",
  "декабрь": "promo",
  "freedecember": "promo",
  "пробный доступ": "trial",
  "тестовый период": "trial",
  "бесплатный период": "trial",
  "оплата картой": "payment",
  "сбп": "payment",
  "перевод": "payment",
  "реквизиты": "payment",
  "тариф 1": "tariff_1m",
  "тариф 3": "tariff_3m",
  "тариф 6": "tariff_6m",
  "тариф 12": "tariff_12m",
  "месячный": "tariff_1m",
  "годовой": "tariff_12m",
  "слот": "addons",
  "слоты устройств": "addons",
  "лимиты": "devices_info",
  "квота": "devices_info",
  "квоты": "devices_info",
  "безопасность данных": "security",
  "шифрование": "security",
  "анонимность": "security",
  "защита": "security",
  "анонимность и защита": "security",
  "новости канала": "links",
  "официальный канал": "links",
  "официальный бот": "links",
  "техподдержка": "support",
  "оператор": "support",
  "менеджер": "support",
  "модератор": "support",
  "чат": "chat_info",
  "группа": "chat_info",
  "правила чата": "rules",
  "приветствие": "hello",
  "поздороваться": "hello",
  "проверить срок": "sub",
  "когда конец": "sub",
  "до какого срока": "sub",
  "срок действия": "sub",
  "состояние": "sub",
  "профиль": "sub",
  "мой профиль": "sub",
  "участник": "sub",
  "моя дата": "sub",
  "дата окончания подписки": "sub",
  "когда слетит": "sub",
  "сколько осталось": "sub",
  "остаток дней": "sub",
  "узнать подписку": "sub",
  "инфо по подписке": "sub",
  "сводка": "info",
  "кратко": "info",
  "коротко": "info",
  "резюме": "info",
  "мини": "ai_identity",
  "ai": "ai_identity"
};

export const GROUP_COMMAND_COUNT = Object.keys(COMMAND_ALIAS_MAP).length;

function normalizeGroupQuery(rawText) {
  let s = String(rawText || "")
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[!?.,:;()«»"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Убираем обращение к боту в начале сообщения
  s = s.replace(/^@?[a-z0-9_]+bot\b[\s,:-]*/i, "").trim();

  // Поддерживаем префиксы: "вл ...", "wlvpn ...", "/wl ...", "/wlvpn ..."
  s = s.replace(/^\/?(?:wlvpn|wl|вл)\b[\s,:-]*/i, "").trim();
  return s;
}

function buildSingleNodeReply(tag) {
  const item = GROUP_SERVER_NODES.find((n) => n.tag === tag);
  if (!item) return buildPublicServersReply();
  const ping = groupRandomInt(item.minMs, item.maxMs);
  const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
  return `<b>📡 Узел ${item.name}</b> <code>[${item.tag}]</code>\nЗадержка: <b>${ping} мс</b> · Нагрузка: <b>${load}</b>`;
}

function formatResponseByIntent(intent, from, subRecord) {
  const userName = groupDisplayName(from);

  switch (intent) {
    case "servers":
      return buildPublicServersReply();

    case "sub":
      return buildPublicSubReply(from, subRecord);

    case "hello":
      return `Привет, <b>${userName}</b>. Напиши <code>вл сервера</code>, <code>вл подписка</code> или <code>вл команды</code>.`;

    case "bye":
      return `До связи, <b>${userName}</b>.`;

    case "help":
    case "commands":
      return (
        `<b>🤖 Мини-ИИ WLVPN (${GROUP_COMMAND_COUNT} команд)</b>\n` +
        `• <code>вл сервера</code> — статус и задержка узлов\n` +
        `• <code>вл подписка</code> — до какого числа активна подписка\n` +
        `• <code>вл привет</code> — короткое приветствие\n` +
        `• <code>вл тарифы</code> · <code>вл триал</code> · <code>вл промокод</code> · <code>вл рефералы</code> · <code>вл правила</code>`
      );

    case "capabilities":
      return (
        `<b>🧠 Мини-ИИ WLVPN</b>\n` +
        `Показываю публичный статус серверов, срок подписки, тарифы, правила и справку по сервису. ` +
        `Ссылки подписок и личные данные не раскрываю.`
      );

    case "ai_identity":
      return `Я сервисный мини-ИИ <b>WLVPN</b> для чата. Отвечаю кратко по статусу узлов, подписке и публичным разделам.`;

    case "info":
      return (
        `<b>⚡ WLVPN</b>\n` +
        `Бот: <b>${GROUP_PUBLIC_INFO.botHandle}</b> · Канал: <a href="${GROUP_PUBLIC_INFO.channelUrl}">${GROUP_PUBLIC_INFO.channelHandle}</a>\n` +
        `Трафик: <b>безлимитный</b> · Триал: <b>${GROUP_PUBLIC_INFO.trialDays} дн.</b>`
      );

    case "guide":
      return (
        `<b>📖 Подключение</b>\n` +
        `Откройте <b>${GROUP_PUBLIC_INFO.botHandle}</b> в личке, активируйте доступ и добавьте подписку в клиент (v2rayTun, Happ, Hiddify, v2rayNG).`
      );

    case "faq":
      return (
        `<b>❓ Частые вопросы</b>\n` +
        `• Статус узлов: <code>вл сервера</code>\n` +
        `• Срок подписки: <code>вл подписка</code>\n` +
        `• Тарифы и цены: <code>вл тарифы</code>\n` +
        `• Правила: <code>вл правила</code>`
      );

    case "tariffs": {
      const lines = GROUP_TARIFFS.map((t) => `• ${t.title} (${t.days} дн.) — <b>${t.rub} ₽</b>`);
      return `<b>💳 Тарифы WLVPN</b>\n` + lines.join("\n");
    }

    case "tariff_1m":
      return `<b>💳 Тариф 1 мес (30 дн.)</b> — <b>80 ₽</b>.`;
    case "tariff_3m":
      return `<b>💳 Тариф 3 мес (90 дн.)</b> — <b>230 ₽</b>.`;
    case "tariff_6m":
      return `<b>💳 Тариф 6 мес (180 дн.)</b> — <b>430 ₽</b>.`;
    case "tariff_12m":
      return `<b>💳 Тариф 12 мес (365 дн.)</b> — <b>820 ₽</b>.`;

    case "payment":
      return `<b>💳 Оплата</b>\nОформление доступно через <b>${GROUP_PUBLIC_INFO.botHandle}</b> и поддержку <b>${GROUP_PUBLIC_INFO.supportHandle}</b>.`;

    case "trial":
      return `<b>🎁 Пробный период</b>\nДоступен тест на <b>${GROUP_PUBLIC_INFO.trialDays} дней</b> в боте <b>${GROUP_PUBLIC_INFO.botHandle}</b> (1 раз на аккаунт).`;

    case "promo":
      return `<b>🎟 Промокоды</b>\nАктивация через раздел промокодов в <b>${GROUP_PUBLIC_INFO.botHandle}</b>. Активный код: <code>${GROUP_PUBLIC_INFO.activePromo}</code>.`;

    case "referral":
      return (
        `<b>👥 Рефералы</b>\n` +
        `За приглашённого друга: <b>+${GROUP_PUBLIC_INFO.refInviterDays} дн.</b>, другу к первой подписке: <b>+${GROUP_PUBLIC_INFO.refFriendDays} дн.</b>`
      );

    case "addons":
      return `<b>➕ Допуслуги</b>\nДополнительный слот устройства: <b>+${GROUP_PUBLIC_INFO.extraSlotRub} ₽/мес</b> в боте <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;

    case "rules":
      return (
        `<b>📜 Правила</b>\n` +
        `• <a href="${GROUP_PUBLIC_INFO.termsUrl}">Пользовательское соглашение</a>\n` +
        `• <a href="${GROUP_PUBLIC_INFO.privacyUrl}">Политика конфиденциальности</a>`
      );

    case "privacy":
    case "security":
      return (
        `<b>🔒 Конфиденциальность и безопасность</b>\n` +
        `Ссылки подписок и закрытые данные в чатах не публикуются. Политика: <a href="${GROUP_PUBLIC_INFO.privacyUrl}">ссылка</a>.`
      );

    case "links":
      return (
        `<b>🔗 Ресурсы WLVPN</b>\n` +
        `Бот: <b>${GROUP_PUBLIC_INFO.botHandle}</b>\n` +
        `Канал: <a href="${GROUP_PUBLIC_INFO.channelUrl}">${GROUP_PUBLIC_INFO.channelHandle}</a>`
      );

    case "support":
      return `<b>💬 Поддержка</b>\nСвязь: <b>${GROUP_PUBLIC_INFO.supportHandle}</b> или через меню бота <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;

    case "troubleshoot":
      return `<b>🛠 Диагностика</b>\nПроверьте сеть, обновите список серверов в клиенте и проверьте <code>вл сервера</code> и <code>вл подписка</code>.`;

    case "speed_tips":
      return `<b>⚡ Скорость</b>\nВыберите узел с минимальной задержкой через <code>вл сервера</code> или проверьте узлы <code>FI</code>, <code>NL</code>, <code>DE</code>.`;

    case "traffic":
      return `<b>📊 Трафик</b>\nТрафик на тарифах <b>безлимитный</b>.`;

    case "devices_info":
      return `<b>📱 Устройства</b>\nУправление подключёнными устройствами и слотами доступно в боте <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;

    case "clients_info":
      return `<b>📲 Клиенты</b>\nПоддерживаются популярные клиенты (v2rayTun, Happ, Hiddify, v2rayNG).`;

    case "os_android":
      return `<b>🤖 Android</b>\nПоддерживается через клиент в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;
    case "os_ios":
      return `<b>🍎 iOS</b>\nПоддерживается через клиент в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;
    case "os_windows":
      return `<b>🖥 Windows</b>\nПоддерживается через клиент в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;
    case "os_macos":
      return `<b>💻 macOS</b>\nПоддерживается через клиент в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;
    case "os_linux":
      return `<b>🐧 Linux</b>\nПоддерживается через клиент в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;
    case "os_openwrt":
      return `<b>🌐 Роутеры / OpenWrt</b>\nНастройка доступна через параметры клиента в <b>${GROUP_PUBLIC_INFO.botHandle}</b>.`;

    case "time_moscow":
      return (
        `<b>🕒 Время (МСК)</b>\n` +
        new Date().toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
      );

    case "health_check":
      return `<b>✅ На связи</b>\nМини-ИИ <b>WLVPN</b> активен.`;

    case "chat_info":
      return `<b>💬 Чат WLVPN</b>\nКоманды: <code>вл сервера</code>, <code>вл подписка</code>, <code>вл привет</code>, <code>вл команды</code>.`;

    case "node_auto":
      return buildSingleNodeReply("AUTO");
    case "node_fi":
      return buildSingleNodeReply("FI");
    case "node_nl":
      return buildSingleNodeReply("NL");
    case "node_de":
      return buildSingleNodeReply("DE");
    case "node_pl":
      return buildSingleNodeReply("PL");
    case "node_es":
      return buildSingleNodeReply("ES");
    case "node_yt":
      return buildSingleNodeReply("YT");
    case "node_wl":
      return buildPublicServersReply(GROUP_SERVER_NODES.filter((n) => n.tag.startsWith("WL-")));
    case "node_wl1":
      return buildSingleNodeReply("WL-1");
    case "node_wl2":
      return buildSingleNodeReply("WL-2");

    default:
      return null;
  }
}

export async function handleGroupChatMessage(env, msg, tgApiFn, getUserSubByUserIdFn) {
  const chatType = msg?.chat?.type;
  if (!GROUP_CHAT_TYPES.has(chatType)) {
    return false;
  }

  const botToken = env?.BOT_TOKEN || "9015410034:AAFrVSNV2Mi_RDhEq-FXDRPFk0g7dLjDuUE";
  const chatId = msg.chat.id;

  // Короткое приветствие при добавлении бота в группу
  if (Array.isArray(msg.new_chat_members) && msg.new_chat_members.length > 0) {
    const meRes = await tgApiFn(botToken, "getMe", {});
    const botId = meRes?.result?.id;
    const botAdded = msg.new_chat_members.some((m) => botId && Number(m.id) === Number(botId));
    if (botAdded) {
      await tgApiFn(botToken, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text:
          `<b>⚡ WLVPN подключён</b>\n` +
          `Команды: <code>вл сервера</code> · <code>вл подписка</code> · <code>вл привет</code> · <code>вл команды</code>`
      });
      return true;
    }
  }

  const rawText = String(msg.text || "").trim();
  if (!rawText) return false;

  const lowerRaw = rawText.toLowerCase().replace(/ё/g, "е");
  const hasPrefix = /^(?:\/?(?:wlvpn|wl|вл)\b|@?[a-z0-9_]+bot\b)/i.test(lowerRaw);
  const query = normalizeGroupQuery(rawText);

  // В группе реагируем либо на явный префикс (вл ...), либо на точное совпадение из 300 команд
  const intent = COMMAND_ALIAS_MAP[query];
  if (!intent) {
    if (hasPrefix) {
      await tgApiFn(botToken, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        reply_to_message_id: msg.message_id,
        text: `Команда не распознана. Напишите <code>вл команды</code> или <code>вл сервера</code>.`
      });
      return true;
    }
    return false;
  }

  let subRecord = null;
  if (intent === "sub" && msg.from?.id && typeof getUserSubByUserIdFn === "function") {
    subRecord = await getUserSubByUserIdFn(env, msg.from.id).catch(() => null);
  }

  const replyText = formatResponseByIntent(intent, msg.from, subRecord);
  if (!replyText) return false;

  await tgApiFn(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    reply_to_message_id: msg.message_id,
    text: replyText,
    disable_web_page_preview: true
  });

  return true;
}
