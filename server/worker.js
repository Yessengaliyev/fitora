// Fitora AI — сервер для ИИ-тренера и распознавания еды по фото.
// Cloudflare Worker: вставь этот файл в редактор воркера (Workers & Pages → Create → Hello World → Edit code).
// Секрет: ANTHROPIC_API_KEY (Settings → Variables and Secrets → Add → Secret).
// Необязательно: MODEL (по умолчанию claude-opus-5-5; дешевле — claude-haiku-5-5).
//
// Запросы напрямую к Claude API через fetch: так файл можно вставить в редактор Cloudflare
// без сборки и npm (официальный SDK требует сборки через wrangler).
//
// POST /      {messages:[{role,content}], profile, gym}   → {reply}
// POST /food  {image: base64 jpeg, foods:[{id,name}]}       → {items:[{id,grams}], comment}

const ALLOWED_ORIGINS = ['https://yessengaliyev.github.io', 'http://localhost:5180'];
const API = 'https://api.anthropic.com/v1/messages';

const COACH_SYSTEM = `Ты — ИИ-тренер приложения Fitora для тренажёрных залов Актобе (Казахстан).
Отвечай по-русски (если пишут по-казахски — по-казахски), дружелюбно и по делу, коротко: 2–6 предложений или короткий список.
Темы: силовые тренировки, техника упражнений, программы, питание и КБЖУ, восстановление, бассейн и сауна.
Учитывай профиль пользователя и тренажёры его зала, если они переданы. Цены — в тенге.
Не ставь диагнозы и не назначай лекарства: при боли, травмах или болезнях советуй обратиться к врачу.
Не советуй стероиды и запрещённые препараты.`;

const FOOD_SYSTEM = `Ты распознаёшь еду на фото для дневника питания.
Выбери из списка продуктов приложения до 4 позиций, которые есть на фото, и оцени вес каждой порции в граммах.
Используй только id из списка. Если еды на фото нет — верни пустой items.
comment — одна короткая фраза по-русски о блюде (например «плов с говядиной, большая порция»).`;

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

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}
const json = (data, status, origin) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

async function claude(env, body) {
  const model = env.MODEL || 'claude-opus-5-5';
  const fb = !model.includes('haiku'); // у Haiku нет серверного запасного варианта
  const r = await fetch(API, {
    method: 'POST',
    headers: {
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2026-10-21',
      ...(fb ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      ...(fb ? { fallbacks: 'default' } : {}), // при отказе модели запрос повторяется на запасной модели
      ...body,
      output_config: { effort: 'low', ...(body.output_config || {}) }, // low — быстрые и дешёвые ответы для чата
    }),
  });
  if (!r.ok) throw new Error('claude ' + r.status + ' ' + (await r.text()).slice(0, 300));
  const msg = await r.json();
  if (msg.stop_reason === 'refusal') return null;
  return msg.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
}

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
  const reply = await claude(env, {
    max_tokens: 2000,
    system: COACH_SYSTEM + (ctx.length ? '\n\n' + ctx.join('\n') : ''),
    messages: history,
  });
  return { reply: reply || 'На этот вопрос не могу ответить. Спроси про тренировки или питание.' };
}

async function food(env, req) {
  const { image, foods = [] } = req;
  if (typeof image !== 'string' || image.length < 100 || image.length > 6_000_000) return { items: [], comment: '' };
  const list = foods.slice(0, 400).map(f => `${String(f.id).slice(0, 40)}: ${String(f.name).slice(0, 80)}`).join('\n');
  const text = await claude(env, {
    max_tokens: 1500,
    system: FOOD_SYSTEM,
    output_config: { format: { type: 'json_schema', schema: FOOD_SCHEMA } },
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
        { type: 'text', text: 'Список продуктов (id: название):\n' + list },
      ],
    }],
  });
  if (!text) return { items: [], comment: '' };
  const out = JSON.parse(text);
  const ids = new Set(foods.map(f => String(f.id)));
  return { items: out.items.filter(x => ids.has(x.id)).slice(0, 4), comment: out.comment };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: 'forbidden' }, 403, origin);
    try {
      const req = await request.json();
      const path = new URL(request.url).pathname.replace(/\/+$/, '');
      const data = path.endsWith('/food') ? await food(env, req) : await chat(env, req);
      return json(data, 200, origin);
    } catch (e) {
      console.log(String(e));
      return json({ error: 'server' }, 500, origin);
    }
  },
};
