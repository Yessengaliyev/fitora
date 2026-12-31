// Мои данные: резервная копия в файл и облачная синхронизация через Supabase.
// Облако включается, когда в config.js заданы supabaseUrl, supabaseKey и googleClientId:
// вход через Google → токен Google меняется на сессию Supabase → данные лежат в таблице user_data.
(function () {
  const cfg = window.SHYMYR_CONFIG || {};
  const P = 'shymyr_';
  const SKIP = new Set(['user', 'guest', 'sb', 'sync_at', 'tab']); // служебные ключи не копируем
  const SB = 'shymyr_sb', STAMP = 'shymyr_sync_at';
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseKey && cfg.googleClientId);
  let status = enabled ? 'idle' : 'off', lastSync = null, timer = null, onStatus = () => {};

  // --- снимок данных ---
  function snapshot() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(P) && !SKIP.has(k.slice(P.length))) {
        // картинки из чатов остаются только на этом устройстве
        const n = k.slice(P.length), v = localStorage.getItem(k);
        data[n] = n === 'chat' || n === 'kitchen' ? v.replace(/,"thumb":"[^"]*"/g, '') : v;
      }
    }
    return data;
  }
  function apply(data) {
    for (const [k, v] of Object.entries(data || {})) {
      if (SKIP.has(k) || typeof v !== 'string' || !/^[a-zA-Z_]+$/.test(k)) continue;
      try { JSON.parse(v); localStorage.setItem(P + k, v); } catch {}
    }
  }
  const stamp = () => +(localStorage.getItem(STAMP) || 0);
  const setStamp = t => { try { localStorage.setItem(STAMP, String(t)); } catch {} };

  // --- файл ---
  function exportFile() {
    const blob = new Blob([JSON.stringify({ app: 'fitora', v: 1, at: new Date().toISOString(), data: snapshot() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fitora-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importFile(file) {
    const j = JSON.parse(await file.text());
    if (j.app !== 'fitora' || !j.data) throw new Error('bad-file');
    apply(j.data); setStamp(Date.now());
    await push();
  }

  // --- Supabase (REST без библиотек) ---
  const sess = () => { try { return JSON.parse(localStorage.getItem(SB)); } catch { return null; } };
  const setSess = s => { try { s ? localStorage.setItem(SB, JSON.stringify(s)) : localStorage.removeItem(SB); } catch {} };
  // публичный ключ идёт в apikey; Authorization — только токен пользователя
  const hdr = tok => ({ apikey: cfg.supabaseKey, ...(tok ? { Authorization: 'Bearer ' + tok } : {}), 'Content-Type': 'application/json' });

  async function tokenCall(grant, body) {
    const r = await fetch(cfg.supabaseUrl + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: hdr(), body: JSON.stringify(body) });
    if (!r.ok) throw new Error('вход ' + r.status + ': ' + (await r.text()).slice(0, 160));
    const j = await r.json();
    const s = { at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in - 60) * 1000, uid: j.user?.id };
    setSess(s); return s;
  }
  async function token() {
    let s = sess(); if (!s) return null;
    if (Date.now() > s.exp) { try { s = await tokenCall('refresh_token', { refresh_token: s.rt }); } catch { setSess(null); return null; } }
    return s;
  }
  function setStatus(st) { status = st; onStatus(st); }
  let lastError = '';
  function fail(e) { lastError = String(e && e.message || e); console.warn('Fitora sync:', lastError); setStatus('error'); }

  async function pull() {
    const s = await token(); if (!s) return false;
    const r = await fetch(cfg.supabaseUrl + '/rest/v1/user_data?select=data,updated_at', { headers: hdr(s.at) });
    if (!r.ok) throw new Error('чтение ' + r.status + ': ' + (await r.text()).slice(0, 160));
    const row = (await r.json())[0];
    if (row && Date.parse(row.updated_at) > stamp()) {
      apply(row.data); setStamp(Date.parse(row.updated_at));
      return true; // данные обновились — нужно перерисовать
    }
    return false;
  }
  async function push() {
    const s = await token(); if (!s) return;
    setStatus('saving');
    try {
      const at = new Date(stamp() || Date.now()).toISOString();
      const r = await fetch(cfg.supabaseUrl + '/rest/v1/user_data', {
        method: 'POST', headers: { ...hdr(s.at), Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: s.uid, data: snapshot(), updated_at: at }),
      });
      if (!r.ok) throw new Error('запись ' + r.status + ': ' + (await r.text()).slice(0, 160));
      lastSync = Date.now(); lastError = ''; setStatus('ok');
    } catch (e) { fail(e); }
  }
  async function syncNow() {
    if (!sess()) return;
    setStatus('saving');
    try { if (await pull()) { location.reload(); return; } await push(); }
    catch (e) { fail(e); }
  }

  window.Sync = {
    enabled, exportFile, importFile, syncNow,
    signedIn: () => !!sess(),
    status: () => status, lastSync: () => lastSync, lastError: () => lastError,
    onStatus(f) { onStatus = f; },
    // вызывается из store.set при каждом изменении
    touch() {
      setStamp(Date.now());
      if (!enabled || !sess()) return;
      clearTimeout(timer); timer = setTimeout(push, 2500);
    },
    // вызывается из auth.js после входа через Google
    async login(idToken, nonce) {
      if (!enabled) return;
      try { setStatus('saving'); await tokenCall('id_token', { provider: 'google', id_token: idToken, nonce }); await syncNow(); }
      catch (e) { fail(e); }
    },
    logout() { setSess(null); setStatus(enabled ? 'idle' : 'off'); },
  };

  if (enabled && sess()) window.addEventListener('load', () => setTimeout(syncNow, 800));
})();
