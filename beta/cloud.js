/* =====================================================================
   Football 27 – ONLINE (v1.3)
   Účet cez Google, cloud save, roly (admin/tester), počítadlo hráčov,
   novinky, nahlásenie chyby, záloha do súboru, obchod „Platby čoskoro“.
   Server: Supabase. Hra funguje aj bez prihlásenia a offline.
   ===================================================================== */
const Cloud = {
  URL: 'https://kiaeeubdjwifczmdawaw.supabase.co',
  KEY: 'sb_publishable_E_CYrqbJLDm4YVZFQOIe-g_50Tf5Pdn',
  AUTH_KEY: 'f27_auth', META_KEY: 'f27_cloud', DEV_KEY: 'f27_dev',
  auth: null, profile: null, status: 'off', stats: null, news: [], _upT: null, _busy: false
};

/* ---------- pomocné ---------- */
Cloud.ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
Cloud.device = function () {
  let d = null; try { d = localStorage.getItem(Cloud.DEV_KEY); } catch (e) {}
  if (!d) { d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem(Cloud.DEV_KEY, d); } catch (e) {} }
  return d;
};
Cloud.devName = function () {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Iné';
  return os + (UI.isHomeApp && UI.isHomeApp() ? ' (ikona)' : ' (prehliadač)');
};
Cloud.devKind = function () {
  const ua = navigator.userAgent || '';
  const os = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Iné';
  const app = (UI.isHomeApp && UI.isHomeApp()) ? 'aplikácia' : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /TikTok|musical_ly/i.test(ua) ? 'TikTok' : /Messenger/.test(ua) ? 'Messenger' :
    /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'prehliadač';
  return os + ' · ' + app;
};
Cloud.meta = () => Cloud.ls(Cloud.META_KEY) || {};
Cloud.setMeta = m => Cloud.ls(Cloud.META_KEY, Object.assign(Cloud.meta(), m));
Cloud.uid = () => Cloud.auth && Cloud.auth.user && Cloud.auth.user.id;
Cloud.logged = () => !!Cloud.uid();
Cloud.role = () => (Cloud.profile && Cloud.profile.role) || (Cloud.logged() ? (Cloud.meta().role || 'player') : 'player');
Cloud.isAdmin = () => Cloud.logged() && Cloud.role() === 'admin';
Cloud.isFree = () => Cloud.logged() && (Cloud.role() === 'admin' || Cloud.role() === 'tester');

/* ---------- HTTP ---------- */
Cloud.fetch = async function (path, opt) {
  opt = opt || {};
  const h = Object.assign({ apikey: Cloud.KEY, 'Content-Type': 'application/json' }, opt.headers || {});
  if (opt.auth !== false && Cloud.logged()) { await Cloud.ensureToken(); if (Cloud.auth) h.Authorization = 'Bearer ' + Cloud.auth.access_token; }
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), opt.timeout || 15000);
  try {
    const r = await fetch(Cloud.URL + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: ctl.signal });
    const txt = await r.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) { const err = new Error((data && (data.message || data.msg || data.error_description)) || ('HTTP ' + r.status)); err.status = r.status; err.data = data; throw err; }
    return data;
  } finally { clearTimeout(to); }
};
Cloud.rpc = (fn, args, opt) => Cloud.fetch('/rest/v1/rpc/' + fn, Object.assign({ method: 'POST', body: args || {} }, opt || {}));

/* ---------- prihlásenie (Google, bez externých knižníc) ---------- */
Cloud.redirectUrl = () => location.origin + location.pathname + '?login=' + Date.now(); /* nový odkaz = Safari nevezme starú verziu z cache */
Cloud.login = function () {
  try { sessionStorage.setItem('f27_login', '1'); } catch (e) {}
  if (S.st) S.save();
  location.href = Cloud.URL + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(Cloud.redirectUrl());
};
Cloud.readRedirect = function () {
  const h = location.hash || '';
  if (h.indexOf('access_token=') < 0 && h.indexOf('error=') < 0) return null;
  const p = new URLSearchParams(h.slice(1));
  try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]login=\d+/, '')); } catch (e) {}
  if (p.get('error')) return { error: p.get('error_description') || p.get('error') };
  return { access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_at: Date.now() + (+p.get('expires_in') || 3600) * 1000 };
};
Cloud.setSession = async function (tok) {
  Cloud.auth = { access_token: tok.access_token, refresh_token: tok.refresh_token, expires_at: tok.expires_at, user: tok.user || null };
  if (!Cloud.auth.user) {
    try { const pl = JSON.parse(decodeURIComponent(escape(atob(tok.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); Cloud.auth.user = { id: pl.sub, email: pl.email || '' }; } catch (e) { /* skúsi server */ }
    if (!Cloud.auth.user || !Cloud.auth.user.id) Cloud.auth.user = await Cloud.fetch('/auth/v1/user', { auth: false, headers: { Authorization: 'Bearer ' + tok.access_token } });
  }
  Cloud.ls(Cloud.AUTH_KEY, Cloud.auth);
};
Cloud.ensureToken = async function () {
  const a = Cloud.auth;
  if (!a || Date.now() < a.expires_at - 90000) return;
  if (Cloud._refreshing) return Cloud._refreshing;
  Cloud._refreshing = (async () => {
    try {
      const r = await fetch(Cloud.URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: Cloud.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: a.refresh_token }) });
      const d = await r.json();
      if (!r.ok) { if (r.status >= 400 && r.status < 500) Cloud.logoutLocal('Prihlásenie vypršalo – prihlás sa znova.'); return; }
      Cloud.auth = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, user: d.user || a.user };
      Cloud.ls(Cloud.AUTH_KEY, Cloud.auth);
    } catch (e) { /* offline – skúsi neskôr */ }
    finally { Cloud._refreshing = null; }
  })();
  return Cloud._refreshing;
};
Cloud.logoutLocal = function (msg) {
  Cloud.auth = null; Cloud.profile = null; Cloud.status = 'off';
  Cloud.ls(Cloud.AUTH_KEY, null); Cloud.setMeta({ uid: null, role: null });
  if (msg && window.UI) UI.toast(msg, 'err');
  if (window.UI && UI.route) UI.refresh();
};
Cloud.logout = async function () {
  await Cloud.upload(true).catch(() => {});
  try { await Cloud.fetch('/auth/v1/logout', { method: 'POST' }); } catch (e) {}
  Cloud.logoutLocal();
  UI.toast('Odhlásený. Hra ostáva uložená v tomto zariadení.');
};

