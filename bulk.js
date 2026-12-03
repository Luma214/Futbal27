/* =====================================================================
   Football 27 – HROMADNÝ VÝBER (v1.8.6)
   Nepriradené, Úložisko SBC a Hráči v klube: označ viac kariet naraz
   a daj ich do rýchleho predaja, na prestupovú listinu, do klubu
   alebo do úložiska SBC. Ovládač: ▢ označiť, △ akcie, ◯ koniec.
   ===================================================================== */
'use strict';
const Bulk = { on: false, sel: new Set(), route: null, ROUTES: ['unassigned', 'storage', 'players'] };
Bulk.key = u => (typeof u === 'string' && /^\d+$/.test(u) ? +u : u);
Bulk.here = () => Bulk.ROUTES.includes(UI.route) && !UI.modalStack.length;
Bulk.inAnySquad = u => S.st.squads.some(sq => sq.xi.includes(u) || sq.bench.includes(u));
/* karty, ktoré sa na tejto obrazovke dajú označiť */
Bulk.pool = function () {
  let L = [];
  if (UI.route === 'unassigned') L = S.st.unassigned.slice();
  else if (UI.route === 'storage') L = S.st.storage.slice();
  else if (UI.route === 'players') L = UI.playersList().map(x => x.it.u);
  return L.filter(u => S.item(u) && S.card(u) && !Bulk.inAnySquad(u));
};
Bulk.items = () => Array.from(Bulk.sel).filter(u => S.item(u) && S.card(u) && !Bulk.inAnySquad(u));
Bulk.reset = function () { Bulk.on = false; Bulk.sel.clear(); };
Bulk.start = function () { Bulk.on = true; UI.refresh(); };
Bulk.stop = function () { Bulk.reset(); UI.refresh(); };
Bulk.toggle = function (u, el) {
  u = Bulk.key(u);
  if (Bulk.inAnySquad(u)) { UI.toast('Hráč je v tíme – najprv ho z tímu vyber.', 'err'); return; }
  if (Bulk.sel.has(u)) Bulk.sel.delete(u); else Bulk.sel.add(u);
  Bulk.paint(); if (el) el.classList.toggle('bk-on', Bulk.sel.has(u));
};
/* vyznačenie bez nového vykreslenia (rýchle aj pri stovkách kariet) */
Bulk.paint = function () {
  const v = U.$('#view'); if (!v) return;
  v.classList.toggle('bk-mode', Bulk.on && Bulk.ROUTES.includes(UI.route));
  if (Bulk.on) U.$$('[data-act="cardInfo"][data-u]', v).forEach(e => { const u = Bulk.key(e.dataset.u); e.classList.toggle('bk-on', Bulk.sel.has(u)); e.classList.toggle('bk-lock', Bulk.inAnySquad(u)); });
  const n = Bulk.items().length;
  const c = U.$('#bk-n'); if (c) c.textContent = n;
  const a = U.$('#bk-act'); if (a) a.disabled = !n;
};
Bulk.bar = function () {
  if (!Bulk.on) return '<div class="bk-bar"><button class="btn sm ghost" data-act="bkStart">☑ Vybrať viac</button><span class="muted small">Označ viac hráčov naraz – predaj, presun, úložisko</span></div>';
  return '<div class="bk-bar on"><span class="bk-cnt">Vybrané: <b id="bk-n">0</b></span>' +
    '<button class="btn sm ghost" data-act="bkMark">Označiť ▾</button>' +
    '<button class="btn sm" id="bk-act" data-act="bkMenu">Akcie</button>' +
    '<button class="btn sm ghost" data-act="bkStop">Hotovo</button></div>';
};
/* rýchle označenie skupín */
Bulk.GROUPS = [
  ['all', 'Všetko', () => true],
  ['bronze', 'Bronzoví', c => c.tier === 'bronze' && !c.special],
  ['silver', 'Strieborní', c => c.tier === 'silver' && !c.special],
  ['gold', 'Zlatí (bez špeciálnych)', c => c.tier === 'gold' && !c.special],
  ['r74', 'Rating 74 a menej', c => c.r <= 74],
  ['untr', 'Neobchodovateľní', (c, it) => !it.t],
  ['tr', 'Obchodovateľní', (c, it) => !!it.t],
  ['dup', 'Duplikáty (karta už je v klube)', (c, it) => it.l !== 'club' && !!S.clubHasDup(it)]
];
A.bkStart = () => Bulk.start();
A.bkStop = () => Bulk.stop();
A.bkMark = function () {
  const pool = Bulk.pool();
  const rows = Bulk.GROUPS.map(([k, n, fn]) => { const m = pool.filter(u => fn(S.card(u), S.item(u))).length; return m ? '<button class="btn wide ghost bk-g" data-act="bkGroup" data-g="' + k + '">' + n + ' <span class="muted">(' + m + ')</span></button>' : ''; }).join('');
  UI.modal('<h3>Označiť</h3><p class="muted small">Pridá skupinu k výberu. Hráči v tíme sa neoznačia.</p>' + (rows || '<div class="empty">Nie je čo označiť.</div>') +
    (Bulk.sel.size ? '<button class="btn wide ghost" data-act="bkClear">Zrušiť výber</button>' : ''), { cls: 'sm' });
};
A.bkGroup = function (d) {
  const g = Bulk.GROUPS.find(x => x[0] === d.g); if (!g) return;
  let n = 0; Bulk.pool().forEach(u => { if (g[2](S.card(u), S.item(u)) && !Bulk.sel.has(u)) { Bulk.sel.add(u); n++; } });
  UI.closeAll(); Bulk.paint(); UI.toast('Označených +' + n + ' (spolu ' + Bulk.items().length + ').');
};
A.bkClear = function () { Bulk.sel.clear(); UI.closeAll(); Bulk.paint(); };
/* akcie */
Bulk.plan = function () {
  const L = Bulk.items();
  const qs = L.reduce((a, u) => a + Price.quickSell(S.card(u)), 0);
  const tl = L.filter(u => S.item(u).t);
  const club = L.filter(u => S.item(u).l !== 'club');
  const clubOk = club.filter(u => { const it = S.item(u); const d = S.clubHasDup(it); return !d || (it.t && !d.t); });
  const st = L.filter(u => !S.item(u).t && S.item(u).l !== 'storage');
  return { L, qs, tl, club, clubOk, st };
};
A.bkMenu = function () {
  const p = Bulk.plan(); if (!p.L.length) return UI.toast('Najprv označ hráčov.');
  const tlFree = C.TL_MAX - S.st.tl.length, stFree = C.STORAGE_MAX - S.st.storage.length;
  const b = (act, label, n, note, cls) => '<button class="btn wide ' + (cls || '') + '" data-act="' + act + '"' + (n ? '' : ' disabled') + '>' + label + ' (' + n + ')' + (note ? '<small class="bk-note">' + note + '</small>' : '') + '</button>';
  UI.modal('<h3>Vybraní hráči: ' + p.L.length + '</h3>' +
    b('bkQS', 'Rýchly predaj · ' + UI.coin + U.fmt(p.qs), p.L.length, '', 'danger') +
    (UI.route !== 'storage' || p.tl.length ? b('bkTL', 'Na prestupovú listinu', Math.min(p.tl.length, Math.max(0, tlFree)), !S.unlocked('market') ? 'Trh sa odomkne na úrovni ' + C.featureLevel('market') : p.tl.length > tlFree ? 'Voľných miest: ' + Math.max(0, tlFree) + '/' + C.TL_MAX : (p.L.length > p.tl.length ? 'neobchodovateľní ostanú' : '')) : '') +
    (UI.route !== 'players' ? b('bkClub', 'Do klubu', p.clubOk.length, p.club.length > p.clubOk.length ? (p.club.length - p.clubOk.length) + ' už v klube máš' : '') : '') +
    (UI.route !== 'storage' ? b('bkStore', 'Do úložiska SBC', Math.min(p.st.length, Math.max(0, stFree)), p.st.length > stFree ? 'Voľných miest: ' + Math.max(0, stFree) + '/' + C.STORAGE_MAX : (p.L.length > p.st.length ? 'len neobchodovateľní' : '')) : '') +
    '<p class="muted small center">Hráčov z Nepriradených a z Úložiska môžeš priamo použiť vo výzvach (SBC).</p>', { cls: 'sm' });
};
Bulk.done = function (msg) { Bulk.reset(); UI.closeAll(); S.notify(); UI.toast(msg, 'ok'); UI.refresh(); };
A.bkQS = function () {
  const p = Bulk.plan();
  const rare = p.L.filter(u => { const c = S.card(u); return c.special || c.legend || c.r >= 85; }).length;
  UI.closeAll();
  UI.confirm('Rýchly predaj', 'Predať ' + p.L.length + ' hráčov za ' + U.fmt(p.qs) + ' mincí?' + (rare ? ' Pozor: medzi nimi je ' + rare + ' špeciálnych alebo 85+.' : '') + ' Toto sa nedá vrátiť.', 'Predať', () => {
    let s = 0, n = 0; Bulk.items().forEach(u => { s += S.quickSell(u); n++; }); Bulk.done(n + ' predaných · +' + U.fmt(s) + ' mincí');
  });
};
A.bkTL = function () {
  if (!S.unlocked('market')) return UI.toast('Prestupový trh sa odomkne na úrovni ' + C.featureLevel('market') + '.', 'err');
  const p = Bulk.plan(); let n = 0; p.tl.forEach(u => { if (Market.addToTL(u)) n++; });
  Bulk.done(n + ' na prestupovej listine' + (n < p.tl.length ? ' · listina je plná (' + C.TL_MAX + ')' : '') + '. Na trh ich dáš tlačidlom „Všetko znovu na trh“.');
};
A.bkClub = function () { const p = Bulk.plan(); let n = 0; p.club.forEach(u => { if (S.sendToClub(u)) n++; }); Bulk.done(n + ' poslaných do klubu' + (n < p.club.length ? ' · ' + (p.club.length - n) + ' už v klube máš' : '')); };
A.bkStore = function () {
  const p = Bulk.plan(); let n = 0;
  p.st.forEach(u => { const it = S.item(u); const wasClub = it.l === 'club'; if (S.sendToStorage(u)) n++; else if (wasClub) it.l = 'club'; });
  Bulk.done(n + ' v úložisku SBC' + (n < p.st.length ? ' · úložisko je plné (' + C.STORAGE_MAX + ')' : ''));
};

