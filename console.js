/* =====================================================================
   Football 27 – KONZOLOVÝ REŽIM NA ŠÍRKU (v1.6.2)
   Zapne sa len pri telefóne na šírku (nízka výška). Na výšku sa nič nemení.
   Horné záložky ako na PS5, huby bez rolovania, Tím s veľkým ihriskom
   zhora, zápas v dvoch stĺpcoch.
   ===================================================================== */
'use strict';
const Cons = { mq: window.matchMedia('(orientation: landscape) and (max-height: 600px)') };
Cons.on = () => Cons.mq.matches;
Cons.apply = function () {
  const was = document.documentElement.classList.contains('cons');
  document.documentElement.classList.toggle('cons', Cons.on());
  if (was !== Cons.on()) {
    Cons.wrapMatch();
    if (UI.route === 'squad' && !UI.busy()) UI.refresh();
    if (typeof Pad !== 'undefined' && Pad.on) setTimeout(() => { Pad.setFocus(Pad.items()[0]); }, 120);
  }
};
Cons.mq.addEventListener ? Cons.mq.addEventListener('change', Cons.apply) : Cons.mq.addListener(Cons.apply);
window.addEventListener('resize', () => setTimeout(Cons.apply, 60));

/* ---------- zápas: dva stĺpce (na výšku sa obaly správajú ako keby neboli) ---------- */
Cons.wrapMatch = function () {
  const m = U.$('#match'); if (!m || m.querySelector('.mt-L')) return;
  const L = document.createElement('div'); L.className = 'mt-L';
  const R = document.createElement('div'); R.className = 'mt-R';
  const kids = Array.from(m.children);
  if (!kids.length) return;
  let right = false, n = 0;
  for (const k of kids) {
    if (k.classList.contains('mt-sec')) { n++; if (n === 2) right = true; }
    (right ? R : L).appendChild(k);
  }
  m.appendChild(L); m.appendChild(R);
};
(function () {
  const orig = UI.showMatch;
  UI.showMatch = function () { const r = orig.apply(this, arguments); Cons.wrapMatch(); return r; };
})();

/* ---------- Tím na šírku: ihrisko zhora v strede, panely po stranách ---------- */
(function () {
  const orig = UI.screens.squad;
  UI.screens.squad = function () {
    if (!Cons.on()) return orig.apply(this, arguments);
    const sq = S.squad();
    if (!sq) return '<div class="pad empty">Nemáš tím.</div>';
    const sc = S.squadCards(sq);
    const F = C.FORMATIONS[sq.f];
    const pad = typeof Pad !== 'undefined' && Pad.on;
    const pitch = F.map(([pos, x, y], i) => {
      const c = sc.cards[i];
      const sel = UI.sel && UI.sel.t === 'xi' && UI.sel.i === i;
      return '<div class="slot' + (sel ? ' sel' : '') + '" style="left:' + (8 + x * 0.84) + '%;top:' + (6 + y * 0.86) + '%" data-act="slotTap" data-drag="xi" data-t="xi" data-i="' + i + '" data-u="' + (sq.xi[i] || '') + '">' +
        (c ? UI.card(c, 's', { chem: sc.chem.per[i], oop: !sc.chem.inPos[i], slotPos: pos, untr: !S.item(sq.xi[i]).t }) : UI.card(null, 's')) + '</div>';
    }).join('');
    const bench = sq.bench.map((u, i) => {
      const sel = UI.sel && UI.sel.t === 'bench' && UI.sel.i === i;
      return '<div class="bslot' + (sel ? ' sel' : '') + '" data-act="slotTap" data-drag="bench" data-t="bench" data-i="' + i + '" data-u="' + (u || '') + '">' + (u && S.card(u) ? UI.card(S.card(u), 's') : UI.card(null, 's')) + '</div>';
    }).join('');
    const selC = UI.sel ? (UI.sel.t === 'xi' ? sc.cards[UI.sel.i] : S.card(sq.bench[UI.sel.i])) : null;
    const act = UI.sel
      ? '<div class="cs-sel"><b>' + U.esc(selC ? selC.n : 'Prázdne miesto') + '</b><span class="muted small">' + (pad ? Pad.b(0) + ' na inom hráčovi = výmena' : 'Ťukni na iného hráča = výmena') + '</span>' +
        '<button class="btn sm" data-act="selDetail">' + (pad ? Pad.b(3) + ' ' : '') + 'Detail</button><button class="btn sm" data-act="selReplace">Nahradiť</button><button class="btn sm ghost" data-act="selRemove">Odstrániť</button><button class="btn sm ghost" data-act="selCancel">' + (pad ? Pad.b(1) + ' ' : '') + 'Zrušiť</button></div>'
      : '<p class="muted small cs-hint">' + (pad ? Pad.b(0) + ' vyber hráča · ' + Pad.b(3) + ' detail · ' + Pad.b(11) + ' porovnať' : 'Ťukni na hráča a vymeň ho, alebo ho potiahni.') + '</p>';
    return '<div class="cs-wrap">' +
      '<aside class="cs-l"><div class="cs-name" data-act="go" data-r="squads">' + U.esc(sq.name) + ' ▾</div>' +
      '<div class="cs-kv"><span>Formácia</span><b data-act="pickFormation">' + sq.f + ' ▾</b></div>' +
      '<div class="cs-kv"><span>Hodnotenie</span><b>' + sc.tr + ' <small>' + UI.stars(Chem.stars(sc.tr)) + '</small></b></div>' +
      '<div class="cs-kv"><span>Súhra</span><b class="' + (sc.chem.total >= 30 ? 'up' : '') + '">' + sc.chem.total + '/33</b></div>' +
      '<div class="cs-tac">' + ['att', 'bal', 'def'].map(t => '<button class="btn sm ' + ((sq.tac || 'bal') === t ? '' : 'ghost') + '" data-act="setTac" data-t="' + t + '">' + ({ att: 'Útočná', bal: 'Vyrovnaná', def: 'Obranná' })[t] + '</button>').join('') + '</div>' +
      '<button class="btn sm ghost wide" data-act="autoSquad">Generátor tímu</button><button class="btn sm ghost wide" data-act="shareSquad">📸 Zdieľať zostavu</button></aside>' +
      '<section class="cs-pitch"><div class="cs-field"><i class="cs-mid"></i><i class="cs-c"></i><i class="cs-bt"></i><i class="cs-bb"></i></div>' + pitch + '</section>' +
      '<aside class="cs-r">' + act + '<h4>Lavička</h4><div class="cs-bench">' + bench + '</div></aside></div>';
  };
})();

