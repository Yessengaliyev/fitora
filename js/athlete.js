// Атлет Fitora: фигурка из линий, которая делает упражнение. На ноутбуке живёт в левой панели и меняет
// упражнение вместе с разделом, на телефоне поднимает «штангу недели» на главной.
// Блины на его штанге — реальные тренировки за неделю. Движение считается на лету (без картинок и библиотек).
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const PLATES = [['#c5352c', 54], ['#2456c4', 54], ['#dfa322', 49], ['#2f8f50', 42], ['#f3f1ec', 34], ['#5a626b', 27]];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const mix = (a, b, t) => a + (b - a) * t;
  // повтор: вверх, пауза, вниз, пауза
  const rep = p => (p < .36 ? ease(p / .36) : p < .48 ? 1 : p < .9 ? 1 - ease((p - .48) / .42) : 0);
  // подход из n повторов по T секунд, потом отдых
  const set = (t, T, n, rest) => {
    const full = T * n + rest, k = Math.floor(t / full), x = t - k * full, on = x < T * n;
    return { r: on ? rep((x % T) / T) : 0, n: k * n + (on ? Math.floor(x / T + .52) : n) };
  };

  // Поза: плечи (sx, sy, полуширина sw), таз (hx, hy, hw), кисти L/R, стопы L/R. Пол — y 176.
  const front = (sy, hy, hands, feet, sw = 17) => ({ sx: 100, sy, sw, hx: 100, hy, hw: 8, a: hands, f: feet });
  const mir = (dx, y) => [[100 - dx, y], [100 + dx, y]];
  const ACTS = {
    press: { name: 'Жим стоя', at(t) {
      const { r, n } = set(t, 2, 6, 2.6), b = Math.sin(t * 2.4) * .7, y = mix(62, 18, r) + b;
      return { ...front(66 + b, 112, mir(27, y), mir(13, 175)), bar: y, n };
    } },
    squat: { name: 'Присед', at(t) {
      const { r, n } = set(t, 2.5, 6, 2.6), hy = mix(111, 139, r), sy = hy - 45 + Math.sin(t * 2.4) * .6;
      return { ...front(sy, hy, mir(33, sy - 4), mir(20, 175)), bar: sy - 6, back: 1, n };
    } },
    pull: { name: 'Подтягивания', at(t) {
      const { r, n } = set(t, 2.3, 5, 2.8), sy = mix(67, 35, r), sw = Math.sin(t * 1.7) * 1.6 * (1 - r);
      const s = front(sy, sy + 46, mir(29, 22), [[92 + sw, sy + 103], [108 + sw, sy + 103]]);
      return { ...s, hx: 100 + sw * .5, rack: 1, n };
    } },
    run: { name: 'Бег', side: 1, at(t) {
      const w = t * 10.2, bob = -Math.abs(Math.sin(w)) * 4, s = { sx: 105, sy: 68 + bob, sw: 0, hx: 98, hy: 115 + bob, hw: 0, a: [], f: [], belt: t * 88 };
      for (const i of [0, 1]) {
        const q = w + i * Math.PI, c = Math.cos(q + Math.PI);
        s.f.push([98 + 25 * Math.cos(q), 175 - Math.max(0, -Math.sin(q)) * 31]);
        s.a.push([s.sx + 5 + 18 * c, s.sy + 26 - 9 * c]);
      }
      return { ...s, m: Math.floor(t * 2.8) };
    } },
    shake: { name: 'Протеин', at(t) {
      const x = t % 5.6, up = x < 2.9 ? 0 : x < 3.4 ? ease((x - 2.9) / .5) : x < 4.8 ? 1 : 1 - ease((x - 4.8) / .6);
      const j = x < 2.7 ? Math.sin(t * 21) : 0, b = Math.abs(j) * 1.2;
      const h = [mix(134 + j * 5, 115, up), mix(60 - j * 6, 51, up)];
      return { ...front(66 + b, 112, [[80, 107], h], mir(13, 175)), cup: [h[0], h[1], mix(24 + j * 9, -62, up)] };
    } },
    flex: { name: 'Поза', at(t) {
      const p = ease(.5 + .5 * Math.sin(t * 2.1)), y = 66 - p * 1.5;
      return { ...front(y, 112, mir(mix(35, 27, p), y - mix(20, 16, p)), mir(15, 175), 17 + p), pump: p };
    } },
  };
  const ORDER = ['press', 'squat', 'pull', 'run', 'shake', 'flex'];
  const ARM = [24, 24], LEG = [32.2, 32.2];

  // локоть и колено по двум точкам: из двух решений берём то, что дальше в сторону s
  function joint(a, b, [l1, l2], s) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; dx /= d; dy /= d;
    if (d > l1 + l2 - .2) { d = l1 + l2 - .2; b = [a[0] + dx * d, a[1] + dy * d]; }
    const k = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), mx = a[0] + dx * k, my = a[1] + dy * k;
    const p = [mx - dy * h, my + dx * h], q = [mx + dy * h, my - dx * h];
    return { j: (p[0] - q[0]) * s > 0 ? p : q, e: b };
  }
  const el = (tag, at, box) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); box.append(n); return n; };
  const f1 = x => Math.round(x * 10) / 10, P = p => f1(p[0]) + ' ' + f1(p[1]);

  function mount(host, { act = 'press', done = 0, total = 3, onStep } = {}) {
    host.textContent = '';
    const svg = el('svg', { viewBox: '0 0 200 188', class: 'ath-svg', 'aria-hidden': 'true' }, host);
    el('rect', { x: 4, y: 180, width: 192, height: 5, rx: 2.5, class: 'a-floor' }, svg);
    el('rect', { x: 52, y: 180, width: 96, height: 5, class: 'a-wood' }, svg);
    const back = el('g', {}, svg), rack = el('g', { class: 'a-prop' }, back);
    el('path', { d: 'M40 180V22H160V180', class: 'a-rack' }, rack);
    const belt = el('path', { d: 'M24 178H176', class: 'a-prop a-belt' }, svg);
    const far = el('g', { class: 'a-far' }, svg), body = el('g', {}, svg);
    const limb = (box, c) => el('path', { class: c }, box);
    const L = [0, 1].map(i => { const b = i ? body : far; return { leg: limb(b, 'a-leg'), short: limb(b, 'a-short'), shoe: limb(b, 'a-shoe') }; });
    const armFar = limb(far, 'a-arm'), torso = limb(body, 'a-torso'), neck = limb(body, 'a-arm');
    const head = el('g', {}, body); el('circle', { r: 10.5, class: 'a-head' }, head); el('path', { d: 'M-9.6 -3.4H9.6', class: 'a-band' }, head);
    const armNear = limb(body, 'a-arm'), A = [armFar, armNear];
    const top = el('g', {}, svg), bar = el('g', { class: 'a-prop' }, top);
    el('rect', { x: 8, y: -2, width: 184, height: 4, rx: 2, class: 'a-bar' }, bar);
    const plates = PLATES.map(([c, h], i) => [-1, 1].map(s => el('rect', { x: s < 0 ? 100 - 56 - i * 7.5 - 6.5 : 156 + i * 7.5, y: -h / 2, width: 6.5, height: h, rx: 2, 'data-c': c }, bar)));
    const cup = el('g', { class: 'a-prop' }, top);
    el('path', { d: 'M-6 -13H6L5 11H-5Z', class: 'a-cup' }, cup); el('path', { d: 'M-5.6 -3H5.6L5 11H-5Z', class: 'a-milk' }, cup); el('rect', { x: -7, y: -18, width: 14, height: 6, rx: 1.5, class: 'a-cap' }, cup);

    let cur = act, t0 = performance.now(), from = null, last = null, raf = 0, shown = -1;
    const load = (d, n) => { done = d; total = n; plates.forEach((pr, i) => pr.forEach(r => { const on = i < done; r.setAttribute('class', on ? 'on' : i < total ? 'ghost' : 'off'); r.setAttribute('fill', on ? r.dataset.c : 'none'); })); };
    const flat = s => [s.sx, s.sy, s.sw, s.hx, s.hy, s.hw, ...s.a.flat(), ...s.f.flat()];
    const wide = v => ({ sx: v[0], sy: v[1], sw: v[2], hx: v[3], hy: v[4], hw: v[5], a: [[v[6], v[7]], [v[8], v[9]]], f: [[v[10], v[11]], [v[12], v[13]]] });
    function draw(now) {
      const t = still.matches ? .72 : (now - t0) / 1000, s = ACTS[cur].at(t), side = !!ACTS[cur].side;
      const k = from ? ease((now - t0) / 420) : 1; let v = flat(s);
      if (k < 1 && !still.matches) v = v.map((x, i) => mix(from[i], x, k)); else from = null;
      last = v; const q = wide(v);
      svg.classList.toggle('side', side);
      for (const i of [0, 1]) {
        const d = i ? 1 : -1, sh = [q.sx + d * q.sw, q.sy], hp = [q.hx + d * q.hw, q.hy];
        const arm = joint(sh, q.a[i], ARM, side ? -1 : d), leg = joint(hp, q.f[i], LEG, side ? 1 : d);
        A[i].setAttribute('d', `M${P(sh)}L${P(arm.j)}L${P(arm.e)}`);
        L[i].leg.setAttribute('d', `M${P(hp)}L${P(leg.j)}L${P(leg.e)}`);
        L[i].short.setAttribute('d', `M${P(hp)}L${P([mix(hp[0], leg.j[0], .5), mix(hp[1], leg.j[1], .5)])}`);
        L[i].shoe.setAttribute('d', `M${P(leg.e)}l${side ? 8 : d * 4.5} ${side ? 1 : 1.4}`);
      }
      const ts = Math.max(q.sw - 1, 5), th = Math.max(q.hw, 4.5);
      torso.setAttribute('d', `M${P([q.sx - ts, q.sy])}L${P([q.sx + ts, q.sy])}L${P([q.hx + th, q.hy - 2])}L${P([q.hx - th, q.hy - 2])}Z`);
      const hx = q.sx + (side ? 4 : 0), hy = q.sy - 21; neck.setAttribute('d', `M${P([q.sx, q.sy])}L${P([hx, hy + 6])}`);
      head.setAttribute('transform', `translate(${P([hx, hy])})`);
      bar.classList.toggle('in', s.bar != null); rack.classList.toggle('in', !!s.rack); cup.classList.toggle('in', !!s.cup); belt.classList.toggle('in', s.belt != null);
      if (s.bar != null) { bar.setAttribute('transform', `translate(0 ${f1(from ? mix(q.a[0][1], s.bar, k) : s.bar)})`); const want = s.back ? back : top; if (bar.parentNode !== want) want.append(bar); }
      if (s.cup) cup.setAttribute('transform', `translate(${P(s.cup)}) rotate(${f1(s.cup[2])})`);
      if (s.belt != null) belt.setAttribute('stroke-dashoffset', f1(s.belt % 18));
      const step = s.n ?? s.m ?? 0; if (step !== shown && onStep && !still.matches) { shown = step; onStep(cur, step, s.m != null ? 'м' : s.n != null ? 'повт.' : ''); }
    }
    const loop = now => { if (!svg.isConnected) { io.disconnect(); raf = 0; return; } draw(now); raf = still.matches ? 0 : requestAnimationFrame(loop); };
    // рисуем, только когда фигурку видно
    const io = new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; cancelAnimationFrame(raf); raf = on ? requestAnimationFrame(loop) : 0; });
    io.observe(svg);
    const api = {
      get act() { return cur; },
      play(name) { if (!ACTS[name] || name === cur) return; from = last; cur = name; t0 = performance.now(); shown = -1; onStep?.(cur, 0, ''); if (still.matches) draw(t0); },
      next() { api.play(ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length]); },
      load,
    };
    load(done, total); draw(t0); onStep?.(cur, 0, '');
    return api;
  }
  window.Athlete = { mount, name: a => ACTS[a].name };
})();
