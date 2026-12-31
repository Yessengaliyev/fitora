(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ru-RU');
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  // --- хранилище ---
  const store = {
    get(k, d) { try { const v = localStorage.getItem('shymyr_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('shymyr_' + k, JSON.stringify(v)); } catch {} window.Sync?.touch(); },
  };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  const EQ = window.EQUIPMENT, FOODS = window.FOODS, foodImg = window.foodImg;
  const popScore = g => g.rating * Math.log10(g.reviews + 10);
  // Залы всех 4 городов; на экране — только выбранный город (как в Актобе: карта, номера, цены, WhatsApp, Инстаграм)
  const ALL = window.GYMS.map(g => ({ city: 'Актобе', ...g })).concat(window.GYMS_KZ || []);
  const CITY_C = { 'Актобе': [57.175, 50.285, 11.3], 'Алматы': [76.92, 43.24, 11], 'Астана': [71.43, 51.13, 11], 'Шымкент': [69.6, 42.33, 11.5] };
  const CITY_IN = { 'Актобе': 'Актобе', 'Алматы': 'Алматы', 'Астана': 'Астаны', 'Шымкент': 'Шымкента' };
  const info = g => !!g.wa + !!g.ig + !!(g.prices.month || g.prices.year) + (g.lat != null);
  let CITY = CITY_C[store.get('city', '')] ? store.get('city', '') : 'Актобе';
  let GYMS = [], NUM = {};
  function pickCity(c) {
    CITY = CITY_C[c] ? c : 'Актобе';
    GYMS = ALL.filter(g => g.city === CITY).sort((a, b) => !!a.old - !!b.old || popScore(b) - popScore(a) || info(b) - info(a)); // непроверенные — в конце
    NUM = Object.fromEntries(GYMS.map((g, i) => [g.id, i + 1]));
    document.body.classList.toggle('not-aktobe', CITY !== 'Актобе');
  }
  pickCity(CITY);
  const zalW = n => (n % 10 === 1 && n % 100 !== 11) ? 'зал' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'зала' : 'залов';
  let profile = store.get('profile', null);
  let userEq = store.get('userEq', {}); // { gymId: { add:[], remove:[] } }

  // «Моего зала нет в списке» — план под обычную качалку
  const TYPICAL_GYM = { id: 'typical', city: '', name: 'Обычный зал', address: '', rating: 0, reviews: 0, src: '', eq: [], eqKnown: false, prices: {}, services: [], pool: '', hours: '', vibe: '' };
  const gymById = id => id === 'typical' ? TYPICAL_GYM : ALL.find(g => g.id === id) || (window.Places && Places.extra[id]) || null;
  const hasUserEq = g => !!(userEq[g.id] && (userEq[g.id].add.length || userEq[g.id].remove.length));
  function gymEq(g) {
    const u = userEq[g.id] || { add: [], remove: [] };
    const s = new Set(g.eq.filter(x => !u.remove.includes(x)));
    u.add.forEach(x => s.add(x));
    return s;
  }
  // Оборудование для плана: если тренажёры зала неизвестны — типичный набор качалки
  function planEq(g) {
    const s = gymEq(g);
    if (g.eqKnown || hasUserEq(g)) return s;
    Workout.TYPICAL.forEach(x => s.add(x));
    return s;
  }
  const hasPool = g => gymEq(g).has('pool'), hasSauna = g => gymEq(g).has('sauna');

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2400);
  }
  const ICON = {
    wa: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3z"/></svg>',
    ig: '<svg viewBox="0 0 24 24"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM21.9 7.6c-.1-1.6-.4-3-1.6-4.2-1.2-1.2-2.6-1.5-4.2-1.6C14.5 1.7 9.5 1.7 7.9 1.8c-1.6.1-3 .4-4.2 1.6C2.5 4.6 2.2 6 2.1 7.6 2 9.2 2 14.8 2.1 16.4c.1 1.6.4 3 1.6 4.2 1.2 1.2 2.6 1.5 4.2 1.6 1.6.1 6.6.1 8.2 0 1.6-.1 3-.4 4.2-1.6 1.2-1.2 1.5-2.6 1.6-4.2.1-1.6.1-7.2 0-8.8zm-2.1 10.6a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-5.9.4s-4.6.1-5.9-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-5.9s-.1-4.6.4-5.9a3.3 3.3 0 0 1 1.9-1.9c1.3-.5 4.4-.4 5.9-.4s4.6-.1 5.9.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 5.9s.1 4.6-.4 5.9z"/></svg>',
    tel: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  };

  // --- вкладки ---
  let mapReady = false;
  function showTab(name) {
    if (!$('#tab-' + name)) name = 'home';
    $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    $$('.bottom button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    if (name === 'map') { initMap(); setTimeout(() => map && map.resize(), 50); Places.onShow(); }
    if (name === 'train') renderPlan();
    if (name === 'ai') renderChat();
    if (name === 'food') renderToday();
    if (name === 'me') renderAccount();
    if (name === 'home') renderHome();
    try { sessionStorage.setItem('shymyr_tab', name); } catch {}
  }
  $$('.bottom button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('#meBtn').addEventListener('click', () => showTab('me'));
  $('#brandBtn').addEventListener('click', () => showTab('home'));

  // ================= КАРТА =================
  let map = null, markers = {};
  let filter = null, searchQ = '';
  const FILTERS = [
    ['pool', 'Бассейн', g => hasPool(g)],
    ['sauna', 'Сауна', g => hasSauna(g)],
    ['cheap', 'До 15 000 ₸', g => g.prices.month && g.prices.month <= 15000],
    ['women', 'Женский зал', g => g.services.some(s => /женск/i.test(s))],
    ['known', 'Тренажёры известны', g => g.eqKnown || hasUserEq(g)],
    ['single', 'Разовое посещение', g => g.prices.single],
    ['trainer', 'Персональный тренер', g => g.services.includes('Персональный тренер')],
    ['barbell', 'Штанга', g => gymEq(g).has('barbell')],
    ['smith', 'Смит', g => gymEq(g).has('smith')],
    ['plate_loaded', 'Рычажные', g => gymEq(g).has('plate_loaded')],
  ];

  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const mapStyle = () => 'https://tiles.openfreemap.org/styles/positron';
  function setTheme(t) {
    document.documentElement.dataset.theme = t; store.set('theme', t);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b0d0f' : '#ffffff';
    if (map) { map.once('style.load', tidyLabels); map.setStyle(mapStyle(), { diff: false }); }
  }
  $('#themeBtn').addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));

  // Развернуть карту на весь экран (и на телефоне, и на ноутбуке)
  function setMapFull(on) {
    const tab = $('#tab-map'); tab.classList.toggle('map-full', on);
    $('#mapExpand').setAttribute('aria-label', on ? 'Свернуть карту' : 'Развернуть карту');
    $('.map-hint')?.remove();
    if (on) { $('#mapBox').insertAdjacentHTML('beforeend', '<div class="map-hint">Приближай двумя пальцами или колёсиком</div>'); setTimeout(() => $('.map-hint')?.remove(), 2600); }
    setTimeout(() => map && map.resize(), 30);
  }
  $('#mapExpand').addEventListener('click', () => setMapFull(!$('#tab-map').classList.contains('map-full')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#tab-map').classList.contains('map-full') && $('#sheet').hidden) setMapFull(false); });

  function initMap() {
    if (mapReady) return;
    mapReady = true;
    if (!window.maplibregl) { $('#map').innerHTML = '<div class="empty">Карта не загрузилась (нет интернета). Список залов ниже.</div>'; renderGymList(); return; }
    map = new maplibregl.Map({
      container: 'map', style: mapStyle(),
      center: CITY_C[CITY].slice(0, 2), zoom: CITY_C[CITY][2], minZoom: 4, maxZoom: 19.5,
      attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    // авторские права OSM обязательны по лицензии — прячем в маленькую кнопку «i»
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap' }), 'bottom-left');
    map.on('load', () => { tidyLabels(); $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); });
    // издалека непроверенные залы — маленькие точки, иначе номера закрывают друг друга
    const far = () => $('#map').classList.toggle('far', map.getZoom() < 13);
    map.on('zoom', far); far();
    addMarkers();
    renderGymList();
    if (cityView) cityPins(cityView.pts, cityView.center);
  }
  function addMarkers() {
    Object.values(markers).forEach(m => m.remove()); markers = {};
    GYMS.filter(g => g.lat != null).forEach(g => {
      const el = document.createElement('button');
      el.className = 'pin' + (profile?.gym === g.id ? ' mine' : hasPool(g) ? ' pool' : '') + (g.old ? ' old' : ''); el.dataset.id = g.id; el.title = g.name;
      el.innerHTML = `<span>${NUM[g.id]}</span>`;
      el.addEventListener('click', ev => { ev.stopPropagation(); openGym(g.id); });
      markers[g.id] = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([g.lon, g.lat]).addTo(map);
    });
  }
  // смена города: свой список, номера и точки на карте
  function setCity(c) {
    pickCity(c); store.set('city', CITY);
    filter = null; searchQ = ''; $('#gymSearch').value = ''; renderFilters();
    if (map) { addMarkers(); map.resize(); map.jumpTo({ center: CITY_C[CITY].slice(0, 2), zoom: CITY_C[CITY][2] }); }
    renderGymList(); fillGymSelects();
    if ($('#tab-home').classList.contains('active')) renderHome();
  }
  // Залы другого города на той же карте (только открытые данные OSM — данные Google на нашей карте показывать нельзя).
  // pts = [{id, lat, lon}] — номер на карте = номер в списке; null — вернуть Актобе.
  let cityMarkers = [], cityView = null;
  function cityPins(pts, center) {
    cityView = pts ? { pts, center } : null;
    document.body.classList.toggle('gmap', !!pts);
    if (!map) return;
    cityMarkers.forEach(m => m.remove()); cityMarkers = [];
    Object.values(markers).forEach(m => { m.getElement().style.display = pts ? 'none' : ''; });
    map.resize();
    if (!pts) return;
    pts.forEach((p, i) => {
      const el = document.createElement('button');
      el.className = 'pin' + (profile?.gym === 'g:' + p.id ? ' mine' : ''); el.title = p.name;
      el.innerHTML = `<span>${i + 1}</span>`;
      el.addEventListener('click', ev => { ev.stopPropagation(); Places.open(p.id); });
      cityMarkers.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(map));
    });
    if (pts.length > 1) {
      const b = new maplibregl.LngLatBounds(); pts.forEach(p => b.extend([p.lon, p.lat]));
      map.fitBounds(b, { padding: 50, maxZoom: 14, duration: 0 });
    } else map.jumpTo({ center: pts.length ? [pts[0].lon, pts[0].lat] : [center[2], center[1]], zoom: 13 });
  }
  function flyToCityPin(id) {
    const p = cityView?.pts.find(x => x.id === id); if (!map || !p) return;
    map.flyTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 600 });
  }
  // Подписи только по-русски (без дубля латиницей), без мусорных POI
  // Тёмная тема: та же подробная карта, перекрашенная в тёмные цвета
  function darkify(l) {
    const set = (k, v) => { try { map.setPaintProperty(l.id, k, v); } catch {} };
    const id = l.id;
    if (l.type === 'background') set('background-color', '#111417');
    else if (l.type === 'fill') {
      if (/water/.test(id)) set('fill-color', '#0d1b26');
      else if (/park|wood|grass|landcover/.test(id)) set('fill-color', '#131c16');
      else if (/building/.test(id)) { set('fill-color', '#1c2025'); set('fill-outline-color', '#23282e'); }
      else set('fill-color', '#15181c');
    } else if (l.type === 'line') {
      if (/water|river/.test(id)) set('line-color', '#0d1b26');
      else if (/boundary|admin/.test(id)) set('line-color', '#3a4047');
      else if (/motorway|trunk|primary/.test(id)) set('line-color', /casing/.test(id) ? '#111417' : '#3b434c');
      else if (/casing/.test(id)) set('line-color', '#111417');
      else set('line-color', '#2a3037');
    } else if (l.type === 'symbol') {
      set('text-color', '#b9c1c9'); set('text-halo-color', '#0b0d0f'); set('text-halo-width', 1.3);
    }
  }
  function tidyLabels() {
    const name = ['coalesce', ['get', 'name:ru'], ['get', 'name']];
    for (const l of map.getStyle().layers) {
      if (isDark()) darkify(l);
      if (l.type !== 'symbol') continue;
      if (/poi|housenumber/i.test(l.id)) { map.setLayoutProperty(l.id, 'visibility', 'none'); continue; }
      const tf = map.getLayoutProperty(l.id, 'text-field');
      if (tf && JSON.stringify(tf).includes('name')) map.setLayoutProperty(l.id, 'text-field', name);
    }
  }

  function gymMatches(g) {
    if (filter) { const f = FILTERS.find(x => x[0] === filter); if (f && !f[2](g)) return false; }
    if (searchQ && !(g.name + ' ' + g.address).toLowerCase().includes(searchQ)) return false;
    return true;
  }
  function renderFilters() {
    $('#eqFilter').innerHTML = `<button class="chip ${!filter ? 'on' : ''}" data-f="">Все</button>` +
      FILTERS.map(([k, n]) => `<button class="chip ${filter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('');
  }
  $('#eqFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f || null; renderFilters(); renderGymList();
  });
  $('#gymSearch').addEventListener('input', e => { searchQ = e.target.value.trim().toLowerCase(); renderGymList(); });
  $('#gymSort').addEventListener('change', renderGymList);

  const priceLine = g => g.prices.month ? `от ${fmt(g.prices.month)} ₸/мес` : g.prices.year ? `от ${fmt(g.prices.year)} ₸/год` : 'цена по запросу';
  function renderGymList() {
    const sort = $('#gymSort').value;
    let list = GYMS.filter(gymMatches);
    if (sort === 'cheap') list = list.slice().sort((a, b) => (a.prices.month || 1e9) - (b.prices.month || 1e9));
    if (sort === 'rating') list = list.slice().sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    $('#gymCount').textContent = `${list.length} из ${GYMS.length} залов`;
    const off = list.filter(g => g.lat == null).length;
    $('#gymList').classList.add('stagger');
    $('#gymList').innerHTML = list.length ? list.map((g, i) => `
      <button class="gym" data-id="${esc(g.id)}" style="--i:${Math.min(i, 12)}">
        <span class="num ${g.lat == null ? 'g' : ''}">${NUM[g.id]}</span>
        <span class="meta"><b>${esc(g.name)}${profile?.gym === g.id ? '<span class="mine-badge">мой</span>' : ''}</b>
          <span>${esc(g.address)}</span>
          <span class="badges"><i class="price">${priceLine(g)}</i>${hasPool(g) ? '<i>бассейн</i>' : ''}${hasSauna(g) ? '<i>сауна</i>' : ''}${g.eqKnown ? '<i class="ok">тренажёры известны</i>' : ''}${g.wa ? '<i>WhatsApp</i>' : ''}${g.ig ? '<i>Инстаграм</i>' : ''}${g.old ? '<i class="old">не проверен</i>' : ''}</span></span>
        ${g.rating ? `<span class="rt">★ ${g.rating.toFixed(1)}<small>${g.reviews}</small></span>` : '<span class="rt go">›</span>'}
      </button>`).join('') : '<div class="empty">Ничего не найдено</div>';
    GYMS.forEach(g => { const el = markers[g.id] && markers[g.id].getElement(); if (el) el.classList.toggle('dim', !gymMatches(g)); });
  }
  $('#gymList').addEventListener('click', e => { const b = e.target.closest('.gym'); if (b) openGym(b.dataset.id); });

  // ================= ГЛАВНАЯ =================
  const SVG = (d, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${d}</svg>`;
  const IC = {
    play: '<path d="M8 5v14l11-7z"/>',
    pin: '<path d="M12 21s-7-6.3-7-11.5a7 7 0 0 1 14 0C19 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    spark: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    menu: '<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
  };
  const DUMB = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="29" width="48" height="6" rx="3" fill="#9fb3ff"/><rect x="10" y="18" width="9" height="28" rx="3.5" fill="#2b5cff"/><rect x="45" y="18" width="9" height="28" rx="3.5" fill="#2b5cff"/><rect x="4" y="23" width="6" height="18" rx="3" fill="#ff6b2c"/><rect x="54" y="23" width="6" height="18" rx="3" fill="#ff6b2c"/></svg>';
  const WAVE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 28c6 0 6-5 13-5s7 5 13 5 7-5 13-5 7 5 13 5" fill="none" stroke="#0b8fd0" stroke-width="5" stroke-linecap="round"/><path d="M6 42c6 0 6-5 13-5s7 5 13 5 7-5 13-5 7 5 13 5" fill="none" stroke="#7cc9ee" stroke-width="5" stroke-linecap="round"/></svg>';
  const TICK = [`залы: Актобе, Алматы, Астана, Шымкент`, 'план под твой зал', 'ИИ-тренер', 'питание на бюджет', 'цены и контакты абонементов', 'бассейны и сауны'];
  const TIPS = [
    ['Белок в каждый приём пищи', 'Раздели норму белка на 3–5 приёмов по 25–40 г — так он лучше усваивается.'],
    ['Сон — тоже тренировка', '7–9 часов сна дают больше прогресса, чем лишний подход. Мышцы растут во время отдыха.'],
    ['Прогрессия нагрузки', 'Каждую неделю добавляй 1 повтор или 2,5 кг в базовых упражнениях — это главный двигатель роста.'],
    ['Пей воду', 'Около 30–35 мл на кг веса в день, в тренировочный день — на 0,5–1 л больше.'],
    ['Разминка 5–10 минут', 'Лёгкое кардио и пара разминочных подходов с пустым грифом снижают риск травмы.'],
    ['Бассейн в день отдыха', 'Спокойное плавание 20–30 минут разгружает спину и ускоряет восстановление.'],
    ['Креатин работает', '3–5 г креатина моногидрата в день — одна из самых изученных и безопасных добавок.'],
  ];
  function gymCard(g, i) {
    const pool = hasPool(g);
    return `<button class="gcard" data-gym="${esc(g.id)}" style="--i:${i}">
      <span class="gc-top ${pool ? 'pool' : i % 3 === 2 ? 'o' : ''}">${pool ? WAVE : DUMB}<span class="gc-n">№${NUM[g.id]}</span>${g.rating ? `<span class="gc-r">★ ${g.rating.toFixed(1)}</span>` : ''}</span>
      <span class="gc-b"><b>${esc(g.name)}</b><span>${esc(g.address)}</span>
        <span class="badges"><i class="price">${priceLine(g)}</i>${pool ? '<i>бассейн</i>' : hasSauna(g) ? '<i>сауна</i>' : ''}</span></span>
    </button>`;
  }
  function renderHome() {
    const u = Auth.user();
    const h = new Date().getHours();
    const hi = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
    const date = I18n.date(new Date());
    const t = Nutrition.targets(profile);
    const items = (store.get('diary', {})[today()] || []).map(it => ({ ...it, f: FOODS.find(f => f.id === it.id) })).filter(x => x.f);
    const eatK = items.reduce((a, x) => a + x.f.kcal * x.g / 100, 0), eatP = items.reduce((a, x) => a + x.f.p * x.g / 100, 0);
    const po = store.get('planOpts', null) || { goal: 'mass', days: 3, level: 'beginner', program: 'auto' };
    const g = gymById(profile?.gym);
    let hero;
    if (g) {
      const plan = buildFor(g, po), wk = Log.week();
      const d = plan[wk.done % plan.length];
      hero = `<small>Твой зал</small><h2>${esc(g.name)}</h2>
        <p>${esc(Workout.PROGRAMS[po.program]?.name || 'Программа')} · ${po.days} дн. в неделю · ${esc(Workout.GOALS[po.goal]?.name || '')}</p>
        ${d ? `<div class="hero-ex">${d.items.slice(0, 4).map(x => `<span>${esc(x.name)}</span>`).join('')}</div>` : ''}
        <div class="hero-btns">${Log.active() ? `<button class="btn-w" data-log="resume">Продолжить тренировку ${SVG(IC.arrow)}</button>`
          : d ? `<button class="btn-w" data-hstart="${plan.indexOf(d)}">Начать: день ${d.day} ${SVG(IC.arrow)}</button>` : ''}<button class="btn-w ghosty" data-go="train">План</button></div>`;
    } else {
      hero = `<small>Начни здесь</small><h2>План за 4 шага</h2>
        <p>Ответь на 4 вопроса — получишь тренировки под свой зал и норму калорий.</p>
        <div class="hero-btns"><button class="btn-w" data-quick>Быстрый старт ${SVG(IC.arrow)}</button><button class="btn-w ghosty" data-go="map">Открыть карту</button></div>`;
    }
    const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
    const stats = t ? `
      <button class="hs" data-go="food"><small>Калории</small><b><span class="count" data-to="${Math.round(eatK)}">0</span> <em>/ ${fmt(t.kcal)}</em></b><div class="ring"><div style="width:${pct(eatK, t.kcal)}%"></div></div></button>
      <button class="hs" data-go="food"><small>Белок, г</small><b><span class="count" data-to="${Math.round(eatP)}">0</span> <em>/ ${fmt(t.protein)}</em></b><div class="ring"><div style="width:${pct(eatP, t.protein)}%;background:var(--energy)"></div></div></button>
      <button class="hs" data-go="train"><small>Тренировок</small><b>${po.days} <em>в нед.</em></b><div class="ring"><div style="width:${pct(po.days, 6)}%;background:var(--ok)"></div></div></button>`
      : `<button class="hs" data-quick style="grid-column:1/-1"><small>Твоя норма калорий и белка</small><b style="font-size:16px">Заполни профиль →</b><div class="ring"><div style="width:8%"></div></div></button>`;
    const tip = TIPS[new Date().getDate() % TIPS.length];
    $('#homeWrap').innerHTML = `
      <div class="hello"><div><h1>${hi}${u ? ', ' + esc(u.name.split(' ')[0]) : ''}!</h1><p>${date}</p></div></div>
      <div class="ticker" aria-hidden="true"><div class="ticker-in">${('<span>' + TICK.join('</span><span>') + '</span>').repeat(2)}</div></div>
      <div class="home-grid">
        <div>
          <div class="hero">${hero}</div>
          <div class="home-stats">${stats}</div>
          <div class="sec-h"><h2>Быстрые действия</h2></div>
          <div class="quick">
            <button class="qa" data-go="map"><span class="qi">${SVG(IC.pin)}</span>Залы</button>
            <button class="qa p" data-go="ai"><span class="qi">${SVG(IC.spark)}</span>ИИ-тренер</button>
            <button class="qa o" data-go="food" data-sub="camera"><span class="qi">${SVG(IC.cam)}</span>Фото еды</button>
            <button class="qa g" data-go="food" data-sub="budget"><span class="qi">${SVG(IC.menu)}</span>Меню</button>
          </div>
        </div>
        <div>
          <div class="sec-h"><h2>Совет дня</h2></div>
          <div class="tip"><span class="qi">${SVG(IC.bulb)}</span><div><b>${tip[0]}</b><p>${tip[1]}</p></div></div>
          <button class="ai-cta" data-go="ai"><span class="bot-ava">${SVG(IC.spark)}</span><div><b>Спроси ИИ-тренера</b><span>Программа, питание, техника, восстановление</span></div>${SVG(IC.arrow, 'arr')}</button>
        </div>
      </div>
      ${Log.homeCard()}
      <div class="sec-h"><h2>Популярные залы</h2><button class="link" data-go="map">Все ${GYMS.length} →</button></div>
      <div class="hscroll stagger">${GYMS.slice(0, 8).map(gymCard).join('')}</div>`;
    countUp($('#homeWrap'));
  }
  // Числа «набегают» от 0 до значения
  function countUp(root) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('.count', root).forEach(el => {
      const to = +el.dataset.to || 0;
      if (reduce || !to) { el.textContent = fmt(to); return; }
      const t0 = performance.now(), dur = 900;
      const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  $('#homeWrap').addEventListener('submit', e => { Log.onHomeSubmit(e); });
  $('#homeWrap').addEventListener('click', e => {
    if (Log.onHomeClick(e)) return;
    if (e.target.closest('[data-quick]')) { openQuick(); return; }
    const hs = e.target.closest('[data-hstart]');
    if (hs) { const g = gymById(profile?.gym), po = store.get('planOpts', null) || { goal: 'mass', days: 3, level: 'beginner', program: 'auto' }; Log.start(buildFor(g, po)[+hs.dataset.hstart], { rest: Workout.GOALS[po.goal].rest }); return; }
    const c = e.target.closest('[data-gym]'); if (c) { openGym(c.dataset.gym); return; }
    const b = e.target.closest('[data-go]'); if (!b) return;
    showTab(b.dataset.go);
    if (b.dataset.sub) showFoodSub(b.dataset.sub);
  });

  // ================= КАРТОЧКА ЗАЛА =================
  const waText = g => `Здравствуйте! Нашёл ваш зал «${g.name}» в приложении Fitora. Подскажите, пожалуйста, какие тренажёры у вас есть и актуальные цены на абонементы?`;
  function contactButtons(g) {
    const b = [];
    if (g.wa) b.push(`<a class="cbtn wa" href="https://wa.me/${esc(g.wa)}?text=${encodeURIComponent(waText(g))}" target="_blank" rel="noopener">${ICON.wa}<span>Спросить про тренажёры</span></a>`);
    if (g.phone) b.push(`<a class="cbtn" href="tel:${esc(g.phone)}">${ICON.tel}<span>Позвонить</span></a>`);
    if (g.ig) b.push(`<a class="cbtn ig" href="https://instagram.com/${esc(g.ig)}" target="_blank" rel="noopener">${ICON.ig}<span>Инстаграм</span></a>`);
    if (g.gis) b.push(`<a class="cbtn" href="https://2gis.kz/aktobe/firm/${esc(g.gis)}" target="_blank" rel="noopener">${ICON.map}<span>2GIS</span></a>`);
    else if (g.gmaps) b.push(`<a class="cbtn" href="${esc(g.gmaps)}" target="_blank" rel="noopener">${ICON.map}<span>Google Карты</span></a>`);
    else b.push(`<a class="cbtn" href="https://2gis.kz/${GIS_CITY[g.city] || 'almaty'}/search/${encodeURIComponent(g.name)}" target="_blank" rel="noopener">${ICON.map}<span>Найти в 2GIS</span></a>`);
    if (g.lat != null && !g.gis && !g.gmaps) b.push(`<a class="cbtn" href="https://www.google.com/maps/dir/?api=1&destination=${g.lat},${g.lon}" target="_blank" rel="noopener">${ICON.map}<span>Маршрут</span></a>`);
    return b.length ? `<div class="contacts">${b.join('')}</div>` : '';
  }
  const GIS_CITY = { 'Актобе': 'aktobe', 'Алматы': 'almaty', 'Астана': 'astana', 'Шымкент': 'shymkent' };
  function priceBlock(g) {
    const p = g.prices;
    if (!p.month && !p.year) return `<div class="prices empty-p"><span>Цены не указаны — спроси у зала в WhatsApp или по телефону.</span></div>`;
    return `<div class="prices">
      ${p.month ? `<div><small>Месяц</small><b>от ${fmt(p.month)} ₸</b></div>` : ''}
      ${p.year ? `<div><small>Год</small><b>от ${fmt(p.year)} ₸</b><em>≈ ${fmt(p.year / 12)} ₸/мес</em></div>` : ''}
      <div><small>Разовое</small><b>${typeof p.single === 'number' ? fmt(p.single) + ' ₸' : p.single ? 'можно' : 'нет данных'}</b></div>
    </div><p class="muted small">Минимальные цены${g.src && g.src !== '2GIS' ? ` (источник: ${esc(g.src)})` : ' из 2GIS'}. Скидки, утренние и дневные абонементы — уточняй у зала.</p>`;
  }
  // ссылка «сообщить об ошибке»: WhatsApp владельца (если задан в config.js) или задача на GitHub
  function reportUrl(g) {
    const cfg = window.SHYMYR_CONFIG || {};
    const text = `Fitora: неточные данные о зале «${g.name}» (${g.address}).\nЧто не так: `;
    if (cfg.reportWhatsApp) return 'https://wa.me/' + String(cfg.reportWhatsApp).replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
    return 'https://github.com/Yessengaliyev/fitora/issues/new?title=' + encodeURIComponent('Неточность: ' + g.name) + '&body=' + encodeURIComponent(text);
  }

  function openGym(id) {
    if (String(id).startsWith('g:')) { Places.open(id.slice(2)); return; }
    const g = gymById(id); if (!g) return;
    if (map && g.lat != null && g.city === CITY) map.easeTo({ center: [g.lon, g.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 600 });
    const eq = gymEq(g);
    const u = userEq[g.id] || { add: [], remove: [] };
    const groups = {};
    eq.forEach(k => { const e = EQ[k]; if (e && e.group !== 'amenity') (groups[e.group] = groups[e.group] || []).push(k); });
    const known = g.eqKnown || hasUserEq(g);
    const groupHtml = Object.keys(window.EQ_GROUPS).filter(gr => groups[gr]).map(gr => `
      <div class="eq-group"><h4>${window.EQ_GROUPS[gr]}</h4>
        <div class="tags">${groups[gr].map(k => `<span class="tag ${u.add.includes(k) ? 'user' : ''}">${EQ[k].name}</span>`).join('')}</div>
      </div>`).join('');
    const amen = [...eq].filter(k => EQ[k]?.group === 'amenity' && !['pool', 'sauna', 'massage', 'solarium'].includes(k));
    const relax = ['pool', 'sauna', 'massage', 'solarium'].filter(k => eq.has(k));
    const editTags = Object.keys(EQ).map(k => `<button class="tag btn ${eq.has(k) ? 'on' : ''}" data-eq="${k}">${EQ[k].name}</button>`).join('');
    const isMine = profile?.gym === g.id;

    $('#sheetContent').innerHTML = `
      <h2>${esc(g.name)}</h2>
      <div class="muted small">${[esc(g.vibe), g.rating ? `<span style="color:var(--warn)">★ ${g.rating.toFixed(1)}</span> · ${g.reviews} отзывов в ${esc(g.src)}` : ''].filter(Boolean).join(' · ')}</div>
      ${g.photo ? `<img class="gym-photo" src="${esc(g.photo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      ${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}
      ${contactButtons(g)}
      <div class="kv">
        <span>${ICON.map}</span><span>${esc(g.address || 'адрес уточняй у зала')}</span>
        ${g.hours ? `<span><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7z"/></svg></span><span>${esc(g.hours)}</span>` : ''}
        ${g.site ? `<span><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4H4.3zm.8 2h3a15.7 15.7 0 0 0 1.3 3.6A8 8 0 0 1 5.1 16zM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.4 6.7 8 8zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6zm1.8-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4h-3.4z"/></svg></span><a href="${esc(g.site)}" target="_blank" rel="noopener">${esc(g.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
      </div>
      <h3 class="sec">Абонементы</h3>
      ${priceBlock(g)}
      ${relax.length ? `<h3 class="sec">Отдых и восстановление</h3>
        <div class="relax">${relax.map(k => `<span>${EQ[k].name}${k === 'pool' && g.pool ? ` · ${esc(g.pool)}` : ''}</span>`).join('')}</div>
        <p class="muted small">Бассейн и сауна — не для тренировки, а для отдыха: плавай спокойно в день отдыха, в сауну — после силовой.</p>` : ''}
      ${g.services.length ? `<h3 class="sec">Услуги</h3><div class="tags">${g.services.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
      <h3 class="sec">Тренажёры</h3>
      ${known ? `${g.ai ? `<div class="ai-box"><b>ИИ посмотрел фото зала:</b> ${esc(g.ai)}</div>` : ''}${groupHtml}`
        : `<div class="unknown-eq"><b>Тренажёры этого зала пока не знаем.</b> Посмотри фото в инстаграме зала или спроси в WhatsApp — кнопка выше. А если уже был там — отметь, что есть, и план подстроится.</div>`}
      ${amen.length ? `<div class="eq-group"><h4>Удобства</h4><div class="tags">${amen.map(k => `<span class="tag">${EQ[k].name}</span>`).join('')}</div></div>` : ''}
      <div class="row" style="margin-top:14px">
        <button class="primary" data-act="plan">План под этот зал</button>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="ghost" data-act="mine">${isMine ? '✓ Мой зал' : 'Это мой зал'}</button>
        <button class="ghost" data-act="ask">Спросить ИИ-тренера</button>
      </div>
      <details class="edit" ${known ? '' : 'open'}><summary>${known ? 'ИИ ошибся? Отметь, что есть в зале' : 'Отметь тренажёры, которые есть в зале'}</summary>
        <p class="muted small">Нажимай, чтобы добавить или убрать. Правки сохраняются на твоём устройстве и сразу учитываются в плане.</p>
        <div class="tags">${editTags}</div>
      </details>
      <a class="report" href="${reportUrl(g)}" target="_blank" rel="noopener">Цена, график или телефон неверные? Сообщить</a>`;
    $('#sheet').hidden = false;
    $('#sheet').dataset.gym = g.id;
    $('#sheet').dataset.mode = 'gym';
  }

  $('#sheet').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { closeSheet(); return; }
    const mode = $('#sheet').dataset.mode;
    if (mode === 'food') return onFoodSheet(e);
    if (mode === 'pick') return;
    const id = $('#sheet').dataset.gym, g = gymById(id);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'plan') { $('#planGym').value = id; planTouched = true; closeSheet(); showTab('train'); return; }
    if (act === 'ask') { closeSheet(); $('#planGym').value = id; showTab('ai'); sendChat(`Составь программу под зал ${g.name}`); return; }
    if (act === 'mine') {
      profile = { ...(profile || {}), gym: id }; store.set('profile', profile);
      fillGymSelects(); renderGymList(); openGym(id); toast('Сохранил: ' + g.name); return;
    }
    const t = e.target.closest('[data-eq]');
    if (t) {
      const k = t.dataset.eq;
      const u = userEq[id] || { add: [], remove: [] };
      const base = g.eq.includes(k), has = gymEq(g).has(k);
      if (has) { if (base) u.remove.push(k); else u.add = u.add.filter(x => x !== k); }
      else { if (base) u.remove = u.remove.filter(x => x !== k); else u.add.push(k); }
      userEq[id] = u; store.set('userEq', userEq);
      t.classList.toggle('on', !has);
      renderGymList();
    }
  });
  const closeSheet = () => { $('#sheet').hidden = true; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  // ================= ПЛАН ТРЕНИРОВКИ =================
  $('#planProgram').innerHTML = Object.entries(Workout.PROGRAMS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
  let planTouched = false;
  // одинаковые названия в одном городе (сети) различаем по адресу
  const nameKey = g => g.city + '|' + g.name.toLowerCase();
  const nameCount = ALL.reduce((m, g) => (m[nameKey(g)] = (m[nameKey(g)] || 0) + 1, m), {});
  const gymLabel = g => nameCount[nameKey(g)] > 1 && g.address ? `${g.name} · ${g.address}` : g.name;
  function fillGymSelects() {
    const ex = Object.values(Places.extra);
    const cities = [CITY, ...Object.keys(CITY_C).filter(c => c !== CITY)];
    const opts = cities.map(c => `<optgroup label="${c}">` + ALL.filter(g => g.city === c).sort((a, b) => (NUM[a.id] || 999) - (NUM[b.id] || 999) || a.name.localeCompare(b.name))
      .map(g => `<option value="${esc(g.id)}">${esc(gymLabel(g))}</option>`).join('') + '</optgroup>').join('') +
      '<option value="typical">Моего зала нет в списке</option>' +
      (ex.length ? '<optgroup label="Сохранённые">' + ex.map(g => `<option value="${esc(g.id)}">${esc(g.name)} · ${esc(g.city)}</option>`).join('') + '</optgroup>' : '');
    const pg = $('#planGym'), cur = pg.value;
    // зал не выбран — ничего не подставляем, план попросит выбрать
    pg.innerHTML = '<option value="">— выбери зал —</option>' + opts; pg.value = (planTouched && cur) || profile?.gym || cur || '';
    if (pg.selectedIndex < 0) pg.value = '';
    $('#profileGym').innerHTML = '<option value="">— не выбран —</option>' + opts;
    $('#profileGym').value = profile?.gym || '';
  }
  const buildFor = (g, o) => Workout.buildPlan({ eqList: [...planEq(g)], goal: o.goal, days: o.days, level: o.level, program: o.program, dur: o.dur || 60, wish: o.wish || '' });

  function planHtml(plan, g, o) {
    const G = Workout.GOALS[o.goal];
    const sets = o.level === 'beginner' ? Math.max(2, G.sets - 1) : G.sets;
    const known = g.eqKnown || hasUserEq(g);
    const typical = g.id === 'typical';
    const head = (plan.wish.length ? `<div class="card wish-card"><b>Учёл пожелания:</b> ${plan.wish.map(esc).join(' · ')}</div>`
        : o.wish ? `<div class="card wish-card"><b>Не всё понял в пожеланиях.</b> <span class="muted">Напиши проще (например «больше на руки», «болит спина») или спроси ИИ-тренера ниже.</span></div>` : '') +
      (known ? '' : typical ? `<div class="card warn-card"><b>План под обычную качалку.</b> <span class="muted">Найдёшь свой зал в списке — выбери его, и упражнения подстроятся.</span></div>`
        : `<div class="card warn-card"><b>Тренажёры зала пока неизвестны.</b> <span class="muted">План собран под типичную качалку. Спроси у зала в WhatsApp или отметь тренажёры в карточке зала — план обновится.</span></div>`);
    const dayBody = d => d.items.map(x => `
          <div class="ex">
            <b>${esc(x.name)}</b><span class="sr">${x.sets}×${x.reps}</span>
            <span class="mus">${esc(x.muscle)}</span>
          </div>`).join('') + d.extra.map(t => `<p class="note">+ ${esc(t)}</p>`).join('');
    const wk = Log.week(), now = wk.done % plan.length, d0 = plan[now];
    const label = wk.done >= plan.length ? 'План на неделю выполнен. Дальше' : wk.days.has(today()) ? 'Сегодня уже тренировался. Следующая' : 'Сегодня';
    const first = `
      <div class="day today">
        <small class="day-l">${label}</small>
        <div class="day-h"><h3>День ${d0.day}: ${d0.title}</h3><span>${d0.items.length} упр. · ~${d0.min} мин</span></div>
        ${Log.active() ? '<button class="primary wide" data-resume>Продолжить тренировку</button>'
          : `<button class="primary wide start-main" data-start="${now}">${SVG(IC.play)} Начать тренировку</button>`}
        ${dayBody(d0)}
        <p class="note">${G.name}: ${sets} подхода × ${G.reps}, отдых ${G.rest}.</p>
      </div>`;
    const rest = plan.filter((_, i) => i !== now).map(d => `
      <details class="day day-more">
        <summary class="day-h"><h3>День ${d.day}: ${d.title}</h3><span>${d.items.length} упр. · ~${d.min} мин</span></summary>
        <button class="primary small start-btn" data-start="${d.day - 1}">${SVG(IC.play)} Начать тренировку</button>
        ${dayBody(d)}
      </details>`).join('');
    const days = first + head + (rest ? `<h2 class="more-h">Остальные дни</h2>` + rest : '');
    const relax = (hasPool(g) || hasSauna(g)) ? `<div class="card relax-card"><b>Отдых в этом зале</b><p class="muted small" style="margin:4px 0 0">${
      [hasPool(g) && 'Бассейн: 20–30 минут спокойного плавания в день отдыха — разгружает спину и суставы.', hasSauna(g) && 'Сауна: после тренировки 2–3 захода по 8–12 минут, пей воду. Перед тренировкой не надо.'].filter(Boolean).join(' ')}</p></div>` : '';
    return days + relax;
  }

  function renderPlan() {
    const g = gymById($('#planGym').value);
    if (!g) { // без зала план не строим — сначала спрашиваем зал
      lastPlan = null; $('#planTop').innerHTML = ''; $('#planSet').hidden = true;
      $('#planOut').innerHTML = `<div class="card ask-gym"><span class="qi">${SVG(IC.pin)}</span><h2>Сначала выбери зал</h2>
        <p class="muted">Упражнения зависят от того, какие тренажёры есть в твоём зале.</p>
        <button class="primary wide" data-pick>Выбрать зал</button>
        <button class="ghost wide" data-typical>Моего зала нет в списке</button></div>`;
      return;
    }
    const o = { goal: $('#planGoal').value, days: +$('#planDays').value, level: $('#planLevel').value, program: $('#planProgram').value, dur: +$('#planDur').value, wish: $('#planWish').value.trim() };
    store.set('planOpts', o);
    const plan = buildFor(g, o);
    lastPlan = { plan, rest: Workout.GOALS[o.goal].rest };
    const open = !$('#planSet').hidden;
    $('#planTop').innerHTML = `<div class="card plan-sum"><div><b>${esc(g.name)}</b><span><i>${esc(Workout.GOALS[o.goal].name)}</i> · <i>${o.days} дн. в неделю</i></span></div>
      <button type="button" class="ghost small" id="planEdit" aria-expanded="${open}">${open ? 'Готово' : 'Изменить'}</button></div>`;
    $('#planEdit').onclick = () => { $('#planSet').hidden = !$('#planSet').hidden; renderPlan(); };
    $('#planOut').innerHTML = planHtml(plan, g, o) +
      `<button class="ghost wide" id="planAsk">${o.wish ? 'Обсудить пожелания с ИИ-тренером' : 'Спросить ИИ-тренера про этот план'}</button>
       <p class="muted small">Разминка 5–10 минут перед каждой тренировкой. Вес подбирай так, чтобы последние 1–2 повторения давались тяжело, но с правильной техникой. Боль в суставах — повод остановиться.</p>`;
    $('#planAsk').onclick = () => { showTab('ai'); sendChat(o.wish ? `Мои пожелания к плану тренировок: «${o.wish}». Как лучше построить тренировки и что учесть?` : 'Фулбоди или сплит? Что мне лучше подходит'); };
  }
  ['#planGym', '#planGoal', '#planDays', '#planLevel', '#planProgram', '#planDur'].forEach(s => $(s).addEventListener('change', renderPlan));
  let wishT = 0;
  $('#planWish').addEventListener('input', () => { clearTimeout(wishT); wishT = setTimeout(renderPlan, 500); });
  const WISH_EX = ['больше на ягодицы', 'больше на руки', 'больше на грудь', 'пресс', 'болит колено', 'болит спина', 'без становой', 'без кардио'];
  $('#wishChips').innerHTML = WISH_EX.map(w => `<button type="button" class="chip" data-wish="${w}">+ ${w}</button>`).join('');
  $('#wishChips').addEventListener('click', e => {
    const b = e.target.closest('[data-wish]'); if (!b) return;
    const el = $('#planWish'), v = el.value.trim();
    if (!v.includes(b.dataset.wish)) el.value = v ? v + ', ' + b.dataset.wish : b.dataset.wish;
    renderPlan();
  });
  $('#planGym').addEventListener('change', () => { planTouched = true; });
  let lastPlan = null;

  // ================= ВЫБОР ЗАЛА (план и быстрый старт) =================
  // el — контейнер, onPick(id) — что сделать с выбранным залом
  function gymPicker(el, sel, onPick) {
    let q = '';
    el.innerHTML = `<label>Город<select class="gp-city">${Object.keys(CITY_C).map(c => `<option ${c === CITY ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <input class="gp-q" type="search" placeholder="Поиск зала или адреса…" autocomplete="off">
      <div class="gp-list"></div>
      <button type="button" class="ghost wide gp-none ${sel === 'typical' ? 'on' : ''}" data-gp="typical">Моего зала нет в списке</button>`;
    const draw = () => {
      const all = GYMS.filter(g => !q || (g.name + ' ' + g.address).toLowerCase().includes(q));
      const list = all.slice(0, 40);
      $('.gp-list', el).innerHTML = list.map(g => `<button type="button" class="gp ${sel === g.id ? 'on' : ''}" data-gp="${esc(g.id)}"><b>${esc(g.name)}</b><span>${esc(g.address)}</span>${g.old ? '<em class="gp-old">не проверен</em>' : ''}</button>`).join('')
        + (all.length > list.length ? '<p class="muted small">Впиши название или улицу — покажу остальные.</p>' : '') || '<div class="empty">Ничего не найдено</div>';
    };
    $('.gp-city', el).onchange = e => { q = ''; $('.gp-q', el).value = ''; $('#citySel').value = e.target.value; setCity(e.target.value); draw(); };
    $('.gp-q', el).oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
    el.onclick = e => {
      const b = e.target.closest('[data-gp]'); if (!b) return;
      sel = b.dataset.gp; $$('[data-gp]', el).forEach(x => x.classList.toggle('on', x.dataset.gp === sel)); onPick(sel);
    };
    draw();
  }
  function openGymPick() {
    $('#sheetContent').innerHTML = '<h2>Выбери зал</h2><div id="gpBox"></div>';
    $('#sheet').dataset.mode = 'pick'; $('#sheet').hidden = false;
    gymPicker($('#gpBox'), profile?.gym, id => { closeSheet(); setMyGym(id); renderPlan(); toast('Сохранил: ' + gymById(id).name); });
  }

  // ================= БЫСТРЫЙ СТАРТ =================
  let Q = null;
  const Q_GOALS = [['mass', 'Набрать массу', 'Больше мышц и веса'], ['cut', 'Похудеть', 'Убрать лишнее, сохранить мышцы'], ['keep', 'Быть в форме', 'Тонус и здоровье']];
  function quickNeeded() { return !profile?.weight && !store.get('quickSkip', false); }
  // Первый вход: показываем сами. После входа через Google сначала ждём облако, чтобы не затереть сохранённые данные.
  function maybeQuick() {
    if (Q || !$('#auth').hidden || !quickNeeded() || Log.active()) return;
    const u = Auth.user();
    if (!u && !Auth.isGuest()) return;
    if (u?.via === 'google' && Sync.enabled && Sync.status() !== 'ok') return;
    openQuick();
  }
  function openQuick() {
    Q = { step: 1, goal: profile?.goal || '', sex: profile?.sex || '', age: profile?.age || '', height: profile?.height || '', weight: profile?.weight || '', gym: profile?.gym || '', days: store.get('planOpts', null)?.days || 3 };
    $('#quick').hidden = false; renderQuick();
  }
  function closeQuick() { Q = null; $('#quick').hidden = true; }
  function renderQuick() {
    const body = $('#quickBody'), n = Q.step;
    $('#toast').hidden = true;
    $('#quickBar').style.width = Math.min(n, 4) * 25 + '%';
    $('#quickStep').textContent = n <= 4 ? `Шаг ${n} из 4` : 'Готово';
    $('#quickBack').style.visibility = n > 1 && n <= 4 ? '' : 'hidden';
    $('#quickSkip').style.visibility = n <= 4 ? '' : 'hidden';
    $('#quickNext').textContent = n > 4 ? 'Начать тренировку' : 'Дальше';
    $('#quickHome').hidden = n <= 4;
    body.onclick = null; body.scrollTop = 0;
    if (n === 1) {
      body.innerHTML = `<h1>Какая у тебя цель?</h1><div class="qz-opts">${Q_GOALS.map(([k, t, d]) => `<button type="button" class="qz-opt ${Q.goal === k ? 'on' : ''}" data-goal="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>`;
      body.onclick = e => { const b = e.target.closest('[data-goal]'); if (!b) return; Q.goal = b.dataset.goal; Q.step = 2; renderQuick(); };
    } else if (n === 2) {
      body.innerHTML = `<h1>Расскажи о себе</h1><p class="muted">Нужно, чтобы посчитать твою норму калорий и белка.</p>
        <div class="seg qz-sex" role="group" aria-label="Пол"><button type="button" data-sex="m" class="${Q.sex === 'm' ? 'on' : ''}">Мужчина</button><button type="button" data-sex="f" class="${Q.sex === 'f' ? 'on' : ''}">Женщина</button></div>
        <label>Возраст<input data-q="age" type="number" inputmode="numeric" min="12" max="90" value="${esc(Q.age)}"></label>
        <div class="grid2"><label>Рост, см<input data-q="height" type="number" inputmode="numeric" min="120" max="230" value="${esc(Q.height)}"></label>
        <label>Вес, кг<input data-q="weight" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${esc(Q.weight)}"></label></div>`;
      body.onclick = e => { const b = e.target.closest('[data-sex]'); if (!b) return; Q.sex = b.dataset.sex; $$('[data-sex]', body).forEach(x => x.classList.toggle('on', x === b)); };
      $$('[data-q]', body).forEach(i => (i.oninput = () => { Q[i.dataset.q] = i.value; }));
    } else if (n === 3) {
      body.innerHTML = `<h1>Где занимаешься?</h1><p class="muted">Подберу упражнения под твой зал.</p><div id="qzGym"></div>`;
      gymPicker($('#qzGym'), Q.gym, id => { Q.gym = id; });
    } else if (n === 4) {
      body.innerHTML = `<h1>Сколько дней в неделю?</h1><p class="muted">Новичку хватает трёх. Потом можно поменять.</p>
        <div class="qz-days">${[2, 3, 4, 5, 6].map(d => `<button type="button" class="${Q.days === d ? 'on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>`;
      body.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; Q.days = +b.dataset.d; $$('[data-d]', body).forEach(x => x.classList.toggle('on', x === b)); };
    } else {
      const t = Nutrition.targets(profile), g = gymById(profile.gym), po = store.get('planOpts', null), d = buildFor(g, po)[0];
      body.innerHTML = `<h1>План готов</h1>
        <div class="card"><div class="muted small">Твоя норма в день</div><div class="big">${fmt(t.kcal)} ккал</div>
          <div class="stats" style="margin-top:10px"><div><b class="mP">${t.protein}</b><span>белки, г</span></div><div><b class="mF">${t.fat}</b><span>жиры, г</span></div><div><b class="mC">${t.carbs}</b><span>углев., г</span></div></div></div>
        <div class="card"><div class="muted small">Первая тренировка</div><h3>${esc(d.title)}</h3><p class="muted small">${esc(g.name)}</p>${d.items.map(x => `<div class="ex"><b>${esc(x.name)}</b><span class="sr">${x.sets}×${x.reps}</span></div>`).join('')}</div>`;
      Q.start = () => Log.start(d, { rest: Workout.GOALS[po.goal].rest });
    }
  }
  $('#quickNext').addEventListener('click', () => {
    const bad = (v, a, b) => !(+v >= a && +v <= b);
    if (Q.step > 4) { const go = Q.start; closeQuick(); showTab('home'); go(); renderHome(); return; }
    if (Q.step === 1 && !Q.goal) return toast('Выбери цель');
    if (Q.step === 2) {
      if (!Q.sex) return toast('Выбери: мужчина или женщина');
      if (bad(Q.age, 12, 90)) return toast('Впиши возраст от 12 до 90');
      if (bad(Q.height, 120, 230)) return toast('Впиши рост от 120 до 230 см');
      if (bad(Q.weight, 30, 250)) return toast('Впиши вес от 30 до 250 кг');
    }
    if (Q.step === 3 && !Q.gym) return toast('Выбери зал или нажми «Моего зала нет в списке»');
    if (Q.step === 4) saveQuick();
    Q.step++; renderQuick();
  });
  $('#quickHome').addEventListener('click', () => { closeQuick(); showTab('home'); });
  $('#quickBack').addEventListener('click', () => { Q.step--; renderQuick(); });
  $('#quickSkip').addEventListener('click', () => { store.set('quickSkip', true); closeQuick(); });
  function saveQuick() {
    const old = store.get('planOpts', null) || {};
    profile = { activity: 'light', ...(profile || {}), sex: Q.sex, age: +Q.age, height: +Q.height, weight: +Q.weight, goal: Q.goal, gym: Q.gym };
    const goal = { mass: 'mass', cut: 'cut', keep: 'tone' }[Q.goal];
    store.set('planOpts', { level: 'beginner', program: 'auto', dur: 60, wish: '', ...old, goal, days: Q.days });
    applyPlanOpts(); setMyGym(Q.gym); renderProfileOut(); budgetNote();
  }
  function setMyGym(id) {
    profile = { ...(profile || {}), gym: id }; store.set('profile', profile);
    planTouched = false; fillGymSelects(); fillProfileForm(); renderGymList(); if (map) addMarkers();
  }
  $('#planOut').addEventListener('click', e => {
    if (e.target.closest('[data-pick]')) { openGymPick(); return; }
    if (e.target.closest('[data-typical]')) { setMyGym('typical'); renderPlan(); return; }
    if (e.target.closest('[data-resume]')) { Log.open(); return; }
    const b = e.target.closest('[data-start]'); if (!b || !lastPlan) return;
    Log.start(lastPlan.plan[+b.dataset.start], { rest: lastPlan.rest }); renderPlan();
  });

  // ================= ИИ-ТРЕНЕР =================
  let chat = store.get('chat', []);
  function coachCtx() {
    const g = gymById($('#planGym').value) || gymById(profile?.gym) || null;
    const po = store.get('planOpts', {});
    const u = Auth.user();
    return {
      profile, targets: Nutrition.targets(profile), gym: g && { ...g, eq: [...gymEq(g)], eqKnown: g.eqKnown || hasUserEq(g) },
      gyms: GYMS.map(x => ({ name: x.name, eq: [...gymEq(x)] })), level: po.level, days: po.days,
      goal: po.goal || ({ mass: 'mass', cut: 'cut', keep: 'tone' }[profile?.goal]), user: u?.name,
      buildPlan: o => buildFor(gymById(g?.id) || TYPICAL_GYM, o),
    };
  }
  function renderBlock(b, i) {
    if (b.t === 'text') return `<p>${md(b.v)}</p>`;
    if (b.t === 'action') return `<button class="ghost small" data-chat-act="${esc(b.v)}">${esc(b.label)}</button>`;
    if (b.t === 'plan') return `<div class="chat-plan">${b.plan.map(d => `<div class="cp-day"><b>День ${d.day}: ${esc(d.title)}</b>${d.items.map(x => `<span>${esc(x.name)} <em>${x.sets}×${x.reps}</em></span>`).join('')}</div>`).join('')}
      <button class="primary small" data-use-plan='${esc(JSON.stringify(b.opts))}'>Сделать моим планом</button></div>`;
    return '';
  }
  function renderChat() {
    const ctx = coachCtx();
    $('#aiCtx').textContent = [ctx.gym ? 'зал: ' + ctx.gym.name : 'зал не выбран', profile?.weight ? `${profile.weight} кг` : 'профиль не заполнен'].join(' · ');
    const log = $('#chatLog');
    log.innerHTML = (chat.length ? '' : `<div class="msg bot"><p>Привет${Auth.user() ? ', ' + esc(Auth.user().name.split(' ')[0]) : ''}! Я ИИ-тренер Fitora. Составлю программу под тренажёры твоего зала (фулбоди, сплит, верх/низ, пуш/пул/ноги), посчитаю калории и белок, подскажу по технике, питанию и восстановлению.</p></div>`) +
      chat.map(m => m.role === 'user' ? `<div class="msg me"><p>${esc(m.text)}</p></div>` : `<div class="msg bot">${m.blocks.map(renderBlock).join('')}</div>`).join('');
    $('#chatChips').innerHTML = Coach.SUGGEST.map(s => `<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('');
    log.scrollTop = log.scrollHeight;
  }
  async function sendChat(text) {
    text = text.trim(); if (!text) return;
    chat.push({ role: 'user', text });
    renderChat();
    const log = $('#chatLog');
    log.insertAdjacentHTML('beforeend', '<div class="msg bot typing"><i></i><i></i><i></i></div>');
    log.scrollTop = log.scrollHeight;
    const history = chat.slice(-10).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || m.blocks.filter(b => b.t === 'text').map(b => b.v).join('\n') }));
    const [blocks] = await Promise.all([Coach.reply(text, coachCtx(), history.slice(0, -1)), new Promise(r => setTimeout(r, 450))]);
    chat.push({ role: 'bot', blocks });
    chat = chat.slice(-40); store.set('chat', chat);
    renderChat();
  }
  $('#chatForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#chatIn').value; $('#chatIn').value = ''; sendChat(v); });
  $('#chatChips').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) sendChat(b.dataset.q); });
  $('#aiClear').addEventListener('click', () => { chat = []; store.set('chat', chat); renderChat(); });
  $('#chatLog').addEventListener('click', e => {
    const u = e.target.closest('[data-use-plan]');
    if (u) {
      const o = JSON.parse(u.dataset.usePlan);
      $('#planGoal').value = o.goal; $('#planDays').value = o.days; $('#planLevel').value = o.level; $('#planProgram').value = o.program;
      showTab('train'); toast('План сохранён'); return;
    }
    const a = e.target.closest('[data-chat-act]');
    if (a && a.dataset.chatAct === 'profile') showTab('me');
  });

  // ================= ПИТАНИЕ =================
  function showFoodSub(v) {
    $$('#foodSeg button').forEach(x => x.classList.toggle('on', x.dataset.v === v));
    $$('.sub').forEach(s => s.classList.toggle('on', s.id === 'food-' + v));
    if (v === 'today') renderToday();
    if (v === 'catalog') renderFoods();
    if (v === 'budget') budgetNote();
    if (v === 'camera') renderCamPick();
  }
  $('#foodSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showFoodSub(b.dataset.v); });
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => { showFoodSub(b.dataset.goto); if (b.hasAttribute('data-find')) setTimeout(() => { $('#camSearch').scrollIntoView({ block: 'center' }); $('#camSearch').focus(); }, 50); }));

  const ava = (f, cls = '') => `<img class="ava ${cls}" src="${foodImg(f)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;

  // --- каталог ---
  let foodCat = 'all', foodQ = '';
  function renderFoodCats() {
    $('#foodCats').innerHTML = Object.entries(window.FOOD_CATS).map(([k, n]) => {
      const sample = k === 'all' ? null : FOODS.find(f => f.cat === k);
      return `<button class="chip cat ${foodCat === k ? 'on' : ''}" data-c="${k}">${sample ? `<img src="${foodImg(sample)}" alt="" loading="lazy">` : ''}${n}</button>`;
    }).join('');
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
      <div class="fcard">
        <div class="fava">${ava(f)}</div>
        <div class="fbody">
          <b>${esc(f.name)}</b>
          <div class="kcal">${f.kcal} ккал <small>на 100 г</small></div>
          <div class="macros"><span><i class="mP">Б</i> ${f.p}</span><span><i class="mF">Ж</i> ${f.f}</span><span><i class="mC">У</i> ${f.c}</span></div>
          <div class="price">~${fmt(f.price)} ₸ / ${f.pack >= 1000 ? f.pack / 1000 + ' кг' : f.pack + ' г'}</div>
          ${f.p >= 5 && f.cat !== 'dish' ? `<div class="ppt">${Nutrition.proteinPer100tg(f).toFixed(1)} г белка за 100 ₸</div>` : ''}
          <div class="where">${esc(f.where)}</div>
        </div>
        <button class="add" data-add="${f.id}" aria-label="Добавить в дневник">+</button>
      </div>`).join('') || '<div class="empty">Ничего не найдено</div>';
  }
  $('#foodList').addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) openFoodSheet(b.dataset.add); });

  // --- окно «сколько граммов» ---
  let pendingPhoto = null, editT = null;
  const dayList = () => { const d = store.get('diary', {}); return { d, arr: (d[today()] = d[today()] || []) }; };
  function openFoodSheet(id, photo = null, grams = null, edit = null) {
    const f = FOODS.find(x => x.id === id); if (!f) return;
    pendingPhoto = photo; editT = edit;
    $('#sheetContent').innerHTML = `
      <div class="fs-head">${ava(f, 'big')}<div><h2>${esc(f.name)}</h2><div class="muted small">${f.kcal} ккал · Б ${f.p} · Ж ${f.f} · У ${f.c} на 100 г</div></div></div>
      <label>Сколько граммов<input id="fsGrams" type="number" min="1" max="3000" value="${grams || f.portion}" inputmode="numeric"></label>
      <div class="chips">${[...new Set([f.portion, 50, 100, 150, 200, 300])].sort((a, b) => a - b).map(g => `<button class="chip" data-g="${g}">${g} г</button>`).join('')}</div>
      <div id="fsCalc" class="fs-calc"></div>
      <button class="primary" data-food-add="${f.id}">${edit ? 'Сохранить' : 'Записать в «Мой день»'}</button>`;
    $('#sheet').dataset.mode = 'food';
    $('#sheet').hidden = false;
    const calc = () => { const g = +$('#fsGrams').value || 0; $('#fsCalc').innerHTML = `<b>${fmt(f.kcal * g / 100)} ккал</b> · Б ${fmt(f.p * g / 100)} · Ж ${fmt(f.f * g / 100)} · У ${fmt(f.c * g / 100)}`; };
    $('#fsGrams').addEventListener('input', calc); calc();
  }
  function onFoodSheet(e) {
    const g = e.target.closest('[data-g]');
    if (g) { $('#fsGrams').value = g.dataset.g; $('#fsGrams').dispatchEvent(new Event('input')); return; }
    const a = e.target.closest('[data-food-add]');
    if (a) {
      const f = FOODS.find(x => x.id === a.dataset.foodAdd), grams = +$('#fsGrams').value;
      if (!grams || grams <= 0) return;
      const { d, arr } = dayList();
      if (editT) { const it = arr.find(x => x.t === editT); if (it) it.g = grams; store.set('diary', d); closeSheet(); editT = null; renderToday(); renderAuto(); return; }
      arr.push({ id: f.id, g: grams, ph: pendingPhoto || undefined, t: Date.now() });
      store.set('diary', d); closeSheet(); toast(`Записано: ${f.name}, ${grams} г`);
      if (pendingPhoto) { pendingPhoto = null; resetCam(); }
      if ($('#food-camera').classList.contains('on') || $('#food-catalog').classList.contains('on')) $('#camSearch').value = '';
      showFoodSub('today');
    }
  }

  // --- сегодня ---
  function bar(label, val, max, color) {
    const pct = max ? Math.min(100, (val / max) * 100) : 0;
    return `<div><div class="bar-l"><span>${label}</span><span>${fmt(val)} / ${fmt(max)}</span></div><div class="bar"><div style="width:${pct}%;background:${color}"></div></div></div>`;
  }
  const mealOf = t => { const h = new Date(t).getHours(); return h < 11 ? 'Завтрак' : h < 16 ? 'Обед' : 'Ужин'; };
  const kcalOf = x => x.f.kcal * x.g / 100;
  function diaryRow(x) {
    return `<div class="diary-item">${x.ph ? `<img class="ava ph" src="${x.ph}" alt="">` : ava(x.f)}
      <button class="di-name" data-edit="${x.t}">${esc(x.f.name)}<small>${x.g} г · Б ${fmt(x.f.p * x.g / 100)} · изменить</small></button>
      <span class="di-k">${fmt(kcalOf(x))} ккал</span><button class="di-del" data-del="${x.t}" aria-label="Удалить">✕</button></div>`;
  }
  function renderToday() {
    const t = Nutrition.targets(profile);
    const items = (store.get('diary', {})[today()] || []).map(it => ({ ...it, f: FOODS.find(f => f.id === it.id) })).filter(x => x.f);
    const sum = items.reduce((a, x) => ({ k: a.k + kcalOf(x), p: a.p + x.f.p * x.g / 100, f: a.f + x.f.f * x.g / 100, c: a.c + x.f.c * x.g / 100 }), { k: 0, p: 0, f: 0, c: 0 });
    if (t) {
      const left = Math.round(t.kcal - sum.k), pLeft = Math.round(t.protein - sum.p);
      $('#todayTargets').innerHTML = `
      <div class="card day-sum">
        <div class="ds-top"><div><div class="ds-big ${left < 0 ? 'over' : ''}">${fmt(Math.abs(left))}</div>
          <div class="muted small">${left >= 0 ? 'ккал ещё можно съесть сегодня' : 'ккал сверх нормы'}</div></div>
          <div class="ds-of"><b>${fmt(sum.k)}</b><span>съедено из ${fmt(t.kcal)}</span></div></div>
        <div class="bar big"><div style="width:${Math.min(100, sum.k / t.kcal * 100)}%;background:${left < 0 ? 'var(--warn)' : 'var(--accent)'}"></div></div>
        <div class="bars bars3">
          ${bar('Белок, г', sum.p, t.protein, 'var(--p)')}
          ${bar('Жиры, г', sum.f, t.fat, 'var(--f)')}
          ${bar('Углеводы, г', sum.c, t.carbs, 'var(--c)')}
        </div>
        <p class="muted small ds-tip">${!items.length ? 'Добавь первый приём пищи — фото или поиском.' : pLeft > 15 ? `Белка добрать ещё ${pLeft} г — например, ${Math.round(pLeft / 0.23 / 10) * 10} г куриного филе.` : pLeft <= 15 && pLeft > -30 && left >= -100 ? 'Белок в норме — отлично!' : ''}</p>
      </div>`;
    } else {
      $('#todayTargets').innerHTML = `<div class="card"><b>Сначала узнай свою норму</b><p class="muted small">Впиши рост, вес и цель в профиле — посчитаю, сколько тебе нужно калорий и белка в день.</p><button class="primary" id="goProfile">Заполнить профиль</button></div>`;
      $('#goProfile').addEventListener('click', () => showTab('me'));
    }
    const groups = ['Завтрак', 'Обед', 'Ужин'].map(n => ({ n, xs: items.filter(x => mealOf(x.t) === n) })).filter(g => g.xs.length);
    $('#diaryList').innerHTML = items.length ? groups.map(g => `
      <div class="meal-g"><div class="mg-h"><h3>${g.n}</h3><span class="muted small">${fmt(g.xs.reduce((a, x) => a + kcalOf(x), 0))} ккал</span></div>
        ${g.xs.map(diaryRow).join('')}</div>`).join('')
      : `<div class="card how"><b>Как это работает</b>
          <ol><li>Сфотографируй еду — ИИ узнает блюдо и сам запишет сюда.</li><li>Или найди продукт поиском и укажи граммы.</li><li>Здесь видно, сколько калорий и белка ещё осталось до нормы.</li></ol></div>`;
  }
  function diaryClick(e) {
    const del = e.target.closest('[data-del]'), ed = e.target.closest('[data-edit]');
    if (!del && !ed) return;
    const { d, arr } = dayList(), t = +(del || ed).dataset[del ? 'del' : 'edit'];
    const i = arr.findIndex(x => x.t === t); if (i < 0) return;
    if (ed) { openFoodSheet(arr[i].id, null, arr[i].g, t); return; }
    const [gone] = arr.splice(i, 1); store.set('diary', d); renderToday(); renderAuto();
    toast('Удалено: ' + (FOODS.find(f => f.id === gone.id)?.name || ''));
  }
  $('#diaryList').addEventListener('click', diaryClick);

  // --- камера ---
  let camThumb = null;
  // телефон: большая кнопка = камера, «Из галереи» = выбор фото; компьютер: выбор файла, перетаскивание, Ctrl+V
  const touch = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('touch', touch);
  if (!touch) $('.cam-drop').setAttribute('for', 'galIn');
  $('#camIn').addEventListener('change', e => camFile(e.target.files[0]));
  $('#galIn').addEventListener('change', e => camFile(e.target.files[0]));
  const drop = $('.cam-drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); camFile([...e.dataTransfer.files].find(f => f.type.startsWith('image/'))); });
  document.addEventListener('paste', e => {
    if ($('#food-camera').offsetParent === null) return; // только когда открыт экран «Фото еды»
    const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
    if (f) { e.preventDefault(); camFile(f); }
  });
  // веб-камера ноутбука (на компьютере поле файла камеру не открывает)
  let camStream = null;
  if (!touch && navigator.mediaDevices?.getUserMedia) $('#webcamBtn').hidden = false;
  function stopWebcam() { camStream?.getTracks().forEach(t => t.stop()); camStream = null; $('#webcamBox').hidden = true; $('.cam-drop').hidden = false; }
  $('#webcamBtn').addEventListener('click', async () => {
    $('#webcamErr').hidden = true;
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      $('#webcamVid').srcObject = camStream; $('#webcamBox').hidden = false; $('.cam-drop').hidden = true;
    } catch (e) {
      const n = e && e.name;
      $('#webcamErr').textContent = n === 'NotAllowedError' ? 'Браузер запретил доступ к камере. Нажми на значок слева от адреса сайта → Камера → Разрешить, и попробуй снова.'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'Камера не найдена. Выбери фото кнопкой «Из галереи».'
        : n === 'NotReadableError' ? 'Камера занята другой программой (Zoom, Telegram…). Закрой её и попробуй снова.'
        : 'Не удалось включить камеру. Выбери фото кнопкой «Из галереи».';
      $('#webcamErr').hidden = false;
    }
  });
  $('#webcamCancel').addEventListener('click', stopWebcam);
  $('#webcamShot').addEventListener('click', () => {
    const v = $('#webcamVid'); if (!v.videoWidth) return;
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    stopWebcam();
    c.toBlob(b => camFile(new File([b], 'webcam.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9);
  });
  function camFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), s = 160 / Math.max(img.width, img.height);
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      camThumb = c.toDataURL('image/jpeg', 0.7);
      $('#camPreview').src = URL.createObjectURL(file); $('#camPreview').hidden = false; $('#camHint').hidden = true;
      autoT = []; renderCamPick();
      if (Coach.canSee()) recognize(img);
      else { $('#camAi').hidden = false; $('#camAi').innerHTML = '<p class="note">Выбери в поиске ниже, что на фото, — запишу вместе с фото.</p>'; $('#camSearch').focus(); }
    };
    img.src = URL.createObjectURL(file);
  }
  // распознавание блюда нейросетью (если подключена в config.js)
  async function recognize(img) {
    const box = $('#camAi');
    box.hidden = false; box.innerHTML = '<div class="ai-wait"><i></i><i></i><i></i> ИИ смотрит на фото…</div>';
    const c = document.createElement('canvas'), s = Math.min(1, 1024 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const res = await Coach.recognize(c.toDataURL('image/jpeg', 0.8).split(',')[1], FOODS.map(f => ({ id: f.id, name: f.name })));
    const items = (res?.items || []).filter(x => FOODS.some(f => f.id === x.id));
    if (!items.length) { box.innerHTML = '<p class="note">Не получилось узнать блюдо. Найди его в поиске ниже — запишу с этим фото.</p>'; $('#camSearch').focus(); return; }
    // сразу записываем в «Мой день» — человек может поправить граммы или удалить
    const { d, arr } = dayList(), now = Date.now();
    autoT = items.map((x, k) => {
      const f = FOODS.find(y => y.id === x.id), e = { id: f.id, g: Math.round(x.grams) || f.portion, ph: k === 0 ? camThumb : undefined, t: now + k };
      arr.push(e); return e.t;
    });
    autoComment = res.comment || '';
    store.set('diary', d); camThumb = null; renderAuto(); renderHome();
  }
  let autoT = [], autoComment = '';
  function renderAuto() {
    const box = $('#camAi'); if (!autoT.length) return;
    const xs = (store.get('diary', {})[today()] || []).filter(x => autoT.includes(x.t)).map(x => ({ ...x, f: FOODS.find(f => f.id === x.id) })).filter(x => x.f);
    if (!xs.length) { box.innerHTML = '<p class="note">Всё убрал. Найди нужное блюдо в поиске ниже.</p>'; return; }
    box.innerHTML = `<div class="card auto-log">
      <div class="al-h"><b>✓ Записал в «Мой день»</b><span>${fmt(xs.reduce((a, x) => a + kcalOf(x), 0))} ккал</span></div>
      ${autoComment ? `<p class="muted small">${esc(autoComment)}</p>` : ''}
      ${xs.map(diaryRow).join('')}
      <p class="muted small">Граммы ИИ оценивает на глаз — нажми на блюдо, чтобы поправить. Не то блюдо — удали ✕ и найди нужное ниже.</p>
      <div class="row"><button class="primary" data-adone>Готово</button><button class="ghost" data-anew>Ещё фото</button></div></div>`;
  }
  $('#camAi').addEventListener('click', e => {
    if (e.target.closest('[data-adone]')) { resetCam(); showFoodSub('today'); return; }
    if (e.target.closest('[data-anew]')) { resetCam(); (touch ? $('#camIn') : $('#galIn')).click(); return; }
    diaryClick(e);
  });
  function resetCam() { autoT = []; $('#camAi').hidden = true; $('#camAi').innerHTML = ''; camThumb = null; $('#camIn').value = ''; $('#galIn').value = ''; stopWebcam(); $('#webcamErr').hidden = true; $('#camPreview').hidden = true; $('#camHint').hidden = false; $('#camSearch').value = ''; renderCamPick(); }
  function renderCamPick() {
    const q = $('#camSearch').value.trim().toLowerCase();
    const list = FOODS.filter(f => !q || f.name.toLowerCase().includes(q)).sort((a, b) => (b.cat === 'dish') - (a.cat === 'dish')).slice(0, 18);
    $('#camPick').innerHTML = list.map(f => `<button class="pick" data-pick="${f.id}">${ava(f)}<span>${esc(f.name)}<small>${f.kcal} ккал / 100 г</small></span></button>`).join('') || '<div class="empty">Не нашёл — попробуй другое слово</div>';
  }
  $('#camSearch').addEventListener('input', renderCamPick);
  $('#camPick').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) openFoodSheet(b.dataset.pick, camThumb); });

  // --- меню на бюджет ---
  let allergies = new Set(store.get('allergies', []));
  let tastes = store.get('tastes', {}); // id -> 'like' | 'no'
  const TASTE_IDS = ['chicken', 'beef', 'horse', 'liver', 'pollock', 'tuna', 'mackerel', 'eggs', 'cottage5', 'kefir', 'milk', 'cheese', 'kurt',
    'buckwheat', 'rice', 'oats', 'pasta', 'lentils', 'chickpeas', 'bread', 'potato', 'cabbage', 'carrot', 'tomato', 'broccoli', 'banana', 'apple', 'peanut_butter'];
  function renderMenuForm() {
    $('#allergyChips').innerHTML = Object.entries(window.ALLERGENS).map(([k, n]) => `<button type="button" class="chip ${allergies.has(k) ? 'on danger' : ''}" data-al="${k}">${n}</button>`).join('');
    $('#tasteChips').innerHTML = TASTE_IDS.map(id => {
      const f = FOODS.find(x => x.id === id); const st = tastes[id];
      const blocked = (f.al || []).some(a => allergies.has(a));
      return `<button type="button" class="taste ${st || ''} ${blocked ? 'blocked' : ''}" data-taste="${id}" ${blocked ? 'disabled' : ''}>${ava(f)}<span>${esc(f.name.replace(/\s*\(.*\)/, ''))}</span>${st === 'like' ? '<i>♥</i>' : st === 'no' ? '<i>✕</i>' : ''}</button>`;
    }).join('');
  }
  $('#allergyChips').addEventListener('click', e => {
    const b = e.target.closest('[data-al]'); if (!b) return;
    const k = b.dataset.al; allergies.has(k) ? allergies.delete(k) : allergies.add(k);
    store.set('allergies', [...allergies]); renderMenuForm();
  });
  $('#tasteChips').addEventListener('click', e => {
    const b = e.target.closest('[data-taste]'); if (!b) return;
    const id = b.dataset.taste; tastes[id] = !tastes[id] ? 'like' : tastes[id] === 'like' ? 'no' : undefined;
    if (!tastes[id]) delete tastes[id];
    store.set('tastes', tastes); renderMenuForm();
  });
  function menuTargets() {
    const goal = $('#menuGoal').value;
    const base = profile?.weight ? profile : { sex: 'm', age: 20, height: 175, weight: 70, goal: 'mass', activity: 'light' };
    return Nutrition.targets(goal ? { ...base, goal } : base);
  }
  function budgetNote() {
    const t = menuTargets();
    $('#budgetNote').textContent = (profile?.weight ? '' : 'Профиль не заполнен — считаю для 70 кг. ') + `Норма: ${fmt(t.kcal)} ккал, белок ${t.protein} г в день.`;
  }
  $('#menuGoal').addEventListener('change', budgetNote);
  let menuDay = 0, lastMenu = null;
  $('#menuForm').addEventListener('submit', e => {
    e.preventDefault();
    const t = menuTargets();
    const budget = Math.max(300, +$('#budgetIn').value || 0);
    const exclude = new Set(FOODS.filter(f => (f.al || []).some(a => allergies.has(a)) || tastes[f.id] === 'no').map(f => f.id));
    const like = new Set(Object.keys(tastes).filter(k => tastes[k] === 'like'));
    lastMenu = { r: Nutrition.menuPlan(FOODS, t, budget, { days: +$('#menuDays').value, meals: +$('#menuMeals').value, exclude, like }), t, budget };
    menuDay = 0; renderMenu();
    $('#budgetOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  function renderMenu() {
    const { r, t, budget } = lastMenu;
    const d = r.days[menuDay];
    const kOk = d.kcal >= t.kcal * 0.9, pOk = d.p >= t.protein * 0.9;
    $('#budgetOut').innerHTML = `
      ${r.days.length > 1 ? `<div class="chips day-tabs">${r.days.map((_, i) => `<button class="chip ${i === menuDay ? 'on' : ''}" data-day="${i}">День ${i + 1}</button>`).join('')}</div>` : ''}
      <div class="card">
        <div class="stats">
          <div><b>${fmt(d.spent)} ₸</b><span>из ${fmt(budget)}</span></div>
          <div><b style="color:${kOk ? 'var(--accent)' : 'var(--warn)'}">${fmt(d.kcal)}</b><span>ккал / ${fmt(t.kcal)}</span></div>
          <div><b class="mP">${d.p}</b><span>белок / ${t.protein}</span></div>
          <div><b>${d.f}/${d.c}</b><span>жиры/углев.</span></div>
        </div>
        ${!kOk || !pOk ? `<p class="note" style="color:var(--warn)">Бюджета не хватает, чтобы закрыть норму${!pOk ? ' по белку' : ''}. Увеличь сумму или убери ограничения.</p>`
          : budget - d.spent > 300 ? `<p class="note">Норма закрыта, остаётся ~${fmt(budget - d.spent)} ₸.</p>` : ''}
      </div>
      ${d.meals.map((m, mi) => `<div class="meal"><div class="mg-h"><h3>${m.name}</h3><button class="link" data-eat="${mi}">Съел — записать</button></div>${m.items.map(x => `<div class="meal-item">${ava(x.f)}<span>${esc(x.f.name)}</span><b>${x.grams} г</b></div>`).join('')}</div>`).join('')}
      <h2>Список покупок${r.days.length > 1 ? ` на ${r.days.length} дн.` : ''}</h2>
      <div class="card shop">${r.shopping.map(x => `<div class="meal-item">${ava(x.f)}<span>${esc(x.f.name)}<small>${fmt(x.grams)} г · ${x.packs} уп.</small></span><b>~${fmt(x.cost)} ₸</b></div>`).join('')}
        <div class="shop-total"><span>Итого</span><b>~${fmt(r.total)} ₸</b></div></div>
      <p class="muted small">Крупы и макароны — вес в сухом виде. Цены примерные. Итог считается по целым упаковкам, поэтому может быть выше дневного бюджета × дни — остатки пойдут на следующие дни.${allergies.size ? ' Учтены аллергии: ' + [...allergies].map(a => window.ALLERGENS[a].toLowerCase()).join(', ') + '.' : ''}</p>`;
  }
  $('#budgetOut').addEventListener('click', e => {
    const b = e.target.closest('[data-day]'); if (b) { menuDay = +b.dataset.day; renderMenu(); return; }
    const ea = e.target.closest('[data-eat]'); if (!ea || !lastMenu) return;
    const m = lastMenu.r.days[menuDay].meals[+ea.dataset.eat], { d, arr } = dayList(), now = Date.now();
    m.items.forEach((x, k) => arr.push({ id: x.f.id, g: x.grams, t: now + k }));
    store.set('diary', d); ea.textContent = 'Записано ✓'; ea.disabled = true; toast(`${m.name} записан в «Мой день»`);
  });

  // ================= ПРОФИЛЬ И АККАУНТ =================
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
    $('#planGoal').value = { mass: 'mass', cut: 'cut', keep: 'tone' }[profile.goal];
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
  const initials = n => (n || 'S').split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  function renderAccount() {
    const u = Auth.user();
    $('#meBtn').innerHTML = u?.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<span>${u ? esc(initials(u.name)) : '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z"/></svg>'}</span>`;
    $('#accountCard').innerHTML = u ? `
      <div class="card acc">
        ${u.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<span class="acc-ini">${esc(initials(u.name))}</span>`}
        <div><b>${esc(u.name)}</b><span class="muted small">${esc(u.email || '')}</span></div>
        <button class="ghost small" id="logoutBtn">Выйти</button>
      </div>` : `
      <div class="card acc">
        <span class="acc-ini">?</span>
        <div><b>Гость</b><span class="muted small">Войди, чтобы профиль был привязан к аккаунту Google</span></div>
        <button class="ghost small" id="loginBtn">Войти</button>
      </div>`;
    renderDataCard(u);
    $('#logoutBtn')?.addEventListener('click', () => { Auth.signOut(); showAuth(); });
    $('#loginBtn')?.addEventListener('click', showAuth);
  }

  // --- мои данные: копия в файл и облако ---
  const SYNC_TXT = { off: '', idle: 'Войди через Google, чтобы данные сохранялись в облаке и были на всех устройствах.', saving: 'Сохраняю в облако…', ok: 'Сохранено в облаке', error: 'Не удалось связаться с облаком — данные пока на устройстве, попробую ещё раз.' };
  function renderDataCard(u) {
    const cloud = Sync.enabled && u && Sync.signedIn();
    const st = Sync.enabled ? (cloud ? Sync.status() === 'idle' ? 'ok' : Sync.status() : 'idle') : 'off';
    // вошёл через Google, но облако не подключено (вход был до включения облака или обмен токена не удался)
    const needLink = Sync.enabled && u?.via === 'google' && !Sync.signedIn();
    const errTxt = Sync.status() === 'error' && Sync.lastError() ? `<span class="dc-err">Ошибка: ${esc(Sync.lastError())}</span>` : '';
    $('#dataCard').innerHTML = `
      <div class="card data-card">
        <div class="dc-head"><span class="dc-ico ${cloud ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>${cloud ? '<path d="m9 13 2 2 4-4"/>' : ''}</svg></span>
          <div><b>Мои данные</b><span class="muted small">${cloud ? esc(SYNC_TXT[st] || '') : needLink ? 'Облако ещё не подключено. Нажми кнопку Google ниже — данные начнут сохраняться в облаке.' : Sync.enabled ? SYNC_TXT.idle : 'Профиль, дневник питания и план хранятся на этом устройстве. Сохрани копию, чтобы не потерять их при очистке браузера или смене телефона.'}</span>${errTxt}</div></div>
        ${needLink ? '<div id="linkBtn" class="g-btn-wrap link-btn"></div>' : ''}
        <div class="row">
          <button class="ghost small" id="exportBtn">Скачать копию</button>
          <label class="ghost small btn-like">Загрузить копию<input type="file" id="importIn" accept=".json,application/json" hidden></label>
          ${cloud ? '<button class="ghost small" id="syncBtn">Синхронизировать</button>' : ''}
        </div>
      </div>`;
    $('#exportBtn').addEventListener('click', () => { Sync.exportFile(); toast('Копия скачана — сохрани файл в надёжном месте'); });
    $('#syncBtn')?.addEventListener('click', () => Sync.syncNow());
    if (needLink) Auth.renderButton($('#linkBtn'));
    $('#importIn').addEventListener('change', async e => {
      const file = e.target.files[0]; if (!file) return;
      if (!confirm('Заменить данные на этом устройстве данными из копии?')) { e.target.value = ''; return; }
      try { await Sync.importFile(file); toast('Данные восстановлены'); setTimeout(() => location.reload(), 700); }
      catch { toast('Это не файл копии Fitora'); e.target.value = ''; }
    });
  }
  Sync.onStatus(() => { if ($('#tab-me').classList.contains('active')) renderDataCard(Auth.user()); maybeQuick(); });

  // --- экран входа ---
  async function showAuth() {
    $('#auth').hidden = false;
    const ok = Auth.enabled() && await Auth.renderButton($('#gBtn'));
    $('#gFallback').hidden = ok;
  }
  $('#gFallback').addEventListener('click', () => toast('Вход через Google включится, когда будет добавлен ключ Google (Client ID). Пока можно без входа.'));
  $('#guestBtn').addEventListener('click', () => { Auth.guest(); $('#auth').hidden = true; renderAccount(); maybeQuick(); });
  Auth.onChange(u => { if (u) { $('#auth').hidden = true; toast('Привет, ' + u.name.split(' ')[0] + '!'); maybeQuick(); } renderAccount(); });

  // --- PWA ---
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  $('#installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    let reloaded = false, hadSw = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSw && !reloaded) { reloaded = true; location.reload(); } });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => { r.update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update(); }); }).catch(() => {}));
  }

  // --- старт ---
  function applyPlanOpts() {
    const po = store.get('planOpts', null); if (!po) return;
    $('#planGoal').value = po.goal; $('#planDays').value = po.days; $('#planLevel').value = po.level; if (po.program) $('#planProgram').value = po.program; if (po.dur) $('#planDur').value = po.dur; if (po.wish) $('#planWish').value = po.wish;
  }
  applyPlanOpts();
  Places.init({ store, esc, toast, getProfile: () => profile,
    setMyGym: id => { profile = { ...(profile || {}), gym: id }; store.set('profile', profile); fillGymSelects(); fillProfileForm(); renderProfileOut(); },
    onGymsChange: () => { fillGymSelects(); fillProfileForm(); if ($('#tab-home').classList.contains('active')) renderHome(); if ($('#tab-train').classList.contains('active')) renderPlan(); },
    planFor: id => { closeSheet(); fillGymSelects(); $('#planGym').value = id; planTouched = true; showTab('train'); },
    onHomeCity: () => { initMap(); cityPins(null); setTimeout(() => map && map.resize(), 50); renderGymList(); },
    onCity: c => { if (c !== CITY) setCity(c); }, curCity: () => CITY,
    cityPins: (pts, c) => { if ($('#tab-map').classList.contains('active')) initMap(); cityPins(pts, c); }, flyToCityPin });
  Log.init({ store, esc, fmt, today, toast, getProfile: () => profile,
    saveWeight: kg => { if (profile) { profile.weight = kg; store.set('profile', profile); fillProfileForm(); renderProfileOut(); } },
    onChange: () => { if ($('#tab-home').classList.contains('active')) renderHome(); if ($('#tab-train').classList.contains('active')) renderPlan(); } });
  fillGymSelects(); fillProfileForm(); renderProfileOut(); renderAccount();
  renderFilters(); renderFoodCats(); renderFoods(); renderMenuForm();
  I18n.init();
  window.addEventListener('langchange', () => { if ($('#tab-home').classList.contains('active')) renderHome(); });
  let startTab = 'home'; try { startTab = sessionStorage.getItem('shymyr_tab') || 'home'; } catch {}
  showTab(startTab);
  renderGymList();
  if (!Auth.user() && !Auth.isGuest()) showAuth(); else maybeQuick();
})();