/* ---------- profil ---------- */
Cloud.loadProfile = async function () {
  const r = await Cloud.fetch('/rest/v1/profiles?select=nickname,role,created_at&id=eq.' + Cloud.uid());
  Cloud.profile = (r && r[0]) || { role: 'player', nickname: null };
  Cloud.setMeta({ role: Cloud.profile.role });
  return Cloud.profile;
};
Cloud.setNick = async function (nick) {
  nick = (nick || '').trim();
  if (!/^[A-Za-z0-9_.\-ÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]{3,16}$/.test(nick)) throw new Error('Prezývka musí mať 3–16 znakov (písmená, čísla, _ . -).');
  try {
    await Cloud.fetch('/rest/v1/profiles?id=eq.' + Cloud.uid(), { method: 'PATCH', body: { nickname: nick }, headers: { Prefer: 'return=minimal' } });
  } catch (e) {
    if (/nickname_blocked/.test(e.message)) throw new Error('Táto prezývka nie je povolená.');
    if (e.status === 409 || /duplicate|unique/.test(e.message)) throw new Error('Táto prezývka je už obsadená.');
    throw e;
  }
  Cloud.profile.nickname = nick;
};

/* ---------- cloud save ---------- */
S.rev = 0;
(function () {
  const origNotify = S.notify;
  S.notify = function () { if (S.st) S.st._rev = (S.st._rev || 0) + 1; return origNotify.apply(this, arguments); };
  const origSave = S.save;
  S.save = function () { origSave.apply(this, arguments); Cloud.queueUpload(); };
})();
Cloud.summary = st => st ? { coins: st.coins || 0, fp: st.fp || 0, lvl: st.lvl || 1, cards: Object.keys(st.items || {}).length, matches: (st.stats && st.stats.matches) || 0, name: st.name || '' } : null;
Cloud.queueUpload = function () {
  if (!Cloud.logged() || !S.st || !S.st.started || Cloud.status === 'conflict' || Cloud.status === 'checking') return;
  if ((S.st._rev || 0) === (Cloud.meta().rev || 0) && Cloud.status === 'ok') return;
  clearTimeout(Cloud._upT);
  Cloud._upT = setTimeout(() => Cloud.upload().catch(() => {}), 4000);
};
Cloud.upload = async function (force) {
  if (!Cloud.logged() || !S.st || !S.st.started || Cloud.status === 'conflict' || Cloud.status === 'checking') return;
  if (!force && (S.st._rev || 0) === (Cloud.meta().rev || 0) && Cloud.status === 'ok') return;
  if (!navigator.onLine) { Cloud.status = 'offline'; Cloud.badge(); return; }
  clearTimeout(Cloud._upT);
  const rev = S.st._rev || 0;
  Cloud.status = 'sync'; Cloud.badge();
  try {
    const body = { user_id: Cloud.uid(), data: S.st, coins: S.st.coins || 0, rating: S.st.lvl || 1, device: Cloud.devName() };
    const r = await Cloud.fetch('/rest/v1/saves?on_conflict=user_id', { method: 'POST', body, headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, timeout: 25000 });
    const row = r && r[0];
    Cloud.setMeta({ uid: Cloud.uid(), at: row ? row.updated_at : null, rev });
    Cloud.status = 'ok';
  } catch (e) {
    Cloud.status = navigator.onLine ? 'err' : 'offline';
    console.warn('Cloud upload', e);
  }
  Cloud.badge();
};
Cloud.download = async function (full) {
  const r = await Cloud.fetch('/rest/v1/saves?select=' + (full ? 'data,' : '') + 'updated_at,device&user_id=eq.' + Cloud.uid(), { timeout: 25000 });
  return (r && r[0]) || null;
};
/* po prihlásení / štarte: porovnať telefón a cloud */
Cloud.sync = async function () {
  if (!Cloud.logged()) return;
  if (!navigator.onLine) { Cloud.status = 'offline'; Cloud.badge(); return; }
  Cloud.status = 'checking'; Cloud.badge();
  let cloud;
  const meta = Cloud.meta();
  try {
    cloud = await Cloud.download(false);
    if (cloud && !(meta.uid === Cloud.uid() && cloud.updated_at === meta.at)) cloud = await Cloud.download(true);
  } catch (e) { Cloud.status = 'err'; Cloud.badge(); return; }
  const local = S.st && S.st.started ? S.st : null;
  const sameUser = meta.uid === Cloud.uid();
  const localChanged = local && (!sameUser || (local._rev || 0) !== (meta.rev || 0));
  const cloudChanged = cloud && (!sameUser || cloud.updated_at !== meta.at);
  Cloud.status = 'ok';
  if (!cloud) { if (local) await Cloud.upload(true); Cloud.badge(); return; }
  if (!local) { Cloud.adopt(cloud); return; }
  if (cloudChanged && !localChanged) { Cloud.adopt(cloud); return; }
  if (!cloudChanged) { if (localChanged) await Cloud.upload(true); Cloud.badge(); return; }
  /* zmeny na oboch miestach – nech vyberie hráč */
  Cloud.status = 'conflict'; Cloud.badge();
  Cloud._conflict = cloud;
  const a = Cloud.summary(local), b = Cloud.summary(cloud.data);
  const box = (t, s, when, act) => '<div class="cl-pick" data-act="' + act + '"><h4>' + t + '</h4><span class="muted small">' + when + '</span><ul class="list"><li>Mince: <b>' + U.fmt(s.coins) + '</b></li><li>Úroveň: <b>' + s.lvl + '</b></li><li>Predmety: <b>' + s.cards + '</b></li><li>Zápasy: <b>' + s.matches + '</b></li></ul><span class="btn sm wide">Ponechať tento</span></div>';
  UI.modal('<h3>Ktorý save ponechať?</h3><p class="muted small">V tomto zariadení aj v cloude sú rôzne savy. Vyber, s ktorým chceš hrať ďalej – druhý sa prepíše.</p>' +
    '<div class="cl-pair">' + box('Tento telefón', a, 'naposledy ' + U.time(Date.now() - (local.lastSeen || Date.now())) + ' dozadu', 'cloudKeepLocal') +
    box('Cloud', b, (cloud.device ? U.esc(cloud.device) + ' · ' : '') + new Date(cloud.updated_at).toLocaleString('sk-SK'), 'cloudKeepCloud') + '</div>', { cls: 'sm', locked: true });
};
Cloud.adopt = function (cloud) {
  const st = S.migrate(cloud.data);
  S.st = st;
  Cloud.setMeta({ uid: Cloud.uid(), at: cloud.updated_at, rev: st._rev || 0 });
  Cloud.status = 'ok';
  try { localStorage.setItem(S.KEY, JSON.stringify(st)); } catch (e) {}
  UI.toast('Save stiahnutý z cloudu.', 'ok');
  setTimeout(() => location.reload(), 700);
};
A.cloudKeepLocal = async function () { UI.closeAll(); Cloud.status = 'ok'; await Cloud.upload(true); UI.toast('Ponechaný save z telefónu – nahraný do cloudu.', 'ok'); };
A.cloudKeepCloud = function () { UI.closeAll(); const c = Cloud._conflict; Cloud._conflict = null; if (c) Cloud.adopt(c); };

