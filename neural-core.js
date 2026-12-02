export const NEURAL_ENGINE_META = {
  name: "WL-LocalNet-v4",
  mode: "offline-zero-api",
  embeddingDim: 32,
  hiddenDim: 24,
  maxChatHistory: 16
};

// Оперативный кэш диалогов на время жизни инстанса воркера
const CHAT_MEMORY_CACHE = new Map();

const RUSSIAN_STOPWORDS = new Set([
  "и", "в", "во", "на", "но", "а", "что", "как", "к", "ко", "по", "из", "у",
  "о", "об", "от", "до", "для", "за", "со", "же", "ли", "бы", "то", "это",
  "эти", "тот", "та", "те", "мне", "меня", "мой", "моя", "мои", "ты", "тебя",
  "твой", "он", "она", "оно", "они", "мы", "нас", "наш", "вы", "вас", "ваш",
  "их", "там", "тут", "здесь", "уже", "еще", "ещё", "или", "ни", "не", "да",
  "нет", "ну", "вот", "так", "при", "через", "про", "под", "над", "между"
]);

const MORPH_STEM_RULES = [
  [/ами$/u, ""],
  [/ями$/u, ""],
  [/ого$/u, ""],
  [/его$/u, ""],
  [/ому$/u, ""],
  [/ему$/u, ""],
  [/ыми$/u, ""],
  [/ими$/u, ""],
  [/ая$/u, ""],
  [/яя$/u, ""],
  [/ое$/u, ""],
  [/ее$/u, ""],
  [/ые$/u, ""],
  [/ие$/u, ""],
  [/ой$/u, ""],
  [/ей$/u, ""],
  [/ую$/u, ""],
  [/юю$/u, ""],
  [/ов$/u, ""],
  [/ев$/u, ""],
  [/ам$/u, ""],
  [/ям$/u, ""],
  [/ах$/u, ""],
  [/ях$/u, ""],
  [/ть$/u, ""],
  [/ти$/u, ""],
  [/ся$/u, ""],
  [/сь$/u, ""],
  [/ет$/u, ""],
  [/ит$/u, ""],
  [/ат$/u, ""],
  [/ят$/u, ""],
  [/ут$/u, ""],
  [/ют$/u, ""],
  [/ал$/u, ""],
  [/ил$/u, ""],
  [/ел$/u, ""],
  [/ость$/u, ""],
  [/ность$/u, ""],
  [/ками$/u, ""],
  [/ых$/u, ""],
  [/их$/u, ""],
  [/ом$/u, ""],
  [/ем$/u, ""],
  [/а$/u, ""],
  [/я$/u, ""],
  [/о$/u, ""],
  [/е$/u, ""],
  [/ы$/u, ""],
  [/и$/u, ""],
  [/у$/u, ""],
  [/ю$/u, ""]
];