/* ---------- L1/R1: bez podzáložiek prepína hlavné menu ---------- */
(function () {
  if (typeof Pad === 'undefined') return;
  const orig = Pad.tabs;
  Pad.tabs = function (dir) {
    const L = Pad.layer() || U.$('#view');
    if (L.querySelector('.tabs')) return orig.call(this, dir);
    if (Pad.layer()) return false;
    const bs = Array.from(document.querySelectorAll('#nav button'));
    const i = bs.findIndex(b => b.classList.contains('on'));
    const n = bs[(i + dir + bs.length) % bs.length];
    if (n) { n.click(); setTimeout(() => { const it = Pad.items(); Pad.setFocus(it.find(e => e.closest('#view')) || it[0]); }, 120); }
    return true;
  };
  /* text v lište pre Tím */
  const origH = Pad.hints;
  Pad.hints = function () {
    origH.apply(this, arguments);
    const bar = U.$('#pad-bar'); if (!bar || !Pad.on) return;
    if (U.$('.pack-ov .lk-ni')) { bar.innerHTML = Pad.b(0) + ' <span>Vybrať</span> ' + Pad.b(1) + ' <span>Neskôr</span>'; return; }
    if (UI.route === 'squad' && !Pad.layer()) bar.innerHTML = Pad.b(0) + ' <span>' + (UI.sel ? 'Vymeniť' : 'Vybrať') + '</span> ' + Pad.b(1) + ' <span>' + (UI.sel ? 'Zrušiť' : 'Späť') + '</span> ' + Pad.b(3) + ' <span>Detail</span> ' + Pad.b(11) + ' <span>Porovnať</span> ' + Pad.b(4) + Pad.b(5) + ' <span>Menu</span> ' + Pad.b(9) + ' <span>Nastavenia</span>';
  };
  /* ◯ na Tíme zruší výber */
  const origP = Pad.press;
  Pad.press = function (i) {
    if (i === 1 && UI.route === 'squad' && UI.sel && !Pad.layer()) { UI.sel = null; UI.refresh(); return; }
    return origP.apply(this, arguments);
  };
})();


/* =====================================================================
   v1.8.1 – ovládač ako na konzole
   · L1/R1 vždy prepína hlavné menu, D-pad chodí len po obsahu
   · krížik ✕ v okne sa nevyberá (◯ zatvára), okno začne na aktuálnej voľbe
   · po otvorení obrazovky je hneď vybraná prvá vec, výber ostáva v strede
   ===================================================================== */
