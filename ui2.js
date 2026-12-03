/* Football 27 – používateľské rozhranie (časť 2: tím, trh, režimy, zápas, výzvy, ciele, evolúcie, galéria, štart) */
'use strict';

/* =====================================================================
   TÍM
   ===================================================================== */
UI.sel = null;
UI.persp = function (x, y) { // perspektíva ihriska
  const t = y / 100;
  return [50 + (x - 50) * (0.88 + 0.12 * t), -2 + y * 1.0];
};
UI.screens.squad = function () {
  const sq = S.squad();
  if (!sq) return '<div class="pad empty">Nemáš tím.</div>';
  const sc = S.squadCards(sq);
  const F = C.FORMATIONS[sq.f];
  const pitch = F.map(([pos, x, y], i) => {
    const c = sc.cards[i];
    const sel = UI.sel && UI.sel.t === 'xi' && UI.sel.i === i;
    const P = UI.persp(x, y);
    return '<div class="slot' + (sel ? ' sel' : '') + '" style="left:' + P[0] + '%;top:' + P[1] + '%;z-index:' + Math.round(y) + '" data-act="slotTap" data-drag="xi" data-t="xi" data-i="' + i + '">' +
      (c ? UI.card(c, 's', { chem: sc.chem.per[i], oop: !sc.chem.inPos[i], slotPos: pos, untr: !S.item(sq.xi[i]).t }) : UI.card(null, 's')) +
      '<span class="slot-pos">' + C.posSk(pos) + '</span></div>';
  }).join('');
  const bench = sq.bench.map((u, i) => {
    const sel = UI.sel && UI.sel.t === 'bench' && UI.sel.i === i;
    return '<div class="bslot' + (sel ? ' sel' : '') + '" data-act="slotTap" data-drag="bench" data-t="bench" data-i="' + i + '">' + (u && S.card(u) ? UI.card(S.card(u), 's') : UI.card(null, 's')) + '</div>';
  }).join('');
  const selBar = UI.sel ? '<div class="sel-bar"><span>Vybraný hráč – ťukni na iné miesto pre výmenu</span><button class="btn sm" data-act="selDetail">Detail</button><button class="btn sm" data-act="selReplace">Nahradiť</button><button class="btn sm ghost" data-act="selRemove">Odstrániť</button><button class="btn sm ghost" data-act="selCancel">✕</button></div>' : '';
  return '<div class="sq-head"><div class="sq-name" data-act="go" data-r="squads">' + U.esc(sq.name) + ' ▾</div>' +
    '<div class="sq-info"><div><span>Formácia</span><b data-act="pickFormation">' + sq.f + ' ▾</b></div><div><span>Hodnotenie</span><b>' + UI.stars(Chem.stars(sc.tr)) + ' ' + sc.tr + '</b></div><div><span>Chémia</span><b class="' + (sc.chem.total >= 30 ? 'ok' : sc.chem.total < 20 ? 'bad' : '') + '">' + sc.chem.total + '/33</b></div></div>' +
    '<div class="row gap sq-btns"><button class="btn sm ghost" data-act="autoSquad">Generátor tímu</button>' +
    ['att', 'bal', 'def'].map(t => '<button class="btn sm ' + ((sq.tac || 'bal') === t ? '' : 'ghost') + '" data-act="setTac" data-t="' + t + '">' + ({ att: 'Útočná', bal: 'Vyrovnaná', def: 'Obranná' })[t] + '</button>').join('') + '</div></div>' +
    '<div class="pitch3d"><div class="turf"><div class="pitch-lines"></div></div>' + pitch + '</div>' + selBar +
    '<div class="bench-h"><h4>Náhradníci</h4><span class="muted small">Potiahni alebo ťukni a vyber miesto</span></div><div class="bench">' + bench + '</div><div style="height:20px"></div>';
};
A.slotTap = function (d) {
  const sq = S.squad();
  const t = d.t, i = +d.i;
  const arr = t === 'xi' ? sq.xi : sq.bench;
  if (!UI.sel) {
    if (!arr[i]) { UI.pickerFor = { t, i }; UI.playerPicker(t === 'xi' ? C.FORMATIONS[sq.f][i][0] : null); return; }
    UI.sel = { t, i }; UI.refresh(); return;
  }
  if (UI.sel.t === t && UI.sel.i === i) { UI.sel = null; UI.refresh(); return; }
  const a1 = UI.sel.t === 'xi' ? sq.xi : sq.bench;
  const tmp = a1[UI.sel.i]; a1[UI.sel.i] = arr[i]; arr[i] = tmp;
  UI.sel = null; S.notify(); Obj.ev('squad_save', 1); UI.refresh();
};
/* ťahanie hráčov prstom */
(function () {
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-drag]');
    if (!el || UI.route !== 'squad') return;
    drag = { el, x: e.clientX, y: e.clientY, t: Date.now(), on: false, bench: el.dataset.drag === 'bench' };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 10) return;
      if (drag.bench && Math.abs(dx) > Math.abs(dy) && Date.now() - drag.t < 250) { drag = null; return; } // scroll lavičky
      const sq = S.squad(); const arr = drag.el.dataset.t === 'xi' ? sq.xi : sq.bench;
      if (!arr[+drag.el.dataset.i]) { drag = null; return; }
      drag.on = true;
      drag.ghost = drag.el.querySelector('.fc').cloneNode(true);
      drag.ghost.classList.add('drag-ghost');
      document.body.appendChild(drag.ghost);
      drag.el.classList.add('dragging');
    }
    e.preventDefault();
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    U.$$('.drop-hl').forEach(x => x.classList.remove('drop-hl'));
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const tgt = over && over.closest('[data-drag]');
    if (tgt && tgt !== drag.el) tgt.classList.add('drop-hl');
  }, { passive: false });
  const end = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.on) return;
    d.ghost.remove(); d.el.classList.remove('dragging');
    U.$$('.drop-hl').forEach(x => x.classList.remove('drop-hl'));
    UI._suppressClick = Date.now();
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const tgt = over && over.closest('[data-drag]');
    if (!tgt || tgt === d.el) return;
    const sq = S.squad();
    const a1 = d.el.dataset.t === 'xi' ? sq.xi : sq.bench, a2 = tgt.dataset.t === 'xi' ? sq.xi : sq.bench;
    const i1 = +d.el.dataset.i, i2 = +tgt.dataset.i;
    const tmp = a1[i1]; a1[i1] = a2[i2]; a2[i2] = tmp;
    UI.sel = null; S.notify(); Obj.ev('squad_save', 1); UI.refresh(); U.vibrate(15);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', () => { if (drag && drag.ghost) { drag.ghost.remove(); drag.el.classList.remove('dragging'); } drag = null; });
})();
A.selCancel = () => { UI.sel = null; UI.refresh(); };
A.selDetail = function () { const sq = S.squad(); const u = (UI.sel.t === 'xi' ? sq.xi : sq.bench)[UI.sel.i]; UI.sel = null; UI.refresh(); if (u) UI.cardDetail({ u }); };
A.selRemove = function () { const sq = S.squad(); (UI.sel.t === 'xi' ? sq.xi : sq.bench)[UI.sel.i] = null; UI.sel = null; S.notify(); UI.refresh(); };
A.selReplace = function () { const sq = S.squad(); UI.pickerFor = { t: UI.sel.t, i: UI.sel.i }; const pos = UI.sel.t === 'xi' ? C.FORMATIONS[sq.f][UI.sel.i][0] : null; UI.sel = null; UI.refresh(); UI.playerPicker(pos); };
UI.playerPicker = function (pos, onlyPos) {
  const sq = S.squad();
  if (onlyPos === undefined) onlyPos = !!pos;
  const used = new Set(sq.xi.concat(sq.bench).filter(Boolean));
  let list = S.clubItems().filter(it => !used.has(it.u)).map(it => ({ it, c: S.card(it.u) })).filter(x => x.c);
  if (pos && onlyPos) list = list.filter(x => Cards.inPos(x.c, pos));
  list.sort((a, b) => b.c.r - a.c.r);
  UI.modal('<h3>' + (pos ? 'Hráč na pozíciu ' + C.posSk(pos) : 'Vyber hráča') + '</h3>' +
    (pos ? '<div class="chips"><button class="chip ' + (onlyPos ? 'on' : '') + '" data-act="pickerToggle" data-p="' + pos + '" data-o="1">Len ' + C.posSk(pos) + '</button><button class="chip ' + (!onlyPos ? 'on' : '') + '" data-act="pickerToggle" data-p="' + pos + '" data-o="0">Všetci</button></div>' : '') +
    (list.length ? list.slice(0, 150).map(x => '<div class="irow" data-act="pickPlayer" data-u="' + x.it.u + '">' + UI.card(x.c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(x.c.n) + ' <span class="muted small">' + Cards.positions(x.c).map(C.posSk).join('/') + '</span></div><div class="ir-s">' + U.clubBadge(x.c.club, 'crest-sm') + ' ' + U.flag(x.c.nat) + ' <span class="muted small">' + U.esc(x.c.league) + '</span></div></div><div class="ir-r"><b>' + x.c.r + '</b></div></div>').join('') : '<p class="muted">Žiadni voľní hráči. Kúp ich na trhu alebo otvor balíček.</p>'), { cls: 'full' });
};
A.pickerToggle = d => { UI.closeModal(); UI.playerPicker(d.p, d.o === '1'); };
A.pickPlayer = function (d) {
  const sq = S.squad(); const p = UI.pickerFor;
  if (!p) return;
  (p.t === 'xi' ? sq.xi : sq.bench)[p.i] = d.u;
  UI.pickerFor = null; UI.closeAll(); S.notify(); Obj.ev('squad_save', 1); UI.refresh();
};
A.pickFormation = function () {
  const sq = S.squad();
  UI.modal('<h3>Formácia</h3><div class="form-grid">' + C.FORMATION_KEYS.map(f => '<button class="form-opt ' + (sq.f === f ? 'on' : '') + '" data-act="setFormation" data-f="' + f + '"><svg viewBox="0 0 100 100">' + C.FORMATIONS[f].map(([, x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="5"/>').join('') + '</svg><span>' + f + '</span></button>').join('') + '</div>', { cls: 'full' });
};
A.setFormation = function (d) { S.squad().f = d.f; UI.closeAll(); S.notify(); Obj.ev('squad_save', 1); UI.refresh(); };
A.autoSquad = function () { S.autoSquad(S.squad()); S.notify(); Obj.ev('squad_save', 1); UI.toast('Generátor tímu poskladal najlepšiu zostavu.'); UI.refresh(); };
A.setTac = function (d) { S.squad().tac = d.t; S.notify(); UI.refresh(); };
UI.screens.squads = function () {
  return '<div class="pad"><div class="row between"><h4>Moje tímy (' + S.st.squads.length + '/10)</h4><button class="btn sm" data-act="newSquad">Vytvoriť nový tím</button></div>' +
    S.st.squads.map((sq, i) => { const sc = S.squadCards(sq); return '<div class="sq-card ' + (i === S.st.active ? 'act' : '') + '"><div class="row between"><b>' + U.esc(sq.name) + '</b>' + (i === S.st.active ? '<span class="tag ok">Aktívny tím</span>' : '<button class="btn sm" data-act="setActive" data-i="' + i + '">Nastaviť aktívny</button>') + '</div>' +
      '<div class="row gap muted small"><span>' + sq.f + '</span><span>' + UI.stars(Chem.stars(sc.tr)) + ' ' + sc.tr + '</span><span>Chémia ' + sc.chem.total + '/33</span></div>' +
      '<div class="row gap"><button class="btn sm ghost" data-act="renSquad" data-i="' + i + '">Premenovať</button><button class="btn sm ghost" data-act="copySquad" data-i="' + i + '">Kopírovať</button>' + (S.st.squads.length > 1 ? '<button class="btn sm danger" data-act="delSquad" data-i="' + i + '">Zmazať</button>' : '') + '</div></div>'; }).join('') + '</div>';
};
A.newSquad = function () { if (S.st.squads.length >= 10) return UI.toast('Maximum je 10 tímov.', 'err'); const sq = S.newSquad(); S.autoSquad(sq); S.notify(); UI.refresh(); };
A.setActive = d => { S.st.active = +d.i; S.notify(); UI.refresh(); };
A.renSquad = function (d) { const sq = S.st.squads[+d.i]; UI._renI = +d.i; UI.modal('<h3>Premenovať tím</h3><input class="inp" id="ren-in" maxlength="24" value="' + U.esc(sq.name) + '"><button class="btn wide" data-act="renDo" style="margin-top:10px">Uložiť</button>', { cls: 'sm' }); };
A.renDo = function () { const n = U.$('#ren-in').value.trim(); if (n) { S.st.squads[UI._renI].name = n.slice(0, 24); S.notify(); } UI.closeAll(); UI.refresh(); };
A.copySquad = function (d) { if (S.st.squads.length >= 10) return; const sq = JSON.parse(JSON.stringify(S.st.squads[+d.i])); sq.id = 's' + Date.now(); sq.name += ' (kópia)'; S.st.squads.push(sq); S.notify(); UI.refresh(); };
A.delSquad = function (d) { UI.confirm('Zmazať tím?', 'Hráči zostanú v klube.', 'Zmazať', () => { S.st.squads.splice(+d.i, 1); S.st.active = 0; S.notify(); UI.refresh(); }); };

/* =====================================================================
   PRESTUPY
   ===================================================================== */
UI.screens.transfers = function () {
  const tl = S.st.tl;
  const sold = tl.filter(l => l.st === 'sold').length, act = tl.filter(l => l.st === 'active').length;
  const mk = S.unlocked('market');
  return '<div class="pad"><div class="grid2">' +
    '<div class="tile big ' + (mk ? '' : 'lockedt') + '" data-act="go" data-r="market"><h4>Prestupový trh</h4><span class="muted">' + (mk ? 'Hľadaj hráčov podľa všetkého' : '' + U.ico('lock') + ' Úroveň ' + C.featureLevel('market')) + '</span><div class="tile-ico">' + U.ico('search') + '</div></div>' +
    '<div class="tile big" data-act="go" data-r="tl"><h4>Prestupová listina</h4><span class="muted">' + tl.length + '/' + C.TL_MAX + '</span><div class="row gap small"><span>Predáva sa: <b>' + act + '</b></span><span>Predané: <b class="ok">' + sold + '</b></span></div><div class="tile-ico">' + U.ico('list') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="unassigned"><h4>Nepriradené</h4><span class="muted">' + S.st.unassigned.length + ' predmetov</span><div class="tile-ico">' + U.ico('inbox') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="storage"><h4>Úložisko SBC</h4><span class="muted">' + S.st.storage.length + '/' + C.STORAGE_MAX + '</span><div class="tile-ico">' + U.ico('box') + '</div></div>' +
    '</div></div>';
};
UI.mf = { q: '', name: '', rare: '', pos: '', alt: '', league: '', nat: '', club: '', ed: '', g: '', minR: '', maxR: '', minP: '', maxP: '', ps: '', foot: '', sm: '', wf: '', maxAge: '', sort: 'ex' };
UI.mres = null;
UI.screens.market = function () {
  if (!S.unlocked('market')) return UI.locked('market');
  const f = UI.mf;
  const sel = (key, opts, ph) => '<select class="inp" data-mf="' + key + '"><option value="">' + ph + '</option>' + opts.map(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; return '<option value="' + U.esc(v) + '"' + (String(f[key]) === String(v) ? ' selected' : '') + '>' + U.esc(n) + '</option>'; }).join('') + '</select>';
  const leagues = DB.leagues.slice().sort();
  const clubs = f.league ? DB.clubs.filter(c => c.l === f.league).map(c => c.n).sort() : [];
  const nats = DB.nations.slice().sort((a, b) => U.nationName(a).localeCompare(U.nationName(b), 'sk'));
  const eds = Object.entries(C.EDITIONS).filter(([k]) => !['base', 'evo'].includes(k)).map(([k, v]) => [k, v.n]);
  let res = '';
  if (UI.mres) {
    res = '<div class="sec-h"><h4>Výsledky (' + UI.mres.length + ')</h4><button class="btn sm ghost" data-act="mSearch">Obnoviť</button></div>' +
      (UI.mres.length ? UI.mres.map((l, i) => { const c = Cards.get(l.k); return '<div class="irow" data-act="mBuyInfo" data-i="' + i + '">' + UI.card(c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + ' <span class="muted small">' + Cards.edName(c) + '</span></div><div class="ir-s">' + U.clubBadge(c.club, 'crest-sm') + U.flag(c.nat) + ' <span class="muted small">Končí za ' + U.time(l.exp) + '</span></div></div><div class="ir-r"><div class="bin">' + UI.coin + U.fmt(l.bin) + '</div><span class="muted small">Okamžite</span></div></div>'; }).join('') : '<div class="empty">Nič sa nenašlo. Uprav filtre.</div>');
  }
  return '<div class="pad"><div class="mf">' +
    '<input class="inp full" placeholder="Meno hráča" value="' + U.esc(f.name) + '" data-mf="name">' +
    sel('q', [['gold', 'Zlatá'], ['silver', 'Strieborná'], ['bronze', 'Bronzová'], ['special', 'Špeciálna'], ['icon', 'Ikona'], ['hero', 'Hrdina']], 'Kvalita') +
    sel('rare', [['1', 'Vzácna'], ['0', 'Obyčajná']], 'Vzácnosť') +
    sel('pos', C.POS_LIST.map(p => [p, C.posSk(p)]), 'Pozícia') +
    sel('ed', eds, 'Edícia') +
    sel('league', leagues, 'Liga') +
    (f.league ? sel('club', clubs, 'Klub') : '') +
    sel('nat', nats.map(n => [n, U.nationName(n)]), 'Národnosť') +
    sel('g', [['0', 'Muži'], ['1', 'Ženy']], 'Pohlavie') +
    sel('ps', DB.ps.slice().sort().map(p => [p, C.PLAYSTYLE_SK[p] || p]), 'PlayStyle') +
    sel('foot', [['0', 'Pravá noha'], ['1', 'Ľavá noha']], 'Noha') +
    sel('sm', [['3', '3★+ skill'], ['4', '4★+ skill'], ['5', '5★ skill']], 'Skill moves') +
    sel('wf', [['3', '3★+ slabšia'], ['4', '4★+ slabšia'], ['5', '5★ slabšia']], 'Slabšia noha') +
    '<input class="inp" type="number" placeholder="Rating od" value="' + U.esc(f.minR) + '" data-mf="minR"><input class="inp" type="number" placeholder="Rating do" value="' + U.esc(f.maxR) + '" data-mf="maxR">' +
    '<input class="inp" type="number" placeholder="Cena od" value="' + U.esc(f.minP) + '" data-mf="minP"><input class="inp" type="number" placeholder="Cena do" value="' + U.esc(f.maxP) + '" data-mf="maxP">' +
    '<input class="inp" type="number" placeholder="Vek max." value="' + U.esc(f.maxAge) + '" data-mf="maxAge">' +
    sel('sort', [['ex', 'Končí najskôr'], ['pa', 'Cena ↑'], ['pd', 'Cena ↓'], ['rd', 'Rating ↓'], ['ra', 'Rating ↑']], 'Zoradenie') +
    '</div><div class="row gap"><button class="btn ghost" data-act="mReset">Vymazať filtre</button><button class="btn wide" data-act="mSearch">' + U.ico('search') + ' Hľadať</button></div>' + res + '</div>';
};
document.addEventListener('change', e => {
  const s = e.target.closest('[data-mf]');
  if (s && UI.route === 'market') { UI.mf[s.dataset.mf] = s.value; if (s.dataset.mf === 'league') UI.mf.club = ''; if (s.tagName === 'SELECT') UI.refresh(); }
});
document.addEventListener('input', e => { const s = e.target.closest('input[data-mf]'); if (s) UI.mf[s.dataset.mf] = s.value; });
A.mReset = function () { for (const k in UI.mf) UI.mf[k] = k === 'sort' ? 'ex' : ''; UI.mres = null; UI.refresh(); };
A.mSearch = function () { UI.mres = Market.search(UI.mf); UI.refresh(); const el = U.$('.sec-h'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
A.mBuyInfo = function (d) {
  const l = UI.mres[+d.i]; const c = Cards.get(l.k); const ph = Price.history(c);
  UI._buyL = l; UI._buyI = +d.i;
  UI.modal('<div class="center">' + UI.card(c, 'l') + '</div><h3 class="center">' + U.esc(c.fn) + '</h3>' +
    '<div class="price-box"><div class="row between"><div><span class="muted small">Kúpiť hneď</span><div class="pv">' + UI.coin + U.fmt(l.bin) + '</div></div><div><span class="muted small">Najčastejšie</span><div class="pv">' + U.fmt(ph.common) + '</div></div><div><span class="muted small">Min / Max</span><div class="pv">' + U.fmtShort(ph.min) + ' / ' + U.fmtShort(ph.max) + '</div></div></div></div>' +
    '<p class="muted small center">Máš ' + U.fmt(S.st.coins) + ' mincí</p><div class="row gap"><button class="btn ghost" data-act="cardInfo" data-k="' + c.k + '">Detail</button><button class="btn wide" data-act="mBuy">Kúpiť hneď za ' + U.fmt(l.bin) + '</button></div>', { cls: 'sm' });
};
A.mBuy = function () {
  const r = Market.buy(UI._buyL);
  UI.closeAll();
  if (!r.ok) { UI.toast(r.msg, 'err'); if (r.msg.indexOf('rýchlejší') >= 0) { UI.mres.splice(UI._buyI, 1); UI.refresh(); } return; }
  UI.mres.splice(UI._buyI, 1);
  S.notify(); UI.toast('Kúpené! Hráč je v Nepriradených.', 'ok'); UI.refresh();
};
UI.screens.tl = function () {
  Market.process();
  const tl = S.st.tl;
  const sold = tl.filter(l => l.st === 'sold'), act = tl.filter(l => l.st === 'active'), rest = tl.filter(l => l.st === 'expired' || l.st === 'idle');
  const soldSum = sold.reduce((a, l) => a + (l.net || 0), 0);
  const row = l => { const c = S.card(l.u); if (!c) return ''; const info = l.st === 'sold' ? '<span class="ok">Predané za ' + U.fmt(l.price) + '</span>' : l.st === 'active' ? 'Kúpiť hneď ' + U.fmt(l.bin) + ' · končí ' + UI.cd(l.at + l.dur) : l.st === 'expired' ? '<span class="bad">Nepredané</span>' : 'Nezaradené na trh';
    return '<div class="irow" data-act="cardInfo" data-u="' + l.u + '">' + UI.card(c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + '</div><div class="ir-s small">' + info + '</div></div><div class="ir-r"><span class="chev">›</span></div></div>'; };
  return '<div class="pad">' + (!S.unlocked('market') ? '<div class="note">' + U.ico('lock') + ' Prestupový trh sa odomkne na úrovni ' + C.featureLevel('market') + '. Kartičky sem môžeš zatiaľ len odkladať.</div>' : '') +
    (sold.length ? '<div class="sec-h"><h4>Predané (' + sold.length + ')</h4><button class="btn sm" data-act="tlClear">Vyčistiť (' + UI.coin + U.fmt(soldSum) + ' už pripísané)</button></div>' + sold.map(row).join('') : '') +
    (act.length ? '<div class="sec-h"><h4>Predáva sa (' + act.length + ')</h4></div>' + act.map(row).join('') : '') +
    (rest.length ? '<div class="sec-h"><h4>Neaktívne (' + rest.length + ')</h4>' + (S.unlocked('market') ? '<button class="btn sm" data-act="tlRelist">Všetko znovu na trh</button>' : '') + '</div>' + rest.map(row).join('') : '') +
    (!tl.length ? '<div class="empty">Prestupová listina je prázdna. Kartu dáš na trh v jej detaile.</div>' : '') + '</div>';
};
A.tlClear = function () { Market.clearSold(); S.notify(); UI.refresh(); };
A.tlRelist = function () {
  let n = 0;
  for (const l of S.st.tl.slice()) { if (l.st !== 'expired' && l.st !== 'idle') continue; const c = S.card(l.u); const v = Price.now(c); if (Market.list(l.u, U.roundPrice(v * 0.9), U.roundPrice(v * 1.05), 3600000).ok) n++; }
  S.notify(); UI.toast(n + ' kariet znovu na trhu (cena podľa trhu, 1 h).'); UI.refresh();
};
A.itemList = function (d) {
  if (!S.unlocked('market')) { if (Market.addToTL(d.u)) { UI.closeAll(); S.notify(); UI.toast('Odložené na prestupovú listinu. Trh sa odomkne na úrovni ' + C.featureLevel('market') + '.'); UI.refresh(); } return; }
  const c = S.card(d.u); const ph = Price.history(c); const v = Price.now(c); const [lo, hi] = Price.range(c);
  UI._listU = d.u;
  UI.modal('<h3>Na trh – ' + U.esc(c.n) + '</h3><div class="price-box"><div class="row between"><div><span class="muted small">Trhová cena</span><div class="pv">' + UI.coin + U.fmt(v) + '</div></div><div><span class="muted small">Najčastejšie</span><div class="pv">' + U.fmt(ph.common) + '</div></div><div><span class="muted small">Rozsah</span><div class="pv small">' + U.fmtShort(lo) + ' – ' + U.fmtShort(hi) + '</div></div></div></div>' +
    '<label class="lbl">Vyvolávacia cena</label><div class="stepper"><button data-act="lstStep" data-f="ls" data-d="-1">−</button><input class="inp" type="number" id="ls" value="' + U.roundPrice(v * 0.9) + '"><button data-act="lstStep" data-f="ls" data-d="1">+</button></div>' +
    '<label class="lbl">Cena „Kúpiť hneď“</label><div class="stepper"><button data-act="lstStep" data-f="lb" data-d="-1">−</button><input class="inp" type="number" id="lb" value="' + U.roundPrice(v * 1.02) + '"><button data-act="lstStep" data-f="lb" data-d="1">+</button></div>' +
    '<label class="lbl">Trvanie</label><select class="inp" id="ld"><option value="3600000">1 hodina</option><option value="10800000">3 hodiny</option><option value="21600000">6 hodín</option><option value="43200000">12 hodín</option><option value="86400000">1 deň</option><option value="259200000">3 dni</option></select>' +
    '<p class="muted small">Lacné karty sa predajú do pár minút, drahé karty môžu čakať aj hodiny. Čím vyššia cena oproti trhu, tým dlhšie (alebo vôbec). Z predaja sa strhne 5 % daň.</p>' +
    '<div class="row gap"><button class="btn ghost" data-act="lstMarket">Podľa trhu</button><button class="btn wide" data-act="lstGo">Dať na trh</button></div>', { cls: 'sm' });
};
A.lstStep = function (d) { const el = U.$('#' + d.f); el.value = U.priceStep(+el.value || 0, +d.d); };
A.lstMarket = function () { const v = Price.now(S.card(UI._listU)); U.$('#ls').value = U.roundPrice(v * 0.9); U.$('#lb').value = U.roundPrice(v); };
A.lstGo = function () {
  const r = Market.list(UI._listU, U.roundPrice(+U.$('#ls').value), U.roundPrice(+U.$('#lb').value), +U.$('#ld').value);
  if (!r.ok) return UI.toast(r.msg, 'err');
  UI.closeAll(); S.notify(); UI.toast('Karta je na trhu.', 'ok'); UI.refresh();
};

/* =====================================================================
   HRAŤ
   ===================================================================== */
UI.screens.play = function () {
  const t = (f, title, sub, ico, r) => '<div class="mode-tile ' + (S.unlocked(f) ? '' : 'lockedt') + '" data-act="go" data-r="' + r + '"><div class="mt-ico">' + ico + '</div><div><h4>' + title + '</h4><span class="muted small">' + (S.unlocked(f) ? sub : '' + U.ico('lock') + ' Odomkne sa na úrovni ' + C.featureLevel(f)) + '</span></div><span class="chev">›</span></div>';
  const rv = S.st.rivals;
  return '<div class="pad">' +
    t('sb', 'Squad Battles', 'Proti AI tímom · ' + U.fmt(S.st.sb.pts) + ' bodov', '' + U.ico('swords') + '', 'sb') +
    t('rivals', 'Divízie', C.DIVISIONS[rv.div].n + ' · ' + rv.pts + '/' + C.DIVISIONS[rv.div].need, '' + U.ico('trophy') + '', 'rivals') +
    t('champs', 'Champions', S.st.champs.fin ? 'Finále: ' + S.st.champs.fin.wins + '/' + S.st.champs.fin.played : 'Kvalifikácia od Divízie 5', '' + U.ico('crown') + '', 'champs') +
    t('draft', 'Draft', S.st.draft && S.st.draft.stage !== 'done' ? 'Prebieha – ' + S.st.draft.wins + ' výhier' : 'Poskladaj tím z výberu a vyhraj 4×', '' + U.ico('cards') + '', 'draft') +
    t('rush', 'Rush', '5 na 5 · ' + S.st.rush.pts + ' bodov', '' + U.ico('bolt') + '', 'rush') +
    t('friendly', 'Priateľský zápas', 'Bez odmien – vyskúšaj tím', '' + U.ico('users') + '', 'friendly') +
    '<p class="muted small center">Každý zápas trvá 2 × 30 sekúnd a nedá sa preskočiť.</p></div>';
};
UI.teamLine = function (t, extra) {
  const cards = t.keys.map(k => (k ? Cards.get(k) : null));
  const tr = Chem.rating(cards);
  return '<div class="opp" ' + (extra || '') + '>' + U.clubBadge(t.club, 'crest-md') + '<div class="opp-m"><b>' + U.esc(t.name) + '</b><span class="muted small">' + t.f + ' · ' + UI.stars(Chem.stars(tr)) + ' ' + tr + '</span></div><span class="chev">›</span></div>';
};
UI.screens.sb = function () {
  if (!S.unlocked('sb')) return UI.locked('sb');
  const sb = S.st.sb;
  const tier = C.SB_TIERS.find(t => sb.pts >= t.pts);
  const next = C.SB_TIERS.slice().reverse().find(t => t.pts > sb.pts);
  UI._sbOpp = Modes.sbOpponents();
  return '<div class="pad"><div class="mode-hero"><h3>Squad Battles</h3><div class="row between"><span>Body: <b>' + U.fmt(sb.pts) + '</b></span><span>Hodnotenie: <b>' + (tier ? tier.n : '–') + '</b></span></div>' +
    (next ? UI.bar(sb.pts, next.pts) + '<span class="muted small">Ďalší stupeň ' + next.n + ' pri ' + U.fmt(next.pts) + ' bodoch</span>' : '') +
    '<div class="muted small">Odmeny za ' + UI.cd(Promo.cycleEnd()) + ' · ' + (tier ? UI.rewText(tier.rew) : 'zatiaľ žiadne') + '</div></div>' +
    '<h4>Súperi</h4>' + UI._sbOpp.map((t, i) => UI.teamLine(t, 'data-act="sbPick" data-i="' + i + '"')).join('') + '<p class="muted small">Súperi sa menia každých 30 minút.</p></div>';
};
A.sbPick = function (d) {
  const t = UI._sbOpp[+d.i];
  UI.modal('<h3>' + U.esc(t.name) + '</h3><p class="muted">Vyber obtiažnosť – vyššia = viac bodov a mincí.</p><div class="diff-list">' + C.SB_DIFF.map((df, i) => '<button class="diff" data-act="sbPlay" data-i="' + d.i + '" data-d="' + i + '"><b>' + df.n + '</b><span>' + df.w + ' b. za výhru</span></button>').join('') + '</div>', { cls: 'sm' });
};
A.sbPlay = function (d) {
  const t = Object.assign({}, UI._sbOpp[+d.i]);
  t.boost = C.SB_DIFF[+d.d].d;
  UI.closeAll(); UI.kickoff('sb', t, { diff: +d.d });
};
UI.screens.rivals = function () {
  if (!S.unlocked('rivals')) return UI.locked('rivals');
  const rv = S.st.rivals; const D = C.DIVISIONS[rv.div];
  const pips = D.need < 50 ? '<div class="pips">' + Array.from({ length: D.need }, (_, i) => '<i class="' + (i < rv.pts ? 'on' : '') + '"></i>').join('') + '</div>' : '<p>Elite – hraj o čo najviac výhier.</p>';
  return '<div class="pad"><div class="mode-hero rivals"><div class="div-badge">' + (rv.div < 10 ? 10 - rv.div : 'E') + '</div><h3>' + D.n + '</h3>' + pips +
    '<p class="muted small">Výhra +1, prehra −1 (nespadneš pod začiatok divízie). Po zaplnení postupuješ.</p>' +
    '<div class="row between small"><span>Tento cyklus: ' + rv.wins + ' výhier / ' + rv.played + ' zápasov</span><span>Najvyššie: ' + C.DIVISIONS[rv.best].n + '</span></div>' +
    '<div class="note">Odmeny za ' + UI.cd(Promo.cycleEnd()) + ': ' + UI.rewText(C.DIVISIONS[rv.best].rew) + '</div></div>' +
    '<button class="btn wide big" data-act="rivalsPlay">Hrať zápas Divízií</button>' +
    '<h4>Odmeny podľa divízie</h4>' + C.DIVISIONS.map((dd, i) => '<div class="rew-row ' + (i === rv.div ? 'cur' : '') + '"><b>' + dd.n + '</b><span>' + UI.rewText(dd.rew) + '</span></div>').join('') + '</div>';
};
A.rivalsPlay = function () { const rv = S.st.rivals; const t = Sim.randomTeam(C.DIVISIONS[rv.div].r, 'rv' + Date.now()); UI.kickoff('rivals', t, {}); };
UI.screens.champs = function () {
  if (!S.unlocked('champs')) return UI.locked('champs');
  const ch = S.st.champs; const rv = S.st.rivals;
  let body;
  if (ch.fin) {
    const next = C.CHAMPS_REWARDS.slice().reverse().find(x => x[0] > ch.fin.wins);
    body = '<div class="mode-hero champs"><h3>Finále Champions</h3><div class="big-num">' + ch.fin.wins + ' – ' + (ch.fin.played - ch.fin.wins) + '</div><p>' + ch.fin.played + '/15 zápasov · končí ' + UI.cd(ch.fin.until) + '</p>' + (next ? '<p class="muted small">Ďalšia odmena pri ' + next[0] + ' výhrach: ' + UI.rewText(next[1]) + '</p>' : '') + '</div><button class="btn wide big" data-act="champsPlay">Hrať zápas finále</button>';
  } else if (ch.q) {
    body = '<div class="mode-hero champs"><h3>Kvalifikácia</h3><div class="big-num">' + ch.q.wins + ' – ' + (ch.q.played - ch.q.wins) + '</div><p>Potrebuješ 4 výhry z 5 zápasov.</p></div><button class="btn wide big" data-act="champsQPlay">Hrať kvalifikačný zápas</button>';
  } else {
    const ok = rv.div >= 5;
    body = '<div class="mode-hero champs"><h3>Champions</h3><p>Najťažšia súťaž. Najprv vyhraj kvalifikáciu (4 z 5), potom odohraj finále s 15 zápasmi proti najlepším tímom.</p><p class="' + (ok ? 'ok' : 'bad') + '">Podmienka: Divízia 5 alebo vyššie (' + C.DIVISIONS[rv.div].n + ')</p></div>' +
      (ok ? '<button class="btn wide big" data-act="champsStartQ">Začať kvalifikáciu</button>' : '<button class="btn wide" data-act="go" data-r="rivals">Hrať Divízie</button>');
  }
  return '<div class="pad">' + body + '<h4>Odmeny finále</h4>' + C.CHAMPS_REWARDS.map(([w, r]) => '<div class="rew-row"><b>' + w + '+ výhier</b><span>' + UI.rewText(r) + '</span></div>').join('') + '</div>';
};
A.champsStartQ = function () { S.st.champs.q = { played: 0, wins: 0 }; S.notify(); UI.refresh(); };
A.champsQPlay = function () { UI.kickoff('champsq', Sim.randomTeam(86 + U.ri(Math.random, 0, 2), 'cq' + Date.now()), {}); };
A.champsPlay = function () { UI.kickoff('champs', Sim.randomTeam(88 + U.ri(Math.random, 0, 3), 'cf' + Date.now()), {}); };
UI.screens.friendly = function () {
  if (!UI._fr) UI._fr = DB.topClubs.slice(0, 40).map(c => c.ci);
  return '<div class="pad"><p class="muted">Vyber si súpera – bez odmien, len na vyskúšanie tímu.</p>' + UI._fr.map(ci => { const t = Sim.clubTeam(ci, 0); return UI.teamLine(t, 'data-act="frPlay" data-ci="' + ci + '"'); }).join('') + '</div>';
};
A.frPlay = d => UI.kickoff('friendly', Sim.clubTeam(+d.ci, 0), {});

/* ---------- Draft ---------- */
UI.screens.draft = function () {
  if (!S.unlocked('draft')) return UI.locked('draft');
  const d = S.st.draft;
  if (!d || d.stage === 'done') {
    return '<div class="pad"><div class="mode-hero draft"><h3>Draft</h3><p>Vyber kapitána, formáciu a na každú pozíciu 1 z 5 kariet (aj špeciálne a Ikony). Potom vyhraj 4 vyraďovacie zápasy za sebou.</p>' +
      (d ? '<p>Posledný draft: <b>' + d.wins + ' výhier</b></p>' : '') + '</div>' +
      '<div class="row gap"><button class="btn wide" data-act="draftStart" data-w="c">Vstup ' + UI.coin + U.fmt(C.DRAFT_COST.c) + '</button><button class="btn wide fp" data-act="draftStart" data-w="fp">' + UI.fpIco + C.DRAFT_COST.fp + '</button></div>' +
      '<h4>Odmeny</h4>' + C.DRAFT_REWARDS.map((r, i) => '<div class="rew-row"><b>' + i + ' výhier</b><span>' + UI.rewText(r) + '</span></div>').join('') + '</div>';
  }
  if (d.stage === 'captain' || d.stage === 'formation' || d.stage === 'pick') {
    const title = d.stage === 'captain' ? 'Vyber kapitána' : d.stage === 'formation' ? 'Vyber formáciu' : (d.slot < 11 ? 'Pozícia ' + C.posSk(C.FORMATIONS[d.f][d.slot][0]) : 'Náhradník ' + (d.slot - 10) + '/5');
    let opts;
    if (d.stage === 'formation') opts = '<div class="form-grid">' + d.opts.map(f => '<button class="form-opt" data-act="draftPick" data-k="' + f + '"><svg viewBox="0 0 100 100">' + C.FORMATIONS[f].map(([, x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="5"/>').join('') + '</svg><span>' + f + '</span></button>').join('') + '</div>';
    else opts = '<div class="pick-row draft">' + d.opts.map(k => '<div class="pick-opt" data-act="draftPick" data-k="' + k + '">' + UI.card(Cards.get(k), 'm') + '</div>').join('') + '</div>';
    let mini = '';
    if (d.f) {
      const tm = Modes.draftTeam(); const ch = Chem.calc(tm.cards, tm.slots);
      mini = '<div class="row between small"><span>Hodnotenie ' + Chem.rating(tm.cards) + '</span><span>Chémia ' + ch.total + '/33</span></div><div class="pitch mini">' + C.FORMATIONS[d.f].map(([pos, x, y], i) => '<div class="slot ' + (i === d.slot ? 'sel' : '') + '" style="left:' + x + '%;top:' + y + '%">' + (d.xi[i] ? UI.card(Cards.get(d.xi[i]), 'xs', { chem: ch.per[i] }) : '<div class="fc fc-empty sz-xs"><span>' + C.posSk(pos) + '</span></div>') + '</div>').join('') + '</div>';
    }
    return '<div class="pad"><h3 class="center">' + title + '</h3>' + opts + mini + '</div>';
  }
  /* hranie */
  const tm = Modes.draftTeam(); const ch = Chem.calc(tm.cards, tm.slots);
  const opp = Modes.draftOpponent(); UI._draftOpp = opp;
  return '<div class="pad"><div class="mode-hero draft"><h3>Draft – ' + opp.round + '</h3><div class="pips">' + [0, 1, 2, 3].map(i => '<i class="' + (i < d.wins ? 'on' : '') + '"></i>').join('') + '</div><p>' + d.wins + '/4 výhier · Tvoj tím: ' + Chem.rating(tm.cards) + ' · chémia ' + ch.total + '/33</p></div>' +
    '<div class="pitch mini">' + C.FORMATIONS[d.f].map(([pos, x, y], i) => '<div class="slot" style="left:' + x + '%;top:' + y + '%">' + UI.card(Cards.get(d.xi[i]), 'xs', { chem: ch.per[i] }) + '</div>').join('') + '</div>' +
    '<h4>Súper</h4>' + UI.teamLine(opp) + '<button class="btn wide big" data-act="draftPlay">Hrať ' + opp.round.toLowerCase() + '</button></div>';
};
A.draftStart = function (d) { UI.confirm('Nový draft', 'Zaplatiť vstup ' + (d.w === 'fp' ? C.DRAFT_COST.fp + ' FC Pointov' : U.fmt(C.DRAFT_COST.c) + ' mincí') + '?', 'Začať', () => { const r = Modes.draftNew(d.w); if (!r.ok) return UI.toast(r.msg, 'err'); S.notify(); UI.refresh(); }); };
A.draftPick = function (d) { Modes.draftPick(d.k); S.notify(); UI.refresh(); };
A.draftPlay = () => UI.kickoff('draft', UI._draftOpp, {});

/* ---------- Rush ---------- */
UI.screens.rush = function () {
  if (!S.unlocked('rush')) return UI.locked('rush');
  const tm = Modes.rushTeam();
  return '<div class="pad"><div class="mode-hero rush"><h3>Rush 5 na 5</h3><p>Rýchly zápas 2 × 20 sekúnd. Body za výhry odomykajú míľniky.</p><div class="big-num">' + S.st.rush.pts + ' bodov</div><p class="muted small">Resetuje sa za ' + UI.cd(Promo.cycleEnd()) + '</p></div>' +
    '<div class="sec-h"><h4>Tvoja päťka</h4><button class="btn sm ghost" data-act="rushEdit">Upraviť</button></div><div class="rush-row">' + tm.cards.map(c => UI.card(c, 's')).join('') + '</div>' +
    '<button class="btn wide big" data-act="rushPlay">Hrať Rush</button>' +
    '<h4>Míľniky</h4>' + C.RUSH_MILESTONES.map(([n, r]) => '<div class="rew-row ' + (S.st.rush.claimed[n] ? 'done' : '') + '"><b>' + n + ' bodov</b><span>' + UI.rewText(r) + (S.st.rush.claimed[n] ? ' ✓' : '') + '</span></div>').join('') + '</div>';
};
A.rushPlay = () => UI.kickoff('rush', Modes.rushOpponent(), {});
A.rushEdit = function () {
  UI._rushSel = (S.st.rush.squad || []).slice();
  UI.rushPicker();
};
UI.rushPicker = function () {
  const sel = UI._rushSel;
  const list = S.clubItems().map(it => ({ it, c: S.card(it.u) })).filter(x => x.c).sort((a, b) => b.c.r - a.c.r).slice(0, 120);
  UI.closeAll();
  UI.modal('<h3>Rush – vyber 1 brankára + 4 hráčov (' + sel.length + '/5)</h3><div class="row gap"><button class="btn sm" data-act="rushSave">Uložiť</button><button class="btn sm ghost" data-act="rushClear">Vymazať</button></div>' +
    list.map(x => '<div class="irow ' + (sel.includes(x.it.u) ? 'picked' : '') + '" data-act="rushToggle" data-u="' + x.it.u + '">' + UI.card(x.c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(x.c.n) + '</div><div class="ir-s small">' + Cards.positions(x.c).map(C.posSk).join('/') + '</div></div><div class="ir-r">' + (sel.includes(x.it.u) ? '✓' : '') + '</div></div>').join(''), { cls: 'full' });
};
A.rushToggle = function (d) {
  const sel = UI._rushSel; const i = sel.indexOf(d.u);
  if (i >= 0) sel.splice(i, 1);
  else {
    const c = S.card(d.u);
    const gks = sel.filter(u => S.card(u).pos === 'GK').length;
    if (c.pos === 'GK' && gks >= 1) return UI.toast('Len 1 brankár.', 'err');
    if (c.pos !== 'GK' && sel.length - gks >= 4) return UI.toast('Max 4 hráči v poli.', 'err');
    sel.push(d.u);
  }
  UI.rushPicker();
};
A.rushClear = () => { UI._rushSel = []; UI.rushPicker(); };
A.rushSave = function () {
  const sel = UI._rushSel;
  const gk = sel.filter(u => S.card(u).pos === 'GK');
  if (sel.length !== 5 || gk.length !== 1) return UI.toast('Vyber presne 1 brankára a 4 hráčov.', 'err');
  S.st.rush.squad = gk.concat(sel.filter(u => S.card(u).pos !== 'GK'));
  S.notify(); UI.closeAll(); UI.refresh();
};

/* =====================================================================
   ZÁPAS
   ===================================================================== */
UI.kickoff = function (mode, opp, ctx) {
  const sq = S.squad();
  if (mode !== 'draft' && mode !== 'rush') {
    const n = sq.xi.filter(Boolean).length;
    if (n < 11) { UI.toast('Tvoja zostava nemá 11 hráčov. Doplň ju v sekcii Tím.', 'err'); return; }
  }
  const r = Modes.start(mode, opp, ctx);
  if (!r.ok) return UI.toast(r.msg, 'err');
  UI.showMatch();
};
UI.showMatch = function () {
  const m = S.st.match;
  if (!m) return;
  let ov = U.$('#match');
  if (!ov) { ov = U.h('<div id="match"></div>'); document.body.appendChild(ov); }
  const hc = U.clubColors(m.home.club), ac = U.clubColors(m.away.club);
  ov.innerHTML = '<div class="mt-top" style="--h1:' + hc[0] + ';--a1:' + ac[0] + '"><div class="mt-team">' + U.clubBadge(m.home.club, 'crest-md') + '<b>' + U.esc(m.home.name) + '</b></div><div class="mt-score"><div id="mt-sc">0 : 0</div><div id="mt-min" class="mt-min">0\'</div></div><div class="mt-team">' + U.clubBadge(m.away.club, 'crest-md') + '<b>' + U.esc(m.away.name) + '</b></div></div>' +
    '<div class="mt-bar"><span class="mt-mode">' + ({ sb: 'Squad Battles', rivals: 'Divízie', champsq: 'Champions – kvalifikácia', champs: 'Champions – finále', draft: 'Draft', rush: 'Rush 5 na 5', friendly: 'Priateľský zápas' })[m.mode] + '</span><button class="mt-ff" id="mt-ff" data-act="forfeit">' + U.ico('flag') + 'Vzdať</button></div>' +
    '<div class="mt-pitch"><div class="ball" id="mt-ball"></div></div>' +
    '<div class="mt-stats" id="mt-stats"></div><div class="mt-feed" id="mt-feed"></div><div id="mt-end"></div>';
  ov.classList.add('in');
  clearInterval(UI._mt);
  UI._mtShown = 0;
  const tick = () => {
    const mm = S.st.match;
    if (!mm) { clearInterval(UI._mt); return; }
    const clk = Sim.clock(mm);
    const ev = Sim.visibleEvents(mm);
    const goals = ev.filter(e => e.type === 'goal');
    const sc = mm.forfeit ? mm.res.score : goals.length ? goals[goals.length - 1].sc : [0, 0];
    U.$('#mt-sc').textContent = sc[0] + ' : ' + sc[1];
    U.$('#mt-min').textContent = clk.phase === 'ht' ? 'Polčas' : clk.phase === 'ft' ? 'Koniec zápasu' : clk.min + '\'';
    const prog = clk.phase === 'ft' ? 1 : U.clamp(clk.mv / (mm.res.len + 6), 0, 1);
    const sh = [ev.filter(e => e.t === 0 && ['goal', 'save', 'miss'].includes(e.type)).length, ev.filter(e => e.t === 1 && ['goal', 'save', 'miss'].includes(e.type)).length];
    const ot = [ev.filter(e => e.t === 0 && ['goal', 'save'].includes(e.type)).length, ev.filter(e => e.t === 1 && ['goal', 'save'].includes(e.type)).length];
    U.$('#mt-stats').innerHTML = '<div class="ms"><b>' + mm.res.poss[0] + '%</b><span>Držanie lopty</span><b>' + mm.res.poss[1] + '%</b></div><div class="ms"><b>' + sh[0] + '</b><span>Strely</span><b>' + sh[1] + '</b></div><div class="ms"><b>' + ot[0] + '</b><span>Na bránu</span><b>' + ot[1] + '</b></div>' + UI.bar(prog * 100, 100, 'mt-prog');
    if (ev.length !== UI._mtShown) {
      const last = ev[ev.length - 1];
      if (last && last.type === 'goal' && UI._mtShown) { const ov2 = U.$('#match'); ov2.classList.remove('goal-flash'); void ov2.offsetWidth; ov2.classList.add('goal-flash'); U.vibrate(80); }
      UI._mtShown = ev.length;
      U.$('#mt-feed').innerHTML = ev.slice().reverse().map(e => '<div class="fe fe-' + e.type + ' t' + e.t + '"><span class="fe-m">' + (e.m > (mm.res.len / 2) && e.h === 1 ? (mm.res.len / 2) + '+' + (e.m - mm.res.len / 2) : e.m > mm.res.len ? mm.res.len + '+' + (e.m - mm.res.len) : e.m) + '\'</span><span class="fe-i">' + ({ goal: U.ico('ball'), save: U.ico('save'), miss: U.ico('miss'), yellow: '<i class="ycard"></i>', red: '<i class="rcard"></i>', ff: U.ico('flag') })[e.type] + '</span><span>' + U.esc(e.txt) + '</span></div>').join('');
    }
    const ball = U.$('#mt-ball'); if (ball) { const t = Date.now() / 900; ball.style.left = (50 + Math.sin(t) * 35 + Math.sin(t * 2.3) * 8) + '%'; ball.style.top = (50 + Math.cos(t * 1.3) * 28) + '%'; }
    if (clk.phase === 'ft') { clearInterval(UI._mt); const ff = U.$('#mt-ff'); if (ff) ff.remove(); UI.matchEnd(); }
  };
  tick();
  UI._mt = setInterval(tick, 250);
};
UI.matchEnd = function () {
  const m = S.st.match;
  const out = Modes.finish() || m._out || { result: '?', rew: [], notes: [] };
  m._out = out;
  S.save();
  const res = m.res;
  const pens = res.pens ? '<div class="pens">Penalty: ' + res.pens[0] + ' : ' + res.pens[1] + '</div>' : '';
  const won = out.result === 'W' || (res.pens && res.pens[0] > res.pens[1]);
  const motmC = res.motm.t === 0 ? Cards.get(m.home.keys[res.motm.i]) : Cards.get(m.away.keys[res.motm.i]);
  const rat = m.home.keys.map((k, i) => (k ? [Cards.get(k), res.ratings[0][i], res.pl[0][i]] : null)).filter(Boolean).sort((a, b) => b[1] - a[1]);
  U.$('#mt-end').innerHTML = '<div class="mt-res ' + (won ? 'win' : out.result === 'D' ? 'draw' : 'loss') + '"><h2>' + (won ? 'VÝHRA' : out.result === 'D' ? 'REMÍZA' : 'PREHRA') + '</h2>' +
    '<div class="mt-fs"><span>' + U.esc(m.home.name) + '</span><b>' + res.score[0] + ' : ' + res.score[1] + '</b><span>' + U.esc(m.away.name) + '</span></div>' + pens +
    (motmC ? '<div class="motm">Hráč zápasu: <b>' + U.esc(motmC.n) + '</b> (' + res.motm.v.toFixed(1) + ')</div>' : '') +
    (typeof Sim.why === 'function' && Sim.why(m).length ? '<div class="why"><div class="rat-h">' + (won ? 'Prečo si vyhral' : out.result === 'D' ? 'Prečo remíza' : 'Prečo si prehral') + '</div><ul>' + Sim.why(m).map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul></div>' : '') +
    '<div class="rat-h">Známky – ' + U.esc(m.home.name) + '</div><div class="rat-list">' + rat.map(([c, v, p]) => '<div class="rat"><span>' + U.esc(c.n) + (p.g ? ' ' + U.ico('ball') + '' + (p.g > 1 ? '×' + p.g : '') : '') + (p.a ? ' A' + (p.a > 1 ? '×' + p.a : '') : '') + '</span><b class="r' + Math.floor(v) + '">' + v.toFixed(1) + '</b></div>').join('') + (m.subs || []).map(sb => { const c = Cards.get(sb.outK); return c ? '<div class="rat subbed"><span>' + U.esc(c.n) + ' <span class="muted small">⇄ ' + U.esc(String(sb.min)) + '\'</span></span><b class="r' + Math.floor(sb.rt) + '">' + sb.rt.toFixed(1) + '</b></div>' : ''; }).join('') + '</div>' +
    '<div class="rew-box">' + (out.coins ? '<div>' + UI.coin + ' +' + U.fmt(out.coins) + '</div>' : '') + (out.xp ? '<div>+' + out.xp + ' XP</div>' : '') + (out.rew || []).filter(x => !/mincí$/.test(x)).map(x => '<div>' + U.ico('gift') + ' ' + U.esc(x) + '</div>').join('') + (out.notes || []).map(n => '<div class="note">' + U.esc(n) + '</div>').join('') + '</div>' +
    '<button class="btn wide big" data-act="matchClose">Pokračovať</button></div>';
  setTimeout(() => { const e = U.$('#mt-end'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }, 100);
  UI.updateHeader();
};
A.forfeit = function () {
  UI.confirm('Vzdať zápas?', 'Zápas sa započíta ako prehra 0 : 3.', 'Vzdať', () => {
    const m = S.st.match;
    if (!m || m.applied) return;
    const clk = Sim.clock(m);
    const vis = Sim.visibleEvents(m);
    m.res.events = vis.concat([{ m: Math.max(1, Math.floor(clk.mv) || 1), h: clk.h > 1 ? 2 : 1, t: 1, type: 'ff', txt: 'Zápas skončil – vzdal si ho. Kontumácia 0 : 3.' }]);
    m.res.score = [0, 3];
    m.res.pl = m.res.pl.map(arr => arr.map(x => Object.assign({}, x, { g: 0, a: 0 })));
    m.res.pens = null;
    m.forfeit = true;
    m.startAt = Date.now() - Sim.dur(m) - 50;
    S.save();
  });
};
A.matchClose = function () {
  const m = S.st.match;
  const mode = m ? m.mode : 'play';
  S.st.match = null; S.save();
  clearInterval(UI._mt);
  const ov = U.$('#match'); if (ov) { ov.classList.remove('in'); setTimeout(() => ov.remove(), 250); }
  UI.go(mode === 'champsq' ? 'champs' : mode === 'friendly' ? 'friendly' : mode, [], true);
};

/* =====================================================================
   VÝZVY (SBC)
   ===================================================================== */
UI.screens.sbc = function (tab) {
  tab = tab || 'players';
  const all = SBC.all();
  const tabs = [['players', 'Hráči'], ['upgrades', 'Upgrady'], ['hybrid', 'Hybridné'], ['score', 'Výmeny']];
  const card = s => {
    const done = S.st.sbc.done[s.id];
    const pr = S.st.sbc.prog[s.id] || [];
    const nDone = s.squads.filter((_, i) => pr[i]).length;
    const pc = s.player ? Cards.get(s.player) : null;
    return '<div class="sbc-card ' + (!SBC.available(s) ? 'done' : '') + '" data-act="go" data-r="sbcd" data-a="' + s.id + '">' + (pc ? '<div class="sbc-pc">' + UI.card(pc, 's') + '</div>' : '<div class="sbc-ico">' + U.ico('puzzle') + '</div>') +
      '<div class="sbc-m"><h4>' + U.esc(s.n) + (done && !s.rep ? ' ✓' : '') + '</h4><p class="muted small">' + U.esc(s.d) + '</p><div class="small">' + (s.squads.length > 1 ? 'Tímy: ' + nDone + '/' + s.squads.length + ' · ' : '') + 'Odmena: ' + UI.rewText(s.rew) + '</div>' +
      '<div class="muted small">' + (s.rep ? 'Opakovateľné' + (done ? ' · splnené ' + done + '×' : '') : 'Neopakovateľné') + (s.exp ? ' · končí ' + UI.cd(s.exp) : '') + '</div></div></div>';
  };
  let body;
  if (tab === 'score') body = C.SBC_SCORE.map(s => '<div class="sbc-card" data-act="go" data-r="sbcd" data-a="' + s.id + '"><div class="sbc-ico">' + U.ico('recycle') + '</div><div class="sbc-m"><h4>' + U.esc(s.n) + '</h4><p class="muted small">' + U.esc(s.d) + '</p><div class="small">Odmena: ' + UI.rewText(s.rew) + '</div><div class="muted small">Opakovateľné · Zjednodušená výzva – stačí poslať predmety v hodnote skóre</div></div></div>').join('');
  else body = all[tab].map(card).join('');
  return '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="sbc" data-a="' + k + '">' + n + '</button>').join('') + '</div><div class="pad">' + (tab === 'players' ? '<p class="muted small">Nové hráčske výzvy prídu s ďalším promo za ' + UI.cd(Promo.nextAt()) + '.</p>' : '') + body + '</div>';
};
UI.sbcState = {};
UI.screens.sbcd = function (id) {
  const sc = C.SBC_SCORE.find(s => s.id === id);
  if (sc) return UI.scoreSbc(sc);
  const s = SBC.find(id);
  if (!s) return '<div class="pad empty">Výzva už nie je dostupná.</div>';
  const pr = S.st.sbc.prog[s.id] || [];
  if (!SBC.available(s)) return '<div class="pad empty">Túto výzvu si už splnil. ✓</div>';
  let st = UI.sbcState[id];
  if (!st) st = UI.sbcState[id] = { sq: s.squads.findIndex((_, i) => !pr[i]), uids: new Array(11).fill(null) };
  if (st.sq < 0) st.sq = 0;
  const squad = s.squads[st.sq];
  st.uids = st.uids.filter(u => !u || S.item(u)).concat(new Array(11).fill(null)).slice(0, 11);
  const cards = st.uids.map(u => (u ? S.card(u) : null));
  const chk = SBC.check(squad.req, cards);
  const rows = [[0, 1], [2, 3, 4, 5], [6, 7, 8, 9], [10]];
  const pc = s.player ? Cards.get(s.player) : null;
  return '<div class="pad">' + (pc ? '<div class="center sbc-reward">' + UI.card(pc, 'm', { attrs: ' data-act="cardInfo" data-k="' + pc.k + '"' }) + '</div>' : '<div class="note">Odmena: ' + UI.rewText(s.rew) + '</div>') +
    (s.squads.length > 1 ? '<div class="chips">' + s.squads.map((q, i) => '<button class="chip ' + (i === st.sq ? 'on' : '') + (pr[i] ? ' done' : '') + '" data-act="sbcSq" data-id="' + id + '" data-i="' + i + '">' + (pr[i] ? '✓ ' : '') + U.esc(q.n) + '</button>').join('') + '</div>' : '') +
    (pr[st.sq] ? '<div class="note ok">Tento tím je už odoslaný.</div>' :
    '<div class="sbc-req">' + chk.lines.map(l => '<div class="' + (l.ok ? 'ok' : 'bad') + '">' + (l.ok ? '✓' : '✗') + ' ' + l.txt + '</div>').join('') + '</div>' +
    '<div class="sbc-grid">' + rows.map(r => '<div class="sbc-row">' + r.map(i => '<div class="sbc-slot" data-act="sbcSlot" data-id="' + id + '" data-i="' + i + '">' + UI.card(cards[i], 's') + '</div>').join('') + '</div>').join('') + '</div>' +
    '<div class="row gap"><button class="btn ghost" data-act="sbcClear" data-id="' + id + '">Vyčistiť</button><button class="btn ghost" data-act="sbcAuto" data-id="' + id + '">Doplniť</button><button class="btn wide ' + (chk.ok ? '' : 'dis') + '" data-act="sbcSubmit" data-id="' + id + '">Odoslať</button></div>' +
    '<p class="muted small">Použijú sa hráči z klubu (mimo aktívneho tímu), z úložiska a nepriradených. Doplnenie vyberá najlacnejších vhodných.</p>') + '</div>';
};
A.sbcSq = function (d) { UI.sbcState[d.id] = { sq: +d.i, uids: new Array(11).fill(null) }; UI.refresh(); };
A.sbcClear = function (d) { UI.sbcState[d.id].uids = new Array(11).fill(null); UI.refresh(); };
A.sbcAuto = function (d) { const s = SBC.find(d.id); const st = UI.sbcState[d.id]; st.uids = SBC.autofill(s.squads[st.sq].req, st.uids); UI.refresh(); };
A.sbcSlot = function (d) {
  const st = UI.sbcState[d.id]; const i = +d.i;
  const used = new Set(st.uids.filter(Boolean));
  const list = SBC.candidates().filter(it => !used.has(it.u)).map(it => ({ it, c: S.card(it.u) })).filter(x => x.c).sort((a, b) => b.c.r - a.c.r);
  UI._sbcPick = { id: d.id, i };
  UI.modal('<h3>Vyber hráča do výzvy</h3>' + (st.uids[i] ? '<button class="btn sm ghost" data-act="sbcPickClear">Vyprázdniť miesto</button>' : '') + list.slice(0, 200).map(x => '<div class="irow" data-act="sbcPickSet" data-u="' + x.it.u + '">' + UI.card(x.c, 'xs', { untr: !x.it.t }) + '<div class="ir-main"><div class="ir-n">' + U.esc(x.c.n) + '</div><div class="ir-s small">' + U.esc(x.c.league) + ' · ' + U.esc(U.nationName(x.c.nat)) + (x.it.l === 'storage' ? ' · úložisko' : '') + '</div></div><div class="ir-r"><b>' + x.c.r + '</b></div></div>').join(''), { cls: 'full' });
};
A.sbcPickSet = function (d) { const p = UI._sbcPick; UI.sbcState[p.id].uids[p.i] = d.u; UI.closeAll(); UI.refresh(); };
A.sbcPickClear = function () { const p = UI._sbcPick; UI.sbcState[p.id].uids[p.i] = null; UI.closeAll(); UI.refresh(); };
A.sbcSubmit = function (d) {
  const s = SBC.find(d.id); const st = UI.sbcState[d.id];
  const cards = st.uids.map(u => (u ? S.card(u) : null));
  if (!SBC.check(s.squads[st.sq].req, cards).ok) return UI.toast('Požiadavky nie sú splnené.', 'err');
  const hasTr = st.uids.filter(Boolean).some(u => S.item(u).t);
  UI.confirm('Odoslať tím?', 'Hráči budú natrvalo odobratí z klubu.' + (hasTr ? ' <b>Obsahuje aj obchodovateľných hráčov.</b>' : ''), 'Odoslať', () => {
    const r = SBC.submit(s, st.sq, st.uids);
    if (!r.ok) return UI.toast(r.msg, 'err');
    delete UI.sbcState[d.id];
    S.notify();
    if (r.allDone) { UI.modal('<h2 class="center">Výzva splnená! </h2><p class="center">' + U.esc(r.got.join(', ')) + '</p><p class="muted center small">Balíčky nájdeš v Obchod → Moje balíčky.</p><button class="btn wide" data-act="mclose">Super</button>', { cls: 'sm' }); UI.go('sbc'); }
    else { UI.toast('Tím odoslaný. Pokračuj ďalším.', 'ok'); UI.refresh(); }
  });
};
UI.scoreSbc = function (s) {
  const st = UI.sbcState[s.id] = UI.sbcState[s.id] || { sel: [] };
  const list = SBC.candidates().map(it => ({ it, c: S.card(it.u) })).filter(x => x.c && s.tiers.includes(x.c.tier)).sort((a, b) => a.c.r - b.c.r);
  st.sel = st.sel.filter(u => S.item(u));
  const total = st.sel.reduce((a, u) => a + C.itemScore(S.card(u)), 0);
  return '<div class="pad"><div class="note">' + U.esc(s.d) + ' Odmena: ' + UI.rewText(s.rew) + '</div><div class="score-bar"><b>' + total + ' / ' + s.score + '</b>' + UI.bar(total, s.score) + '</div>' +
    '<div class="row gap"><button class="btn ghost" data-act="scAuto" data-id="' + s.id + '">Doplniť automaticky</button><button class="btn wide ' + (total >= s.score ? '' : 'dis') + '" data-act="scSubmit" data-id="' + s.id + '">Odoslať (' + st.sel.length + ')</button></div>' +
    list.slice(0, 250).map(x => '<div class="irow ' + (st.sel.includes(x.it.u) ? 'picked' : '') + '" data-act="scToggle" data-id="' + s.id + '" data-u="' + x.it.u + '">' + UI.card(x.c, 'xs', { untr: !x.it.t }) + '<div class="ir-main"><div class="ir-n">' + U.esc(x.c.n) + '</div><div class="ir-s small">Skóre ' + C.itemScore(x.c) + (x.it.l === 'storage' ? ' · úložisko' : '') + '</div></div><div class="ir-r">' + (st.sel.includes(x.it.u) ? '✓' : '') + '</div></div>').join('') + '</div>';
};
A.scToggle = function (d) { const st = UI.sbcState[d.id]; const i = st.sel.indexOf(d.u); if (i >= 0) st.sel.splice(i, 1); else st.sel.push(d.u); UI.refresh(); };
A.scAuto = function (d) {
  const s = C.SBC_SCORE.find(x => x.id === d.id); const st = UI.sbcState[d.id];
  let total = st.sel.reduce((a, u) => a + C.itemScore(S.card(u)), 0);
  const list = SBC.candidates().map(it => ({ it, c: S.card(it.u) })).filter(x => x.c && s.tiers.includes(x.c.tier) && !st.sel.includes(x.it.u)).sort((a, b) => (a.it.t - b.it.t) || (a.c.r - b.c.r));
  for (const x of list) { if (total >= s.score) break; st.sel.push(x.it.u); total += C.itemScore(x.c); }
  UI.refresh();
};
A.scSubmit = function (d) {
  const s = C.SBC_SCORE.find(x => x.id === d.id); const st = UI.sbcState[d.id];
  UI.confirm('Odoslať predmety?', st.sel.length + ' predmetov bude odobratých.', 'Odoslať', () => {
    const r = SBC.submitScore(s, st.sel);
    if (!r.ok) return UI.toast(r.msg, 'err');
    delete UI.sbcState[d.id]; S.notify(); UI.toast('Splnené: ' + r.got.join(', '), 'ok'); UI.refresh();
  });
};

/* =====================================================================
   CIELE
   ===================================================================== */
UI.screens.obj = function (tab) {
  tab = tab || 'daily';
  const o = S.st.obj;
  const row = (kind, def, prog, claimed) => '<div class="obj ' + (claimed ? 'done' : '') + '"><div class="obj-m"><h4>' + U.esc(def.n) + '</h4><p class="muted small">' + U.esc(def.d) + '</p>' + UI.bar(prog, def.t) + '<div class="small">' + prog + '/' + def.t + ' · ' + UI.rewText(def.rew) + '</div></div>' +
    (claimed ? '<span class="ok">✓</span>' : prog >= def.t ? '<button class="btn sm" data-act="objClaim" data-k="' + kind + '" data-id="' + def.id + '">Vyzdvihnúť</button>' : '') + '</div>';
  let body = '';
  if (tab === 'found') body = '<p class="muted small">Začiatočné ciele ťa prevedú celou hrou a dajú ti XP na rýchle úrovne.</p>' + C.FOUNDATIONS.map(f => row('f', f, o.found[f.id] || 0, o.foundClaimed[f.id])).join('');
  else if (tab === 'daily') body = '<p class="muted small">Resetujú sa o polnoci.</p>' + C.DAILY.map(d => row('d', d, o.daily.prog[d.id] || 0, o.daily.claimed[d.id])).join('');
  else body = '<p class="muted small">Nové ciele za ' + UI.cd(Promo.cycleEnd()) + '.</p>' + o.weekly.list.map(w => row('w', w, o.weekly.prog[w.id] || 0, o.weekly.claimed[w.id])).join('');
  const cnt = k => (k === 'found' ? C.FOUNDATIONS.filter(f => !o.foundClaimed[f.id] && (o.found[f.id] || 0) >= f.t).length : k === 'daily' ? C.DAILY.filter(d => !o.daily.claimed[d.id] && (o.daily.prog[d.id] || 0) >= d.t).length : o.weekly.list.filter(w => !o.weekly.claimed[w.id] && (o.weekly.prog[w.id] || 0) >= w.t).length);
  return '<div class="tabs">' + [['daily', 'Denné'], ['weekly', 'Týždenné'], ['found', 'Začiatok']].map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="obj" data-a="' + k + '">' + n + (cnt(k) ? ' <i class="dot">' + cnt(k) + '</i>' : '') + '</button>').join('') + '</div><div class="pad">' + body + '</div>';
};
A.objClaim = function (d) { const got = Obj.claim(d.k, d.id); if (got) { S.notify(); Snd.coin(); UI.toast('Získané: ' + got.join(', '), 'ok'); UI.refresh(); } };

/* =====================================================================
   EVOLÚCIE
   ===================================================================== */
UI.screens.evo = function (tab) {
  if (!S.unlocked('evo')) return UI.locked('evo');
  tab = tab || 'avail';
  const active = Object.values(S.st.items).filter(it => it.evo && !it.evo.done && it.l !== undefined);
  let body;
  if (tab === 'avail') {
    body = C.EVOS.map(e => '<div class="evo-card"><div class="row between"><h4>' + U.ico('evo') + ' ' + U.esc(e.n) + '</h4><span>' + UI.cost(e.cost.c, e.cost.fp) + '</span></div><p class="muted small">' + U.esc(e.d) + '</p>' +
      '<div class="evo-lv">' + e.levels.map((L, i) => '<div class="lv"><b>Úroveň ' + (i + 1) + '</b>' + (L.choose ? '<span>Vetvenie: ' + L.choose.map(c => U.esc(c.n) + ' (+' + c.up.r + ' OVR)').join(' alebo ') + '</span>' : '<span>' + UI.evoTask(L.task) + ' → +' + (L.up.r || 0) + ' OVR</span>') + '</div>').join('') + '</div>' +
      '<button class="btn sm" data-act="evoPick" data-id="' + e.id + '">Vybrať hráča</button></div>').join('');
  } else {
    body = active.length ? active.map(it => {
      const def = C.EVOS.find(e => e.id === it.evo.id); const c = S.card(it.u); const L = Evo.levelDef(def, it);
      let inner;
      if (L && L.choose) inner = '<p>Vyber si cestu:</p><div class="row gap">' + L.choose.map((ch, i) => '<button class="btn sm" data-act="evoBranch" data-u="' + it.u + '" data-b="' + i + '">' + U.esc(ch.n) + '</button>').join('') + '</div>';
      else if (L) inner = '<p class="small">Úloha: ' + UI.evoTask(L.task) + ' (hráč musí byť v základnej zostave)</p>' + UI.bar(it.evo.prog, L.task.t) + '<div class="small">' + it.evo.prog + '/' + L.task.t + '</div>';
      return '<div class="evo-act">' + UI.card(c, 's', { attrs: ' data-act="cardInfo" data-u="' + it.u + '"' }) + '<div class="evo-m"><h4>' + U.esc(def.n) + ' – úroveň ' + (it.evo.lvl + 1) + '/' + def.levels.length + '</h4>' + inner + '</div></div>';
    }).join('') : '<div class="empty">Žiadne aktívne evolúcie.</div>';
  }
  return '<div class="tabs">' + [['avail', 'Dostupné'], ['active', 'Aktívne (' + active.length + ')']].map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="evo" data-a="' + k + '">' + n + '</button>').join('') + '</div><div class="pad">' + body + '</div>';
};
UI.evoTask = t => ({ played: 'Odohraj ' + t.t + ' zápasy', goal: 'Daj ' + t.t + ' góly', assist: 'Zaznamenaj ' + t.t + ' asistencie', win: 'Vyhraj ' + t.t + ' zápasy', cleansheet: t.t + '× čisté konto' })[t.ev] || t.ev;
A.evoPick = function (d) {
  const def = C.EVOS.find(e => e.id === d.id);
  const list = S.clubItems().filter(it => Evo.eligible(def, it)).map(it => ({ it, c: S.card(it.u) })).sort((a, b) => b.c.r - a.c.r);
  UI._evoDef = def;
  UI.modal('<h3>' + U.esc(def.n) + ' – vhodní hráči</h3><p class="muted small">Karta sa po spustení stane neobchodovateľnou.</p>' + (list.length ? list.map(x => '<div class="irow" data-act="evoStart" data-u="' + x.it.u + '">' + UI.card(x.c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(x.c.n) + '</div><div class="ir-s small">' + Cards.positions(x.c).map(C.posSk).join('/') + '</div></div><div class="ir-r"><b>' + x.c.r + '</b></div></div>').join('') : '<p>Nemáš žiadneho vhodného hráča.</p>'), { cls: 'full' });
};
A.evoStart = function (d) {
  const r = Evo.start(UI._evoDef, d.u);
  UI.closeAll();
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.notify(); UI.toast('Evolúcia spustená!', 'ok'); UI.go('evo', ['active'], true);
};
A.evoBranch = function (d) { S.item(d.u).evo.branch = +d.b; S.notify(); UI.refresh(); };

/* =====================================================================
   GALÉRIA
   ===================================================================== */
UI.screens.gallery = function (tab, setId) {
  if (!S.unlocked('gallery')) return UI.locked('gallery');
  tab = tab || 'sets';
  const g = S.st.gallery;
  let body;
  if (tab === 'set') {
    const set = C.GALLERY_SETS.find(s => s.id === setId);
    const cards = Gallery.setCards(set); const gr = Gallery.grade(cards);
    body = '<h3>' + U.esc(set.n) + '</h3><p class="muted small">Do sady sa automaticky vyberie 11 najlepších hráčov, ktorých si kedy vlastnil.</p><div class="card-grid">' + cards.map(c => UI.card(c, 'm')).join('') + '</div>' +
      '<div class="note">' + (gr ? 'Priemer ' + gr.avg.toFixed(1) + ' → známka <b>' + gr.g + '</b>' + (g.grades[set.id] ? ' (aktuálne ' + g.grades[set.id] + ')' : '') : 'Potrebuješ 11 hráčov (' + cards.length + '/11).') + '</div>' +
      '<button class="btn wide ' + (gr ? '' : 'dis') + '" data-act="galGrade" data-id="' + set.id + '">Ohodnotiť sadu</button><p class="muted small">Známky: S (88+) · A (84+) · B (80+) · C (75+) · D. Lepšia známka = viac žetónov.</p>';
  } else if (tab === 'store') {
    body = '<p>Žetóny: <b>' + g.tokens + '</b></p>' + C.GALLERY_STORE.map(s => '<div class="rew-row"><b>' + U.esc(s.n) + '</b><button class="btn sm" data-act="galBuy" data-id="' + s.id + '">' + s.cost + ' žetónov</button></div>').join('');
  } else {
    body = '<div class="gal-head"><div class="big-num">' + Gallery.level() + '</div><div><b>Úroveň galérie</b><div class="muted small">' + g.tokens + ' žetónov · skóre ' + g.score + '</div></div></div>' +
      C.GALLERY_SETS.map(s => { const n = Gallery.setCards(s).length; return '<div class="rew-row" data-act="go" data-r="gallery" data-a="set|' + s.id + '"><b>' + U.esc(s.n) + '</b><span>' + (Gallery.isReady(s) ? '<span class="pill hot">Pripravené</span> ' : '') + Math.min(11, n) + '/11 ' + (g.grades[s.id] ? '<span class="grade g' + g.grades[s.id] + '">' + g.grades[s.id] + '</span>' : '') + ' ›</span></div>'; }).join('');
  }
  return '<div class="tabs">' + [['sets', 'Sady'], ['store', 'Obchod so žetónmi']].map(([k, n]) => '<button class="' + (k === tab || (tab === 'set' && k === 'sets') ? 'on' : '') + '" data-act="go" data-r="gallery" data-a="' + k + '">' + n + '</button>').join('') + '</div><div class="pad">' + body + '</div>';
};
A.galGrade = function (d) {
  const set = C.GALLERY_SETS.find(s => s.id === d.id);
  const r = Gallery.regrade(set);
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.notify(); UI.toast('Známka ' + r.g + (r.gain ? ' · +' + r.gain + ' žetónov' : ' · bez nových žetónov'), 'ok'); UI.refresh();
};
A.galBuy = function (d) {
  const s = C.GALLERY_STORE.find(x => x.id === d.id);
  if (S.st.gallery.tokens < s.cost) return UI.toast('Nemáš dosť žetónov.', 'err');
  S.st.gallery.tokens -= s.cost;
  const got = S.grant(s.rew, 'Galéria');
  S.notify(); UI.toast('Získané: ' + got.join(', '), 'ok'); UI.refresh();
};

/* =====================================================================
   ÚROVNE
   ===================================================================== */
UI.screens.levels = function () {
  const rows = [];
  for (let l = 2; l <= C.LEVEL_REWARD_MAX + 3; l++) {
    const rew = C.levelReward(l); const un = (C.UNLOCKS[l] || []).map(f => C.FEATURE_NAMES[f]);
    rows.push('<div class="lvl-row ' + (S.st.lvl >= l ? 'done' : S.st.lvl + 1 === l ? 'next' : '') + '"><div class="lvl-n">' + l + '</div><div class="lvl-m">' + (un.length ? '<b class="unl">' + U.ico('lock') + ' ' + un.join(', ') + '</b><br>' : '') + (rew ? UI.rewText(rew) : '<span class="muted">Úroveň navyše – bez odmeny</span>') + '</div><div class="lvl-x muted small">' + U.fmt(C.xpForLevel(l - 1)) + ' XP</div></div>');
  }
  const need = C.xpForLevel(S.st.lvl);
  return '<div class="pad"><div class="mode-hero"><h3>Úroveň ' + S.st.lvl + '</h3>' + UI.bar(S.st.xp, need, 'xp') + '<p class="small">' + S.st.xp + '/' + need + ' XP do ďalšej úrovne</p><p class="muted small">Úrovne 1–10 idú rýchlo a odomykajú režimy. 11–40 idú pomaly s odmenami. Od 41 sú úrovne navyše bez odmien.</p></div>' + rows.join('') + '</div>';
};

/* =====================================================================
   ÚVOD (NOVÝ SAVE)
   ===================================================================== */
UI.welcome = function () {
  const leagues = [['Premier League', 'Muži'], ['LALIGA EA SPORTS', 'Muži'], ['Bundesliga', 'Muži'], ['Serie A Enilive', 'Muži'], ["Ligue 1 McDonald's", 'Muži'], ['Liga Portugal', 'Muži'], ['Eredivisie', 'Muži'], ['Barclays WSL', 'Ženy'], ['Liga F Moeve', 'Ženy'], ['NWSL', 'Ženy'], ['GPFBL', 'Ženy']];
  U.$('#app').classList.add('no-chrome');
  U.$('#view').innerHTML = '<div class="welcome"><div class="logo-big">FOOTBALL<span>27</span></div><p class="muted">Ultimate Team · ' + DB.list.length + ' hráčov a hráčok z FC 27</p>' +
    '<label class="lbl">Názov tvojho klubu</label><input class="inp" id="w-name" maxlength="24" placeholder="napr. FC Ortaše">' +
    '<label class="lbl">Štartovací tím – vyber ligu</label><div class="league-pick">' + leagues.map(([l, g], i) => '<button class="lp ' + (i === 0 ? 'on' : '') + '" data-l="' + U.esc(l) + '">' + U.leagueBadge(l) + '<span>' + U.esc(l) + '</span><i>' + g + '</i></button>').join('') + '</div>' +
    '<button class="btn wide big" id="w-go">Začať hrať</button><p class="muted small center">Dostaneš 23 neobchodovateľných hráčov a ' + U.fmt(C.START_COINS) + ' mincí.</p></div>';
  U.$$('.lp').forEach(b => b.addEventListener('click', () => { U.$$('.lp').forEach(x => x.classList.remove('on')); b.classList.add('on'); }));
  U.$('#w-go').addEventListener('click', () => {
    const name = (U.$('#w-name').value || '').trim() || 'FC Football 27';
    const lg = U.$('.lp.on').dataset.l;
    S.st = S.newState(name.slice(0, 24));
    S.starter(lg);
    S.st.started = true;
    Obj.refresh();
    S.save();
    U.$('#app').classList.remove('no-chrome');
    UI.go('home', [], true);
    const sc = S.squadCards();
    UI.modal('<h2 class="center">Vitaj v Football 27!</h2><p class="center">Tvoj štartovací tím z ligy <b>' + U.esc(lg) + '</b> je pripravený (hodnotenie ' + sc.tr + ').</p><div class="card-grid">' + sc.cards.filter(Boolean).slice(0, 6).map(c => UI.card(c, 'm')).join('') + '</div><p class="muted small">Tip: začni cieľmi v sekcii Domov → Ciele. Prvé úrovne idú rýchlo a odomknú prestupový trh, Divízie, Draft a ďalšie.</p><button class="btn wide" data-act="mclose">Poďme na to</button>', { cls: 'sm' });
  });
};

/* =====================================================================
   ŠTART APLIKÁCIE
   ===================================================================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (UI._suppressClick && Date.now() - UI._suppressClick < 400) { e.preventDefault(); return; }
  if (typeof Snd !== 'undefined') Snd.tap();
  const fn = A[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  try { fn(el.dataset, el, e); } catch (err) { console.error(err); UI.toast('Chyba: ' + err.message, 'err'); }
});
UI.tick = function () {
  if (!S.st || !S.st.started) return;
  const sold = Market.process();
  if (sold.length) Snd.coin();
  const bm = Bid.process();
  for (const b of bm) { UI.toast(b.t === 'won' ? 'Vyhral si aukciu: ' + U.esc(b.n) + ' za ' + U.fmt(b.p) : 'Prehodili ťa: ' + U.esc(b.n), b.t === 'won' ? 'ok' : 'err'); if (b.t === 'won') Snd.coin(); }
  if (bm.length) { S.notify(); if (['watch', 'transfers'].includes(UI.route)) UI.refresh(); }
  for (const s of sold) UI.toast('Predané: ' + U.esc(s.n) + ' za ' + U.fmt(s.price) + ' (+' + U.fmt(s.net) + ')', 'ok');
  Obj.refresh();
  const msgs = Modes.cycleCheck();
  for (const m of msgs) UI.toast(U.esc(m), 'ok');
  if (sold.length || msgs.length) { S.notify(); if (['tl', 'transfers', 'home'].includes(UI.route)) UI.refresh(); }
  U.$$('[data-cd]').forEach(el => { el.textContent = (el.dataset.pre || '') + U.time(+el.dataset.cd - Date.now()); });
  const p = Promo.period();
  if (UI._lastP !== undefined && UI._lastP !== p) { UI.toast('Nové promo: ' + C.EDITIONS[Promo.edOf(p)].n + ' a nový Tím týždňa!', 'ok'); if (['home', 'store', 'sbc'].includes(UI.route)) UI.refresh(); }
  UI._lastP = p;
  UI.updateHeader();
};
UI.init = async function () {
  const navIco = { home: 'home', play: 'play', squad: 'shirt', transfers: 'transfers', store: 'store', club: 'club' };
  U.$$('#nav button').forEach(b => { const i = b.querySelector('i'); if (i) i.outerHTML = U.ico(navIco[b.dataset.r]); });
  U.$('#hdr-back').innerHTML = U.ico('back');
  const bar = U.$('#load-bar');
  try {
    await DB.load(p => { bar.style.width = (p * 100) + '%'; });
  } catch (e) {
    U.$('#loading').innerHTML = '<div class="pad center"><h3>Nepodarilo sa načítať databázu</h3><p class="muted">' + U.esc(e.message) + '</p><p class="muted small">Hru treba otvoriť cez webový server (napr. GitHub Pages), nie priamo ako súbor.</p></div>';
    return;
  }
  U.$('#loading').classList.add('out');
  setTimeout(() => U.$('#loading').remove(), 400);
  const has = S.load();
  if (!has || !S.st.started) { UI.welcome(); setInterval(UI.tick, 1000); return; }
  Obj.refresh();
  const away = Date.now() - (S.st.lastSeen || Date.now());
  const sold = Market.process();
  const bmsg = Bid.process();
  const msgs = Modes.cycleCheck().concat(bmsg.map(b => b.t === 'won' ? 'Vyhral si aukciu: ' + b.n + ' za ' + U.fmt(b.p) + ' (je v Nepriradených)' : 'Prehodili ťa v aukcii: ' + b.n));
  S.save();
  UI.go('home', [], true);
  if (S.st.match && !S.st.match.applied) UI.showMatch();
  else if (S.st.match && S.st.match.applied) { S.st.match = null; S.save(); }
  if (sold.length || msgs.length) {
    UI.modal('<h3>Kým si bol preč' + (away > 60000 ? ' (' + U.time(away) + ')' : '') + '</h3>' + (sold.length ? '<p><b>Predané na trhu:</b></p><ul class="list">' + sold.map(s => '<li>' + U.esc(s.n) + ' – ' + U.fmt(s.price) + ' (+' + U.fmt(s.net) + ' po dani)</li>').join('') + '</ul>' : '') + msgs.map(m => '<p>' + U.esc(m) + '</p>').join('') + '<button class="btn wide" data-act="mclose">OK</button>', { cls: 'sm' });
  }
  else if (UI.backupCheck) setTimeout(UI.backupCheck, 1500);
  S.listeners.push(() => UI.updateHeader());
  setInterval(UI.tick, 1000);
};
window.addEventListener('beforeunload', () => S.save());
document.addEventListener('visibilitychange', () => { if (document.hidden) S.save(); });
UI.init();