const SEMANTIC_CONCEPT_CLUSTERS = [
  {
    id: "concept_servers",
    intent: "servers",
    weight: 1.45,
    terms: [
      "сервер", "сервак", "серверы", "серваки", "узел", "узлы", "нода", "ноды",
      "пинг", "задержка", "задержки", "отклик", "мс", "нагрузка", "локация",
      "локации", "маршрут", "маршруты", "авто", "финляндия", "нидерланды",
      "германия", "польша", "испания", "ютуб", "youtube"
    ],
    summary: "Состояние узлов WLVPN, задержка в мс, оценка нагрузки и выбор маршрута."
  },
  {
    id: "concept_whitelist",
    intent: "node_wl",
    weight: 1.5,
    terms: [
      "белый", "белые", "список", "списки", "вайтлист", "вл1", "вл2", "wl1",
      "wl2", "wl-1", "wl-2", "фильтрация", "блокировка", "блокировки",
      "ограничения", "цензура", "обход"
    ],
    summary: "Профили WL-1 и WL-2 для сетей с жесткой фильтрацией и белыми списками."
  },
  {
    id: "concept_subscription",
    intent: "sub",
    weight: 1.55,
    terms: [
      "подписка", "подписки", "срок", "сроки", "дата", "число", "осталось",
      "истекает", "истекла", "заканчивается", "закончится", "активна",
      "активность", "статус", "дней", "день"
    ],
    summary: "Проверка статуса и даты окончания подписки автора сообщения без раскрытия ссылки."
  },
  {
    id: "concept_tariffs",
    intent: "tariffs",
    weight: 1.4,
    terms: [
      "тариф", "тарифы", "цена", "цены", "стоимость", "сколько", "стоит",
      "прайс", "ценник", "оплата", "оплатить", "купить", "месяц", "месяца",
      "месяцев", "квартал", "полгода", "год", "руб", "рублей"
    ],
    summary: "Тарифы WLVPN на 1, 3, 6 и 12 месяцев, безлимитный трафик и оплата картой РФ."
  },
  {
    id: "concept_trial",
    intent: "trial",
    weight: 1.4,
    terms: [
      "триал", "пробный", "тест", "тестовый", "бесплатно", "бесплатный",
      "попробовать", "ознакомительный", "7 дней", "семь"
    ],
    summary: "Бесплатный пробный период на 7 дней с безлимитным трафиком."
  },
  {
    id: "concept_promo",
    intent: "promo",
    weight: 1.35,
    terms: [
      "промокод", "промо", "код", "акция", "акции", "бонус", "бонусный",
      "подарок", "скидка", "freedecember", "активировать"
    ],
    summary: "Активация промокодов и бонусных дней в боте @wlvpnproxy_bot."
  },
  {
    id: "concept_referral",
    intent: "referral",
    weight: 1.35,
    terms: [
      "реферал", "рефералы", "рефералка", "друг", "друзья", "пригласить",
      "приглашение", "пригласил", "14 дней", "7 дней"
    ],
    summary: "Реферальные бонусы: +14 дней пригласившему и +7 дней другу."
  },
  {
    id: "concept_troubleshoot",
    intent: "troubleshoot",
    weight: 1.45,
    terms: [
      "не работает", "не грузит", "тормозит", "тупит", "виснет", "лагает",
      "обрыв", "вылетает", "ошибка", "проблема", "проблемы", "починить",
      "диагностика", "не подключается", "сбой"
    ],
    summary: "Пошаговая диагностика подключения, обновления подписки и смены узла."
  },
  {
    id: "concept_clients",
    intent: "clients",
    weight: 1.3,
    terms: [
      "клиент", "клиенты", "приложение", "приложения", "v2raytun", "happ",
      "hiddify", "v2rayng", "incy", "android", "ios", "windows", "macos", "linux",
      "устройство", "устройства", "слот", "слоты"
    ],
    summary: "Поддерживаемые клиенты (INCY, Happ, v2rayTun, Hiddify, v2rayNG) и слоты устройств."
  },
  {
    id: "concept_security",
    intent: "security",
    weight: 1.35,
    terms: [
      "безопасность", "приватность", "конфиденциальность", "правила",
      "соглашение", "политика", "ссылка", "ссылку", "токен", "слив",
      "данные", "личное"
    ],
    summary: "Безопасность ссылок подписок, запрет публикации токенов в чате и правила сервиса."
  },
  {
    id: "concept_conversations",
    intent: "conversations",
    weight: 1.35,
    terms: [
      "разговор", "разговоры", "диалог", "диалоги", "беседа", "беседы",
      "сценарий", "сценарии", "кейс", "кейсы", "пример", "примеры"
    ],
    summary: "Готовые разборы типовых диалогов и вопросов участников чата."
  }
];