(function () {
  if (typeof Pad === 'undefined') return;
  Pad.tabs = function (dir) {
    const L = Pad.layer();
    if (L) {
      const t = L.querySelector('.tabs'); if (!t) return false;
      const bs = Array.from(t.querySelectorAll('button')); const i = bs.findIndex(b => b.classList.contains('on'));
      const n = bs[(i + dir + bs.length) % bs.length]; if (n) n.click(); return true;
    }
    const bs = Array.from(document.querySelectorAll('#nav button'));
    const i = bs.findIndex(b => b.classList.contains('on'));
    const n = bs[(i + dir + bs.length) % bs.length];
    if (n) { Pad._fresh = true; n.click(); }
    return true;
  };
  const oItems = Pad.items;
  Pad.items = function () {
    const L = Pad.layer();
    let out = oItems.call(this);
    if (!L) out = out.filter(e => e.closest('#view'));
    return out.filter(e => !e.matches('.mx, .mgrab, .modal-bg, #hdr-back'));
  };
  Pad.setFocus = function (el) {
    if (Pad.focus && Pad.focus !== el) Pad.focus.classList.remove('pad-focus');
    Pad.focus = el;
    try { Pad.hints(); } catch (e) {}
    if (!el) return;
    el.classList.add('pad-focus');
    const r = el.getBoundingClientRect();
    const sc = el.closest('.modal-in, .modal-box, .po-body, #view, .mt-L, .mt-R');
    const box = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
    const outV = r.top < box.top + 8 || r.bottom > box.bottom - 8;
    const hs = el.parentElement && el.closest('.hub, .lk-sec-c, .hb-cards, .bench, .cs-bench, .t-grid, .pick-row, .tabs');
    const outH = r.left < box.left || r.right > box.right;
    if (outV || outH) {
      try { el.scrollIntoView({ block: outV ? 'center' : 'nearest', inline: hs || outH ? 'center' : 'nearest', behavior: UI.isLite && UI.isLite() ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(); }
    }
  };
  Pad.sig = el => { if (!el) return ''; const d = el.dataset || {}; return [el.tagName, d.act, d.r, d.a, d.i, d.u, d.k, d.id, d.t, d.f, d.d, d.l, d.lk, d.pa].join('|') + '|' + (el.textContent || '').trim().slice(0, 24); };
  Pad.firstContent = function () {
    const it = Pad.items(); if (!it.length) return null;
    const L = Pad.layer();
    if (L) return it.find(e => e.matches('.on, .sel, .cur') && !e.closest('.tabs')) || it.find(e => !e.closest('.tabs')) || it[0];
    return it.find(e => !e.closest('.tabs')) || it[0];
  };
  /* po vykreslení obrazovky: obnov výber alebo vyber prvú vec */
  const oRender = UI.render;
  UI.render = function () {
    const keep = Pad.on && !Pad._fresh && Pad.focus && document.body.contains(Pad.focus) && Pad.focus.closest('#view') ? Pad.sig(Pad.focus) : null;
    const r = oRender.apply(this, arguments);
    if (Pad.on && !Pad.layer()) {
      const it = Pad.items();
      const same = keep && it.find(e => Pad.sig(e) === keep);
      Pad.setFocus(same || Pad.firstContent());
    }
    Pad._fresh = false;
    return r;
  };
  const oModal = UI.modal;
  UI.modal = function () {
    const r = oModal.apply(this, arguments);
    if (Pad.on) setTimeout(() => { if (Pad.layer()) Pad.setFocus(Pad.firstContent()); }, 30);
    return r;
  };
  const oClose = UI.closeModal;
  if (oClose) UI.closeModal = function () {
    const r = oClose.apply(this, arguments);
    if (Pad.on) setTimeout(() => { if (!Pad.valid(Pad.focus)) Pad.setFocus(Pad.firstContent()); }, 60);
    return r;
  };
  const oAll = UI.closeAll;
  UI.closeAll = function () {
    const r = oAll.apply(this, arguments);
    if (Pad.on) setTimeout(() => { if (!Pad.valid(Pad.focus)) Pad.setFocus(Pad.firstContent()); }, 60);
    return r;
  };
})();

/* ---------- Hráči v klube na šírku: filtre schované pod tlačidlom / L3 ---------- */
(function () {
  const orig = UI.screens.players;
  if (!orig) return;
  UI.screens.players = function () {
    const h = orig.apply(this, arguments);
    if (!Cons.on() || UI._showF) return h;
    return h.replace('<div class="filters">', '<button class="btn sm ghost lk-ft" data-act="lkFilters">⚙ Filtre a zoradenie</button><div class="filters lk-hide">');
  };
  A.lkFilters = () => { UI._showF = !UI._showF; UI.refresh(); };
  if (typeof Pad !== 'undefined') { const op = Pad.press; Pad.press = function (i) { if (i === 10 && UI.route === 'players' && !Pad.layer()) return A.lkFilters(); return op.apply(this, arguments); }; }
})();

/* ---------- štart ---------- */
Cons.apply();
setTimeout(Cons.apply, 800);
