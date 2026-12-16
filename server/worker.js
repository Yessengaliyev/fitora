// Fitora AI — сервер для ИИ-тренера и распознавания еды по фото.
// Cloudflare Worker: вставь этот файл в редактор воркера (Workers & Pages → Create → Hello World → Edit code).
//
// Какая нейросеть отвечает (первая доступная по порядку):
//   1. Claude  — если задан секрет ANTHROPIC_API_KEY (платно, лучшее качество). Модель: CLAUDE_MODEL, по умолчанию claude-opus-5-5.
//   2. Gemini  — если задан секрет GEMINI_API_KEY (бесплатный ключ из Google AI Studio). Модель: GEMINI_MODEL (необязательно) — иначе сервер сам берёт новейшую доступную flash-модель.
//   3. Cloudflare Workers AI — если подключена привязка AI (Settings → Bindings → Workers AI, имя AI). Бесплатный дневной лимит.
//      Модель: CF_MODEL. Только чат: фото еды без Claude/Gemini не распознаётся.
// Если первая нейросеть не ответила (лимит, ошибка) — пробуется следующая.
//
// Запросы идут напрямую через fetch: так файл можно вставить в редактор Cloudflare без сборки и npm.
//
// POST /      {messages:[{role,content}], profile, gym}   → {reply, by}
// POST /food  {image: base64 jpeg, foods:[{id,name}]}       → {items:[{id,grams}], comment, by}
// GET  /      → {ok, providers}  — проверка, что сервер жив и какие нейросети подключены
// GET  /?test=1 → пробный короткий запрос к каждой нейросети, показывает ошибки (для настройки)
// POST /places {city, lat, lon, r, pageToken} → {places:[{id,name,address,maps}], next}   — залы города из Google Places
// POST /place  {id, lite}                     → {id,name,address,rating,reviews,phone,hours,site,maps} — карточка зала
//
// Залы из Google: секрет GOOGLE_PLACES_KEY (ключ Google Cloud с включённым «Places API (New)»).
// Правила Google: данные Places нельзя показывать на карте не от Google и нельзя хранить (кроме id места),
// поэтому сервер ничего не кэширует, а сайт показывает эти залы списком с пометкой Google.
// Список берёт только поля уровня Pro (5000 бесплатных запросов в месяц), рейтинг/телефон/часы —
// только при открытии карточки (Enterprise, 1000 бесплатных в месяц).

const ALLOWED_ORIGINS = ['https://yessengaliyev.github.io', 'https://fitorakz.com', 'https://www.fitorakz.com', 'http://localhost:5180'];

const COACH_SYSTEM = `Ты — ИИ-тренер приложения Fitora для тренажёрных залов Актобе (Казахстан).
Отвечай по-русски (если пишут по-казахски — по-казахски), дружелюбно и по делу, коротко: 2–6 предложений или короткий список.
Не используй разметку Markdown (звёздочки, решётки) — только обычный текст и списки через «•» или «1.».
Темы: силовые тренировки, техника упражнений, программы, питание и КБЖУ, восстановление, бассейн и сауна.
Учитывай профиль пользователя и тренажёры его зала, если они переданы.
Ты не сотрудник какого-либо зала: не говори «наш зал», не выдумывай цены, адреса, расписание и названия залов.
Если спрашивают про цены или залы — советуй открыть карточку зала в разделе «Залы» приложения.
На вопросы про белок и калории давай конкретные цифры (например, белок 1,6–2,2 г на кг веса).
Не ставь диагнозы и не назначай лекарства: при боли, травмах или болезнях советуй обратиться к врачу.
Не советуй стероиды и запрещённые препараты.`;

const FOOD_SYSTEM = `Ты распознаёшь еду на фото для дневника питания.
Выбери из списка продуктов приложения до 4 позиций, которые есть на фото, и оцени вес каждой порции в граммах.
Используй только id из списка. Если еды на фото нет — верни пустой items.
comment — одна короткая фраза по-русски о блюде (например «плов с говядиной, большая порция»).
Ответ — только JSON вида {"items":[{"id":"plov","grams":300}],"comment":"..."}.`;

const FOOD_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, grams: { type: 'number' } },
        required: ['id', 'grams'], additionalProperties: false,
      },
    },
    comment: { type: 'string' },
  },
  required: ['items', 'comment'], additionalProperties: false,
};

// ---------- Claude (платно) ----------
async function claude(env, { system, messages, maxTokens, image, json }) {
  const model = env.CLAUDE_MODEL || 'claude-opus-5-5';
  const fb = !model.includes('haiku'); // у Haiku нет серверного запасного варианта
  const msgs = messages.map(m => ({ role: m.role, content: m.content }));
  if (image) {
    const last = msgs[msgs.length - 1];
    last.content = [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } }, { type: 'text', text: last.content }];
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2026-10-21',
      ...(fb ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model, max_tokens: maxTokens, system, messages: msgs,
      ...(fb ? { fallbacks: 'default' } : {}), // при отказе модели запрос повторяется на запасной модели
      output_config: { effort: 'low', ...(json ? { format: { type: 'json_schema', schema: FOOD_SCHEMA } } : {}) },
    }),
  });
  if (!r.ok) throw new Error('claude ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const msg = await r.json();
  if (msg.stop_reason === 'refusal') return null;
  return msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
}