function escapeHtmlSafe(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fnv1a32(input, seed = 2166136261) {
  let hash = seed >>> 0;
  const str = String(input || "");
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

export function normalizeRussianToken(token) {
  let clean = String(token || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9_-]/g, "")
    .trim();
  if (!clean) return "";
  if (clean.length >= 4) {
    for (const [re, rep] of MORPH_STEM_RULES) {
      if (re.test(clean)) {
        const candidate = clean.replace(re, rep);
        if (candidate.length >= 2) {
          clean = candidate;
          break;
        }
      }
    }
  }
  return clean;
}

export function tokenizeForNeuralNet(text) {
  const normalized = String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return [];

  const rawWords = normalized.split(" ").filter(Boolean);
  const tokens = [];

  for (const w of rawWords) {
    const stem = normalizeRussianToken(w);
    if (stem && (!RUSSIAN_STOPWORDS.has(stem) || stem.length >= 2)) {
      tokens.push(stem);
    }
    if (stem.length >= 4) {
      for (let i = 0; i <= stem.length - 3; i++) {
        tokens.push(`ng3:${stem.slice(i, i + 3)}`);
      }
    }
  }

  for (let i = 0; i < rawWords.length - 1; i++) {
    const a = normalizeRussianToken(rawWords[i]);
    const b = normalizeRussianToken(rawWords[i + 1]);
    if (a && b) {
      tokens.push(`bg:${a}_${b}`);
    }
  }

  return tokens;
}

export function computeTextEmbedding(text, dim = NEURAL_ENGINE_META.embeddingDim) {
  const vec = new Float64Array(dim);
  const tokens = tokenizeForNeuralNet(text);
  if (tokens.length === 0) return vec;

  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx];
    const h1 = fnv1a32(tok, 2166136261);
    const h2 = fnv1a32(tok, 0x9e3779b9);
    const posWeight = 1 + 0.15 * Math.exp(-idx * 0.15);

    for (let k = 0; k < 4; k++) {
      const slot = (h1 + k * 7919) % dim;
      const sign = ((h2 >>> k) & 1) === 0 ? 1 : -1;
      vec[slot] += sign * posWeight;
    }
  }

  let normSq = 0;
  for (let i = 0; i < dim; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < dim; i++) {
    vec[i] /= norm;
  }
  return vec;
}

export function cosineSimilarity(vecA, vecB) {
  const len = Math.min(vecA.length, vecB.length);
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += vecA[i] * vecB[i];
  }
  return dot;
}

function relu(x) {
  return x > 0 ? x : 0;
}

function softmax(scores) {
  if (!scores.length) return [];
  const maxVal = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(Math.max(-30, Math.min(30, s - maxVal))));
  const sum = exps.reduce((acc, v) => acc + v, 0) || 1;
  return exps.map((v) => v / sum);
}

function runHiddenLayerProjection(inputVec, conceptIndex, hiddenDim = NEURAL_ENGINE_META.hiddenDim) {
  const hidden = new Float64Array(hiddenDim);
  for (let h = 0; h < hiddenDim; h++) {
    let acc = 0;
    for (let d = 0; d < inputVec.length; d++) {
      const weightSeed = fnv1a32(`w_${conceptIndex}_${h}_${d}`, 1315423911);
      const w = (((weightSeed & 0xff) / 127.5) - 1) * 0.35;
      acc += inputVec[d] * w;
    }
    hidden[h] = relu(acc + 0.05);
  }
  let sum = 0;
  for (let h = 0; h < hiddenDim; h++) {
    sum += hidden[h];
  }
  return sum / hiddenDim;
}