/* ---------- počítadlo, zápasy, novinky ---------- */
Cloud.heartbeat = function () {
  if (document.hidden || !navigator.onLine) return;
  Cloud.rpc('heartbeat', { p_device: Cloud.device(), p_kind: Cloud.devKind() }).catch(() => {});
};
Cloud.loadStats = async function () {
  try { Cloud.stats = await Cloud.rpc('get_stats', {}, { auth: false }); } catch (e) { /* offline */ }
  return Cloud.stats;
};
Cloud.loadNews = async function () {
  try { Cloud.news = await Cloud.fetch('/rest/v1/news?select=id,title,body,created_at&active=eq.true&order=created_at.desc&limit=5', { auth: false }) || []; } catch (e) { /* offline */ }
  return Cloud.news;
};
Cloud._lastMatches = null;
Cloud.matchWatch = function () {
  if (!S.st) return;
  const m = S.st.stats.matches;
  if (Cloud._lastMatches !== null && m > Cloud._lastMatches && navigator.onLine) Cloud.rpc('log_match', { p_device: Cloud.device() }).catch(() => {});
  Cloud._lastMatches = m;
};

/* ---------- UI: odznak synchronizácie ---------- */
Cloud.badge = function () {
  const el = document.getElementById('cl-badge');
  if (!el) return;
  const map = { ok: ['☁', 'Uložené v cloude', 'ok'], sync: ['⟳', 'Ukladám…', 'sync'], checking: ['⟳', 'Kontrolujem cloud…', 'sync'], offline: ['☁', 'Offline – uloží sa neskôr', 'off'], err: ['!', 'Cloud nedostupný – skúsim znova', 'err'], conflict: ['!', 'Vyber save', 'err'], off: ['', '', ''] };
  const [i, t, c] = map[Cloud.status] || map.off;
  el.className = 'cl-badge ' + c; el.title = t; el.textContent = i;
};