// ---------- Gemini (бесплатный ключ) ----------
let geminiModel = null;   // модель, которая последней ответила успешно
let geminiList = null;    // актуальные flash-модели (новые первыми), берутся у Google один раз
async function listGeminiModels(env) {
  if (geminiList) return geminiList;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } });
  if (!r.ok) return [];
  const ver = n => parseFloat((n.match(/^gemini-([\d.]+)/) || [])[1] || 0);
  geminiList = ((await r.json()).models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .filter(n => /^gemini-[\d.]+-flash(-lite)?(-latest)?$/.test(n))
    .sort((a, b) => ver(b) - ver(a) || a.includes('lite') - b.includes('lite')); // новее — первыми, полная flash перед lite
  return geminiList;
}
async function gemini(env, { system, messages, maxTokens, image, json }) {
  const contents = messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (image) contents[contents.length - 1].parts.unshift({ inlineData: { mimeType: 'image/jpeg', data: image } });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { maxOutputTokens: maxTokens, temperature: json ? 0.2 : 0.7, ...(json ? { responseMimeType: 'application/json' } : {}) },
  });
  const call = model => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'content-type': 'application/json' }, body,
  });
  // порядок: выбранная вручную (GEMINI_MODEL) → последняя удачная → новые flash-модели
  const tried = new Set(); let lastErr = '';
  const queue = [env.GEMINI_MODEL, geminiModel].filter(Boolean);
  for (let i = 0; i < 6; i++) {
    if (i >= queue.length) for (const m of await listGeminiModels(env)) if (!queue.includes(m)) queue.push(m);
    const model = queue.find(m => !tried.has(m)); if (!model) break;
    tried.add(model);
    const r = await call(model);
    if (r.ok) {
      geminiModel = model;
      const j = await r.json();
      const text = (j.candidates?.[0]?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
      return text || null;
    }
    lastErr = `gemini ${model} ${r.status} ` + (await r.text()).slice(0, 160);
    if (![404, 429, 500, 503].includes(r.status)) break; // ключ неверный и т.п. — перебирать бессмысленно
  }
  throw new Error(lastErr || 'gemini: нет доступных моделей');
}

// ---------- Cloudflare Workers AI (бесплатный дневной лимит, только чат) ----------
async function workersAI(env, { system, messages, maxTokens, image }) {
  if (image) return null;
  const out = await env.AI.run(env.CF_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
    messages: [{ role: 'system', content: system }, ...messages],
    max_tokens: maxTokens,
  });
  const text = typeof out?.response === 'string' ? out.response.trim() : '';
  return text || null;
}

// по очереди пробуем подключённые нейросети
function providers(env) {
  const list = [];
  if (env.ANTHROPIC_API_KEY) list.push(['claude', claude]);
  if (env.GEMINI_API_KEY) list.push(['gemini', gemini]);
  if (env.AI) list.push(['cloudflare', workersAI]);
  return list;
}
async function ask(env, req) {
  for (const [name, fn] of providers(env)) {
    try {
      const text = await fn(env, req);
      if (text) return { text, by: name };
    } catch (e) { console.log(name, String(e)); }
  }
  return { text: null, by: null };
}

// ---------- маршруты ----------
async function chat(env, req) {
  const { messages = [], profile, gym } = req;
  const history = messages
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (history.length && history[0].role !== 'user') history.shift();
  if (!history.length) return { reply: 'Напиши вопрос — помогу.' };
  const ctx = [];
  if (profile) ctx.push('Профиль: ' + JSON.stringify(profile).slice(0, 600));
  if (gym) ctx.push('Зал: ' + JSON.stringify(gym).slice(0, 800));
  const { text, by } = await ask(env, {
    system: COACH_SYSTEM + (ctx.length ? '\n\n' + ctx.join('\n') : ''),
    messages: history, maxTokens: 1200,
  });
  return { reply: text, by }; // reply: null → приложение ответит из встроенной базы знаний
}

function parseFood(text, foods) {
  const m = text && text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  const out = JSON.parse(m[0]);
  const ids = new Set(foods.map(f => String(f.id)));
  const items = (Array.isArray(out.items) ? out.items : [])
    .filter(x => x && ids.has(String(x.id)) && Number(x.grams) > 0)
    .map(x => ({ id: String(x.id), grams: Math.min(3000, Math.round(Number(x.grams))) }))
    .slice(0, 4);
  return { items, comment: typeof out.comment === 'string' ? out.comment.slice(0, 160) : '' };
}