export function scoreConceptClusters(queryText) {
  const qVec = computeTextEmbedding(queryText);
  const normalizedQuery = String(queryText || "")
    .toLowerCase()
    .replace(/ё/g, "е");
  const queryStems = new Set(
    normalizedQuery
      .split(/\s+/)
      .map((w) => normalizeRussianToken(w))
      .filter(Boolean)
  );

  const scored = SEMANTIC_CONCEPT_CLUSTERS.map((cluster, idx) => {
    let lexicalHits = 0;
    for (const term of cluster.terms) {
      const normTerm = term.toLowerCase().replace(/ё/g, "е");
      const stemTerm = normalizeRussianToken(normTerm);
      if (normalizedQuery.includes(normTerm)) {
        lexicalHits += normTerm.includes(" ") ? 2.2 : 1.3;
      } else if (stemTerm && queryStems.has(stemTerm)) {
        lexicalHits += 1.0;
      }
    }

    const clusterVec = computeTextEmbedding(`${cluster.id} ${cluster.terms.join(" ")} ${cluster.summary}`);
    const cosSim = cosineSimilarity(qVec, clusterVec);
    const hiddenBoost = runHiddenLayerProjection(qVec, idx);
    const rawScore = cluster.weight * (lexicalHits * 0.65 + Math.max(0, cosSim) * 1.4 + hiddenBoost * 0.5);

    return {
      conceptId: cluster.id,
      intent: cluster.intent,
      summary: cluster.summary,
      lexicalHits,
      cosSim,
      rawScore
    };
  });

  const probs = softmax(scored.map((s) => s.rawScore * 2.2));
  return scored
    .map((item, i) => ({ ...item, confidence: probs[i] }))
    .sort((a, b) => b.rawScore - a.rawScore);
}

function chatMemoryKey(chatId) {
  return `chat_ai_mem:${String(chatId)}`;
}

export async function recordChatDialogueTurn(env, chatId, userName, queryText, replySummary) {
  if (!chatId) return;
  const key = String(chatId);
  const entry = {
    ts: Date.now(),
    userName: String(userName || "участник"),
    query: String(queryText || ""),
    replySummary: String(replySummary || "").slice(0, 180)
  };

  const cached = CHAT_MEMORY_CACHE.get(key) || [];
  cached.push(entry);
  if (cached.length > NEURAL_ENGINE_META.maxChatHistory) {
    cached.splice(0, cached.length - NEURAL_ENGINE_META.maxChatHistory);
  }
  CHAT_MEMORY_CACHE.set(key, cached);

  const kv = env?.SUBS || env?.KV || null;
  if (kv) {
    try {
      const existing = (await kv.get(chatMemoryKey(key), "json")) || [];
      const next = [...(Array.isArray(existing) ? existing : []), entry].slice(-NEURAL_ENGINE_META.maxChatHistory);
      await kv.put(chatMemoryKey(key), JSON.stringify(next), { expirationTtl: 86400 * 7 });
    } catch (_) {}
  }
}

export async function getChatDialogueContext(env, chatId) {
  if (!chatId) return [];
  const key = String(chatId);
  const kv = env?.SUBS || env?.KV || null;
  if (kv) {
    try {
      const stored = await kv.get(chatMemoryKey(key), "json");
      if (Array.isArray(stored) && stored.length > 0) {
        CHAT_MEMORY_CACHE.set(key, stored);
        return stored;
      }
    } catch (_) {}
  }
  return CHAT_MEMORY_CACHE.get(key) || [];
}

