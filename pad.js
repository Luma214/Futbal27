/* =====================================================================
   Football 27 – KONZOLOVÝ REŽIM (v1.6)
   Ovládač PS5 / Xbox cez Gamepad API, svietiaci výber, lišta tlačidiel
   ako vo FIFA, režim na šírku.
   ===================================================================== */
'use strict';
const Pad = { on: false, type: 'ps', prev: [], held: {}, focus: null, raf: null, gp: null };
/* štandardné rozloženie (W3C): 0 ✕/A 1 ◯/B 2 ▢/X 3 △/Y 4 L1 5 R1 6 L2 7 R2 8 Create/View 9 Options/Menu 10 L3 11 R3 12-15 šípky 16 PS 17 touchpad */
Pad.LBL = {
  ps: { 0: '✕', 1: '◯', 2: '▢', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options', 10: 'L3', 11: 'R3', 17: 'Touchpad' },
  xbox: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'L3', 11: 'R3', 17: 'View' }
};
Pad.b = i => '<i class="pb pb-' + Pad.type + ' pb' + i + '">' + Pad.LBL[Pad.type][i] + '</i>';

/* ---------- vrstva a prvky, na ktoré sa dá prejsť ---------- */
Pad.layer = function () {
  const mods = U.$$('#modals .modal'); if (mods.length) return mods[mods.length - 1].querySelector('.modal-box');
  const po = U.$('.pack-ov'); if (po) return po;
  const mt = U.$('#match'); if (mt && mt.classList.contains('in')) return mt;
  return null;
};
Pad.items = function () {
  const L = Pad.layer();
  const roots = L ? [L] : [U.$('#hdr'), U.$('#view'), U.$('#nav')].filter(Boolean);
  const sel = '[data-act], button, input, select, textarea, .po-ready, .pick-opt, .lp';
  const out = [];
  for (const r of roots) for (const el of r.querySelectorAll(sel)) {
    if (el.disabled || el.closest('[data-act="noop"]') === el) continue;
    if (el.parentElement && el.parentElement.closest('[data-act]') && el.matches('i, span, b')) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 4 || b.height < 4 || getComputedStyle(el).visibility === 'hidden') continue;
    if (el.closest('.modal-bg')) continue;
    out.push(el);
  }
  return out;
};
Pad.setFocus = function (el) {
  if (Pad.focus) Pad.focus.classList.remove('pad-focus');
  Pad.focus = el;
  if (el) { el.classList.add('pad-focus'); el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: UI.isLite && UI.isLite() ? 'auto' : 'smooth' }); }
  Pad.hints();
};
Pad.valid = el => el && document.body.contains(el) && Pad.items().includes(el);
Pad.move = function (dx, dy) {
  const items = Pad.items(); if (!items.length) return;
  if (!Pad.valid(Pad.focus)) return Pad.setFocus(items[0]);
  const a = Pad.focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = Infinity;
  for (const el of items) {
    if (el === Pad.focus) continue;
    const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const vx = bx - ax, vy = by - ay;
    const main = dx ? vx * dx : vy * dy; if (main <= 2) continue;
    const cross = dx ? Math.abs(vy) : Math.abs(vx);
    const s = main + cross * 2.2;
    if (s < bs) { bs = s; best = el; }
  }
  if (best) Pad.setFocus(best);
  else { const sc = Pad.scroller(); if (sc && dy) sc.scrollBy({ top: dy * 160 }); }
};
Pad.scroller = function () { const L = Pad.layer(); return L ? (L.querySelector('.modal-in') || L) : U.$('#view'); };

