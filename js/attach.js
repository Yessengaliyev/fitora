// Вложения в чатах: кнопка «+» (сфотографировать, фото из галереи, файл) и общая камера для телефона и ноутбука.
(function () {
  const MAX = 3;
  const touch = matchMedia('(pointer: coarse)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => window.Attach.toast && window.Attach.toast(m);
  const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    plus: S('<path d="M12 5v14M5 12h14"/>'),
    cam: S('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    pic: S('<path d="M4 5h16v14H4z"/><path d="m4 16 5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="9" r="1.2"/>'),
    file: S('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>'),
  };

  // --- камера: на телефоне родная, на компьютере веб-камера в окне ---
  function pick(attrs) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.hidden = true;
      Object.entries(attrs).forEach(([k, v]) => i.setAttribute(k, v));
      i.addEventListener('change', () => { const f = [...i.files]; i.remove(); res(f); });
      i.addEventListener('cancel', () => { i.remove(); res([]); });
      document.body.append(i); i.click();
    });
  }
  const camErr = n => n === 'NotAllowedError' ? 'Браузер запретил доступ к камере. Нажми на значок слева от адреса сайта → Камера → Разрешить, и попробуй снова.'
    : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'Камера не найдена. Выбери готовое фото.'
    : n === 'NotReadableError' ? 'Камера занята другой программой (Zoom, Telegram…). Закрой её и попробуй снова.'
    : 'Не удалось включить камеру. Выбери готовое фото.';
  async function camera() {
    if (touch || !navigator.mediaDevices?.getUserMedia) return (await pick({ accept: 'image/*', capture: 'environment' }))[0] || null;
    const box = document.createElement('div');
    box.className = 'shoot'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Камера');
    box.innerHTML = `<div class="shoot-in"><video autoplay playsinline muted></video><p class="shoot-err" hidden></p>
      <div class="shoot-btns"><button type="button" class="ghost" data-x>Отмена</button><button type="button" class="shutter" data-snap aria-label="Снять" disabled></button><button type="button" class="ghost" data-gal>Из галереи</button></div></div>`;
    document.body.append(box);
    let stream = null, closed = false;
    return new Promise(res => {
      const done = f => { closed = true; stream?.getTracks().forEach(t => t.stop()); document.removeEventListener('keydown', key, true); box.remove(); res(f); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
      document.addEventListener('keydown', key, true);
      const v = box.querySelector('video'), snap = box.querySelector('[data-snap]');
      box.querySelector('[data-x]').onclick = () => done(null);
      box.querySelector('[data-gal]').onclick = async () => { const [f] = await pick({ accept: 'image/*' }); if (f) done(f); };
      snap.onclick = () => {
        if (!v.videoWidth) return;
        const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
        c.toBlob(b => done(new File([b], 'камера.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9);
      };
      navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }).then(s => {
        if (closed) { s.getTracks().forEach(t => t.stop()); return; }
        stream = s; v.srcObject = s; snap.disabled = false; snap.focus();
      }).catch(e => { v.hidden = true; const p = box.querySelector('.shoot-err'); p.textContent = camErr(e && e.name); p.hidden = false; });
    });
  }

  // --- подготовка файлов ---
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
  const load = file => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); }; i.src = u; });
  function shrink(img, max, q) {
    const c = document.createElement('canvas'), s = Math.min(1, max / Math.max(img.width, img.height));
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }
  // docx и xlsx — это zip с xml внутри: достаём текст прямо в браузере
  async function unzip(buf, want) {
    const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
    let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
    for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      if (want(name) && full < 20e6) {
        const at = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u8.slice(at, at + size);
        out[name] = method === 0 ? new TextDecoder().decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  async function docx(file) {
    const z = await unzip(await file.arrayBuffer(), n => n === 'word/document.xml');
    return [...xml(z['word/document.xml']).getElementsByTagName('w:p')].map(p => [...p.getElementsByTagName('w:t')].map(t => t.textContent).join('')).join('\n');
  }
  async function xlsx(file) {
    const z = await unzip(await file.arrayBuffer(), n => n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    const str = z['xl/sharedStrings.xml'] ? [...xml(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map(s => [...s.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
    return Object.keys(z).filter(n => n.includes('sheet') && n.includes('worksheets')).sort().slice(0, 3).map(n => [...xml(z[n]).getElementsByTagName('row')].map(r => [...r.getElementsByTagName('c')].map(c => {
      const val = c.getElementsByTagName('v')[0]?.textContent ?? c.getElementsByTagName('t')[0]?.textContent ?? '';
      return c.getAttribute('t') === 's' ? str[+val] || '' : val;
    }).join('\t')).join('\n')).join('\n\n');
  }
  async function prepare(file) {
    const name = file.name || 'файл', ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
    if (file.type.startsWith('image/') || /^(jpe?g|png|webp|heic|heif|gif|bmp)$/.test(ext)) {
      let img; try { img = await load(file); } catch { throw new Error('Это фото браузер не открывает. Сохрани его как JPG и попробуй снова.'); }
      return { kind: 'image', type: 'image/jpeg', name, data: shrink(img, 1400, .82).split(',')[1], thumb: shrink(img, 220, .7) };
    }
    if (file.type === 'application/pdf' || ext === 'pdf') {
      if (file.size > 7e6) throw new Error('PDF больше 7 МБ. Отправь файл поменьше или фото нужной страницы.');
      return { kind: 'pdf', type: 'application/pdf', name, data: await b64(file) };
    }
    if (file.size > 10e6) throw new Error('Файл больше 10 МБ. Отправь поменьше.');
    let text = null;
    try {
      if (ext === 'docx') text = await docx(file);
      else if (ext === 'xlsx') text = await xlsx(file);
      else if (/^(txt|csv|tsv|md|json|log|rtf)$/.test(ext) || file.type.startsWith('text/')) text = await file.text();
    } catch { throw new Error('Не смог прочитать этот файл. Попробуй PDF или фото.'); }
    if (text == null) throw new Error('Такой файл пока не открываю. Подойдут фото, PDF, Word (docx), Excel (xlsx) и текст.');
    text = text.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) throw new Error('В файле нет текста.');
    return { kind: 'text', type: 'text/plain', name, data: text };
  }

  // --- «+» в форме чата ---
  const ACCEPT = 'image/*,.pdf,.docx,.xlsx,.txt,.csv,.md,.json';
  function mount(form) {
    let list = [], busy = 0;
    const wrap = document.createElement('div'); wrap.className = 'att';
    wrap.innerHTML = `<button type="button" class="att-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Прикрепить фото или файл">${IC.plus}</button>
      <div class="att-menu" role="menu" hidden>
        <button type="button" role="menuitem" data-a="cam">${IC.cam}<span>Сфотографировать</span></button>
        <button type="button" role="menuitem" data-a="pic">${IC.pic}<span>Фото из галереи</span></button>
        <button type="button" role="menuitem" data-a="file">${IC.file}<span>Файл</span><small>PDF, Word, Excel, текст</small></button>
        <p>Файл увидит нейросеть. Не отправляй документы и личные данные.</p>
      </div>`;
    const tray = document.createElement('div'); tray.className = 'att-tray'; tray.hidden = true;
    form.prepend(wrap); form.before(tray);
    const btn = wrap.querySelector('.att-btn'), menu = wrap.querySelector('.att-menu');
    const open = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); btn.classList.toggle('on', on); };
    btn.onclick = () => open(menu.hidden);
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) open(false); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); open(false); btn.focus(); } });
    const draw = () => {
      tray.hidden = !list.length && !busy;
      tray.innerHTML = list.map((f, i) => chip(f, `<button type="button" data-rm="${i}" aria-label="Убрать">✕</button>`)).join('') + (busy ? '<span class="att-chip wait">Готовлю файл…</span>' : '');
    };
    tray.onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { list.splice(+b.dataset.rm, 1); draw(); } };
    async function add(files) {
      for (const f of files.filter(Boolean)) {
        if (list.length >= MAX) { toast('Можно приложить до 3 файлов'); break; }
        busy++; draw();
        try { list.push(await prepare(f)); } catch (e) { toast(e.message || 'Не смог открыть файл'); }
        busy--; draw();
      }
      form.querySelector('input[type=text]')?.focus({ preventScroll: true });
    }
    menu.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      open(false);
      if (a === 'cam') add([await camera()]);
      else if (a === 'pic') add(await pick({ accept: 'image/*', multiple: '' }));
      else add(await pick({ accept: ACCEPT, multiple: '' }));
    };
    form.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); add(f); } });
    return { take: () => { const x = list; list = []; draw(); return x; }, busy: () => busy > 0, count: () => list.length, add };
  }
  const chip = (f, x = '') => f.thumb ? `<span class="att-chip pic"><img src="${esc(f.thumb)}" alt="${esc(f.name || 'фото')}">${x}</span>` : `<span class="att-chip">${IC.file}<span>${esc(f.name)}</span>${x}</span>`;
  // в истории чата храним только имя и маленькую картинку
  const brief = files => files.map(f => ({ name: f.name, kind: f.kind, ...(f.thumb ? { thumb: f.thumb } : {}) }));

  window.Attach = { mount, camera, pick, chip, brief, touch, prepare };
})();