/* ---------- obrazovka ÚČET ---------- */
UI.titles.account = 'Účet a cloud'; UI.tabOf.account = 'club';
UI.titles.admin = 'Admin'; UI.tabOf.admin = 'club';
UI.titles.privacy = 'Ochrana súkromia'; UI.tabOf.privacy = 'club';
UI.screens.account = function () {
  const google = '<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
  if (!Cloud.logged()) {
    return '<div class="pad"><div class="acc-hero"><div class="acc-ico">☁</div><h3>Ulož si progres do cloudu</h3><p class="muted">Prihlás sa a tvoj save sa bude automaticky ukladať na server. Pri novom telefóne sa prihlásiš a všetko je späť – karty, mince, postup.</p></div>' +
      '<button class="btn wide g-btn" data-act="cloudLogin">' + google + ' Prihlásiť sa cez Google</button>' +
      '<button class="btn wide ghost" disabled>  Prihlásiť sa cez Apple – čoskoro</button>' +
      '<p class="muted small center">Hra funguje aj bez prihlásenia – save je potom len v tomto zariadení. Prihlásením súhlasíš so <a href="#" data-act="go" data-r="privacy">zásadami ochrany súkromia</a>.</p></div>';
  }
  const p = Cloud.profile || {};
  const roleN = { admin: '👑 Admin', tester: '🧪 Tester', player: 'Hráč' }[Cloud.role()] || 'Hráč';
  const st = { ok: 'Uložené v cloude ✓', sync: 'Ukladám…', checking: 'Kontrolujem…', offline: 'Offline – uloží sa po pripojení', err: 'Cloud je teraz nedostupný – skúsim znova', conflict: 'Treba vybrať save' }[Cloud.status] || '–';
  const m = Cloud.meta();
  return '<div class="pad"><div class="acc-card"><div class="acc-av">' + U.esc(((p.nickname || Cloud.auth.user.email || '?')[0] || '?').toUpperCase()) + '</div><div><h3>' + U.esc(p.nickname || 'Bez prezývky') + '</h3><span class="muted small">' + U.esc(Cloud.auth.user.email || '') + '</span><div><span class="pill">' + roleN + '</span></div></div></div>' +
    '<table class="kv"><tr><td>Stav</td><td><b>' + st + '</b></td></tr><tr><td>Posledné uloženie</td><td>' + (m.at ? new Date(m.at).toLocaleString('sk-SK') : '–') + '</td></tr><tr><td>Zariadenie</td><td>' + U.esc(Cloud.devName()) + '</td></tr></table>' +
    '<div class="row gap"><button class="btn" data-act="cloudSyncNow">Uložiť teraz</button><button class="btn ghost" data-act="cloudNick">' + (p.nickname ? 'Zmeniť prezývku' : 'Nastaviť prezývku') + '</button></div>' +
    (Cloud.isAdmin() ? '<button class="btn wide gold-btn" data-act="go" data-r="admin">👑 Admin menu</button>' : '') +
    '<h4>Odhlásenie a účet</h4><div class="row gap"><button class="btn ghost" data-act="cloudLogout">Odhlásiť sa</button><button class="btn danger" data-act="cloudDelete">Vymazať môj účet</button></div>' +
    '<p class="muted small"><a href="#" data-act="go" data-r="privacy">Zásady ochrany súkromia</a></p></div>';
};
A.cloudLogin = () => Cloud.login();
A.cloudLogout = () => UI.confirm('Odhlásiť sa?', 'Save ostane v tomto zariadení aj v cloude. Ukladanie do cloudu sa zastaví, kým sa znova neprihlásiš.', 'Odhlásiť', () => Cloud.logout());
A.cloudSyncNow = async function () { await Cloud.upload(true); UI.toast(Cloud.status === 'ok' ? 'Uložené v cloude.' : 'Nepodarilo sa – skontroluj internet.', Cloud.status === 'ok' ? 'ok' : 'err'); UI.refresh(); };
A.cloudNick = function () {
  UI.modal('<h3>Prezývka</h3><p class="muted small">Uvidia ju kamaráti v online režime. 3–16 znakov, bez vulgarizmov.</p><input class="inp" id="nick-in" maxlength="16" value="' + U.esc((Cloud.profile && Cloud.profile.nickname) || '') + '"><p class="err-t small" id="nick-err"></p><button class="btn wide" data-act="cloudNickSave">Uložiť</button>', { cls: 'sm' });
};
A.cloudNickSave = async function () {
  const v = U.$('#nick-in').value;
  try { await Cloud.setNick(v); UI.closeModal(); UI.toast('Prezývka uložená.', 'ok'); UI.refresh(); }
  catch (e) { U.$('#nick-err').textContent = e.message; }
};
A.cloudDelete = function () {
  UI.confirm('Vymazať účet?', 'Zmaže sa tvoj účet, prezývka a save v cloude. <b>Save v tomto telefóne ostane.</b> Toto sa nedá vrátiť.', 'Vymazať účet', async () => {
    try { await Cloud.rpc('delete_my_account'); Cloud.logoutLocal(); UI.toast('Účet vymazaný.', 'ok'); }
    catch (e) { UI.toast('Nepodarilo sa: ' + U.esc(e.message), 'err'); }
  });
};

/* ---------- ochrana súkromia ---------- */
UI.screens.privacy = function () {
  return '<div class="pad prose"><h3>Zásady ochrany súkromia</h3><p class="muted small">Football 27 · platné od 3. 12. 2026</p>' +
    '<p><b>Kto hru prevádzkuje:</b> Michal Erdélyi (súkromná osoba, fanúšikovský projekt). Kontakt: cez tlačidlo „Nahlásiť chybu / Nápad“ v hre.</p>' +
    '<p><b>Bez prihlásenia</b> sa save ukladá len v tvojom zariadení. Na server sa posiela iba anonymné náhodné ID zariadenia (pre počítadlo hráčov a počet zápasov) – bez mena, e-mailu či polohy.</p>' +
    '<p><b>S prihlásením cez Google</b> ukladáme: tvoj e-mail a Google ID (na prihlásenie), prezývku, save hry, čas posledného uloženia a typ zariadenia (napr. „iPhone“).</p>' +
    '<p><b>Nahlásenie chyby</b> obsahuje tvoju správu, verziu hry a typ zariadenia.</p>' +
    '<p><b>Na čo to slúži:</b> výlučne na fungovanie hry (cloud save, počítadlá, online funkcie). Údaje nepredávame, nepoužívame na reklamu a nezdieľame s nikým okrem poskytovateľa servera (Supabase, servery v EÚ – Frankfurt).</p>' +
    '<p><b>Tvoje práva:</b> účet aj všetky údaje si kedykoľvek vymažeš sám v Klub → Nastavenia → Účet → „Vymazať môj účet“. Údaje sa zmažú okamžite.</p>' +
    '<p><b>Cookies:</b> hra nepoužíva reklamné ani sledovacie cookies; ukladá len vlastné dáta v prehliadači (save, prihlásenie).</p>' +
    '<p class="muted small">Neoficiálna fanúšikovská hra, nie je spojená s EA SPORTS.</p></div>';
};

/* ---------- nahlásiť chybu / nápad ---------- */
A.report = function () {
  UI.modal('<h3>Nahlásiť chybu / Nápad</h3><div class="row gap"><button class="btn sm" id="rk-bug" data-act="reportKind" data-k="bug">🐞 Chyba</button><button class="btn sm ghost" id="rk-idea" data-act="reportKind" data-k="idea">💡 Nápad</button></div>' +
    '<textarea class="inp" id="rep-msg" rows="5" maxlength="1500" placeholder="Čo sa stalo? Kde v hre? Čím viac detailov, tým lepšie."></textarea><p class="muted small">Pridá sa verzia hry a typ zariadenia (' + U.esc(Cloud.devName()) + ').</p><button class="btn wide" data-act="reportSend">Odoslať</button>', { cls: 'sm' });
  UI._repKind = 'bug';
};
A.reportKind = function (d) { UI._repKind = d.k; U.$('#rk-bug').classList.toggle('ghost', d.k !== 'bug'); U.$('#rk-idea').classList.toggle('ghost', d.k !== 'idea'); };
A.reportSend = async function () {
  const msg = U.$('#rep-msg').value.trim();
  if (msg.length < 3) return UI.toast('Napíš aspoň pár slov.', 'err');
  try {
    await Cloud.fetch('/rest/v1/reports', { method: 'POST', body: { kind: UI._repKind || 'bug', message: msg, game_version: C.VERSION, device: (Cloud.devName() + ' · ' + navigator.userAgent).slice(0, 200), user_id: Cloud.uid() || null }, headers: { Prefer: 'return=minimal' } });
    UI.closeModal(); UI.toast('Odoslané – ďakujem!', 'ok');
  } catch (e) { UI.toast('Nepodarilo sa odoslať – skontroluj internet.', 'err'); }
};