async function food(env, req) {
  const { image, foods = [] } = req;
  if (typeof image !== 'string' || image.length < 100 || image.length > 6_000_000) return { items: [], comment: '' };
  const list = foods.slice(0, 400).map(f => `${String(f.id).slice(0, 40)}: ${String(f.name).slice(0, 80)}`).join('\n');
  const { text, by } = await ask(env, {
    system: FOOD_SYSTEM, image, json: true, maxTokens: 1000,
    messages: [{ role: 'user', content: 'Список продуктов (id: название):\n' + list }],
  });
  try { return { ...(parseFood(text, foods) || { items: [], comment: '' }), by }; }
  catch { return { items: [], comment: '', by }; }
}

// ---------- вход ----------
function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}
const json = (data, status, origin) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

// ---------- залы из Google Places ----------
const PLACES = 'https://places.googleapis.com/v1/';
async function gplaces(env, path, init, fields) {
  if (!env.GOOGLE_PLACES_KEY) { const e = new Error('no-key'); e.code = 503; throw e; }
  const r = await fetch(PLACES + path, { ...init, headers: { 'X-Goog-Api-Key': env.GOOGLE_PLACES_KEY, 'X-Goog-FieldMask': fields, 'content-type': 'application/json', 'Accept-Language': 'ru' } });
  if (!r.ok) { const e = new Error(`places ${r.status} ` + (await r.text()).slice(0, 300)); e.code = r.status === 429 ? 429 : 502; throw e; }
  return r.json();
}
const clampN = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
async function places(env, req) {
  const city = String(req.city || '').slice(0, 60).trim();
  if (!city) return { places: [], next: null };
  const lat = clampN(req.lat, 40, 56, 48), lon = clampN(req.lon, 46, 88, 67), rad = clampN(req.r, 0.05, 0.6, 0.25);
  const body = {
    textQuery: `тренажёрный зал ${city}`, languageCode: 'ru', regionCode: 'KZ', pageSize: 20,
    locationRestriction: { rectangle: { low: { latitude: lat - rad, longitude: lon - rad * 1.5 }, high: { latitude: lat + rad, longitude: lon + rad * 1.5 } } },
    ...(req.pageToken ? { pageToken: String(req.pageToken).slice(0, 1000) } : {}),
  };
  const j = await gplaces(env, 'places:searchText', { method: 'POST', body: JSON.stringify(body) },
    'places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.businessStatus,nextPageToken');
  return {
    places: (j.places || []).filter(p => p.businessStatus !== 'CLOSED_PERMANENTLY')
      .map(p => ({ id: p.id, name: p.displayName?.text || '', address: p.formattedAddress || '', maps: p.googleMapsUri || '' })),
    next: j.nextPageToken || null,
  };
}
async function place(env, req) {
  const id = String(req.id || '');
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(id)) { const e = new Error('bad id'); e.code = 400; throw e; }
  const lite = 'id,displayName,formattedAddress,googleMapsUri';
  const p = await gplaces(env, 'places/' + id + '?languageCode=ru&regionCode=KZ', { method: 'GET' },
    req.lite ? lite : lite + ',rating,userRatingCount,nationalPhoneNumber,internationalPhoneNumber,regularOpeningHours.weekdayDescriptions,websiteUri');
  return {
    id: p.id, name: p.displayName?.text || '', address: p.formattedAddress || '', maps: p.googleMapsUri || '',
    rating: p.rating ?? null, reviews: p.userRatingCount ?? 0,
    phone: p.internationalPhoneNumber || p.nationalPhoneNumber || '', hours: p.regularOpeningHours?.weekdayDescriptions || [], site: p.websiteUri || '',
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method === 'GET') {
      const list = providers(env);
      if (new URL(request.url).searchParams.get('test') !== '1') return json({ ok: true, providers: list.map(p => p[0]), places: !!env.GOOGLE_PLACES_KEY }, 200, origin);
      const test = [];
      for (const [name, fn] of list) {
        const t0 = Date.now();
        try {
          const text = await fn(env, { system: 'Отвечай одним словом.', messages: [{ role: 'user', content: 'Скажи «работает»' }], maxTokens: 20 });
          test.push({ name, ok: !!text, ms: Date.now() - t0, text: (text || '').slice(0, 40), ...(name === 'gemini' ? { model: geminiModel, models: (geminiList || []).slice(0, 6) } : {}) });
        } catch (e) { test.push({ name, ok: false, ms: Date.now() - t0, error: String(e).slice(0, 400) }); }
      }
      return json({ ok: true, test }, 200, origin);
    }
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: 'forbidden' }, 403, origin);
    try {
      const req = await request.json();
      const path = new URL(request.url).pathname.replace(/\/+$/, '');
      const data = path.endsWith('/food') ? await food(env, req) : path.endsWith('/places') ? await places(env, req) : path.endsWith('/place') ? await place(env, req) : await chat(env, req);
      return json(data, 200, origin);
    } catch (e) {
      console.log(String(e));
      return json({ error: e.message === 'no-key' ? 'no-key' : 'server' }, e.code || 500, origin);
    }
  },
};
