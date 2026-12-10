(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ru-RU');

  // --- хранилище ---
  const store = {
    get(k, d) { try { const v = localStorage.getItem('shymyr_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('shymyr_' + k, JSON.stringify(v)); } catch {} },
  };
  const today = () => new Date().toISOString().slice(0, 10);

  const EQ = window.EQUIPMENT, FOODS = window.FOODS;
  // сначала залы с распознанным оборудованием, внутри — по числу отзывов
  const GYMS = window.GYMS.slice().sort((a, b) => (b.eq.length > 3) - (a.eq.length > 3) || b.reviews - a.reviews);
  let profile = store.get('profile', null);
  let userEq = store.get('userEq', {}); // { gymId: { add:[], remove:[] } }

  function gymEq(g) {
    const u = userEq[g.id] || { add: [], remove: [] };
    const s = new Set(g.eq.filter(x => !u.remove.includes(x)));
    u.add.forEach(x => s.add(x));
    return s;
  }
  const gymById = id => GYMS.find(g => g.id === id);

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2200);
  }

  // --- вкладки ---
  let mapReady = false;
  function showTab(name) {
    $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    $$('.bottom button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    if (name === 'map') { initMap(); setTimeout(() => map && map.invalidateSize(), 50); }
    if (name === 'train') renderPlan();
    if (name === 'food') renderToday();
    try { sessionStorage.setItem('shymyr_tab', name); } catch {}
  }
  $$('.bottom button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // --- карта ---
  let map = null, markers = {};
  let eqFilter = null, searchQ = '';
  const FILTERS = [
    ['barbell', 'Штанга'], ['squat_rack', 'Рама для приседа'], ['smith', 'Смит'], ['dumbbells', 'Гантели'],
    ['plate_loaded', 'Рычажные'], ['cable_crossover', 'Кроссовер'], ['leg_press', 'Жим ногами'],
    ['pullup_bar', 'Турник'], ['lockers', 'Шкафчики'], ['pool', 'Бассейн'],
  ];

  function initMap() {
    if (mapReady) return;
    mapReady = true;
    if (!window.L) { $('#map').innerHTML = '<div class="empty">Карта не загрузилась (нет интернета). Список залов ниже.</div>'; return; }
    map = L.map('map', { zoomControl: false, attributionControl: true }).setView([50.285, 57.17], 12);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    GYMS.forEach((g, i) => {
      const icon = L.divIcon({ className: '', html: `<div class="pin" data-id="${g.id}"><span>${i + 1}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 30] });
      markers[g.id] = L.marker([g.lat, g.lon], { icon, title: g.name }).addTo(map).on('click', () => openGym(g.id));
    });
    renderGymList();
  }

  function gymMatches(g) {
    if (eqFilter && !gymEq(g).has(eqFilter)) return false;
    if (searchQ && !(g.name + ' ' + g.address).toLowerCase().includes(searchQ)) return false;
    return true;
  }

  function renderFilters() {
    $('#eqFilter').innerHTML = `<button class="chip ${!eqFilter ? 'on' : ''}" data-f="">Все</button>` +
      FILTERS.map(([k, n]) => `<button class="chip ${eqFilter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('');
  }
  $('#eqFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    eqFilter = b.dataset.f || null; renderFilters(); renderGymList();
  });
  $('#gymSearch').addEventListener('input', e => { searchQ = e.target.value.trim().toLowerCase(); renderGymList(); });

  function renderGymList() {
    const list = GYMS.map((g, i) => ({ g, i })).filter(({ g }) => gymMatches(g));
    $('#gymList').innerHTML = list.length ? list.map(({ g, i }) => `
      <button class="gym" data-id="${g.id}">
        <span class="num">${i + 1}</span>
        <span class="meta"><b>${esc(g.name)}${profile?.gym === g.id ? '<span class="mine-badge">мой</span>' : ''}</b>
          <span>${esc(g.address)} · ${gymEq(g).size ? gymEq(g).size + ' видов оборудования' : 'нет фото'}</span></span>
        <span class="rt">★ ${g.rating.toFixed(1)}</span>
      </button>`).join('') : '<div class="empty">Ничего не найдено</div>';
    GYMS.forEach(g => {
      const el = markers[g.id] && markers[g.id].getElement();
      if (el) el.style.opacity = gymMatches(g) ? 1 : 0.25;
    });
  }
  $('#gymList').addEventListener('click', e => { const b = e.target.closest('.gym'); if (b) openGym(b.dataset.id); });

  // --- карточка зала ---
  function openGym(id) {
    const g = gymById(id); if (!g) return;
    if (map) map.setView([g.lat, g.lon], Math.max(map.getZoom(), 14), { animate: true });
    const eq = gymEq(g);
    const u = userEq[g.id] || { add: [], remove: [] };
    const groups = {};
    eq.forEach(k => { const e = EQ[k]; if (e) (groups[e.group] = groups[e.group] || []).push(k); });
    const groupHtml = Object.keys(window.EQ_GROUPS).filter(gr => groups[gr]).map(gr => `
      <div class="eq-group"><h4>${window.EQ_GROUPS[gr]}</h4>
        <div class="tags">${groups[gr].map(k => `<span class="tag ${u.add.includes(k) ? 'user' : ''}">${EQ[k].name}</span>`).join('')}</div>
      </div>`).join('') || '<p class="muted">Оборудование пока не определено.</p>';

    const editTags = Object.keys(EQ).map(k => `<button class="tag btn ${eq.has(k) ? 'on' : ''}" data-eq="${k}">${EQ[k].name}</button>`).join('');
    const isMine = profile?.gym === g.id;

    $('#sheetContent').innerHTML = `
      <h2>${esc(g.name)}</h2>
      <div class="muted small">${esc(g.vibe)} · <span style="color:var(--warn)">★ ${g.rating.toFixed(1)}</span> (${g.reviews} отзывов в Google)</div>
      <div class="kv">
        <span>📍</span><span>${esc(g.address)}</span>
        <span>🕒</span><span>${esc(g.hours)}</span>
        ${g.phone ? `<span>📞</span><a href="tel:${g.phone.replace(/[^\d+]/g, '')}">${esc(g.phone)}</a>` : ''}
        ${g.site ? `<span>🌐</span><a href="${esc(g.site)}" target="_blank" rel="noopener">${esc(g.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
        ${g.price ? `<span>💳</span><span>${esc(g.price)}</span>` : ''}
      </div>
      <div class="ai-box"><b>ИИ посмотрел фото зала:</b> ${esc(g.ai)}</div>
      ${groupHtml}
      <div class="row" style="margin-top:12px">
        <button class="primary" data-act="plan">План под этот зал</button>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="ghost" data-act="mine">${isMine ? '✓ Мой зал' : 'Это мой зал'}</button>
        <a class="ghost" style="text-align:center;text-decoration:none;color:var(--text)" href="${esc(g.gmaps)}" target="_blank" rel="noopener">Фото и отзывы ↗</a>
      </div>
      <details class="edit"><summary>ИИ ошибся? Отметь, что есть в зале</summary>
        <p class="muted small">Нажимай, чтобы добавить или убрать. Правки сохраняются на твоём устройстве и сразу учитываются в плане.</p>
        <div class="tags">${editTags}</div>
      </details>`;
    $('#sheet').hidden = false;
    $('#sheet').dataset.gym = g.id;
  }

  $('#sheet').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { $('#sheet').hidden = true; return; }
    const id = $('#sheet').dataset.gym, g = gymById(id);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'plan') { $('#planGym').value = id; $('#sheet').hidden = true; showTab('train'); return; }
    if (act === 'mine') {
      profile = { ...(profile || {}), gym: id }; store.set('profile', profile);
      fillGymSelects(); renderGymList(); openGym(id); toast('Сохранил: ' + g.name); return;
    }
    const t = e.target.closest('[data-eq]');
    if (t) {
      const k = t.dataset.eq;
      const u = userEq[id] || { add: [], remove: [] };
      const base = g.eq.includes(k);
      const has = gymEq(g).has(k);
      if (has) { if (base) u.remove.push(k); else u.add = u.add.filter(x => x !== k); }
      else { if (base) u.remove = u.remove.filter(x => x !== k); else u.add.push(k); }
      userEq[id] = u; store.set('userEq', userEq);
      t.classList.toggle('on', !has);
      renderGymList();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#sheet').hidden = true; });

  // --- план тренировки ---
  function fillGymSelects() {
    const opts = GYMS.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('');
    const pg = $('#planGym'), cur = pg.value;
    pg.innerHTML = opts; pg.value = cur || profile?.gym || GYMS[0].id;
    $('#profileGym').innerHTML = '<option value="">— не выбран —</option>' + opts;
    $('#profileGym').value = profile?.gym || '';
  }

  function renderPlan() {
    const g = gymById($('#planGym').value) || GYMS[0];
    const eq = gymEq(g);
    const goal = $('#planGoal').value, days = +$('#planDays').value, level = $('#planLevel').value;
    store.set('planOpts', { goal, days, level });
    const plan = Workout.buildPlan({ eqList: [...eq], goal, days, level });
    const G = Workout.GOALS[goal];
    const swaps = plan.flatMap(d => d.items.filter(x => x.swapped)).length;
    const head = eq.size < 4
      ? `<div class="card" style="border-color:var(--warn)"><b>Мало данных об оборудовании.</b> <span class="muted">Для «${esc(g.name)}» ИИ почти ничего не нашёл на фото, поэтому план собран в основном из упражнений с собственным весом. Отметь тренажёры в карточке зала, и план обновится.</span></div>`
      : `<p class="note">${esc(g.name)}: учтено ${eq.size} видов оборудования. ${G.name}: ${level === 'beginner' ? Math.max(2, G.sets - 1) : G.sets} подхода × ${G.reps}, отдых ${G.rest}.${swaps ? ` Заменено упражнений: ${swaps} (такого тренажёра в зале нет).` : ''}</p>`;
    $('#planOut').innerHTML = head + plan.map(d => `
      <div class="day">
        <div class="day-h"><h3>День ${d.day}: ${d.title}</h3><span>${d.items.length} упр.</span></div>
        ${d.items.map(x => `
          <div class="ex">
            <b>${esc(x.name)}</b><span class="sr">${x.sets}×${x.reps}</span>
            <span class="mus">${esc(x.muscle)}${x.equip.length ? ' · ' + x.equip.map(k => EQ[k]?.name).filter(Boolean).join(', ') : ' · без оборудования'}</span>
            ${x.swapped ? `<span class="swap">вместо «${esc(x.swapped)}»: такого тренажёра нет</span>` : ''}
          </div>`).join('')}
        ${d.extra.map(t => `<p class="note">➕ ${esc(t)}</p>`).join('')}
      </div>`).join('') +
      `<p class="muted small">Разминка 5–10 минут перед каждой тренировкой. Вес подбирай так, чтобы последние 1–2 повторения давались тяжело, но с правильной техникой. Боль в суставах — повод остановиться.</p>`;
  }
  ['#planGym', '#planGoal', '#planDays', '#planLevel'].forEach(s => $(s).addEventListener('change', renderPlan));

  // --- питание ---
  $('#foodSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#foodSeg button').forEach(x => x.classList.toggle('on', x === b));
    $$('.sub').forEach(s => s.classList.toggle('on', s.id === 'food-' + b.dataset.v));
    if (b.dataset.v === 'today') renderToday();
    if (b.dataset.v === 'catalog') renderFoods();
    if (b.dataset.v === 'budget') budgetNote();
  });

  let foodCat = 'all', foodQ = '';
  function renderFoodCats() {
    $('#foodCats').innerHTML = Object.entries(window.FOOD_CATS).map(([k, n]) => `<button class="chip ${foodCat === k ? 'on' : ''}" data-c="${k}">${n}</button>`).join('');
  }
  $('#foodCats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; foodCat = b.dataset.c; renderFoodCats(); renderFoods(); });
  $('#foodSearch').addEventListener('input', e => { foodQ = e.target.value.trim().toLowerCase(); renderFoods(); });
  $('#foodSort').addEventListener('change', renderFoods);

  function renderFoods() {
    const sort = $('#foodSort').value;
    let list = FOODS.filter(f => (foodCat === 'all' || f.cat === foodCat) && (!foodQ || f.name.toLowerCase().includes(foodQ)));
    const key = { ppt: f => -Nutrition.proteinPer100tg(f), p: f => -f.p, kcal: f => f.kcal, price: f => Nutrition.ppg(f) }[sort];
    list = list.slice().sort((a, b) => key(a) - key(b));
    $('#foodList').innerHTML = list.map(f => `
      <div class="food">
        <div>
          <b>${esc(f.name)}</b>
          <div class="macros"><span>${f.kcal} ккал</span><span><i class="mP">Б</i> ${f.p}</span><span><i class="mF">Ж</i> ${f.f}</span><span><i class="mC">У</i> ${f.c}</span></div>
          <div class="price">~${fmt(f.price)} ₸ за ${f.pack >= 1000 ? f.pack / 1000 + ' кг' : f.pack + ' г'} · ${esc(f.where)}</div>
          ${f.p > 0 ? `<div class="ppt">${Nutrition.proteinPer100tg(f).toFixed(1)} г белка за 100 ₸</div>` : ''}
        </div>
        <button class="add" data-add="${f.id}" aria-label="Добавить в дневник">+</button>
      </div>`).join('') || '<div class="empty">Ничего не найдено</div>';
  }
  $('#foodList').addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const f = FOODS.find(x => x.id === b.dataset.add);
    const g = prompt(`${f.name}: сколько граммов?`, f.portion);
    const grams = parseFloat(g);
    if (!grams || grams <= 0) return;
    const d = store.get('diary', {}); (d[today()] = d[today()] || []).push({ id: f.id, g: grams });
    store.set('diary', d); toast(`Добавлено: ${f.name}, ${grams} г`);
  });

  function bar(label, val, max, color) {
    const pct = max ? Math.min(100, (val / max) * 100) : 0;
    return `<div><div class="bar-l"><span>${label}</span><span>${fmt(val)} / ${fmt(max)}</span></div><div class="bar"><div style="width:${pct}%;background:${color}"></div></div></div>`;
  }

  function renderToday() {
    const t = Nutrition.targets(profile);
    const items = (store.get('diary', {})[today()] || []).map((it, i) => ({ ...it, i, f: FOODS.find(f => f.id === it.id) })).filter(x => x.f);
    const sum = items.reduce((a, x) => ({ k: a.k + x.f.kcal * x.g / 100, p: a.p + x.f.p * x.g / 100, f: a.f + x.f.f * x.g / 100, c: a.c + x.f.c * x.g / 100 }), { k: 0, p: 0, f: 0, c: 0 });
    $('#todayTargets').innerHTML = t ? `
      <div class="card"><div class="bars">
        ${bar('Калории', sum.k, t.kcal, 'var(--accent)')}
        ${bar('Белки, г', sum.p, t.protein, 'var(--p)')}
        ${bar('Жиры, г', sum.f, t.fat, 'var(--f)')}
        ${bar('Углеводы, г', sum.c, t.carbs, 'var(--c)')}
      </div></div>` : `<div class="card"><b>Заполни профиль</b><p class="muted small">Чтобы посчитать твою норму калорий и БЖУ.</p><button class="primary" id="goProfile">Открыть профиль</button></div>`;
    $('#goProfile')?.addEventListener('click', () => showTab('me'));
    $('#diaryList').innerHTML = items.length ? items.map(x => `
      <div class="diary-item"><span>${esc(x.f.name)} · ${x.g} г</span><span class="muted">${fmt(x.f.kcal * x.g / 100)} ккал <button data-del="${x.i}" aria-label="Удалить">✕</button></span></div>`).join('')
      : '<div class="empty">Пока пусто</div>';
  }
  $('#diaryList').addEventListener('click', e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const d = store.get('diary', {}); (d[today()] || []).splice(+b.dataset.del, 1); store.set('diary', d); renderToday();
  });

  function budgetNote() {
    const t = Nutrition.targets(profile);
    $('#budgetNote').textContent = t ? `Твоя норма: ${fmt(t.kcal)} ккал, белок ${t.protein} г.` : 'Сначала заполни профиль: без него считаю норму для 70 кг, цель «масса».';
  }
  $('#budgetBtn').addEventListener('click', () => {
    const t = Nutrition.targets(profile) || Nutrition.targets({ sex: 'm', age: 20, height: 175, weight: 70, goal: 'mass', activity: 'light' });
    const budget = Math.max(300, +$('#budgetIn').value || 0);
    const r = Nutrition.budgetPlan(FOODS, t, budget);
    const kOk = r.kcal >= t.kcal * 0.9, pOk = r.p >= t.protein * 0.9;
    $('#budgetOut').innerHTML = `
      <div class="card">
        <div class="stats">
          <div><b>${fmt(r.spent)} ₸</b><span>из ${fmt(budget)}</span></div>
          <div><b style="color:${kOk ? 'var(--accent)' : 'var(--warn)'}">${fmt(r.kcal)}</b><span>ккал / ${fmt(t.kcal)}</span></div>
          <div><b class="mP">${r.p}</b><span>белок / ${t.protein}</span></div>
          <div><b>${r.f}/${r.c}</b><span>жиры/углев.</span></div>
        </div>
        ${!kOk || !pOk ? `<p class="note" style="color:var(--warn)">Бюджета не хватает, чтобы закрыть норму${!pOk ? ' по белку' : ''}. Попробуй увеличить сумму.</p>`
          : budget - r.spent > 300 ? `<p class="note">Норма закрыта, остаётся ~${fmt(budget - r.spent)} ₸. Можно добавить протеин или творог из каталога.</p>` : ''}
      </div>
      <h2>Купить на день</h2>
      ${r.list.map(x => `<div class="diary-item"><span>${esc(x.f.name)} · <b>${x.grams} г</b></span><span class="muted">~${fmt(x.cost)} ₸</span></div>`).join('')}
      <p class="muted small">Цены примерные. Выгоднее покупать сразу на неделю: умножь граммы на 7.</p>`;
  });

  // --- профиль ---
  function fillProfileForm() {
    const f = $('#profileForm'); if (!profile) return;
    ['sex', 'age', 'height', 'weight', 'goal', 'activity', 'gym'].forEach(k => { if (profile[k] != null && f.elements[k]) f.elements[k].value = profile[k]; });
  }
  $('#profileForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.elements;
    profile = { sex: f.sex.value, age: +f.age.value, height: +f.height.value, weight: +f.weight.value, goal: f.goal.value, activity: f.activity.value, gym: f.gym.value };
    store.set('profile', profile);
    if (profile.gym) $('#planGym').value = profile.gym;
    const pg = { mass: 'mass', cut: 'cut', keep: 'tone' }[profile.goal]; $('#planGoal').value = pg;
    renderProfileOut(); renderGymList(); toast('Профиль сохранён');
  });
  function renderProfileOut() {
    const t = Nutrition.targets(profile);
    if (!t) { $('#profileOut').innerHTML = ''; return; }
    const bmi = profile.weight / (profile.height / 100) ** 2;
    $('#profileOut').innerHTML = `
      <div class="card">
        <div class="muted small">Твоя норма в день</div>
        <div class="big">${fmt(t.kcal)} ккал</div>
        <div class="stats" style="margin-top:10px">
          <div><b class="mP">${t.protein}</b><span>белки, г</span></div>
          <div><b class="mF">${t.fat}</b><span>жиры, г</span></div>
          <div><b class="mC">${t.carbs}</b><span>углев., г</span></div>
          <div><b>${bmi.toFixed(1)}</b><span>ИМТ</span></div>
        </div>
        <p class="muted small" style="margin-bottom:0">Обмен веществ в покое ≈ ${fmt(t.bmr)} ккал (формула Миффлина — Сан-Жеора). Это ориентир, а не медицинская рекомендация.</p>
      </div>`;
  }

  // --- PWA ---
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  $('#installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // --- старт ---
  const po = store.get('planOpts', null);
  if (po) { $('#planGoal').value = po.goal; $('#planDays').value = po.days; $('#planLevel').value = po.level; }
  fillGymSelects(); fillProfileForm(); renderProfileOut();
  renderFilters(); renderFoodCats(); renderFoods();
  let startTab = 'map'; try { startTab = sessionStorage.getItem('shymyr_tab') || 'map'; } catch {}
  showTab(startTab);
  renderGymList();
})();