/* ---------- záloha do súboru ---------- */
Cloud.backupName = () => 'Football27_save_' + new Date().toISOString().slice(0, 10) + '.json';
A.backupFile = async function () {
  if (!S.st) return;
  const json = JSON.stringify(S.st);
  const name = Cloud.backupName();
  const done = () => { S.st.lastBackup = Date.now(); S.st.backupSnooze = 0; S.save(); };
  try {
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Football 27 – záloha' });
      done(); UI.closeAll(); UI.toast('Záloha uložená. Na iPhone vyber „Uložiť do Súborov“.', 'ok'); return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  done(); UI.closeAll(); UI.toast('Záloha stiahnutá (' + name + ').', 'ok');
};
A.restoreFile = function () {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,.txt,.f27,application/json,text/plain';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    let st = null;
    try { const t = (await f.text()).trim(); st = t[0] === '{' ? JSON.parse(t) : JSON.parse(decodeURIComponent(escape(atob(t)))); } catch (e) { st = null; }
    if (!st || !st.items || !st.squads) return UI.toast('Tento súbor nie je záloha Football 27.', 'err');
    const s = Cloud.summary(st);
    UI.confirm('Obnoviť zo zálohy?', 'Záloha: <b>' + U.esc(s.name) + '</b>, úroveň ' + s.lvl + ', ' + U.fmt(s.coins) + ' mincí, ' + s.cards + ' predmetov.<br>Aktuálny save sa prepíše.', 'Obnoviť', () => {
      S.st = S.migrate(st); S.st._rev = (S.st._rev || 0) + 1; S.save(); UI.toast('Save obnovený.', 'ok'); setTimeout(() => location.reload(), 600);
    });
  };
  inp.click();
};

/* ---------- nastavenia: účet, záloha, nahlásenie ---------- */
(function () {
  const orig = UI.screens.settings;
  UI.screens.settings = function () {
    let html = orig.apply(this, arguments);
    const acc = '<div class="acc-row" data-act="go" data-r="account"><div class="acc-av sm">' + (Cloud.logged() ? U.esc(((Cloud.profile && Cloud.profile.nickname) || (Cloud.auth.user.email || '?'))[0].toUpperCase()) : '☁') + '</div><div><b>' + (Cloud.logged() ? 'Účet: ' + U.esc((Cloud.profile && Cloud.profile.nickname) || Cloud.auth.user.email || '') : 'Prihlásiť sa – cloud save') + '</b><span class="muted small">' + (Cloud.logged() ? 'Progres sa ukladá do cloudu' : 'Nestrať progres ani pri novom telefóne') + '</span></div>' + U.ico('chev') + '</div>';
    const file = '<h4>Záloha do súboru</h4><p class="muted small">Ulož si save ako súbor do iCloud Drive, Google Drive alebo Stiahnutých. Obnovíš ho kedykoľvek – aj na novom telefóne.</p><div class="row gap"><button class="btn" data-act="backupFile">' + U.ico('save') + ' Zálohovať save</button><button class="btn ghost" data-act="restoreFile">Obnoviť zo zálohy</button></div>';
    html = html.replace('<div class="pad">', '<div class="pad">' + acc).replace('<h4>Záloha savu</h4>', file + '<h4>Záloha cez kód</h4>');
    html = html.replace('<h4>Nebezpečná zóna</h4>', '<h4>Pomoc</h4><button class="btn ghost" data-act="report">🐞 Nahlásiť chybu / 💡 Nápad</button><h4>Nebezpečná zóna</h4>');
    return html;
  };
  const origBC = UI.backupCheck;
  UI.backupCheck = function () {
    const before = U.$$('.modal').length;
    origBC.apply(this, arguments);
    const m = U.$$('.modal')[before];
    if (m && m.querySelector('#exp-code')) {
      const b = U.h('<button class="btn wide" data-act="backupFile">' + U.ico('save') + ' Uložiť do súboru (odporúčané)</button>');
      const copy = m.querySelector('[data-act="copyCode"]');
      copy.classList.add('ghost'); copy.parentNode.insertBefore(b, copy);
      if (Cloud.logged() && Cloud.status === 'ok') { /* pri cloude stačí jemnejšia pripomienka */ }
    }
  };
  /* s cloudom netreba otravovať pripomienkami */
  const origDue = UI.backupDue;
  UI.backupDue = function () { if (Cloud.logged() && Cloud.status === 'ok' && !S.st.backupWanted) return false; return origDue.apply(this, arguments); };
})();

/* ---------- obchod: „Platby čoskoro“ pre bežných hráčov ---------- */
(function () {
  const orig = UI._storeOld;
  UI._storeOld = function (tab) {
    let html = orig.apply(this, arguments);
    if ((tab === 'coins' || tab === 'fp') && !Cloud.isFree()) {
      html = html.replace(/<p class="muted small">Simulovaný obchod[^<]*<\/p>/, '<div class="note pay-soon"><b>💳 Platby čoskoro</b><br><span class="small">Kúpa mincí a FC Pointov zatiaľ nie je dostupná. Mince zarábaš hraním – zápasy, divízie, výzvy, ciele a predaj na trhu.</span></div>')
        .replace(/class="bundle (coins|fpb)" data-act="buyBundle"/g, 'class="bundle $1 soon" data-act="paySoon"');
    } else if ((tab === 'coins' || tab === 'fp') && Cloud.isFree()) {
      html = html.replace(/<p class="muted small">Simulovaný obchod[^<]*<\/p>/, '<div class="note"><b>' + (Cloud.isAdmin() ? '👑 Admin' : '🧪 Tester') + '</b> – všetko zadarmo.</div>');
    }
    return html;
  };
  const origBuy = A.buyBundle;
  A.buyBundle = function (d) { if (!Cloud.isFree()) return A.paySoon(); return origBuy.apply(this, arguments); };
})();
A.paySoon = () => UI.toast('💳 Platby čoskoro – mince zatiaľ zarábaš hraním.');