export async function synthesizeLocalNeuralReply({
  env = null,
  chatId,
  fromName,
  bodyQuery,
  knowledgeEntries = [],
  conversationEntries = [],
  meta = {}
}) {
  const rankedConcepts = scoreConceptClusters(bodyQuery);
  const topConcept = rankedConcepts[0] || null;
  const history = await getChatDialogueContext(env, chatId);
  const prevTurn = history.length > 0 ? history[history.length - 1] : null;

  const tokens = tokenizeForNeuralNet(bodyQuery).filter((t) => !t.startsWith("ng3:") && !t.startsWith("bg:"));
  const tokenSet = new Set(tokens);
  const qVec = computeTextEmbedding(bodyQuery);

  const rankedKb = knowledgeEntries
    .map((entry) => {
      const hay = `${entry.title} ${(entry.keywords || []).join(" ")} ${entry.text || entry.body || ""}`.toLowerCase();
      let score = 0;
      for (const kw of entry.keywords || []) {
        if (bodyQuery.includes(String(kw).toLowerCase())) score += 3.5;
      }
      for (const tok of tokenSet) {
        if (hay.includes(tok)) score += 1.2;
      }
      const sim = cosineSimilarity(qVec, computeTextEmbedding(hay));
      score += Math.max(0, sim) * 2.5;
      return { entry, score };
    })
    .filter((x) => x.score > 0.4)
    .sort((a, b) => b.score - a.score);

  const rankedConv = conversationEntries
    .map((conv) => {
      const hay = `${conv.title} ${conv.topic || ""} ${conv.body || conv.dialogue || ""}`.toLowerCase();
      let score = 0;
      for (const tok of tokenSet) {
        if (hay.includes(tok)) score += 1.3;
      }
      const sim = cosineSimilarity(qVec, computeTextEmbedding(hay));
      score += Math.max(0, sim) * 2.2;
      return { conv, score };
    })
    .filter((x) => x.score > 0.4)
    .sort((a, b) => b.score - a.score);

  const bestKb = rankedKb[0]?.entry || null;
  const bestConv = rankedConv[0]?.conv || null;

  const lines = [];
  lines.push(
    `<b>🧠 Локальная нейросеть WLVPN (${escapeHtmlSafe(NEURAL_ENGINE_META.name)})</b>` +
      (topConcept && topConcept.rawScore >= 0.45
        ? ` · тема: <b>${escapeHtmlSafe(topConcept.intent)}</b> (${Math.round(topConcept.confidence * 100)}%)`
        : "")
  );

  if (bestKb) {
    lines.push(`\n<b>📖 ${escapeHtmlSafe(bestKb.title)}</b>\n${escapeHtmlSafe(bestKb.text || bestKb.body || "")}`);
  } else if (topConcept && topConcept.rawScore >= 0.35) {
    lines.push(`\n${escapeHtmlSafe(topConcept.summary)}`);
  }

  if (bestConv) {
    lines.push(`\n<b>💬 Похожий разговор: ${escapeHtmlSafe(bestConv.title)}</b>\n${escapeHtmlSafe(bestConv.body || bestConv.dialogue || "")}`);
  }

  if (!bestKb && !bestConv) {
    lines.push(
      `\nЗапрос «<code>вл ${escapeHtmlSafe(bodyQuery)}</code>» разобран локально для <b>${escapeHtmlSafe(fromName)}</b>. ` +
        `Для точных данных используйте <code>вл сервера</code>, <code>вл подписка</code>, <code>вл тарифы</code> или <code>вл разговоры</code>.`
    );
  }

  if (prevTurn && prevTurn.query && prevTurn.query !== bodyQuery) {
    lines.push(`\n<i>Контекст чата: ранее было «вл ${escapeHtmlSafe(prevTurn.query)}».</i>`);
  }

  lines.push(
    `\nБот: <b>${escapeHtmlSafe(meta.botHandle || "@wlvpnproxy_bot")}</b> · Канал: <b>${escapeHtmlSafe(meta.channelHandle || "@wlvpn_official")}</b> · Поддержка: <b>${escapeHtmlSafe(meta.supportHandle || "@snokyu")}</b>`
  );

  const fullText = lines.join("\n").replace(/https?:\/\/\S*\/sub\/\S+/gi, "[ссылка скрыта]");
  return fullText.slice(0, 3800);
}

export function getNeuralRowByIndex(lineIndex = 1, totalLines = 5200) {
  const safeIdx = Math.max(1, Math.min(totalLines, Number(lineIndex) || 1));
  const c = SEMANTIC_CONCEPT_CLUSTERS[(safeIdx - 1) % SEMANTIC_CONCEPT_CLUSTERS.length];
  const layer = ((safeIdx - 1) % 4) + 1;
  const neuron = ((safeIdx - 1) % NEURAL_ENGINE_META.hiddenDim) + 1;
  const h = fnv1a32(`${c.id}:L${layer}:N${neuron}:${safeIdx}`, 2166136261);
  const weight = ((((h & 0xffff) / 32767.5) - 1) * 0.95).toFixed(6);
  const bias = (((((h >>> 16) & 0xffff) / 32767.5) - 1) * 0.25).toFixed(6);
  return `NET_ROW_${String(safeIdx).padStart(5, "0")}|${c.id}|L${layer}|N${String(neuron).padStart(2, "0")}|w=${weight}|b=${bias}`;
}