/* ---------- akcie tlačidiel ---------- */
Pad.click = el => { if (!el) return; if (el.matches('input, select, textarea')) { el.focus(); return; } el.click(); };
Pad.inMatch = () => S.st && S.st.match && !S.st.match.applied && U.$('#match');
Pad.tabs = function (dir) {
  const L = Pad.layer() || U.$('#view');
  const t = L.querySelector('.tabs'); if (!t) return false;
  const bs = Array.from(t.querySelectorAll('button')); const i = bs.findIndex(b => b.classList.contains('on'));
  const n = bs[(i + dir + bs.length) % bs.length]; if (n) { n.click(); setTimeout(() => { const L2 = Pad.layer() || U.$('#view'); Pad.setFocus(L2.querySelector('.tabs button.on')); }, 80); }
  return true;
};
Pad.step = function (dir) {
  const L = Pad.layer() || U.$('#view');
  const near = Pad.focus && Pad.focus.closest('.stepper');
  const b = (near || L).querySelector('[data-act$="Step"][data-d="' + (dir < 0 ? '-1' : '1') + '"]');
  if (b) { b.click(); return true; }
  const sc = Pad.scroller(); if (sc) sc.scrollBy({ top: dir * sc.clientHeight * 0.85 });
  return false;
};
Pad.press = function (i) {
  Pad.on || Pad.activate();
  const f = Pad.valid(Pad.focus) ? Pad.focus : null;
  const po = U.$('.pack-ov');
  switch (i) {
    case 12: return Pad.move(0, -1); case 13: return Pad.move(0, 1); case 14: return Pad.move(-1, 0); case 15: return Pad.move(1, 0);
    case 0:
      if (po && U.$('.po-x.skip', po)) return U.$('.po-x', po).click();
      if (po && (!f || f.matches('.po-x'))) {
        /* v balíčku: ✕ rovno otvorí balíček, inak skočí na prvú rozumnú voľbu (nie na zatvorenie) */
        const rd = U.$('.po-ready', po); if (rd) return rd.click();
        const t = U.$('.pick-opt', po) || U.$('[data-pa]', po) || U.$('[data-lk]', po); if (t) return Pad.setFocus(t);
      }
      if (!f) return Pad.move(0, 1);
      return Pad.click(f);
    case 1: {
      if (po) return U.$('.po-x', po) && U.$('.po-x', po).click();
      const m = U.$$('#modals .modal').pop();
      if (m) { if (m.querySelector('.mx')) UI.closeModal(); return; }
      const bk = U.$('#hdr-back'); if (bk && bk.offsetParent) bk.click();
      return;
    }
    case 2: { /* rýchla akcia */
      const row = f && (f.closest('.irow, .pack-row, .offer, .fr-row, .ad-hit, .sub-row') || f);
      const b = row && row.querySelector('.btn:not(.ghost), button.btn');
      if (b && b !== f) return b.click();
      const L = Pad.layer(); const mb = L && L.querySelector('.modal-in .btn:not(.ghost)'); if (mb) return mb.click();
      return;
    }
    case 3: { /* detail */
      const k = f && (f.closest('[data-u], [data-k]'));
      if (k && (k.dataset.u || k.dataset.k)) return A.cardInfo({ u: k.dataset.u, k: k.dataset.k });
      return;
    }
    case 4: return Pad.tabs(-1); case 5: return Pad.tabs(1);
    case 6: return Pad.step(-1); case 7: return Pad.step(1);
    case 9: if (Pad.inMatch()) return A.matchPause(); return UI.go('settings');
    case 8: case 17: if (Pad.inMatch()) return; UI.closeAll(); return UI.go('home');
    case 10: { const ft = U.$('[data-act="mfPick"]'); if (ft) { Pad.setFocus(ft); return ft.click(); } return UI.toast('Filtre sú na Prestupovom trhu.'); }
    case 11: { /* porovnať */
      const m = U.$$('#modals .modal').pop(); const cb = m && m.querySelector('[data-act="padCompare"]'); if (cb) return cb.click();
      const k = f && f.closest('[data-u], [data-k]');
      if (k) { const key = k.dataset.k || (S.item(k.dataset.u) || {}).k; if (key) return A.padCompare({ k: key }); }
      return;
    }
  }
};