/* napojenie */
(function () {
  const oCard = A.cardInfo;
  A.cardInfo = function (d, el) {
    if (Bulk.on && Bulk.here() && d && d.u) { const t = el || U.$('#view [data-act="cardInfo"][data-u="' + d.u + '"]'); return Bulk.toggle(d.u, t); }
    return oCard.apply(this, arguments);
  };
  const oGo = UI.go;
  UI.go = function (route) { if (route !== UI.route) { Bulk.reset(); UI.unShow = null; } return oGo.apply(this, arguments); };
  const oRen = UI.render;
  UI.render = function () {
    const r = oRen.apply(this, arguments);
    if (Bulk.ROUTES.includes(UI.route)) {
      const sc = U.$('#view > .screen');
      const empty = UI.route === 'unassigned' ? !S.st.unassigned.length : UI.route === 'storage' ? !S.st.storage.length : !S.clubItems().length;
      if (sc && !empty) sc.insertAdjacentHTML('afterbegin', Bulk.bar());
      Bulk.paint();
    } else { const v = U.$('#view'); if (v) v.classList.remove('bk-mode'); }
    return r;
  };
  if (typeof Pad === 'undefined') return;
  const op = Pad.press;
  Pad.press = function (i) {
    if (Bulk.here() && !Pad.layer()) {
      const f = Pad.focus && Pad.focus.closest && Pad.focus.closest('[data-act="cardInfo"][data-u]');
      if (i === 2) { if (!Bulk.on) { Bulk.on = true; if (f) Bulk.sel.add(Bulk.key(f.dataset.u)); UI.refresh(); Pad.hints(); return; } if (f) { Bulk.toggle(f.dataset.u, f); return; } }
      if (Bulk.on && i === 3) return A.bkMenu();
      if (Bulk.on && i === 1) { Bulk.stop(); Pad.hints(); return; }
    }
    return op.apply(this, arguments);
  };
  const oh = Pad.hints;
  Pad.hints = function () {
    oh.apply(this, arguments);
    const bar = U.$('#pad-bar'); if (!bar || !Pad.on || !Bulk.here() || Pad.layer()) return;
    bar.innerHTML = Bulk.on
      ? Pad.b(0) + ' <span>Označiť</span> ' + Pad.b(3) + ' <span>Akcie</span> ' + Pad.b(1) + ' <span>Hotovo</span> ' + Pad.b(6) + Pad.b(7) + ' <span>Strana</span>'
      : Pad.b(0) + ' <span>Detail</span> ' + Pad.b(2) + ' <span>Vybrať viac</span> ' + Pad.b(1) + ' <span>Späť</span> ' + Pad.b(6) + Pad.b(7) + ' <span>Strana</span>' + (UI.route === 'players' ? ' ' + Pad.b(10) + ' <span>Filtre</span>' : '');
  };
})();
