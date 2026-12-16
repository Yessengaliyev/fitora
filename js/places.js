// Залы других городов Казахстана — из Google Places через наш сервер (server/worker.js: /places, /place).
// Правила Google: эти данные нельзя показывать на карте не от Google и нельзя хранить,
// поэтому здесь только список с пометкой «Google Maps», а на устройстве сохраняется лишь id выбранного зала.
// Пока ключ Google не подключён, показываются залы из OpenStreetMap (data/osm-gyms.js, id начинается с «o»).
(function () {
  let A = null; // helpers из app.js
  const $ = s => document.querySelector(s);
  const CITIES = [
    ['Актобе', 50.283, 57.167, 0.12], // свои подробные данные и карта
    ['Алматы', 43.238, 76.945, 0.2], ['Астана', 51.128, 71.43, 0.18], ['Шымкент', 42.315, 69.587, 0.16],
    ['Караганда', 49.806, 73.085, 0.14], ['Актау', 43.651, 51.158, 0.1], ['Атырау', 47.094, 51.924, 0.12],
    ['Тараз', 42.9, 71.378, 0.1], ['Павлодар', 52.287, 76.967, 0.1], ['Усть-Каменогорск', 49.948, 82.628, 0.12],
    ['Семей', 50.411, 80.227, 0.1], ['Костанай', 53.214, 63.632, 0.1], ['Кызылорда', 44.853, 65.509, 0.1],
    ['Уральск', 51.233, 51.367, 0.1], ['Петропавловск', 54.866, 69.135, 0.1], ['Туркестан', 43.297, 68.252, 0.08],
    ['Талдыкорган', 45.017, 78.373, 0.08], ['Кокшетау', 53.283, 69.383, 0.08], ['Темиртау', 50.054, 72.964, 0.07],
    ['Экибастуз', 51.723, 75.322, 0.07], ['Жезказган', 47.783, 67.767, 0.07], ['Рудный', 52.967, 63.117, 0.06],
    ['Конаев', 43.867, 77.067, 0.07], ['Сатпаев', 47.9, 67.533, 0.06],
  ];
  const HOME = 'Актобе';
  const zal = n => (n % 10 === 1 && n % 100 !== 11) ? 'зал' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'зала' : 'залов';
  const endpoint = () => ((window.SHYMYR_CONFIG || {}).aiEndpoint || '').replace(/\/+$/, '');
  const enabled = () => !!endpoint();
  const OSM = window.OSM_GYMS || [];
  const osmById = id => OSM.find(o => o.id === id);
  const isOsm = id => /^o[nwr]\d+$/.test(id);

  async function call(path, body) {
    const r = await fetch(endpoint() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'http ' + r.status);
    return j;
  }

  // ---------- выбранные пользователем залы Google (храним только id и город) ----------
  const extra = {};            // 'g:<placeId>' → объект зала в формате GYMS
  const names = {};            // placeId → {name, address} на время сессии
  try { Object.assign(names, JSON.parse(sessionStorage.getItem('fitora_gnames') || '{}')); } catch {}
  const keepNames = () => { try { sessionStorage.setItem('fitora_gnames', JSON.stringify(names)); } catch {} };
  const saved = () => A.store.get('gplaces', {}); // { placeId: { city } }
  function asGym(pid, city) {
    const n = names[pid] || osmById(pid);
    return { id: 'g:' + pid, pid, city, name: n ? n.name : 'Мой зал', address: n ? n.address : '', src: 'Google', rating: 0, reviews: 0,
      eq: [], eqKnown: false, prices: {}, services: [], pool: '', hours: '', vibe: '', google: true };
  }
  function remember(pid, city) {
    const s = saved(); if (!s[pid]) { s[pid] = { city }; A.store.set('gplaces', s); }
    extra['g:' + pid] = asGym(pid, city);
    return extra['g:' + pid];
  }
  async function ensureNames() {
    const s = saved(), todo = Object.keys(s).filter(pid => !names[pid] && !isOsm(pid));
    Object.keys(s).forEach(pid => { extra['g:' + pid] = asGym(pid, s[pid].city); });
    if (!todo.length || !enabled()) return;
    await Promise.all(todo.map(pid => call('/place', { id: pid, lite: true }).then(p => { names[pid] = { name: p.name, address: p.address }; }).catch(() => {})));
    keepNames();
    Object.keys(s).forEach(pid => { extra['g:' + pid] = asGym(pid, s[pid].city); });
    A.onGymsChange();
  }

  // ---------- список города ----------
  let city = HOME, list = [], next = null, loading = false, q = '', err = '', source = 'google';
  let googleOff = false; // сервер ответил, что ключа Google нет — дальше сразу OSM
  function useOsm(c) { source = 'osm'; list = OSM.filter(o => o.city === c); next = null; err = list.length ? '' : 'В этом городе пока нет залов в открытых данных. Скоро подключим полный список.'; }
  const cityOf = n => CITIES.find(c => c[0] === n);
  function setCity(n) {
    city = cityOf(n) ? n : HOME; A.store.set('city', city);
    document.body.classList.toggle('gcity', city !== HOME);
    $('#citySel').value = city;
    if (city === HOME) { A.onHomeCity(); return; }
    list = []; next = null; err = ''; render(); load();
  }
  async function load(more) {
    if (loading) return;
    const c = cityOf(city);
    if (!enabled() || googleOff) { useOsm(c[0]); render(); return; }
    loading = true; render();
    try {
      const j = await call('/places', { city: c[0], lat: c[1], lon: c[2], r: c[3], pageToken: more ? next : undefined });
      if (c[0] !== city) return;
      if (!Array.isArray(j.places)) { googleOff = true; useOsm(c[0]); return; } // старая версия сервера без /places
      source = 'google';
      const seen = new Set(list.map(p => p.id));
      list = list.concat(j.places.filter(p => !seen.has(p.id))); next = j.next || null; err = '';
    } catch (e) {
      if (String(e.message) === 'no-key') googleOff = true;
      if (!more) useOsm(c[0]); // без Google — открытые данные
      else err = 'Не удалось загрузить залы. Проверь интернет и попробуй ещё раз.';
    } finally { loading = false; render(); }
  }
  function render() {
    const e = A.esc, box = $('#gBox'); if (!box) return;
    const ql = q.toLowerCase(), shown = list.filter(p => !ql || (p.name + ' ' + p.address).toLowerCase().includes(ql));
    const mine = A.getProfile()?.gym, osm = source === 'osm';
    // OSM — на нашу карту с номерами; Google — только список (так требуют правила Google)
    A.cityPins(osm ? shown : null, cityOf(city));
    // одинаковые названия в городе — это филиалы сети
    const cnt = {}, br = {}; list.forEach(p => { cnt[p.name] = (cnt[p.name] || 0) + 1; });
    const seen = {}; list.forEach(p => { if (cnt[p.name] > 1) br[p.id] = seen[p.name] = (seen[p.name] || 0) + 1; });
    box.innerHTML = `
      <div class="list-head"><span class="muted small">${list.length ? `${shown.length} ${zal(shown.length)} · ${e(city)}` : loading ? 'Загружаю залы…' : ''}</span>${source === 'osm' ? '<a class="gattr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>' : '<span class="gattr">Google Maps</span>'}</div>
      ${err ? `<div class="empty">${e(err)}${err.startsWith('Не удалось') ? '<br><button class="link" data-gretry>Повторить</button>' : ''}</div>` : ''}
      <div class="gym-list">${shown.map((p, i) => `
        <button class="gym" data-pid="${e(p.id)}">
          <span class="num ${osm ? '' : 'g'}">${osm ? i + 1 : 'G'}</span>
          <span class="meta"><b>${e(p.name)}${mine === 'g:' + p.id ? '<span class="mine-badge">мой</span>' : ''}</b><span>${br[p.id] ? `филиал ${br[p.id]}${p.address ? ' · ' : ''}` : ''}${e(p.address || (osm && !br[p.id] ? 'адрес уточняй в 2GIS' : ''))}</span>${osm && (p.hours || p.phone) ? `<span class="badges">${p.hours ? '<i>часы работы</i>' : ''}${p.phone ? '<i>телефон</i>' : ''}</span>` : ''}</span>
          <span class="rt go">›</span>
        </button>`).join('')}</div>
      ${!loading && !shown.length && list.length ? '<div class="empty">Ничего не найдено</div>' : ''}
      ${loading && list.length ? '<div class="empty">Загружаю…</div>' : ''}
      ${next && !loading && !q ? '<button class="ghost wide" data-gmore>Показать ещё</button>' : ''}
      <p class="muted small">${source === 'osm' ? 'Пока здесь залы из открытой карты OpenStreetMap — список неполный. Скоро подключим полный. Тренажёры этих залов неизвестны: план составляется под типичную качалку.' : 'Названия, адреса, рейтинг и контакты — из Google Maps. Тренажёры этих залов пока неизвестны: план составляется под типичную качалку.'}</p>`;
  }

  // ---------- карточка зала ----------
  function openOsm(o) {
    const e = A.esc, mine = A.getProfile()?.gym === 'g:' + o.id;
    const tel = o.phone.replace(/[^\d+]/g, ''), wa = /^\+?7\s?7/.test(tel) ? tel.replace(/\D/g, '') : '';
    const ig = o.ig.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/@]/g, '');
    $('#sheetContent').innerHTML = `
      <h2>${e(o.name)}</h2>
      <div class="muted small">${e(o.city)}</div>
      <div class="contacts">
        ${wa ? `<a class="cbtn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(`Здравствуйте! Нашёл ваш зал «${o.name}» в приложении Fitora. Подскажите, пожалуйста, какие тренажёры у вас есть и цены на абонементы?`)}" target="_blank" rel="noopener"><span>Спросить в WhatsApp</span></a>` : ''}
        ${tel ? `<a class="cbtn" href="tel:${e(tel)}"><span>Позвонить</span></a>` : ''}
        ${ig ? `<a class="cbtn ig" href="https://instagram.com/${e(ig)}" target="_blank" rel="noopener"><span>Инстаграм</span></a>` : ''}
        <a class="cbtn" href="https://2gis.kz/search/${encodeURIComponent(o.name + ' ' + o.city)}" target="_blank" rel="noopener"><span>Найти в 2GIS</span></a>
        <a class="cbtn" href="https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lon}" target="_blank" rel="noopener"><span>Маршрут</span></a>
      </div>
      <div class="kv gkv">${o.address ? `<b>Адрес</b><span>${e(o.address)}</span>` : ''}
        ${o.hours ? `<b>Часы</b><span>${e(o.hours)}</span>` : ''}
        ${o.site ? `<b>Сайт</b><a href="${e(o.site)}" target="_blank" rel="noopener">${e(o.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
      </div>
      <p class="note">Цены и тренажёры этого зала пока неизвестны. План будет под типичную качалку — уточни у зала, что у них есть.</p>
      <div class="row gacts">
        <button class="primary" data-gplan="${e(o.id)}">План для этого зала</button>
        <button class="ghost" data-gmine="${e(o.id)}">${mine ? 'Это мой зал ✓' : 'Это мой зал'}</button>
      </div>
      <p class="gattr">Данные: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© участники OpenStreetMap</a></p>`;
    $('#sheet').hidden = false; $('#sheet').dataset.mode = 'gplace';
  }
  async function open(pid) {
    if (isOsm(pid)) { const o = osmById(pid); if (o) openOsm(o); return; }
    const e = A.esc, c = $('#sheetContent');
    const base = list.find(p => p.id === pid) || names[pid] || {};
    c.innerHTML = `<h2>${e(base.name || 'Зал')}</h2><div class="muted small">${e(base.address || '')}</div><div class="empty">Загружаю…</div>`;
    $('#sheet').hidden = false; $('#sheet').dataset.mode = 'gplace';
    let p;
    try { p = await call('/place', { id: pid }); }
    catch { c.innerHTML += '<p class="note">Не удалось загрузить подробности. Попробуй позже.</p>'; return; }
    names[pid] = { name: p.name, address: p.address }; keepNames();
    const mine = A.getProfile()?.gym === 'g:' + pid;
    const wa = p.phone && /^\+?7\s?7/.test(p.phone.replace(/[\s()-]/g, '')) ? p.phone.replace(/\D/g, '') : '';
    c.innerHTML = `
      <h2>${e(p.name)}</h2>
      <div class="muted small">${p.rating ? `<span style="color:var(--warn)">★ ${p.rating.toFixed(1)}</span> · ${p.reviews} отзывов в Google` : 'Отзывов в Google пока нет'}</div>
      <div class="contacts">
        ${wa ? `<a class="cbtn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(`Здравствуйте! Нашёл ваш зал «${p.name}» в приложении Fitora. Подскажите, пожалуйста, какие тренажёры у вас есть и цены на абонементы?`)}" target="_blank" rel="noopener"><span>Спросить в WhatsApp</span></a>` : ''}
        ${p.phone ? `<a class="cbtn" href="tel:${e(p.phone.replace(/[^\d+]/g, ''))}"><span>Позвонить</span></a>` : ''}
        ${p.maps ? `<a class="cbtn" href="${e(p.maps)}" target="_blank" rel="noopener"><span>Открыть в Google Картах</span></a>` : ''}
      </div>
      <div class="kv gkv"><b>Адрес</b><span>${e(p.address)}</span>
        ${p.hours.length ? `<b>Часы</b><span>${p.hours.map(e).join('<br>')}</span>` : ''}
        ${p.site ? `<b>Сайт</b><a href="${e(p.site)}" target="_blank" rel="noopener">${e(p.site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
      </div>
      <p class="note">Цены и тренажёры этого зала пока неизвестны. План будет под типичную качалку — уточни у зала, что у них есть.</p>
      <div class="row gacts">
        <button class="primary" data-gplan="${e(pid)}">План для этого зала</button>
        <button class="ghost" data-gmine="${e(pid)}">${mine ? 'Это мой зал ✓' : 'Это мой зал'}</button>
      </div>
      <p class="gattr">Google Maps</p>`;
  }

  function bind() {
    $('#citySel').innerHTML = CITIES.map(c => `<option value="${A.esc(c[0])}">${A.esc(c[0])}</option>`).join('');
    $('#citySel').addEventListener('change', ev => setCity(ev.target.value));
    $('#gBox').addEventListener('click', ev => {
      const b = ev.target.closest('[data-pid]'); if (b) { A.flyToCityPin(b.dataset.pid); open(b.dataset.pid); return; }
      if (ev.target.closest('[data-gmore]')) load(true);
      if (ev.target.closest('[data-gretry]')) load(!!list.length);
    });
    $('#gymSearch').addEventListener('input', ev => { if (city !== HOME) { q = ev.target.value.trim(); render(); } });
    document.addEventListener('click', ev => {
      const pl = ev.target.closest('#sheetContent [data-gplan]'), mi = ev.target.closest('#sheetContent [data-gmine]');
      if (!pl && !mi) return;
      const pid = (pl || mi).dataset.gplan || (pl || mi).dataset.gmine;
      const g = remember(pid, osmById(pid)?.city || city);
      if (mi) { A.setMyGym(g.id); A.toast('Сохранил: ' + g.name); open(pid); render(); }
      else { A.onGymsChange(); A.planFor(g.id); }
    });
  }

  function init(api) {
    A = api; bind();
    const start = A.store.get('city', null) || (String(A.getProfile()?.gym || '').startsWith('g:') ? saved()[A.getProfile().gym.slice(2)]?.city : null) || HOME;
    city = cityOf(start) ? start : HOME;
    $('#citySel').value = city;
    document.body.classList.toggle('gcity', city !== HOME);
    Object.keys(saved()).forEach(pid => { extra['g:' + pid] = asGym(pid, saved()[pid].city); });
    ensureNames();
  }
  // вызывается при открытии вкладки «Залы»
  function onShow() { if (city !== HOME && !list.length && !loading) load(); else if (city !== HOME) render(); }
  window.Places = { init, onShow, open, extra, cities: () => CITIES.map(c => c[0]), city: () => city, enabled };
})();