/* ---------- domov: počítadlo + novinky ---------- */
(function () {
  const orig = UI.screens.home;
  UI.screens.home = function () {
    let html = orig.apply(this, arguments);
    const s = Cloud.stats;
    const strip = s ? '<div class="live-strip"><span><i class="dot-live"></i><b>' + U.fmt(s.online) + '</b> hrá teraz</span><span>👥 <b>' + U.fmt(s.total) + '</b> hráčov</span><span>⚽ <b>' + U.fmt(s.today) + '</b> zápasov dnes</span></div>' : '';
    const seen = Cloud.ls('f27_news_seen') || 0;
    const n = (Cloud.news || [])[0];
    const news = n && n.id > seen ? '<div class="news-card"><div class="news-h"><span class="tag">NOVINKA</span><button class="mx sm" data-act="newsHide" data-id="' + n.id + '">✕</button></div><h4>' + U.esc(n.title) + '</h4>' + (n.body ? '<p class="small">' + U.esc(n.body) + '</p>' : '') + '</div>' : '';
    const login = !Cloud.logged() && S.st && S.st.started && !Cloud.ls('f27_login_hint') ? '<div class="alert cloud-hint" data-act="go" data-r="account">☁ <span><b>Nový: cloud save.</b> Prihlás sa a nestratíš progres ani pri novom telefóne.</span><button class="mx sm" data-act="loginHintHide">✕</button></div>' : '';
    return html.replace('<div class="pad">', '<div class="pad">' + strip + login + news);
  };
})();
A.newsHide = function (d) { Cloud.ls('f27_news_seen', +d.id); UI.refresh(); };
A.loginHintHide = function (d, e) { Cloud.ls('f27_login_hint', 1); UI.refresh(); };

