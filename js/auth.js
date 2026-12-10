// Вход через Google (Google Identity Services) и гостевой режим.
// Данные аккаунта (имя, почта, фото) хранятся только на устройстве.
(function () {
  const KEY = 'shymyr_user', GUEST = 'shymyr_guest';
  const cfg = window.SHYMYR_CONFIG || {};
  let listeners = [];

  function decodeJwt(t) {
    const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    return JSON.parse(decodeURIComponent(bin.split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
  }
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const set = u => { try { u ? localStorage.setItem(KEY, JSON.stringify(u)) : localStorage.removeItem(KEY); } catch {} listeners.forEach(f => f(u)); };

  function onCredential(resp) {
    const p = decodeJwt(resp.credential);
    set({ id: p.sub, name: p.name || p.given_name || 'Атлет', email: p.email, picture: p.picture, via: 'google', at: Date.now() });
  }

  let gisReady = null;
  function loadGis() {
    if (!cfg.googleClientId) return Promise.reject(new Error('no-client-id'));
    if (gisReady) return gisReady;
    gisReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => { google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: onCredential, auto_select: false, ux_mode: 'popup' }); res(); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return gisReady;
  }

  window.Auth = {
    user: get,
    enabled: () => !!cfg.googleClientId,
    isGuest: () => { try { return localStorage.getItem(GUEST) === '1'; } catch { return false; } },
    guest() { try { localStorage.setItem(GUEST, '1'); } catch {} listeners.forEach(f => f(get())); },
    onChange(f) { listeners.push(f); },
    // рисует официальную кнопку Google в контейнере
    async renderButton(el) {
      try {
        await loadGis();
        el.innerHTML = '';
        google.accounts.id.renderButton(el, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ru', width: Math.min(320, el.clientWidth || 320) });
        return true;
      } catch { return false; }
    },
    signOut() {
      const u = get();
      try { if (window.google && u?.email) google.accounts.id.disableAutoSelect(); } catch {}
      try { localStorage.removeItem(GUEST); } catch {}
      set(null);
    },
  };
})();
