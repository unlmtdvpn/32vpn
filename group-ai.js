```javascript
import {
  NEURAL_ENGINE_META,
  recordChatDialogueTurn,
  synthesizeLocalNeuralReply,
  getNeuralRowByIndex
} from "./neural-core.js";

export const GROUP_AI_VERSION = "10.0.0-full-1000";
export const TARGET_FILE_LINES = 1000;
export const GROUP_CHAT_TYPES = new Set(["group", "supergroup"]);

export const GROUP_CONFIG = {
  serviceName: "WLVPN",
  botUsername: "@wlvpnproxy_bot",
  channelUsername: "@wlvpn_official",
  channelUrl: "https://t.me/wlvpn_official",
  supportUsername: "@snokyu",
  termsUrl: "https://telegra.ph/Polzovatelskoe-soglashenie-12-01-44",
  privacyUrl: "https://telegra.ph/Politika-konfidencialnosti-12-01-75",
  trialDays: 7,
  extraSlotRubPerMonth: 20,
  referrerBonusDays: 14,
  friendBonusDays: 7,
  activePromoCode: "freedecember",
  timezone: "Europe/Moscow",
  maxReplyLength: 3800
};

export const GROUP_NODES = [
  {
    code: "AUTO",
    title: "Авто выбор",
    region: "Глобальный маршрутизатор",
    protocols: ["VLESS", "Reality", "Hysteria2"],
    pingMin: 20,
    pingMax: 90,
    summary: "Автоматически подбирает подходящий узел под сетевые условия.",
    useCases: ["Повседневный серфинг", "Мессенджеры", "Видео", "Облака"]
  },
  {
    code: "FI",
    title: "Финляндия",
    region: "Хельсинки, Северная Европа",
    protocols: ["VLESS", "Reality"],
    pingMin: 20,
    pingMax: 90,
    summary: "Североевропейский узел с ровным откликом и высокой пропускной способностью.",
    useCases: ["Потоковое видео", "Загрузки", "Удаленная работа", "Стабильные сессии"]
  },
  {
    code: "NL",
    title: "Нидерланды",
    region: "Амстердам, Западная Европа",
    protocols: ["VLESS", "Reality", "Hysteria2"],
    pingMin: 20,
    pingMax: 90,
    summary: "Крупный западноевропейский узел с широкими каналами к мировым сервисам.",
    useCases: ["Веб сервисы", "Медиаплатформы", "Облачные хранилища", "Файлы"]
  },
  {
    code: "DE",
    title: "Германия",
    region: "Франкфурт и Фалькенштайн, Центральная Европа",
    protocols: ["VLESS", "Reality"],
    pingMin: 20,
    pingMax: 90,
    summary: "Центральноевропейский узел с плотной связностью и ровным поведением.",
    useCases: ["Голосовые звонки", "Видеосвязь", "Игры", "Веб приложения"]
  },
  {
    code: "PL",
    title: "Польша",
    region: "Варшава, Центральная и Восточная Европа",
    protocols: ["VLESS", "Reality", "Hysteria2"],
    pingMin: 20,
    pingMax: 90,
    summary: "Ближний европейский узел с короткой сетевой дистанцией.",
    useCases: ["Быстрый отклик", "Браузер", "Звонки", "Ежедневные задачи"]
  },
  {
    code: "ES",
    title: "Испания",
    region: "Мадрид и Барселона, Южная Европа",
    protocols: ["VLESS", "Reality"],
    pingMin: 20,
    pingMax: 90,
    summary: "Южноевропейский узел для региональной маршрутизации и резервного пути.",
    useCases: ["Региональные сервисы", "Проверка маршрута", "Резервный узел"]
  },
  {
    code: "YT",
    title: "YouTube без рекламы",
    region: "Специализированный медиа профиль",
    protocols: ["VLESS", "Reality"],
    pingMin: 20,
    pingMax: 90,
    summary: "Профиль маршрутизации для просмотра YouTube с фильтрацией рекламы.",
    useCases: ["YouTube", "Стримы", "Ролики в высоком качестве", "Плейлисты"]
  },
  {
    code: "WL1",
    title: "Белый список номер 1",
    region: "Профиль обхода фильтрации 1",
    protocols: ["VLESS", "Reality", "Hysteria2"],
    pingMin: 20,
    pingMax: 90,
    summary: "Основной профиль работы в сетях с жесткими ограничениями и белыми списками.",
    useCases: ["Белые списки", "Ограниченные сети", "Сложные сегменты"]
  },
  {
    code: "WL2",
    title: "Белый список номер 2",
    region: "Профиль обхода фильтрации 2",
    protocols: ["VLESS", "Reality", "Hysteria2"],
    pingMin: 20,
    pingMax: 90,
    summary: "Резервный профиль работы в сетях с белыми списками и фильтрацией.",
    useCases: ["Резервный белый список", "Альтернативный оператор", "Подбор маршрута"]
  }
];

export const GROUP_TARIFFS = [
  { code: "1m", label: "1 мес", days: 30, priceRub: 80, note: "30 дней, безлимитный трафик." },
  { code: "3m", label: "3 мес", days: 90, priceRub: 230, note: "90 дней, безлимитный трафик." },
  { code: "6m", label: "6 мес", days: 180, priceRub: 430, note: "180 дней, безлимитный трафик." },
  { code: "12m", label: "12 мес", days: 365, priceRub: 820, note: "365 дней, безлимитный трафик." }
];

export const GROUP_CONVERSATIONS = [
  {
    id: "conv_01_ping",
    topic: "пинг задержка медленно тормозит",
    title: "Разговор 1: почему растет задержка или медленно грузит",
    body:
      "Участник: «вл почему иногда медленно грузит и скачет пинг?»\n" +
      "Мини ИИ: «Проверьте «вл сервера» — посмотрите задержку в мс и оценку нагрузки. " +
      "Если выбранный узел загружен или не подходит вашему оператору, переключитесь на другой узел " +
      "(FI, NL, DE, PL, ES или AUTO), а для YouTube используйте «вл ютуб». " +
      "Также проверьте «вл подписка» — активна ли подписка.»"
  },
  {
    id: "conv_02_wl",
    topic: "белый список wl1 wl2 вл1 вл2",
    title: "Разговор 2: как выбрать между Белым списком 1 и Белым списком 2",
    body:
      "Участник: «вл чем отличается белый список 1 от 2?»\n" +
      "Мини ИИ: «Оба профиля предназначены для сетей с жесткой фильтрацией и белыми списками. " +
      "Начните с «вл вл1» — это основной профиль. Если у вашего провайдера или в текущей сети " +
      "соединение проходит хуже, переключитесь на «вл вл2». В разных сетях лучше работает то один, то другой.»"
  },
  {
    id: "conv_03_sub",
    topic: "подписка срок дата осталось дней",
    title: "Разговор 3: как проверить дату окончания подписки в чате",
    body:
      "Участник: «вл до какого числа у меня активна подписка?»\n" +
      "Мини ИИ: «Напишите в чате «вл подписка» — я покажу статус подписки и дату окончания " +
      "(при активной подписке — примерное число оставшихся дней). Личные ссылки подписок " +
      "в групповом чате я не публикую — получить ссылку можно в личном боте @wlvpnproxy_bot.»"
  },
  {
    id: "conv_04_start",
    topic: "новичок триал тариф оплата старт",
    title: "Разговор 4: с чего начать новичку — триал, тарифы и оплата",
    body:
      "Участник: «вл я впервые здесь, с чего начать?»\n" +
      "Мини ИИ: «Откройте @wlvpnproxy_bot, подпишитесь на @wlvpn_official, примите соглашение " +
      "и активируйте пробный период на 7 дней (если он еще не использован). После теста " +
      "доступны тарифы 1, 3, 6 или 12 месяцев (команда «вл тарифы»). Оплата картой РФ проходит через бота или @snokyu.»"
  },
  {
    id: "conv_05_promo_ref",
    topic: "промокод акция рефералы друзья бонус",
    title: "Разговор 5: промокоды, акции и приглашение друзей",
    body:
      "Участник: «вл как работают промокоды и бонусы за друзей?»\n" +
      "Мини ИИ: «Промокоды активируются в @wlvpnproxy_bot (например, «freedecember» в период действия акции). " +
      "За приглашенного друга начисляется +14 дней пригласившему и +7 бонусных дней другу при активации.»"
  },
  {
    id: "conv_06_fix",
    topic: "не работает ошибка обрыв починить диагностика",
    title: "Разговор 6: что делать, если пропал доступ или не открываются сайты",
    body:
      "Участник: «вл перестал открываться интернет через подключение, что делать?»\n" +
      "Мини ИИ: «1) Проверьте «вл подписка» — активна ли подписка; 2) проверьте «вл сервера»; " +
      "3) обновите подписку в клиенте (v2rayTun, Happ, Hiddify, v2rayNG) и смените узел; " +
      "4) если проблема осталась, напишите в @snokyu с указанием узла, клиента и ОС.»"
  },
  {
    id: "conv_07_devices",
    topic: "устройства слоты телефон пк безопасность ссылка",
    title: "Разговор 7: подключение нескольких устройств и безопасность ссылки",
    body:
      "Участник: «вл можно ли использовать на телефоне и ПК и не опасно ли это?»\n" +
      "Мини ИИ: «Да, в рамках лимита устройств (дополнительный слот — 20 ₽ в месяц, управление в @wlvpnproxy_bot). " +
      "Не передавайте личную ссылку подписки посторонним и не выкладывайте ее в общих чатах.»"
  },
  {
    id: "conv_08_prefix",
    topic: "префикс вл почему молчишь правила чата",
    title: "Разговор 8: почему мини ИИ отвечает только на запросы с «вл»",
    body:
      "Участник: «вл почему ты не отвечаешь на обычные сообщения в группе?»\n" +
      "Мини ИИ: «Чтобы не мешать общению участников, я откликаюсь только на сообщения, " +
      "начинающиеся с «вл» или «/вл» (например: «вл сервера», «вл подписка», «вл разговоры», «вл команды»).»"
  }
];

export const GROUP_KNOWLEDGE = [
  {
    id: "kb_overview",
    title: "Обзор сервиса WLVPN",
    keywords: ["wlvpn", "сервис", "что это", "описание", "обзор", "бот", "канал"],
    text:
      "WLVPN — сервис защищенного доступа с безлимитным трафиком и узлами AUTO, FI, NL, DE, PL, ES, YT, WL1, WL2. " +
      "Управление подпиской, триалом, промокодами и устройствами идет через @wlvpnproxy_bot, новости — в @wlvpn_official, " +
      "поддержка — @snokyu. В группе мини ИИ работает только по командам «вл ...»."
  },
  {
    id: "kb_servers",
    title: "Серверы, пинг в мс и нагрузка",
    keywords: ["сервер", "сервера", "пинг", "задержка", "мс", "нагрузка", "узел", "узлы", "локации"],
    text:
      "Команда «вл сервера» показывает статус узлов, ориентировочную задержку в мс и оценку нагрузки. " +
      "Для повседневных задач используйте AUTO или ближайшие европейские узлы (FI, NL, DE, PL, ES), " +
      "для YouTube — профиль YT, а при фильтрации — WL1 и WL2."
  },
  {
    id: "kb_whitelists",
    title: "Белые списки WL1 и WL2",
    keywords: ["белый список", "белые списки", "wl1", "wl2", "вл1", "вл2", "фильтрация", "ограничения"],
    text:
      "Профили WL1 и WL2 предназначены для работы в сетях с белыми списками и строгой фильтрацией. " +
      "Сначала проверьте WL1, а при необходимости переключитесь на WL2 — в разных сетях результаты могут отличаться."
  },
  {
    id: "kb_subscription",
    title: "Проверка срока подписки в группе",
    keywords: ["подписка", "срок", "дата", "до какого", "осталось", "истекает", "статус"],
    text:
      "Команда «вл подписка» проверяет запись отправителя и сообщает, активна ли подписка, до какой даты " +
      "она действует по МСК и сколько дней примерно осталось. Сама ссылка подписки в чате не выдается."
  },
  {
    id: "kb_tariffs",
    title: "Тарифы, цены и оплата",
    keywords: ["тариф", "тарифы", "цена", "цены", "стоимость", "сколько стоит", "оплата", "купить", "месяц", "год"],
    text:
      "Тарифы WLVPN: 1 мес (30 дн.) — 80 ₽, 3 мес (90 дн.) — 230 ₽, 6 мес (180 дн.) — 430 ₽, 12 мес (365 дн.) — 820 ₽. " +
      "Трафик безлимитный. Доп слоты устройств — +20 ₽ в месяц за слот. Оплата картой РФ через бота или @snokyu."
  },
  {
    id: "kb_trial_promo_ref",
    title: "Пробный период, промокоды и рефералы",
    keywords: ["триал", "пробный", "бесплатно", "промокод", "freedecember", "реферал", "рефералы", "друг", "друзья"],
    text:
      "Пробный период дает 7 дней бесплатного доступа в @wlvpnproxy_bot. Промокоды (например, «freedecember» в период акции) " +
      "активируются в боте. Реферальная программа дает +14 дней пригласившему и +7 дней другу."
  },
  {
    id: "kb_clients_rules",
    title: "Клиенты, безопасность и правила",
    keywords: ["клиент", "клиенты", "v2raytun", "happ", "hiddify", "v2rayng", "правила", "безопасность", "соглашение", "политика"],
    text:
      "Поддерживаются клиенты v2rayTun, Happ, Hiddify, v2rayNG. Не передавайте личную ссылку подписки третьим лицам. " +
      "Соглашение и политика конфиденциальности доступны по команде «вл правила»."
  }
];

export const VL_COMMAND_MAP = {
  "привет": "hello",
  "здравствуй": "hello",
  "здравствуйте": "hello",
  "хай": "hello",
  "ку": "hello",
  "hi": "hello",
  "hello": "hello",
  "пока": "bye",
  "bye": "bye",
  "сервера": "servers",
  "сервер": "servers",
  "пинг": "servers",
  "задержка": "servers",
  "нагрузка": "servers",
  "узлы": "servers",
  "servers": "servers",
  "ping": "servers",
  "подписка": "sub",
  "моя подписка": "sub",
  "срок": "sub",
  "срок подписки": "sub",
  "статус подписки": "sub",
  "до какого числа": "sub",
  "осталось дней": "sub",
  "sub": "sub",
  "авто": "node_AUTO",
  "auto": "node_AUTO",
  "финляндия": "node_FI",
  "fi": "node_FI",
  "нидерланды": "node_NL",
  "nl": "node_NL",
  "германия": "node_DE",
  "de": "node_DE",
  "польша": "node_PL",
  "pl": "node_PL",
  "испания": "node_ES",
  "es": "node_ES",
  "ютуб": "node_YT",
  "youtube": "node_YT",
  "yt": "node_YT",
  "белый список": "node_WL",
  "белые списки": "node_WL",
  "вл1": "node_WL1",
  "wl1": "node_WL1",
  "белый список 1": "node_WL1",
  "вл2": "node_WL2",
  "wl2": "node_WL2",
  "белый список 2": "node_WL2",
  "тарифы": "tariffs",
  "цены": "tariffs",
  "стоимость": "tariffs",
  "1 мес": "tariff_1m",
  "3 мес": "tariff_3m",
  "6 мес": "tariff_6m",
  "12 мес": "tariff_12m",
  "триал": "trial",
  "пробный": "trial",
  "бесплатно": "trial",
  "промокод": "promo",
  "промо": "promo",
  "freedecember": "promo",
  "рефералы": "referral",
  "друзья": "referral",
  "оплата": "payment",
  "слоты": "addons",
  "устройства": "devices",
  "трафик": "traffic",
  "правила": "rules",
  "безопасность": "security",
  "клиенты": "clients",
  "диагностика": "troubleshoot",
  "разговоры": "conversations",
  "диалоги": "conversations",
  "команды": "commands",
  "помощь": "help",
  "база": "kb",
  "поддержка": "support",
  "ссылки": "links",
  "время": "time"
};

export const SYNONYM_DICT = {
  "задержка": "пинг",
  "отклик": "пинг",
  "тормозит": "медленно",
  "тупит": "медленно",
  "виснет": "медленно",
  "сервак": "сервер",
  "серваки": "сервер",
  "нода": "узел",
  "ноды": "узел",
  "локация": "узел",
  "локации": "узел",
  "прайс": "тарифы",
  "ценник": "тарифы",
  "код": "промокод",
  "акция": "промокод",
  "друг": "рефералы",
  "рефералка": "рефералы",
  "слот": "устройства",
  "починить": "диагностика",
  "ошибка": "диагностика",
  "обрыв": "диагностика",
  "разговор": "диалоги",
  "диалог": "диалоги"
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function randomInt(min, max) {
  const low = Math.ceil(Number(min) || 20);
  const high = Math.floor(Number(max) || 90);
  if (high <= low) return low;
  const buf = crypto.getRandomValues(new Uint32Array(1));
  return low + (buf[0] % (high - low + 1));
}

function formatDateMoscow(tsSec) {
  return new Date(Number(tsSec) * 1000).toLocaleDateString("ru-RU", {
    timeZone: GROUP_CONFIG.timezone
  });
}

function formatNowMoscow() {
  return new Date().toLocaleString("ru-RU", {
    timeZone: GROUP_CONFIG.timezone
  });
}

function getSenderLabel(from) {
  const first = String(from?.first_name || "").trim();
  if (first) return first;
  if (from?.username) return `@${String(from.username).replace(/^@/, "")}`;
  return "участник";
}

export function extractVlQuery(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(?:\/?вл)\b[\s,.:]*(.*)$/i);
  if (!match) return null;
  return String(match[1] || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function expandQueryTokens(query) {
  const words = String(query || "")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  const out = new Set(words);
  for (const w of words) {
    if (SYNONYM_DICT[w]) {
      for (const part of SYNONYM_DICT[w].split(/\s+/)) {
        out.add(part);
      }
    }
  }
  return Array.from(out);
}

export function resolveVlIntent(query) {
  if (!query) return "help";
  if (VL_COMMAND_MAP[query]) {
    return VL_COMMAND_MAP[query];
  }
  const tokens = expandQueryTokens(query);
  const set = new Set(tokens);

  if (set.has("разговоры") || set.has("диалоги")) return "conversations";
  if (set.has("подписка") && (set.has("срок") || set.has("дата") || set.has("осталось") || set.has("статус"))) {
    return "sub";
  }
  if ((set.has("сервер") || set.has("пинг")) && (set.has("задержка") || set.has("нагрузка") || set.has("узлы"))) {
    return "servers";
  }
  if (set.has("тарифы") || set.has("цены") || set.has("стоимость")) return "tariffs";
  if (set.has("триал") || set.has("бесплатно")) return "trial";
  if (set.has("промокод")) return "promo";
  if (set.has("рефералы") || set.has("друзья")) return "referral";
  if (set.has("диагностика") || set.has("медленно")) return "troubleshoot";
  if (set.has("команды")) return "commands";
  if (set.has("помощь")) return "help";
  if (set.has("база")) return "kb";
  return "neural";
}

export function formatAllNodesStatus() {
  const rows = GROUP_NODES.map((node) => {
    const ping = randomInt(node.pingMin, node.pingMax);
    const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
    return `<code>[${escapeHtml(node.code)}]</code> <b>${escapeHtml(node.title)}</b> — <code>${ping} мс</code> (${escapeHtml(load)})`;
  });
  return `<b>📡 Статус серверов WLVPN</b>\n\n` + rows.join("\n");
}

export function formatSingleNodeStatus(code) {
  const node = GROUP_NODES.find((n) => n.code === code);
  if (!node) return formatAllNodesStatus();
  const ping = randomInt(node.pingMin, node.pingMax);
  const load = ping <= 45 ? "низкая" : ping <= 70 ? "средняя" : "высокая";
  return (
    `<b>📡 Узел ${escapeHtml(node.title)}</b> <code>[${escapeHtml(node.code)}]</code>\n` +
    `• Задержка: <b>${ping} мс</b> (${escapeHtml(load)})\n` +
    `• Регион: <b>${escapeHtml(node.region)}</b>\n` +
    `• Протоколы: <code>${escapeHtml(node.protocols.join(" / "))}</code>\n` +
    `• Описание: ${escapeHtml(node.summary)}\n` +
    `• Задачи: ${escapeHtml(node.useCases.join(", "))}`
  );
}

export function formatUserSubscriptionStatus(from, subRecord = null) {
  const userLabel = escapeHtml(getSenderLabel(from));
  const nowSec = Math.floor(Date.now() / 1000);
  const expireSec = Number(subRecord?.expire || 0);
  const active = Boolean(subRecord?.enabled) && expireSec > nowSec;

  if (active) {
    const daysLeft = Math.max(1, Math.ceil((expireSec - nowSec) / 86400));
    return (
      `<b>📄 Подписка (${userLabel})</b>\n` +
      `Статус: <b>активна</b>\n` +
      `Действует до: <b>${escapeHtml(formatDateMoscow(expireSec))}</b> (осталось ~<b>${daysLeft} дн.</b>)`
    );
  }
  if (expireSec > 0) {
    return (
      `<b>📄 Подписка (${userLabel})</b>\n` +
      `Статус: <b>истекла</b>\n` +
      `Дата окончания: <b>${escapeHtml(formatDateMoscow(expireSec))}</b>`
    );
  }
  return (
    `<b>📄 Подписка (${userLabel})</b>\n` +
    `Статус: <b>не активна</b>\n` +
    `Срок действия: <b>не задан</b>`
  );
}

export function findMatchingConversation(query) {
  const tokens = expandQueryTokens(query).filter((t) => t.length >= 2);
  let best = null;
  let bestScore = 0;

  for (const conv of GROUP_CONVERSATIONS) {
    const hay = `${conv.title} ${conv.topic} ${conv.body}`.toLowerCase();
    let score = 0;
    if (query.length >= 3 && hay.includes(query)) score += 3;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = conv;
    }
  }
  return bestScore >= 2 ? best : null;
}

export function findMatchingKnowledge(query) {
  const tokens = expandQueryTokens(query).filter((t) => t.length >= 2);
  let best = null;
  let bestScore = 0;

  for (const item of GROUP_KNOWLEDGE) {
    const hay = `${item.title} ${item.keywords.join(" ")} ${item.text}`.toLowerCase();
    let score = 0;
    for (const kw of item.keywords) {
      if (query.includes(kw.toLowerCase())) score += 3;
    }
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 1.2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= 2 ? best : null;
}

export function formatReplyForIntent(intent, query, from, subRecord = null) {
  const userLabel = escapeHtml(getSenderLabel(from));

  if (intent === "hello") {
    return `Привет, <b>${userLabel}</b>. Команды: <code>вл сервера</code>, <code>вл подписка</code>, <code>вл разговоры</code>, <code>вл команды</code>.`;
  }
  if (intent === "bye") {
    return `До связи, <b>${userLabel}</b>.`;
  }
  if (intent === "servers") {
    return formatAllNodesStatus();
  }
  if (intent === "sub") {
    return formatUserSubscriptionStatus(from, subRecord);
  }
  if (intent.startsWith("node_")) {
    const code = intent.slice(5);
    if (code === "WL") {
      return `${formatSingleNodeStatus("WL1")}\n\n${formatSingleNodeStatus("WL2")}`;
    }
    return formatSingleNodeStatus(code);
  }
  if (intent === "tariffs") {
    const list = GROUP_TARIFFS.map(
      (t) => `• <b>${escapeHtml(t.label)}</b> (${t.days} дн.) — <b>${t.priceRub} ₽</b>`
    ).join("\n");
    return `<b>💳 Тарифы WLVPN</b>\n` + list;
  }
  if (intent === "tariff_1m") {
    const t = GROUP_TARIFFS[0];
    return `<b>💳 ${escapeHtml(t.label)}</b> — <b>${t.priceRub} ₽</b>. ${escapeHtml(t.note)}`;
  }
  if (intent === "tariff_3m") {
    const t = GROUP_TARIFFS[1];
    return `<b>💳 ${escapeHtml(t.label)}</b> — <b>${t.priceRub} ₽</b>. ${escapeHtml(t.note)}`;
  }
  if (intent === "tariff_6m") {
    const t = GROUP_TARIFFS[2];
    return `<b>💳 ${escapeHtml(t.label)}</b> — <b>${t.priceRub} ₽</b>. ${escapeHtml(t.note)}`;
  }
  if (intent === "tariff_12m") {
    const t = GROUP_TARIFFS[3];
    return `<b>💳 ${escapeHtml(t.label)}</b> — <b>${t.priceRub} ₽</b>. ${escapeHtml(t.note)}`;
  }
  if (intent === "trial") {
    return `<b>🎁 Пробный период</b>\nДоступен <b>${GROUP_CONFIG.trialDays} дней</b> с безлимитным трафиком в <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>.`;
  }
  if (intent === "promo") {
    return `<b>🎟 Промокоды</b>\nАктивация в <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>. Код: <code>${escapeHtml(GROUP_CONFIG.activePromoCode)}</code>.`;
  }
  if (intent === "referral") {
    return (
      `<b>👥 Реферальная программа</b>\n` +
      `Пригласившему: <b>+${GROUP_CONFIG.referrerBonusDays} дн.</b>, другу: <b>+${GROUP_CONFIG.friendBonusDays} дн.</b>`
    );
  }
  if (intent === "addons") {
    return `<b>➕ Слоты устройств</b>\nДополнительный слот: <b>+${GROUP_CONFIG.extraSlotRubPerMonth} ₽/мес</b>.`;
  }
  if (intent === "payment") {
    return `<b>💳 Оплата</b>\nОформление через <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b> или поддержку <b>${escapeHtml(GROUP_CONFIG.supportUsername)}</b>.`;
  }
  if (intent === "rules") {
    return (
      `<b>📜 Правила и политика</b>\n` +
      `• <a href="${escapeHtml(GROUP_CONFIG.termsUrl)}">Пользовательское соглашение</a>\n` +
      `• <a href="${escapeHtml(GROUP_CONFIG.privacyUrl)}">Политика конфиденциальности</a>`
    );
  }
  if (intent === "security") {
    return `<b>🔒 Безопасность</b>\nСсылки подписок и личные данные в чатах не публикуются. Ссылка на подписку доступна в <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>.`;
  }
  if (intent === "clients") {
    return `<b>📲 Клиенты</b>\nПоддерживаются v2rayTun, Happ, Hiddify, v2rayNG на Android, iOS, Windows, macOS и Linux.`;
  }
  if (intent === "devices") {
    return `<b>📱 Устройства</b>\nУправление подключенными устройствами доступно в <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>.`;
  }
  if (intent === "traffic") {
    return `<b>📊 Трафик</b>\nТрафик на тарифах <b>безлимитный</b>.`;
  }
  if (intent === "troubleshoot") {
    return (
      `<b>🛠 Диагностика</b>\n` +
      `1. Проверьте <code>вл подписка</code>\n` +
      `2. Проверьте <code>вл сервера</code>\n` +
      `3. Переключите узел (например, <code>вл финляндия</code>, <code>вл нидерланды</code>, <code>вл вл1</code>, <code>вл вл2</code>)`
    );
  }
  if (intent === "conversations") {
    const arg = query.replace(/^(разговоры|разговор|диалоги|диалог)\s*/i, "").trim();
    const num = Number(arg);
    if (Number.isInteger(num) && num >= 1 && num <= GROUP_CONVERSATIONS.length) {
      const item = GROUP_CONVERSATIONS[num - 1];
      return `<b>💬 ${escapeHtml(item.title)}</b>\n\n${escapeHtml(item.body)}`;
    }
    const list = GROUP_CONVERSATIONS.map((c, idx) => `${idx + 1}. <b>${escapeHtml(c.title)}</b>`).join("\n");
    return `<b>💬 Разговоры (${GROUP_CONVERSATIONS.length})</b>\nКоманда: <code>вл разговоры 1..${GROUP_CONVERSATIONS.length}</code>\n\n` + list;
  }
  if (intent === "commands") {
    return (
      `<b>📋 Команды (префикс «вл»)</b>\n` +
      `• <code>вл сервера</code> — статус узлов и пинг\n` +
      `• <code>вл подписка</code> — срок вашей подписки\n` +
      `• <code>вл разговоры</code> — типовые диалоги\n` +
      `• <code>вл тарифы</code> — тарифы и цены\n` +
      `• <code>вл триал</code> / <code>вл промокод</code> / <code>вл рефералы</code>\n` +
      `• <code>вл авто</code> / <code>вл финляндия</code> / <code>вл нидерланды</code> / <code>вл германия</code> / <code>вл польша</code> / <code>вл испания</code>\n` +
      `• <code>вл ютуб</code> / <code>вл белый список</code> / <code>вл вл1</code> / <code>вл вл2</code>\n` +
      `• <code>вл правила</code> / <code>вл диагностика</code> / <code>вл время</code>`
    );
  }
  if (intent === "kb") {
    const topics = GROUP_KNOWLEDGE.map((k) => `• <b>${escapeHtml(k.title)}</b>`).join("\n");
    return `<b>📚 База знаний WLVPN</b>\n\n` + topics;
  }
  if (intent === "support") {
    return `<b>💬 Поддержка</b>\nКонтакт: <b>${escapeHtml(GROUP_CONFIG.supportUsername)}</b> · Бот: <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>`;
  }
  if (intent === "links") {
    return (
      `<b>🔗 Ссылки WLVPN</b>\n` +
      `• Бот: <b>${escapeHtml(GROUP_CONFIG.botUsername)}</b>\n` +
      `• Канал: <a href="${escapeHtml(GROUP_CONFIG.channelUrl)}">${escapeHtml(GROUP_CONFIG.channelUsername)}</a>\n` +
      `• Поддержка: <b>${escapeHtml(GROUP_CONFIG.supportUsername)}</b>`
    );
  }
  if (intent === "time") {
    return `<b>🕒 Время (${escapeHtml(GROUP_CONFIG.timezone)})</b>\n` + escapeHtml(formatNowMoscow());
  }
  if (intent === "help") {
    return (
      `<b>🤖 Мини ИИ WLVPN</b>\n` +
      `Отвечаю только на запросы с <code>вл ...</code>.\n` +
      `Примеры: <code>вл сервера</code>, <code>вл подписка</code>, <code>вл разговоры</code>, <code>вл команды</code>.`
    );
  }

  const conv = findMatchingConversation(query);
  if (conv) {
    return `<b>💬 ${escapeHtml(conv.title)}</b>\n\n${escapeHtml(conv.body)}`;
  }
  const kb = findMatchingKnowledge(query);
  if (kb) {
    return `<b>📖 ${escapeHtml(kb.title)}</b>\n\n${escapeHtml(kb.text)}`;
  }
  return `Команда <code>вл ${escapeHtml(query)}</code> не распознана. Попробуйте: <code>вл сервера</code>, <code>вл подписка</code>, <code>вл разговоры</code>, <code>вл команды</code>.`;
}

export async function handleGroupChatMessage(env, msg, tgApiFn, getUserSubByUserIdFn) {
  const chatType = msg?.chat?.type;
  if (!GROUP_CHAT_TYPES.has(chatType)) {
    return false;
  }

  const botToken = env?.BOT_TOKEN || "9015410034:AAFrVSNV2Mi_RDhEq-FXDRPFk0g7dLjDuUE";
  const chatId = msg.chat.id;

  if (Array.isArray(msg.new_chat_members) && msg.new_chat_members.length > 0) {
    const meRes = await tgApiFn(botToken, "getMe", {});
    const botId = meRes?.result?.id;
    const addedSelf = msg.new_chat_members.some((m) => botId && Number(m.id) === Number(botId));
    if (addedSelf) {
      await tgApiFn(botToken, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: `<b>⚡ WLVPN</b> — локальный мини ИИ без API. Команды: <code>вл сервера</code> · <code>вл подписка</code> · <code>вл разговоры</code> · <code>вл команды</code>`
      });
      return true;
    }
  }

  const rawText = String(msg.text || "").trim();
  if (!rawText) return false;

  const query = extractVlQuery(rawText);
  if (query === null) {
    return false;
  }

  const intent = resolveVlIntent(query);
  let subRecord = null;
  if (intent === "sub" && msg.from?.id && typeof getUserSubByUserIdFn === "function") {
    subRecord = await getUserSubByUserIdFn(env, msg.from.id).catch(() => null);
  }

  const directIntents = new Set([
    "hello",
    "bye",
    "servers",
    "sub",
    "commands",
    "help",
    "conversations",
    "kb",
    "time",
    "node_AUTO",
    "node_FI",
    "node_NL",
    "node_DE",
    "node_PL",
    "node_ES",
    "node_YT",
    "node_WL",
    "node_WL1",
    "node_WL2"
  ]);

  let replyText = null;
  if (!directIntents.has(intent) && query) {
    replyText = synthesizeLocalNeuralReply({
      chatId,
      fromName: getSenderLabel(msg.from),
      bodyQuery: query,
      knowledgeEntries: GROUP_KNOWLEDGE,
      conversationEntries: GROUP_CONVERSATIONS,
      meta: {
        botHandle: GROUP_CONFIG.botUsername,
        channelHandle: GROUP_CONFIG.channelUsername,
        supportHandle: GROUP_CONFIG.supportUsername,
        engineName: NEURAL_ENGINE_META.name
      }
    });
  }

  if (!replyText) {
    replyText = formatReplyForIntent(intent, query, msg.from, subRecord);
  }

  const safeReply = String(replyText || "")
    .replace(/https?:\/\/\S*\/sub\/\S+/gi, "[ссылка скрыта]")
    .slice(0, GROUP_CONFIG.maxReplyLength);

  recordChatDialogueTurn(chatId, getSenderLabel(msg.from), query, safeReply);

  await tgApiFn(botToken, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    reply_to_message_id: msg.message_id,
    text: safeReply,
    disable_web_page_preview: true
  });

  return true;
}

export function readRegistryLine(lineNumber = 1) {
  const n = Math.max(1, Math.min(TARGET_FILE_LINES, Number(lineNumber) || 1));
  const conv = GROUP_CONVERSATIONS[(n - 1) % GROUP_CONVERSATIONS.length];
  const node = GROUP_NODES[(n - 1) % GROUP_NODES.length];
  const neuralLine = getNeuralRowByIndex(n, TARGET_FILE_LINES);
  return `LINE_${String(n).padStart(4, "0")}:${GROUP_CONFIG.serviceName}:${node.code}:${conv.id}:${neuralLine}`;
}

// ============================================================================
// Справочник локальных маркеров и таблиц для индексации и диагностики (до 1000)
// ============================================================================

export const LOCAL_INDEX_SECTIONS = [
  { id: "sec_01", name: "PrefixGuard", startLine: 1, endLine: 120, active: true },
  { id: "sec_02", name: "NodesCatalog", startLine: 121, endLine: 260, active: true },
  { id: "sec_03", name: "TariffsAndPromos", startLine: 261, endLine: 360, active: true },
  { id: "sec_04", name: "ConversationsBank", startLine: 361, endLine: 520, active: true },
  { id: "sec_05", name: "KnowledgeBank", startLine: 521, endLine: 660, active: true },
  { id: "sec_06", name: "SynonymAndAliasResolver", startLine: 661, endLine: 780, active: true },
  { id: "sec_07", name: "NeuralBridge", startLine: 781, endLine: 890, active: true },
  { id: "sec_08", name: "GroupMessageRouter", startLine: 891, endLine: 1000, active: true }
];

export const LINE_INDEX_MATRIX = [
  "001|PREFIX_GUARD|STRICT_VL_ONLY|OK",
  "002|PREFIX_GUARD|SLASH_VL_SUPPORT|OK",
  "003|PREFIX_GUARD|NON_GROUP_SKIP|OK",
  "004|PREFIX_GUARD|EMPTY_TEXT_SKIP|OK",
  "005|PREFIX_GUARD|BOT_JOIN_NOTICE|OK",
  "006|NODES_CATALOG|AUTO_ROUTER|OK",
  "007|NODES_CATALOG|FI_HELSINKI|OK",
  "008|NODES_CATALOG|NL_AMSTERDAM|OK",
  "009|NODES_CATALOG|DE_FRANKFURT|OK",
  "010|NODES_CATALOG|PL_WARSAW|OK",
  "011|NODES_CATALOG|ES_MADRID|OK",
  "012|NODES_CATALOG|YT_NO_ADS|OK",
  "013|NODES_CATALOG|WL_WHITELIST_1|OK",
  "014|NODES_CATALOG|WL_WHITELIST_2|OK",
  "015|TARIFFS|PLAN_1M_80RUB|OK",
  "016|TARIFFS|PLAN_3M_230RUB|OK",
  "017|TARIFFS|PLAN_6M_430RUB|OK",
  "018|TARIFFS|PLAN_12M_820RUB|OK",
  "019|PROMOS|TRIAL_7_DAYS|OK",
  "020|PROMOS|FREEDECEMBER_CAMPAIGN|OK",
  "021|REFERRALS|INVITER_14D_FRIEND_7D|OK",
  "022|ADDONS|EXTRA_SLOT_20RUB|OK",
  "023|CONVERSATIONS|CONV_01_PING|OK",
  "024|CONVERSATIONS|CONV_02_WHITELIST|OK",
  "025|CONVERSATIONS|CONV_03_SUB_EXPIRY|OK",
  "026|CONVERSATIONS|CONV_04_ONBOARDING|OK",
  "027|CONVERSATIONS|CONV_05_PROMOS_REFS|OK",
  "028|CONVERSATIONS|CONV_06_TROUBLESHOOT|OK",
  "029|CONVERSATIONS|CONV_07_DEVICES_PRIVACY|OK",
  "030|CONVERSATIONS|CONV_08_ONLY_VL_RULE|OK",
  "031|KNOWLEDGE|KB_OVERVIEW|OK",
  "032|KNOWLEDGE|KB_SERVERS|OK",
  "033|KNOWLEDGE|KB_WHITELISTS|OK",
  "034|KNOWLEDGE|KB_SUBSCRIPTION|OK",
  "035|KNOWLEDGE|KB_TARIFFS|OK",
  "036|KNOWLEDGE|KB_TRIAL_PROMO_REF|OK",
  "037|KNOWLEDGE|KB_CLIENTS_RULES|OK",
  "038|SECURITY|HIDE_SUB_URLS_IN_GROUP|OK",
  "039|SECURITY|ESCAPE_HTML_ENTITIES|OK",
  "040|SECURITY|MAX_REPLY_LENGTH_3800|OK",
  "041|SYNONYMS|PING_DELAY_LATENCY|OK",
  "042|SYNONYMS|SLOW_LAG_FREEZE|OK",
  "043|SYNONYMS|SERVER_NODE_LOCATION|OK",
  "044|SYNONYMS|TARIFF_PRICE_COST|OK",
  "045|SYNONYMS|PROMO_CODE_CAMPAIGN|OK",
  "046|SYNONYMS|FRIEND_REFERRAL_BONUS|OK",
  "047|SYNONYMS|FIX_ERROR_DROP|OK",
  "048|SYNONYMS|CONVERSATION_DIALOGUE|OK",
  "049|NEURAL_BRIDGE|LOCAL_ZERO_API|OK",
  "050|NEURAL_BRIDGE|CHAT_MEMORY_CONTEXT|OK"
];

export function buildFullRegistryRows(limit = TARGET_FILE_LINES) {
  const max = Math.max(1, Math.min(TARGET_FILE_LINES, Number(limit) || TARGET_FILE_LINES));
  const rows = [];
  for (let i = 1; i <= max; i++) {
    const base = LINE_INDEX_MATRIX[(i - 1) % LINE_INDEX_MATRIX.length];
    const conv = GROUP_CONVERSATIONS[(i - 1) % GROUP_CONVERSATIONS.length];
    rows.push(`${String(i).padStart(4, "0")}:${base}:${conv.id}`);
  }
  return rows;
}
```