/* ---------- ADMIN ---------- */
UI.adminTab = 'visits';
UI.screens.admin = function (tab) {
  if (!Cloud.isAdmin()) return '<div class="pad empty">Len pre admina.</div>';
  tab = tab || UI.adminTab; UI.adminTab = tab;
  const tabs = [['visits', '📊 Návštevy'], ['give', 'Pridať'], ['news', 'Novinky'], ['reports', 'Hlásenia'], ['players', 'Hráči']];
  const bar = '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="admin" data-a="' + k + '">' + n + '</button>').join('') + '</div>';
  let body = '';
  if (tab === 'give') {
    const packs = C.allPacks();
    body = '<h4>Mince a FC Pointy</h4><div class="row gap"><input class="inp" id="ad-n" type="number" inputmode="numeric" placeholder="Počet" value="100000"><button class="btn" data-act="adGive" data-t="c">+ Mince</button><button class="btn fp" data-act="adGive" data-t="fp">+ FP</button></div>' +
      '<h4>Balíček</h4><div class="row gap"><select class="inp" id="ad-pack">' + Object.keys(packs).map(k => '<option value="' + k + '">' + U.esc(packs[k].n || k) + '</option>').join('') + '</select><button class="btn" data-act="adPack">Otvoriť</button></div>' +
      '<h4>Hráč</h4><input class="inp" id="ad-q" placeholder="Meno hráča (napr. Mbappé)"><div id="ad-res" class="ad-res"></div>';
    UI.after = () => { const q = U.$('#ad-q'); if (q) q.addEventListener('input', () => { clearTimeout(UI._adT); UI._adT = setTimeout(UI.adSearch, 250); }); };
  } else if (tab === 'visits') {
    body = '<div id="ad-vis" class="muted">Načítavam…</div>'; UI.after = UI.adLoadVisits;
  } else if (tab === 'news') {
    body = '<h4>Nová novinka</h4><input class="inp" id="nw-t" maxlength="80" placeholder="Nadpis"><textarea class="inp" id="nw-b" rows="3" maxlength="1000" placeholder="Text (nepovinné)"></textarea><button class="btn wide" data-act="adNews">Zverejniť</button><h4>Zverejnené</h4><div id="ad-news" class="muted">Načítavam…</div>';
    UI.after = UI.adLoadNews;
  } else if (tab === 'reports') {
    body = '<div id="ad-rep" class="muted">Načítavam…</div>'; UI.after = UI.adLoadReports;
  } else if (tab === 'players') {
    body = '<h4>Nastaviť testera</h4><p class="muted small">Tester má obchod zadarmo. Zadaj prezývku hráča.</p><div class="row gap"><input class="inp" id="ad-nick" placeholder="Prezývka"><button class="btn" data-act="adRole" data-r="tester">Tester</button><button class="btn ghost" data-act="adRole" data-r="player">Hráč</button></div><h4>Hráči s účtom</h4><div id="ad-pl" class="muted">Načítavam…</div>';
    UI.after = UI.adLoadPlayers;
  }
  return bar + '<div class="pad">' + body + '</div>';
};
A.adGive = function (d) {
  const n = Math.max(0, Math.min(1e9, Math.round(+U.$('#ad-n').value || 0)));
  if (!n) return;
  if (d.t === 'c') S.addCoins(n); else S.st.fp += n;
  S.notify(); UI.updateHeader(); UI.toast('Pridané: ' + U.fmt(n) + (d.t === 'c' ? ' mincí' : ' FP'), 'ok');
};
A.adPack = function () { const k = U.$('#ad-pack').value; UI.openPack(k, 'Admin'); };
UI.adSearch = function () {
  const q = U.norm(U.$('#ad-q').value || '');
  const box = U.$('#ad-res'); if (!box) return;
  if (q.length < 2) { box.innerHTML = ''; return; }
  const hits = DB.list.filter(c => U.norm(c.n).includes(q) || U.norm(c.fn || '').includes(q)).sort((a, b) => b.r - a.r).slice(0, 12);
  box.innerHTML = hits.map(c => '<div class="ad-hit"><span><b>' + c.r + '</b> ' + U.esc(c.n) + ' <span class="muted small">' + U.esc(c.club) + '</span></span><button class="btn sm" data-act="adCard" data-k="' + c.k + '">Pridať</button></div>').join('') || '<p class="muted small">Nič.</p>';
};
A.adCard = function (d) { const it = S.addItem(d.k, 0, true); if (it) { S.notify(); UI.toast('Hráč pridaný do klubu.', 'ok'); } };
A.adNews = async function () {
  const t = U.$('#nw-t').value.trim(), b = U.$('#nw-b').value.trim();
  if (!t) return UI.toast('Chýba nadpis.', 'err');
  try { await Cloud.fetch('/rest/v1/news', { method: 'POST', body: { title: t, body: b }, headers: { Prefer: 'return=minimal' } }); UI.toast('Zverejnené.', 'ok'); Cloud.loadNews(); UI.refresh(); }
  catch (e) { UI.toast('Chyba: ' + U.esc(e.message), 'err'); }
};
UI.adLoadNews = async function () {
  try {
    const r = await Cloud.fetch('/rest/v1/news?select=id,title,active,created_at&order=created_at.desc&limit=20');
    const el = U.$('#ad-news'); if (!el) return;
    el.innerHTML = r.map(n => '<div class="ad-hit"><span>' + (n.active ? '🟢 ' : '⚪ ') + U.esc(n.title) + '</span><button class="btn sm ghost" data-act="adNewsToggle" data-id="' + n.id + '" data-v="' + (n.active ? 0 : 1) + '">' + (n.active ? 'Skryť' : 'Zobraziť') + '</button></div>').join('') || 'Žiadne.';
  } catch (e) { U.$('#ad-news').textContent = 'Nepodarilo sa načítať.'; }
};
A.adNewsToggle = async function (d) { try { await Cloud.fetch('/rest/v1/news?id=eq.' + d.id, { method: 'PATCH', body: { active: d.v === '1' }, headers: { Prefer: 'return=minimal' } }); Cloud.loadNews(); UI.adLoadNews(); } catch (e) { UI.toast('Chyba.', 'err'); } };
UI.adLoadReports = async function () {
  try {
    const r = await Cloud.fetch('/rest/v1/reports?select=id,kind,message,game_version,device,done,created_at&order=done.asc,created_at.desc&limit=50');
    const el = U.$('#ad-rep'); if (!el) return;
    el.innerHTML = r.map(x => '<div class="rep ' + (x.done ? 'done' : '') + '"><div class="row between"><b>' + (x.kind === 'idea' ? '💡 Nápad' : '🐞 Chyba') + '</b><span class="muted small">' + new Date(x.created_at).toLocaleString('sk-SK') + '</span></div><p>' + U.esc(x.message) + '</p><span class="muted small">v' + U.esc(x.game_version || '') + ' · ' + U.esc((x.device || '').split(' · ')[0]) + '</span>' + (x.done ? '' : '<button class="btn sm ghost" data-act="adRepDone" data-id="' + x.id + '">Vybavené</button>') + '</div>').join('') || '<p>Zatiaľ nič.</p>';
  } catch (e) { U.$('#ad-rep').textContent = 'Nepodarilo sa načítať.'; }
};
A.adRepDone = async function (d) { try { await Cloud.fetch('/rest/v1/reports?id=eq.' + d.id, { method: 'PATCH', body: { done: true }, headers: { Prefer: 'return=minimal' } }); UI.adLoadReports(); } catch (e) {} };
UI.adLoadPlayers = async function () {
  try {
    const r = await Cloud.rpc('admin_players');
    const el = U.$('#ad-pl'); if (!el) return;
    el.innerHTML = '<table class="kv">' + r.map(p => '<tr><td>' + ({ admin: '👑 ', tester: '🧪 ' }[p.role] || '') + U.esc(p.nickname || '(bez prezývky)') + '</td><td>' + U.fmt(p.coins || 0) + ' 🪙<br><span class="muted small">' + new Date(p.last_seen).toLocaleDateString('sk-SK') + '</span></td></tr>').join('') + '</table>';
  } catch (e) { U.$('#ad-pl').textContent = 'Nepodarilo sa načítať.'; }
};
A.adRole = async function (d) {
  const nick = U.$('#ad-nick').value.trim(); if (!nick) return;
  try { const ok = await Cloud.rpc('admin_set_role', { p_nickname: nick, p_role: d.r }); UI.toast(ok ? 'Hotovo: ' + U.esc(nick) + ' = ' + d.r : 'Hráč s touto prezývkou neexistuje.', ok ? 'ok' : 'err'); UI.adLoadPlayers(); }
  catch (e) { UI.toast('Chyba: ' + U.esc(e.message), 'err'); }
};