/* ---------- lišta tlačidiel (ako vo FIFA) ---------- */
Pad.hints = function () {
  const bar = U.$('#pad-bar'); if (!bar) return;
  if (!Pad.on) { bar.classList.remove('on'); return; }
  const h = [[0, 'Vybrať'], [1, 'Späť']];
  const f = Pad.valid(Pad.focus) ? Pad.focus : null;
  const L = Pad.layer();
  if (U.$('.pack-ov')) { bar.innerHTML = Pad.b(0) + ' Otvoriť / Preskočiť ' + Pad.b(1) + ' Odložiť'; bar.classList.add('on'); return; }
  if (Pad.inMatch()) { bar.innerHTML = Pad.b(9) + ' Pauza ' + (U.$('.pause-m') ? Pad.b(4) + Pad.b(5) + ' Striedania/Taktika ' + Pad.b(0) + ' Vybrať' : ''); bar.classList.add('on'); return; }
  if (f && f.closest('[data-u], [data-k]')) { h.push([3, 'Detail'], [11, 'Porovnať']); }
  if ((L || U.$('#view')).querySelector('.tabs')) h.push([4, ''], [5, 'Záložky']);
  if ((L || U.$('#view')).querySelector('[data-act$="Step"]')) h.push([6, ''], [7, 'Cena −/+']);
  else h.push([6, ''], [7, 'Strana']);
  if (UI.route === 'market' || UI.route === 'transfers') h.push([10, 'Filtre']);
  if (f && f.closest('.irow, .pack-row, .offer, .fr-row') && f.closest('.irow, .pack-row, .offer, .fr-row').querySelector('.btn')) h.push([2, 'Akcia']);
  h.push([9, 'Nastavenia']);
  bar.innerHTML = h.map(([i, t]) => Pad.b(i) + (t ? ' <span>' + t + '</span>' : '')).join(' ');
  bar.classList.add('on');
};

/* ---------- slučka ---------- */
Pad.activate = function () {
  Pad.on = true; document.documentElement.classList.add('pad-on');
  if (!Pad.valid(Pad.focus)) { const it = Pad.items(); Pad.setFocus(it.find(e => e.classList.contains('on')) || it[0]); }
  Pad.hints();
};
Pad.deactivate = function () {
  if (!Pad.on) return; Pad.on = false; document.documentElement.classList.remove('pad-on');
  if (Pad.focus) Pad.focus.classList.remove('pad-focus'); Pad.hints();
};
Pad.rumble = function (ms, s) {
  try { const g = Pad.gp; const a = g && g.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * 0.6 }); } catch (e) {}
};
Pad.loop = function () {
  Pad.raf = requestAnimationFrame(Pad.loop);
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const g = Array.from(gps || []).find(x => x && x.connected);
  if (!g) return;
  Pad.gp = g;
  Pad.type = /054c|dualsense|dualshock|playstation|wireless controller|sony/i.test(g.id) ? 'ps' : /xbox|045e|microsoft/i.test(g.id) ? 'xbox' : Pad.type;
  const now = performance.now();
  const pressed = g.buttons.map(b => b && (b.pressed || b.value > 0.5));
  /* ľavá páčka ako šípky */
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  if (ay < -0.55) pressed[12] = true; if (ay > 0.55) pressed[13] = true; if (ax < -0.55) pressed[14] = true; if (ax > 0.55) pressed[15] = true;
  pressed.forEach((p, i) => {
    const was = Pad.prev[i];
    if (p && !was) { Pad.held[i] = now; Pad.press(i); }
    else if (p && was && [12, 13, 14, 15, 6, 7].includes(i) && now - Pad.held[i] > 380) { Pad.held[i] = now - 380 + 110; Pad.press(i); }
    /* držať ✕ pri balíčku = preskočiť */
    if (p && i === 0 && now - Pad.held[0] > 500 && U.$('.po-x.skip')) { U.$('.po-x').click(); Pad.held[0] = now + 99999; }
  });
  Pad.prev = pressed;
  /* pravá páčka – posúvanie */
  const ry = g.axes[3] || 0;
  if (Math.abs(ry) > 0.2) { const sc = Pad.scroller(); if (sc) sc.scrollBy({ top: ry * 18 }); if (!Pad.on) Pad.activate(); }
  if (Pad.on && Pad.focus && !document.body.contains(Pad.focus)) { const it = Pad.items(); Pad.setFocus(it.find(e => e.classList.contains('on')) || it[0]); }
  else if (Pad.on && ((Pad._hT || 0) < now - 600)) { Pad._hT = now; if (Pad.focus && !Pad.valid(Pad.focus)) { const it = Pad.items(); Pad.setFocus(it[0]); } else Pad.hints(); }
};
window.addEventListener('gamepadconnected', e => { Pad.gp = e.gamepad; Pad.type = /054c|dualsense|playstation|wireless controller|sony/i.test(e.gamepad.id) ? 'ps' : /xbox|045e|microsoft/i.test(e.gamepad.id) ? 'xbox' : 'ps'; UI.toast('🎮 Ovládač pripojený (' + (Pad.type === 'ps' ? 'PlayStation' : 'Xbox') + ')', 'ok'); Pad.activate(); if (!Pad.raf) Pad.loop(); });
window.addEventListener('gamepaddisconnected', () => { UI.toast('🎮 Ovládač odpojený.'); Pad.deactivate(); });
['touchstart', 'mousedown'].forEach(ev => document.addEventListener(ev, () => Pad.deactivate(), { passive: true, capture: true }));
if (navigator.getGamepads) Pad.loop();
document.body.insertAdjacentHTML('beforeend', '<div id="pad-bar"></div>');

