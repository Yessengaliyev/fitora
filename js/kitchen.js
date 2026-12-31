// «Кухня»: ИИ-нутрициолог. Свои рецепты (data/recipes.js) считаются по каталогу продуктов до грамма и тенге;
// если подходящего нет или прислали фото/файл — спрашиваем нейросеть (тот же сервер, что у тренера, role: 'chef').
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  let A = null, chat = [], att = null, filter = 'all', full = false, busy = false;
  const F = Object.fromEntries(window.FOODS.map(f => [f.id, f]));
  const R = window.RECIPES, byId = Object.fromEntries(R.map(r => [r.id, r]));
  const n1 = x => x.toLocaleString('ru-RU');
  const low = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const POT = svg('<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 12h2M20 12h2M9 6.5c0-1.5 1.2-1.5 1.2-3M13.5 6.5c0-1.5 1.2-1.5 1.2-3"/>');
  const CLOCK = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>');
  const FILTERS = [['all', 'Все'], ['breakfast', 'Завтрак'], ['main', 'Горячее'], ['soup', 'Супы'], ['salad', 'Салаты'], ['dessert', 'Десерты'], ['snack', 'Перекус'], ['fast', 'До 20 минут'], ['no_oven', 'Без духовки'], ['kaz', 'Наша кухня']];
  const SUGGEST = ['Сделай рецепт ПП-пиццы', 'Завтрак, где много белка', 'Ужин до 400 ккал', 'Что приготовить из курицы и риса?', 'Десерт без сахара', 'Обед подешевле'];

  // ---------- расчёт ----------
  const stem = s => low(s).replace(/\(.*?\)/g, ' ').split(/[^a-zа-я0-9]+/).filter(w => w.length > 2).map(w => w.slice(0, 5));
  const IDX = window.FOODS.filter(f => !['dish', 'bars', 'shakes', 'sport'].includes(f.cat)).map(f => ({ f, s: stem(f.name) }));
  function findFood(name) {
    const q = stem(name); let best = null, bs = 0;
    for (const { f, s } of IDX) { const hit = s.filter(w => q.includes(w)).length; if (!hit) continue; const sc = hit / s.length + hit / q.length + (s[0] === q[0] ? .5 : 0); if (sc > bs + 1e-9) { bs = sc; best = f; } }
    return bs >= 1 ? best : null;
  }
  // единый вид рецепта: свой из каталога или разобранный ответ нейросети
  function view(b, por) {
    const r = b.id ? byId[b.id] : b.r; if (!r) return null;
    const own = !!b.id, n = por || b.por || r.por, m = n / r.por;
    const ing = r.ing.map(x => own ? { f: F[x[0]], n: F[x[0]].name.replace(/\s*\((?!замор).*?\)/, ''), g: x[1] * m } : { f: x.id ? F[x.id] : null, n: x.n, g: x.g * m });
    const known = ing.filter(x => x.f), tot = k => known.reduce((a, x) => a + x.f[k] * x.g / 100, 0) / n;
    const per = own || !r.k ? { k: tot('kcal'), p: tot('p'), f: tot('f'), c: tot('c') } : { k: r.k[0], p: r.k[1], f: r.k[2], c: r.k[3] };
    const all = ing.reduce((a, x) => a + x.g, 0), kg = known.reduce((a, x) => a + x.g, 0);
    const cost = own || kg >= all * .75 ? known.reduce((a, x) => a + x.f.price / x.f.pack * x.g, 0) : 0;
    return { own, id: b.id, name: r.name, img: r.img, por: n, base: r.por, min: r.min, ing, per, cost, al: [...new Set(known.flatMap(x => x.f.al || []))], steps: r.steps, tip: r.tip, free: r.free };
  }
  const V = R.map(r => ({ r, v: view({ id: r.id }) }));
  const g5 = g => (g >= 50 ? Math.round(g / 5) * 5 : Math.max(1, Math.round(g)));
  const amount = x => `${A.fmt(g5(x.g))} ${x.f && x.f.u ? x.f.u : 'г'}`;
  const porW = n => (n % 10 === 1 && n % 100 !== 11 ? 'порция' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'порции' : 'порций');

  // ---------- карточка рецепта ----------
  function recipeHtml(v, ref) {
    const e = A.esc, f = A.fmt, bad = v.al.filter(a => A.allergies().has(a));
    return `<div class="rec" data-ref="${ref}">
      <h3>${e(v.name)}</h3>
      <div class="rec-meta">${v.min ? `<span>${CLOCK}${v.min} мин</span>` : ''}${v.cost ? `<span>~${f(v.cost / v.por)} ₸ за порцию</span>` : ''}</div>
      ${bad.length ? `<p class="rec-warn">Осторожно, у тебя аллергия: ${bad.map(a => window.ALLERGENS[a].toLowerCase()).join(', ')}.</p>` : ''}
      <div class="rec-kbju"><div><b>${f(v.per.k)}</b><span>ккал</span></div><div><b>${f(v.per.p)}</b><span>белки, г</span></div><div><b>${f(v.per.f)}</b><span>жиры, г</span></div><div><b>${f(v.per.c)}</b><span>углев., г</span></div></div>
      <div class="rec-ih"><h4>Ингредиенты</h4><div class="step-n"><button type="button" data-k="less" aria-label="Меньше порций" ${v.por <= 1 ? 'disabled' : ''}>−</button><span>${v.por} ${porW(v.por)}</span><button type="button" data-k="more" aria-label="Больше порций" ${v.por >= 12 ? 'disabled' : ''}>+</button></div></div>
      <ul class="rec-ing">${v.ing.map(x => `<li>${x.f ? `<img src="${window.foodImg(x.f)}" alt="" loading="lazy">` : '<i></i>'}<span>${e(x.n)}</span><b>${amount(x)}</b></li>`).join('')}</ul>
      ${v.free ? `<p class="rec-free">И ещё: ${e(v.free)}.</p>` : ''}
      <h4>Как готовить</h4>
      <ol class="rec-steps">${v.steps.map(s => `<li>${e(s)}</li>`).join('')}</ol>
      ${v.tip ? `<p class="rec-tip"><b>Совет.</b> ${e(v.tip)}</p>` : ''}
      <div class="rec-btns"><button type="button" class="primary small" data-k="eat">Съел порцию — записать</button><button type="button" class="ghost small" data-k="shop">Скопировать список покупок</button></div>
      ${v.own ? '' : '<p class="muted small rec-note">Рецепт придумал ИИ, калории примерные.</p>'}
    </div>`;
  }
  const mini = ({ r, v }) => `<button type="button" class="rcard" data-rec="${r.id}">
      <img src="${window.foodImg(r)}" alt="" loading="lazy"><span class="rc-b"><b>${A.esc(r.name)}</b>
      <span class="rc-k">${A.fmt(v.per.k)} ккал · белок ${A.fmt(v.per.p)} г</span>
      <span class="rc-m">${r.min} мин · ~${A.fmt(v.cost / v.por)} ₸</span></span></button>`;

  // ---------- подбор своего рецепта ----------
  const AL_RE = [[/молок|молочн|лактоз/, 'milk'], [/глютен|мук/, 'gluten'], [/орех/, 'nuts'], [/яиц|яйц/, 'egg'], [/рыб/, 'fish'], [/арахис/, 'peanut']];
  const TAG_RE = [[/завтрак|на утро|утром/, 'breakfast'], [/(^|[^а-я])суп/, 'soup'], [/салат/, 'salad'], [/десерт|сладк|сладеньк|к чаю/, 'dessert'], [/перекус/, 'snack'], [/казахск|наша кухня|национальн/, 'kaz']];
  function match(text) {
    const t = low(text), no = [], noAl = new Set(A.allergies());
    let clean = t.replace(/без\s+([а-я]+)(\s+и\s+[а-я]+)?/g, (m, a, b) => {
      for (const w of [a, b && b.replace(/\s+и\s+/, '')].filter(Boolean)) {
        const al = AL_RE.find(([re]) => re.test(w)); if (al) noAl.add(al[1]);
        else if (/духов/.test(w)) no.push('#oven'); else if (!/сахар|добав|лишн|масл/.test(w)) no.push(w.slice(0, 5));
      }
      return ' ';
    });
    const max = +(t.match(/(?:до|меньше|максимум|не больше)\s*(\d{2,4})\s*(?:к?кал|калор)/) || [])[1] || 0, maxMin = +(t.match(/(\d{1,3})\s*мин/) || [])[1] || (/быстр|по-быстрому|некогда/.test(t) ? 20 : 0);
    const maxT = +(t.match(/до\s*(\d{3,5})\s*(?:₸|тг|тенге)/) || [])[1] || 0;
    const tags = TAG_RE.filter(([re]) => re.test(clean)).map(x => x[1]);
    const dinner = /ужин|вечер|легк/.test(clean), lunch = /обед/.test(clean);
    const hiP = /белк|белок|протеин/.test(clean), cheap = /дешев|бюджет|недорог|эконом/.test(clean);
    const words = stem(clean).filter(w => !/^(\d|тенге|быстр|дома|порци|сдела|рецеп|приго|хочу|можно|чтобы|что|как|мне|для|дай|блюд|пожал|много|где|вкусн|еще|друго|просто|очень|поеш|съест|какое|какой|обед|ужин|завтр|десер|сахар|белок|белка|белко|дешев|подеш|нибуд|есть|или|ккал|калор|мин|минут|посов|легк|полез)/.test(w));
    const out = [];
    for (const { r, v } of V) {
      if (v.al.some(a => noAl.has(a))) continue;
      const ings = r.ing.map(x => low(F[x[0]].name)), nm = low(r.name);
      if (no.some(x => x === '#oven' ? !r.tags.includes('no_oven') : nm.includes(x) || ings.some(i => i.includes(x)))) continue;
      if (max && v.per.k > max) continue;
      if (maxMin && r.min > maxMin) continue;
      if (maxT && v.cost / v.por > maxT) continue;
      if (tags.length && !tags.some(x => r.tags.includes(x))) continue;
      if (dinner && !tags.length && (r.tags.includes('dessert') || r.tags.includes('breakfast') || v.per.k > 480)) continue;
      if (lunch && !tags.length && !['main', 'soup', 'salad'].some(x => r.tags.includes(x))) continue;
      const kw = r.kw.split(' ').filter(k => clean.includes(k)).length, first = clean.includes(r.kw.split(' ')[0]) ? 1 : 0;
      const hit = words.filter(w => ings.some(i => i.includes(w.slice(0, 4)))).length;
      let sc = first * 4 + kw * 2 + hit * 1.5;
      if (hiP) sc += v.per.p / 25; if (cheap) sc += 600 / (v.cost / v.por + 100);
      out.push({ r, v, sc, kw, first, hit });
    }
    out.sort((a, b) => b.sc - a.sc);
    return { list: out, words, soft: !!(tags.length || dinner || lunch || hiP || cheap || max || maxMin || maxT), noted: [...noAl] };
  }

  // ---------- ответ нейросети ----------
  function parse(text) {
    const t = String(text).replace(/\*\*|__|^#+\s*/gm, ''); const name = (t.match(/РЕЦЕПТ:\s*(.+)/i) || [])[1]; if (!name) return null;
    const sec = (a, b) => (t.match(new RegExp(a + '[^\\n]*\\n([\\s\\S]*?)(?=\\n\\s*(?:' + b + ')|$)', 'i')) || [])[1] || '';
    const ing = sec('ИНГРЕДИЕНТЫ', 'КБЖУ|ШАГИ|СОВЕТ').split('\n').map(l => {
      const m = l.replace(/^[\s\-•*]+/, '').match(/^(.+?)\s*(?:\||—|–|:|-)\s*~?\s*(\d+(?:[.,]\d+)?)/); if (!m) return null;
      const f = findFood(m[1]); return { n: m[1].trim().slice(0, 60), g: parseFloat(m[2].replace(',', '.')), ...(f ? { id: f.id } : {}) };
    }).filter(x => x && x.g > 0 && x.g < 5000).slice(0, 20);
    const steps = sec('ШАГИ', 'СОВЕТ').split('\n').map(l => l.replace(/^\s*(?:\d+[.)]|[-•])\s*/, '').trim()).filter(Boolean).slice(0, 12);
    if (ing.length < 2 || steps.length < 2) return null;
    const k = ((t.match(/КБЖУ[^:\n]*:\s*(.+)/i) || [])[1] || '').match(/\d+(?:[.,]\d+)?/g);
    const num = (re, d) => +((t.match(re) || [])[1] || d);
    return { name: name.trim().slice(0, 80), por: Math.min(12, Math.max(1, num(/ПОРЦИ[ИЙЯ][^:\n]*:\s*(\d+)/i, 2))), min: num(/ВРЕМЯ[^:\n]*:\s*(\d+)/i, 0), ing, steps,
      ...(k && k.length >= 4 ? { k: k.slice(0, 4).map(x => parseFloat(x.replace(',', '.'))) } : {}), tip: ((t.match(/СОВЕТ:\s*(.+)/i) || [])[1] || '').slice(0, 240) };
  }
  function about() {
    const p = A.getProfile(), t = window.Nutrition.targets(p), al = [...A.allergies()].map(a => window.ALLERGENS[a]), no = A.dislikes();
    return [t && `Норма в день: ${t.kcal} ккал, белок ${t.protein} г, цель: ${{ mass: 'набор массы', cut: 'похудение', keep: 'поддержание' }[p.goal] || 'не указана'}.`,
      al.length && `Аллергия, нельзя: ${al.join(', ')}.`, no.length && `Не ест: ${no.slice(0, 12).join(', ')}.`].filter(Boolean).join(' ');
  }
  const OLD = () => `Ты сейчас не тренер, а нутрициолог Fitora. ${about()} Если просят рецепт, ответь строго в виде:
РЕЦЕПТ: название
ПОРЦИИ: число
ВРЕМЯ: минуты
ИНГРЕДИЕНТЫ:
- продукт | граммы
КБЖУ НА ПОРЦИЮ: ккал / белки / жиры / углеводы
ШАГИ:
1. шаг
СОВЕТ: фраза
Без вступления. На другие вопросы о еде ответь коротко, с цифрами. Вопрос:`;

  const shown = () => new Set(chat.slice(-8).flatMap(m => (m.blocks || []).filter(b => b.t === 'rec' && b.id).map(b => b.id)));
  async function answer(text, files, history) {
    const t = low(text);
    if (!files.length) {
      if (/^(привет|салам|здравств|салем|хай)/.test(t) && t.length < 25) return [{ t: 'text', v: 'Привет! Скажи, что хочется или что есть в холодильнике, — подберу блюдо и посчитаю калории.' }];
      if (/трениров|упражнен|жим леж|присед|становая|программ/.test(t) && !/рецепт|пригото|съесть|поесть|еда|еды|питан/.test(t)) return [{ t: 'text', v: 'Это лучше спросить у тренера, я отвечаю за еду.' }, { t: 'coach', q: text }];
      // сколько калорий / белка в продукте
      if (/(скольк|кбжу|калорийн|что по).{0,40}(кал|белк|бжу|жир|углев|стоит)|сколько (в|стоит)/.test(t) && !/мне|норм|в день/.test(t)) {
        const f = A.findAny(text.replace(/скольк\S*|калор\S*|ккал|белк\S*|жир\S*|углевод\S*|кбжу|стоит|грам\S*|\d+/gi, ' ')); if (f) return [{ t: 'food', id: f.id }];
      }
      const recipeAsk = /рецепт|пригото|сготов|сделай|сделать|испеч|хочу|блюд|что (по|съ)есть|завтрак|обед|ужин|десерт|перекус|суп|салат|из /.test(t);
      const question = /можно ли|вредн|полезн|почему|зачем|чем заменить|лучше ли|сколько раз|правда/.test(t);
      const m = match(text), seen = shown(), again = /друг|еще|ещё|новый/.test(t);
      let list = m.list.filter(x => !(again && seen.has(x.r.id)));
      const strong = list.filter(x => x.first || x.kw > 1 || (m.words.length > 1 && x.hit >= Math.min(2, m.words.length)));
      const pickFrom = strong.length ? strong : m.soft && !m.words.length ? list : [];
      if (!question && (recipeAsk || t.split(' ').length < 5) && pickFrom.length) {
        const [a, ...rest] = pickFrom.filter(x => !seen.has(x.r.id)).concat(pickFrom.filter(x => seen.has(x.r.id)));
        const t0 = window.Nutrition.targets(A.getProfile()), share = t0 ? Math.round(a.v.per.k / t0.kcal * 100) : 0;
        return [{ t: 'text', v: `Готово. ${share ? `Порция — ${share}% твоей дневной нормы калорий` : `В порции ${Math.round(a.v.per.k)} ккал`} и ${Math.round(a.v.per.p)} г белка.` }, { t: 'rec', id: a.r.id }, ...(rest.length ? [{ t: 'more', ids: rest.slice(0, 3).map(x => x.r.id) }] : [])];
      }
    }
    const raw = await window.Coach.askAI({ role: 'chef', text: text || 'Что можно приготовить из того, что на фото? Дай один рецепт.', history, files, profile: A.getProfile(), note: about(), old: OLD() });
    if (raw) {
      const r = parse(raw);
      if (r) return [{ t: 'rec', r }];
      return [{ t: 'text', v: raw }];
    }
    if (files.length) { const pic = files.find(f => f.kind === 'image'); return (pic && await window.Coach.photoReply(pic)) || window.Coach.CANT_SEE; }
    const m = match(text), xs = (m.list.some(x => x.sc > 1) ? m.list.filter(x => x.sc > 1) : m.list).slice(0, 4);
    return xs.length ? [{ t: 'text', v: 'Сервер ИИ сейчас не отвечает, поэтому точного ответа нет. Вот что подходит из моей книги рецептов:' }, { t: 'more', ids: xs.map(x => x.r.id) }]
      : [{ t: 'text', v: 'Под такие условия рецепта не нашёл. Убери одно ограничение или напиши, какие продукты есть.' }];
  }

  // ---------- экран ----------
  function block(b, mi, bi) {
    const e = A.esc;
    if (b.t === 'text') return `<p>${A.md(b.v)}</p>`;
    if (b.t === 'rec') { const v = view(b); return v ? recipeHtml(v, `${mi}:${bi}`) : ''; }
    if (b.t === 'more') return `<div class="rec-more"><span>${bi > 1 ? 'Ещё подойдёт' : 'Выбирай'}</span>${b.ids.filter(id => byId[id]).map(id => mini(V.find(x => x.r.id === id))).join('')}</div>`;
    if (b.t === 'food') { const f = F[b.id]; return f ? `<p><b>${e(f.name)}</b>: ${f.kcal} ккал, белки ${n1(f.p)} г, жиры ${n1(f.f)} г, углеводы ${n1(f.c)} г на 100 ${f.u || 'г'}. Стоит примерно ${A.fmt(f.price)} ₸ за ${A.packOf(f)}.</p><button type="button" class="ghost small" data-food="${f.id}">Всё о продукте</button>` : ''; }
    if (b.t === 'eat') return `<button type="button" class="primary small" data-eat-list='${e(JSON.stringify(b.items))}'>${e(b.label)}</button>`;
    if (b.t === 'coach') return `<button type="button" class="ghost small" data-coach="${e(b.q)}">Спросить тренера</button>`;
    return '';
  }
  const msg = (m, i) => m.role === 'user' ? `<div class="msg me">${(m.files || []).length ? `<div class="msg-att">${m.files.map(f => window.Attach.chip(f)).join('')}</div>` : ''}${m.text ? `<p>${A.esc(m.text)}</p>` : ''}</div>` : `<div class="msg bot chef">${m.blocks.map((b, k) => block(b, i, k)).join('')}</div>`;
  function renderChat() {
    const from = full ? 0 : Math.max(0, chat.map(m => m.role).lastIndexOf('user'));
    $('#kitLog').innerHTML = (from > 0 ? `<button type="button" class="link kit-old" data-k="old">Показать прошлые сообщения (${from})</button>` : '') + chat.slice(from).map((m, i) => msg(m, from + i)).join('') + (busy ? '<div class="msg bot chef typing"><i></i><i></i><i></i></div>' : '');
    $('#kitLog').hidden = !chat.length;
    $('#kitClear').hidden = !chat.length;
    $('#kitChips').innerHTML = SUGGEST.map(s => `<button type="button" class="chip" data-q="${A.esc(s)}">${A.esc(s)}</button>`).join('');
  }
  function renderShelf() {
    $('#kitFilters').innerHTML = FILTERS.map(([k, n]) => `<button type="button" class="chip ${filter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('');
    const al = A.allergies(), xs = V.filter(x => (filter === 'all' || x.r.tags.includes(filter)) && !x.v.al.some(a => al.has(a)));
    $('#kitList').innerHTML = xs.map(mini).join('') || '<div class="empty">С твоими аллергиями здесь ничего не осталось. Спроси нутрициолога выше.</div>';
  }
  function render() { renderChat(); renderShelf(); window.Coach.version(); }
  let lastFiles = [], lastAt = 0;
  async function send(text) {
    text = String(text || '').trim(); if (busy || att.busy()) return;
    let files = att.take(); if (!text && !files.length) return;
    $('#kitIn').value = '';
    chat.push({ role: 'user', text, ...(files.length ? { files: window.Attach.brief(files) } : {}) });
    if (files.length) { lastFiles = files; lastAt = chat.length; } else if (lastFiles.length && chat.length - lastAt <= 4 && /это|этот|этого|фото|файл|тут|здесь|там/.test(low(text))) files = lastFiles;
    busy = true; full = false; renderChat();
    $('#kitLog').scrollIntoView({ block: 'start', behavior: 'smooth' });
    const hist = chat.slice(-9, -1).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || (m.blocks || []).map(b => b.t === 'text' ? b.v : b.t === 'rec' ? 'Дал рецепт: ' + (view(b)?.name || '') : '').filter(Boolean).join('\n') })).filter(m => m.content);
    let blocks;
    try { [blocks] = await Promise.all([answer(text, files, hist), new Promise(r => setTimeout(r, 500))]); }
    catch (e) { console.error(e); blocks = [{ t: 'text', v: 'Что-то пошло не так. Попробуй ещё раз.' }]; }
    busy = false; chat.push({ role: 'bot', blocks }); save(); renderChat();
  }
  function save() { chat = chat.slice(-30); chat.forEach((m, i) => { if (m.files && i < chat.length - 8) m.files.forEach(f => delete f.thumb); }); A.store.set('kitchen', chat); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
    A.toast('Список скопирован');
  }
  // нажатия внутри карточки рецепта (в чате и в окне)
  function onRecipe(e, get, redraw) {
    const b = e.target.closest('[data-k]'); if (!b) return false;
    const k = b.dataset.k, s = get(); if (!s) return false;
    const v = view(s);
    if (k === 'less' || k === 'more') { s.por = Math.min(12, Math.max(1, v.por + (k === 'more' ? 1 : -1))); redraw(); return true; }
    if (k === 'eat') { A.addDiary([{ id: 'my', n: v.name, k: [v.per.k, v.per.p, v.per.f, v.per.c].map(x => Math.round(x * 10) / 10), im: v.img, u: 1, g: 100 }]); b.textContent = 'Записано ✓'; b.disabled = true; A.toast('Записал порцию в «Мой день»'); return true; }
    if (k === 'shop') { copy(`${v.name}, ${v.por} ${porW(v.por)}:\n` + v.ing.map(x => `- ${x.n} — ${amount(x)}`).join('\n') + (v.free ? `\n- ${v.free}` : '') + (v.cost ? `\nПримерно ${A.fmt(v.cost)} ₸` : '')); return true; }
    return false;
  }
  let sheetRec = null;
  function openRecipe(id) {
    if (!byId[id]) return; sheetRec = { id };
    A.openSheet('recipe', ''); drawSheet();
  }
  function drawSheet() {
    const r = byId[sheetRec.id];
    $('#sheetContent').innerHTML = `<img class="rec-img" src="${window.foodImg(r)}" alt="">${recipeHtml(view(sheetRec), 's')}<button type="button" class="ghost wide" data-k="ask">Спросить нутрициолога об этом блюде</button>`;
  }
  function onSheet(e) {
    if (e.target.closest('[data-k=ask]')) { const n = byId[sheetRec.id].name; A.closeSheet(); A.goKitchen(); $('#kitIn').value = `${n}: чем можно заменить `; $('#kitIn').focus(); return; }
    onRecipe(e, () => sheetRec, drawSheet);
  }
  function init(app) {
    A = app; chat = A.store.get('kitchen', []); if (!Array.isArray(chat)) chat = [];
    $('#kitAva').innerHTML = POT;
    att = window.Attach.mount($('#kitForm'));
    $('#kitForm').addEventListener('submit', e => { e.preventDefault(); send($('#kitIn').value); });
    $('#kitChips').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) send(b.dataset.q); });
    $('#kitClear').addEventListener('click', () => { chat = []; save(); renderChat(); });
    $('#kitFilters').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; renderShelf(); } });
    $('#kitList').addEventListener('click', e => { const b = e.target.closest('[data-rec]'); if (b) openRecipe(b.dataset.rec); });
    $('#kitLog').addEventListener('click', e => {
      const o = e.target.closest('[data-rec]'); if (o) { openRecipe(o.dataset.rec); return; }
      if (e.target.closest('[data-k=old]')) { full = true; renderChat(); return; }
      const fo = e.target.closest('[data-food]'); if (fo) { A.openFood(fo.dataset.food); return; }
      const co = e.target.closest('[data-coach]'); if (co) { A.askCoach(co.dataset.coach); return; }
      const ea = e.target.closest('[data-eat-list]'); if (ea) { A.addDiary(JSON.parse(ea.dataset.eatList)); ea.textContent = 'Записано ✓'; ea.disabled = true; return; }
      const box = e.target.closest('.rec'); if (!box) return;
      const [mi, bi] = box.dataset.ref.split(':').map(Number), b = chat[mi]?.blocks?.[bi]; if (!b) return;
      onRecipe(e, () => b, () => { save(); box.outerHTML = recipeHtml(view(b), box.dataset.ref); });
    });
  }
  window.Kitchen = { init, render, send, onSheet, openRecipe, parse, match, _setA: a => { A = a; } };
})();