/* ---------- návštevnosť (admin) ---------- */
UI.adDur = function (sec) { sec = sec || 0; if (sec < 60) return sec ? '< 1 min' : '0 min'; const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? h + ' h ' + m + ' min' : m + ' min'; };
UI.adWhen = function (t) { const d = new Date(t); return d.toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' }); };
UI.adLoadVisits = async function () {
  const el = U.$('#ad-vis'); if (!el) return;
  let r; try { r = await Cloud.rpc('admin_visits', { p_device: Cloud.device() }); } catch (e) { el.innerHTML = '<p>Chyba: ' + U.esc(e.message) + '</p>'; return; }
  if (!U.$('#ad-vis')) return;
  const days = r.days || [], today = days.find(d => d.day === r.today) || { n: 0, sec: 0, m: 0 };
  const week = days.filter(d => (new Date(r.today) - new Date(d.day)) / 864e5 < 7);
  const others = (r.list || []).filter(x => !x.own), mine = (r.list || []).filter(x => x.own);
  const me = r.me;
  const row = x => '<div class="vis-row' + (x.own ? ' own' : '') + '"><div><b>' + U.esc(x.kind || 'neznáme zariadenie') + '</b>' + (x.acc ? ' <span class="tag">účet</span>' : '') + (x.id === Cloud.device() ? ' <span class="tag">toto</span>' : '') +
    '<p class="muted small">prvýkrát ' + UI.adWhen(x.first) + ' · naposledy ' + UI.adWhen(x.last) + '</p><p class="small">⏱ spolu <b>' + UI.adDur(x.sec) + '</b> · dnes ' + UI.adDur(x.tsec) + ' · návštevy ' + (x.ses || 0) + ' · zápasy ' + (x.m || 0) + '</p></div>' +
    (x.acc && x.own ? '' : '<button class="btn sm ' + (x.own ? 'ghost' : '') + '" data-act="adMine" data-id="' + U.esc(x.id) + '" data-v="' + (x.own ? '0' : '1') + '">' + (x.own ? 'Nie je moje' : 'Moje') + '</button>') + '</div>';
  el.innerHTML = '<p class="muted small">Rátajú sa všetci – aj bez prihlásenia. Tvoje zariadenia sa nerátajú (prihlásené sa vylúčia samé, ostatné označ „Moje“).</p>' +
    '<div class="vis-kpi"><div><b>' + today.n + '</b><span>ľudí dnes</span></div><div><b>' + (r.new_today || 0) + '</b><span>nových dnes</span></div><div><b>' + UI.adDur(today.sec) + '</b><span>hrali dnes</span></div><div><b>' + r.total + '</b><span>ľudí celkovo</span></div></div>' +
    (me && !me.mine ? '<div class="note">Toto zariadenie sa ráta ako cudzí hráč. <button class="btn sm" data-act="adMine" data-id="' + U.esc(me.id) + '" data-v="1">Toto zariadenie je moje</button></div>' : '') +
    '<h4>Posledné dni</h4><div class="vis-days">' + (days.length ? days.map(d => '<div><span>' + new Date(d.day).toLocaleDateString('sk-SK', { weekday: 'short', day: 'numeric', month: 'numeric' }) + '</span><b>' + d.n + ' ľudí</b><span class="muted">' + UI.adDur(d.sec) + ' · ' + (d.m || 0) + ' záp.</span></div>').join('') : '<p>Zatiaľ nič.</p>') + '</div>' +
    '<p class="muted small">Za 7 dní: ' + UI.adDur(week.reduce((a, d) => a + (d.sec || 0), 0)) + ' hrania. Čas sa meria od 4.12. 2026 večer.</p>' +
    '<h4>Hráči (' + others.length + ')</h4>' + (others.map(row).join('') || '<p>Zatiaľ nikto.</p>') +
    '<h4>Tvoje zariadenia (' + mine.length + ')</h4>' + mine.map(row).join('') +
    '<button class="btn wide ghost" data-act="adVisRefresh">↻ Obnoviť</button>';
};
A.adVisRefresh = () => UI.adLoadVisits();
A.adMine = async function (d) {
  try { await Cloud.rpc('admin_mark_mine', { p_device: d.id, p_mine: d.v === '1' }); UI.toast(d.v === '1' ? 'Označené ako tvoje ✓' : 'Odznačené', 'ok'); UI.adLoadVisits(); }
  catch (e) { UI.toast('Chyba: ' + U.esc(e.message), 'err'); }
};

/* ---------- štart ---------- */
Cloud.start = async function () {
  Cloud.device();
  const red = Cloud.readRedirect();
  let justLogged = false;
  if (red && red.error) { setTimeout(() => UI.toast('Prihlásenie zlyhalo: ' + U.esc(red.error), 'err'), 1500); }
  else if (red && red.access_token) {
    try { await Cloud.setSession(red); justLogged = true; } catch (e) { Cloud.auth = null; console.warn('login', e); setTimeout(() => UI.toast('Prihlásenie zlyhalo – skús znova. (' + U.esc(e.message) + ')', 'err'), 1500); }
  } else {
    Cloud.auth = Cloud.ls(Cloud.AUTH_KEY);
  }
  Cloud.heartbeat(); setInterval(Cloud.heartbeat, 60000);
  Cloud.loadStats(); Cloud.loadNews();
  setInterval(() => { if (!document.hidden) Cloud.loadStats().then(() => { if (UI.route === 'home' && !UI.busy()) { const el = U.$('.live-strip'); if (el && Cloud.stats) el.outerHTML = '<div class="live-strip"><span><i class="dot-live"></i><b>' + U.fmt(Cloud.stats.online) + '</b> hrá teraz</span><span>👥 <b>' + U.fmt(Cloud.stats.total) + '</b> hráčov</span><span>⚽ <b>' + U.fmt(Cloud.stats.today) + '</b> zápasov dnes</span></div>'; } }); }, 90000);
  setInterval(Cloud.matchWatch, 3000);
  if (!Cloud.logged()) return;
  try { await Cloud.ensureToken(); if (Cloud.logged()) await Cloud.loadProfile(); } catch (e) { /* offline – použije uloženú rolu */ }
  if (!Cloud.logged()) return;
  await Cloud.sync();
  if (justLogged) {
    UI.toast('Prihlásený ✓ ' + (Cloud.isAdmin() ? '👑 Admin' : ''), 'ok');
    if (Cloud.profile && !Cloud.profile.nickname && Cloud.status !== 'conflict') setTimeout(A.cloudNick, 1200);
  }
  if (UI.route) UI.refresh();
};
window.addEventListener('online', () => { if (Cloud.logged()) { if (Cloud.status === 'offline' || Cloud.status === 'err') Cloud.sync(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) Cloud.upload().catch(() => {}); else if (Cloud.logged() && Cloud.status !== 'conflict') Cloud.sync(); });

/* hlavička: odznak cloudu */
(function () {
  const hc = document.getElementById('hdr-cur');
  if (hc && !document.getElementById('cl-badge')) { const b = document.createElement('span'); b.id = 'cl-badge'; b.className = 'cl-badge'; b.dataset.act = 'go'; b.dataset.r = 'account'; hc.appendChild(b); }
})();

/* spustiť po načítaní hry (UI.init beží v ui2.js) */
(function waitBoot() {
  if (document.getElementById('loading')) return setTimeout(waitBoot, 200);
  Cloud.start();
})();