/* ---------- rozpis ovládača ---------- */
UI.titles.padhelp = 'Ovládač'; UI.tabOf.padhelp = 'club';
UI.screens.padhelp = function () {
  const rows = [[[12, 13, 14, 15], 'Šípky / ľavá páčka', 'Pohyb po menu, kartách, zostave'], [[0], '', 'Potvrdiť, vybrať · držať pri balíčku = preskočiť'], [[1], '', 'Späť, zavrieť'], [[2], '', 'Rýchla akcia (kúpiť, do zostavy, predať…)'], [[3], '', 'Detail karty'],
    [[4, 5], '', 'Prepínanie záložiek'], [[6, 7], '', 'Na trhu a pri predaji cena − / + · inak listovanie po stranách'], [[11], '', 'Porovnať kartu s hráčom v zostave'], [[10], '', 'Filtre na trhu'], [[9], '', 'V zápase Pauza, inak Nastavenia'], [[17], '', 'Rýchlo na Domov'], [[], 'Pravá páčka', 'Posúvanie stránky']];
  return '<div class="pad"><p class="muted small">Pripoj ovládač cez Bluetooth (PS5: drž PS + Create, kým nebliká; Xbox: tlačidlo párovania). Stav: <b>' + (Pad.gp ? 'pripojený (' + (Pad.type === 'ps' ? 'PlayStation' : 'Xbox') + ')' : 'nepripojený') + '</b></p>' +
    '<div class="chips"><button class="chip ' + (Pad.type === 'ps' ? 'on' : '') + '" data-act="padType" data-v="ps">PlayStation</button><button class="chip ' + (Pad.type === 'xbox' ? 'on' : '') + '" data-act="padType" data-v="xbox">Xbox</button></div>' +
    '<table class="kv pad-t">' + rows.map(([b, n, d]) => '<tr><td>' + (b.length && !n ? b.map(Pad.b).join(' ') : (b.length === 4 ? '✚ ' : '') + n) + '</td><td>' + d + '</td></tr>').join('') + '</table>' +
    '<p class="muted small">Dole na obrazovke sa pri hraní s ovládačom ukazuje lišta s tlačidlami, ktoré práve fungujú. Keď sa dotkneš displeja, lišta zmizne.</p></div>';
};
A.padType = d => { Pad.type = d.v; UI.refresh(); };
