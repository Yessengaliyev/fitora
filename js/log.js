// Журнал тренировок: запись подходов, подсказка веса, таймер отдыха, рекорды, вес тела.
// Данные (localStorage, синхронизируются в облако как всё остальное):
//   shymyr_workouts — [{at, date, title, dur, ex:[{id, name, sets:[{w, r}]}]}], новые в конце
//   shymyr_wsession — текущая незавершённая тренировка
//   shymyr_weights  — { 'YYYY-MM-DD': кг }
(function () {
  let A = null; // helpers из app.js: store, esc, fmt, today, toast, getProfile, saveWeight, onChange
  const $ = s => document.querySelector(s);
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
  const kg = n => (Math.round(n * 10) / 10).toLocaleString('ru-RU');
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const repRange = reps => { const m = String(reps).match(/(\d+)\D+(\d+)/) || String(reps).match(/(\d+)/); return m ? [+m[1], +(m[2] || m[1])] : null; };
  const timed = reps => /с$|мин/.test(String(reps)); // планка и т.п.
  // «90 с» → 90, «2–3 мин» → 150, «45–60 с» → 60
  function restSec(rest) {
    const ns = String(rest || '').match(/\d+/g)?.map(Number) || [90];
    return /мин/.test(rest) ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length * 60) : ns[ns.length - 1];
  }
  // рекорд = самый большой вес; при равном весе — больше повторов
  const e1rm = s => s.w * 1000 + s.r;

  // ---------- данные ----------
  const workouts = () => A.store.get('workouts', []);
  const weights = () => A.store.get('weights', {});
  function lastFor(id, before = Infinity) {
    const ws = workouts();
    for (let i = ws.length - 1; i >= 0; i--) {
      if (new Date(ws[i].at).getTime() >= before) continue;
      const x = ws[i].ex.find(e => e.id === id);
      if (x && x.sets.length) return x;
    }
    return null;
  }
  function bestFor(id, before = Infinity) {
    let best = null;
    for (const w of workouts()) {
      if (new Date(w.at).getTime() >= before) continue;
      for (const e of w.ex) if (e.id === id) for (const s of e.sets) if (s.w > 0 && (!best || e1rm(s) > e1rm(best))) best = s;
    }
    return best;
  }
  // подсказка по прогрессии: все подходы дошли до верха диапазона → прибавь вес
  function suggest(ex) {
    const last = lastFor(ex.id);
    if (!last) return null;
    const rr = repRange(ex.reps);
    const top = Math.max(...last.sets.map(s => s.w));
    const txt = last.sets.map(s => s.w ? `${kg(s.w)}×${s.r}` : `${s.r}`).join(', ');
    if (!rr || timed(ex.reps)) return { txt, w: top || null, tip: '' };
    if (!top) { // своим весом
      const minR = Math.min(...last.sets.map(s => s.r));
      return { txt, w: null, tip: minR >= rr[1] ? `Сделай по ${rr[1] + 2} повторов` : `Добери до ${rr[1]} повторов` };
    }
    const atTop = last.sets.filter(s => s.w === top);
    const done = atTop.length >= Math.min(ex.sets, last.sets.length) && atTop.every(s => s.r >= rr[1]);
    const inc = top >= 20 ? 2.5 : 1;
    return done ? { txt, w: top + inc, tip: `Попробуй ${kg(top + inc)} кг`, up: true } : { txt, w: top, tip: `Оставь ${kg(top)} кг, добери до ${rr[1]} повторов` };
  }

  // ---------- тренировка ----------
  let S = null, tick = null, wake = null;
  const save = () => A.store.set('wsession', S);

  function start(day, meta) {
    if (S && S.ex.some(e => e.sets.some(s => s.done)) && !confirm('Уже идёт тренировка. Начать новую? Незавершённая не сохранится.')) { open(); return; }
    S = {
      start: Date.now(), title: `День ${day.day}: ${day.title}`, rest: restSec(meta.rest), restEnd: 0,
      ex: day.items.map(x => {
        const sg = suggest(x);
        return { id: x.id, name: x.name, muscle: x.muscle, reps: x.reps, target: `${x.sets}×${x.reps}`, sg,
          sets: Array.from({ length: x.sets }, () => ({ w: sg?.w ?? '', r: '', done: false })) };
      }),
    };
    save(); open();
  }

  function open() {
    if (!S) return;
    let el = $('#wk');
    if (!el) { el = document.createElement('div'); el.id = 'wk'; document.body.appendChild(el); bind(el); }
    el.hidden = false; $('#wkPill') && ($('#wkPill').hidden = true);
    document.body.classList.add('wk-open');
    render();
    clearInterval(tick); tick = setInterval(onTick, 250);
    navigator.wakeLock?.request('screen').then(l => (wake = l)).catch(() => {});
  }
  function minimize() {
    $('#wk').hidden = true; document.body.classList.remove('wk-open');
    wake?.release?.(); wake = null;
    pill(); A.onChange();
  }
  function pill() {
    let p = $('#wkPill');
    if (!S) { if (p) p.hidden = true; return; }
    if (!p) { p = document.createElement('button'); p.id = 'wkPill'; p.className = 'wk-pill'; p.onclick = open; document.body.appendChild(p); }
    p.hidden = false; onTick();
  }

  function render() {
    const e = A.esc;
    $('#wk').innerHTML = `
      <div class="wk-top">
        <button class="wk-ic" data-act="min" aria-label="Свернуть"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="wk-tt"><b>${e(S.title)}</b><span id="wkTime">0:00</span></div>
        <button class="wk-ic" data-act="cancel" aria-label="Отменить тренировку">✕</button>
      </div>
      <div class="wk-list">
        ${S.ex.map((x, i) => {
          const sg = x.sg;
          return `<div class="wx" data-i="${i}">
            <div class="wx-h"><b>${e(x.name)}</b><span>${e(x.target)}</span></div>
            ${sg ? `<div class="wx-hint">Прошлый раз: ${e(sg.txt)}${sg.tip ? ` · <b class="${sg.up ? 'up' : ''}">${e(sg.tip)}</b>` : ''}</div>` : `<div class="wx-hint">Первый раз — начни с лёгкого веса и отработай технику</div>`}
            <div class="wx-row wx-head"><span>#</span><span>кг</span><span>${timed(x.reps) ? 'сек' : 'повт.'}</span><span></span></div>
            ${x.sets.map((s, j) => `<div class="wx-row${s.done ? ' done' : ''}" data-j="${j}">
              <span class="n">${j + 1}</span>
              <input data-f="w" inputmode="decimal" value="${s.w === '' ? '' : e(String(s.w).replace('.', ','))}" placeholder="—" aria-label="Вес, кг">
              <input data-f="r" inputmode="numeric" value="${e(s.r)}" placeholder="${e(String(x.reps).replace(/\s*(с|мин)$/, ''))}" aria-label="Повторы">
              <button class="chk" data-act="done" aria-label="Подход сделан">✓</button>
            </div>`).join('')}
            <button class="link small" data-act="add">+ подход</button>
          </div>`;
        }).join('')}
        <p class="muted small">Вес не нужен для упражнений со своим весом — оставь пустым. Отметь ✓ после подхода — запустится таймер отдыха.</p>
      </div>
      <div class="wk-rest" id="wkRest" hidden>
        <div><small>Отдых</small><b id="wkRestT">0:00</b></div>
        <button class="ghost small" data-act="r-">−15</button><button class="ghost small" data-act="r+">+15</button>
        <button class="ghost small" data-act="rskip">Дальше</button>
      </div>
      <div class="wk-foot"><button class="primary wide" data-act="finish">Завершить тренировку</button></div>`;
    onTick();
  }

  function bind(el) {
    el.addEventListener('input', ev => {
      const inp = ev.target.closest('input[data-f]'); if (!inp) return;
      const i = +inp.closest('.wx').dataset.i, j = +inp.closest('.wx-row').dataset.j;
      S.ex[i].sets[j][inp.dataset.f] = inp.value.trim(); save();
    });
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act, wx = b.closest('.wx'), i = wx ? +wx.dataset.i : -1;
      if (act === 'min') minimize();
      else if (act === 'cancel') { if (confirm('Отменить тренировку? Записанные подходы не сохранятся.')) end(); }
      else if (act === 'add') { const L = S.ex[i].sets; const p = L[L.length - 1]; L.push({ w: p ? p.w : '', r: '', done: false }); save(); render(); }
      else if (act === 'done') {
        const row = b.closest('.wx-row'), j = +row.dataset.j, x = S.ex[i], s = x.sets[j];
        if (!s.done && !num(s.r)) { const rr = repRange(x.reps); s.r = rr ? String(rr[0]) : ''; }
        s.done = !s.done;
        if (s.done) {
          const nx = x.sets[j + 1]; if (nx && nx.w === '' && s.w !== '') nx.w = s.w;
          S.restEnd = Date.now() + S.rest * 1000; S.beeped = false; audio();
        }
        save(); render();
      }
      else if (act === 'r-') { S.restEnd -= 15000; save(); onTick(); }
      else if (act === 'r+') { S.restEnd = Math.max(S.restEnd, Date.now()) + 15000; save(); onTick(); }
      else if (act === 'rskip') { S.restEnd = 0; save(); onTick(); }
      else if (act === 'finish') finish();
    });
  }

  // звук окончания отдыха (AudioContext создаётся по нажатию — иначе телефон не даст играть звук)
  let ctx = null;
  function audio() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); } catch {} }
  function beep() {
    navigator.vibrate?.([250, 120, 250]);
    if (!ctx) return;
    [0, 0.25].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15); });
  }
  function onTick() {
    if (!S) { clearInterval(tick); return; }
    const el = $('#wkTime'); if (el) el.textContent = mmss((Date.now() - S.start) / 1000);
    const left = Math.ceil((S.restEnd - Date.now()) / 1000);
    const bar = $('#wkRest');
    if (bar) { bar.hidden = !(left > 0); if (left > 0) $('#wkRestT').textContent = mmss(left); }
    const p = $('#wkPill');
    if (p && !p.hidden) p.innerHTML = left > 0 ? `<span class="dot"></span>Отдых ${mmss(left)} · открыть` : `<span class="dot"></span>Тренировка ${mmss((Date.now() - S.start) / 1000)} · открыть`;
    if (S.restEnd && left <= 0 && !S.beeped) { S.beeped = true; S.restEnd = 0; save(); beep(); A.toast('Отдых закончился — следующий подход 💪'); }
  }

  function end() {
    S = null; A.store.set('wsession', null); clearInterval(tick);
    const el = $('#wk'); if (el) el.hidden = true; document.body.classList.remove('wk-open');
    wake?.release?.(); wake = null; pill(); A.onChange();
  }

  function finish() {
    const ex = S.ex.map(x => ({ id: x.id, name: x.name, sets: x.sets.filter(s => s.done).map(s => ({ w: num(s.w) || 0, r: num(s.r) || 0 })) })).filter(x => x.sets.length);
    if (!ex.length) { if (confirm('Ни один подход не отмечен ✓. Закрыть тренировку без сохранения?')) end(); return; }
    const at = new Date(), startedAt = S.start;
    const w = { at: at.toISOString(), date: A.today(), title: S.title, dur: Math.round((Date.now() - S.start) / 1000), ex };
    const prs = ex.map(x => { const best = x.sets.filter(s => s.w > 0).sort((a, b) => e1rm(b) - e1rm(a))[0]; const old = best && bestFor(x.id, startedAt); return best && old && e1rm(best) > e1rm(old) ? { name: x.name, s: best, old } : null; }).filter(Boolean);
    const list = workouts(); list.push(w); A.store.set('workouts', list.slice(-400));
    const tonnage = ex.reduce((a, x) => a + x.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
    const nSets = ex.reduce((a, x) => a + x.sets.length, 0);
    end();
    const e = A.esc;
    $('#sheetContent').innerHTML = `
      <div class="wk-done"><div class="big">🎉</div><h2>Тренировка записана</h2>
      <div class="wk-sum"><div><b>${mmss(w.dur)}</b><small>время</small></div><div><b>${nSets}</b><small>подходов</small></div><div><b>${A.fmt(tonnage)}</b><small>кг поднято</small></div></div>
      ${prs.length ? `<h3>Новые рекорды 🏆</h3>${prs.map(p => `<div class="pr"><b>${e(p.name)}</b><span>${kg(p.s.w)} кг × ${p.s.r} <em>было ${kg(p.old.w)} × ${p.old.r}</em></span></div>`).join('')}` : ''}
      <p class="muted small">${week().done >= week().target ? 'План на неделю выполнен — отличная работа!' : `На этой неделе: ${week().done} из ${week().target}. В следующий раз подскажу, какой вес взять.`}</p>
      <button class="primary wide" data-close>Готово</button></div>`;
    $('#sheet').hidden = false;
    A.onChange();
  }

  // ---------- прогресс ----------
  const weekStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getTime(); };
  function week() {
    const target = (A.store.get('planOpts', null) || { days: 3 }).days;
    const ws = new Set(); let done = 0;
    const now = weekStart(new Date());
    const days = new Set(workouts().filter(w => weekStart(w.at) === now).map(w => w.date));
    done = days.size;
    workouts().forEach(w => ws.add(weekStart(w.at)));
    // недель подряд (текущая неделя без тренировок streak не обрывает)
    let streak = 0, k = ws.has(now) ? now : now - 7 * 864e5;
    while (ws.has(k)) { streak++; const d = new Date(k); d.setDate(d.getDate() - 7); k = weekStart(d); }
    return { done, target, streak, days };
  }
  function records() {
    const best = {};
    for (const w of workouts()) for (const x of w.ex) for (const s of x.sets) {
      if (!(s.w > 0)) continue;
      if (!best[x.id] || e1rm(s) > e1rm(best[x.id].s)) best[x.id] = { name: x.name, s, date: w.date };
    }
    return Object.values(best).sort((a, b) => b.date.localeCompare(a.date));
  }
  function chart(pts) {
    if (pts.length < 2) return '';
    const W = 300, H = 70, ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
    const xy = pts.map((p, i) => [Math.round(i / (pts.length - 1) * W), Math.round(H - 6 - (p[1] - lo) / span * (H - 12))]);
    const d = xy.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');
    return `<svg class="wchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${W} ${H} L0 ${H} Z" class="area"/><path d="${d}" class="line"/>${xy.slice(-1).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('')}</svg>`;
  }
  function homeCard() {
    const e = A.esc, wk = week(), ws = workouts(), W = weights();
    const wd = Object.keys(W).sort(), pts = wd.slice(-30).map(d => [d, W[d]]);
    const cur = pts.length ? pts[pts.length - 1][1] : A.getProfile()?.weight;
    const delta = pts.length > 1 ? pts[pts.length - 1][1] - pts[0][1] : null;
    const recs = records().slice(0, 3);
    const dots = Array.from({ length: Math.max(wk.target, wk.done) }, (_, i) => `<i class="${i < wk.done ? 'on' : ''}"></i>`).join('');
    return `
      <div class="sec-h"><h2>Прогресс</h2>${ws.length ? `<button class="link" data-log="history">История →</button>` : ''}</div>
      <div class="card prog">
        <div class="prog-row">
          <div><small>Эта неделя</small><b>${wk.done} <em>из ${wk.target}</em></b><div class="wdots">${dots}</div></div>
          <div><small>Недель подряд</small><b>${wk.streak ? '🔥 ' + wk.streak : '0'}</b></div>
          <div><small>Всего</small><b>${ws.length} <em>трен.</em></b></div>
        </div>
        ${S ? `<button class="primary wide" data-log="resume">Продолжить тренировку</button>` : !ws.length ? `<p class="muted small" style="margin:10px 0 0">Открой «План» и нажми «Начать тренировку» — здесь появятся твои веса, рекорды и серия.</p><button class="ghost wide" data-go="train">Открыть план</button>` : ''}
        <div class="prog-w">
          <div><small>Вес тела</small><b>${cur ? kg(cur) + ' <em>кг</em>' : '—'}</b>${delta != null ? `<span class="${delta <= 0 ? 'dn' : 'upw'}">${delta > 0 ? '+' : ''}${kg(delta)} кг за ${Math.max(1, Math.round((new Date(pts[pts.length - 1][0]) - new Date(pts[0][0])) / 864e5))} дн.</span>` : ''}</div>
          <form class="wform" data-log="weight"><input name="kg" inputmode="decimal" placeholder="кг" aria-label="Вес сегодня" value="${W[A.today()] ? e(String(W[A.today()]).replace('.', ',')) : ''}"><button class="ghost small">Записать</button></form>
        </div>
        ${chart(pts)}
        ${recs.length ? `<div class="recs"><small>Рекорды</small>${recs.map(r => `<div class="pr"><b>${e(r.name)}</b><span>${kg(r.s.w)} кг × ${r.s.r}</span></div>`).join('')}</div>` : ''}
      </div>`;
  }
  function onHomeClick(ev) {
    const b = ev.target.closest('[data-log]'); if (!b || b.tagName === 'FORM') return false;
    if (b.dataset.log === 'resume') { open(); return true; }
    if (b.dataset.log === 'history') { history(); return true; }
    return false;
  }
  function onHomeSubmit(ev) {
    const f = ev.target.closest('form[data-log="weight"]'); if (!f) return false;
    ev.preventDefault();
    const v = num(f.kg.value);
    if (!v || v < 25 || v > 300) { A.toast('Впиши вес в кг, например 72,5'); return true; }
    const W = weights(); W[A.today()] = Math.round(v * 10) / 10; A.store.set('weights', W);
    A.saveWeight(W[A.today()]); A.toast('Вес записан'); A.onChange();
    return true;
  }
  function history() {
    const e = A.esc, ws = workouts().slice().reverse();
    $('#sheetContent').innerHTML = `<h2>История тренировок</h2>
      ${ws.slice(0, 60).map((w, k) => `<details class="hist"${k ? '' : ' open'}><summary><b>${e(w.title)}</b><span>${e(I18n?.date ? I18n.date(new Date(w.at)) : w.date)} · ${mmss(w.dur)}</span></summary>
        ${w.ex.map(x => `<div class="pr"><b>${e(x.name)}</b><span>${x.sets.map(s => s.w ? `${kg(s.w)}×${s.r}` : s.r).join(', ')}</span></div>`).join('')}
        <button class="link small danger" data-del="${e(w.at)}">Удалить запись</button></details>`).join('')}`;
    $('#sheet').hidden = false;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('#sheetContent [data-del]'); if (!b) return;
    if (!confirm('Удалить эту тренировку из истории?')) return;
    A.store.set('workouts', workouts().filter(w => w.at !== b.dataset.del)); history(); A.onChange();
  });

  function init(api) {
    A = api;
    S = A.store.get('wsession', null);
    if (S && !S.ex) S = null;
    pill();
  }
  window.Log = { init, start, open, homeCard, onHomeClick, onHomeSubmit, week, active: () => !!S, _suggest: suggest, _restSec: restSec };
})();
