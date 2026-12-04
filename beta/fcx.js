/* =====================================================================
   Football 27 – TÍM AKO VO FC (v1.8.8)
   · konzola na šírku: ihrisko v perspektíve pred štadiónom, vľavo klub
     a rozpis súhry, vpravo štatistiky hráča, dole lavička
   · ťuk / ✕ na hráča = kruhové menu (8 akcií), ovládač vyberá smerom
   · výmena hráča = veľké karty s porovnaním (aj na výšku)
   ===================================================================== */
'use strict';
const FX = { focusI: null };
FX.STATS = ['RÝC', 'STR', 'PRI', 'DRI', 'OBR', 'FYZ'];
FX.ico = {
  coin: '<circle cx="0" cy="-2" r="6.5"/><circle cx="0" cy="-2" r="3.5"/><path d="M-6.5,1v4c0,2 13,2 13,0v-4"/>',
  move: '<path d="M-8,-3 h14 l-4,-4 M8,3 h-14 l4,4"/>',
  out: '<circle cx="0" cy="0" r="8"/><path d="M-4,0 h8"/>',
  doc: '<path d="M-6,-9 h8 l4,4 v14 h-12z M2,-9 v4 h4 M-3,-1 h6 M-3,3 h6"/>',
  pos: '<circle cx="0" cy="0" r="7.5"/><circle cx="0" cy="0" r="2"/><path d="M0,-11 v3 M0,8 v3 M-11,0 h3 M8,0 h3"/>',
  tag: '<path d="M-9,-2 L-1,-9 L8,-9 L8,0 L1,8Z"/><circle cx="4" cy="-5" r="1.4"/>',
  chart: '<path d="M-9,8 h18 M-7,4 l5,-6 l4,3 l6,-8 M5,-7 h3 v3"/>',
  swap: '<path d="M-7,-2 a7,7 0 0 1 12,-4 M5,-9 v4 h-4 M7,2 a7,7 0 0 1 -12,4 M-5,9 v-4 h4"/>'
};
FX.badge = function (name, sz) {
  const [a, b] = U.clubColors(name); const s = sz || 40;
  return '<svg class="fx-crest" width="' + s + '" height="' + Math.round(s * 1.15) + '" viewBox="0 0 40 46"><path d="M20 2 L37 7 L37 24 C37 36 28 42 20 44 C12 42 3 36 3 24 L3 7Z" fill="' + a + '" stroke="#fff" stroke-width="1.5"/><path d="M20 2 L37 7 L37 24 C37 36 28 42 20 44Z" fill="' + b + '" opacity=".85"/><circle cx="20" cy="22" r="7" fill="#fff" opacity=".9"/></svg>';
};
FX.persp = function (x, y) { const t = Math.min(1, Math.max(0, (y - 6) / 92)); const w = 46 + 54 * t; return { l: 50 + (x - 50) / 100 * w * .98, t: 9 + t * 80, s: .7 + .3 * t }; };

/* ---------- Tím na šírku ---------- */
(function () {
  const orig = UI.screens.squad;
  UI.screens.squad = function () {
    if (!(typeof Cons !== 'undefined' && Cons.on())) return orig.apply(this, arguments);
    const sq = S.squad(); if (!sq) return '<div class="pad empty">Nemáš tím.</div>';
    const sc = S.squadCards(sq); const F = C.FORMATIONS[sq.f]; const slots = F.map(s => s[0]);
    if (FX.focusI == null || !sc.cards[FX.focusI]) FX.focusI = sc.cards.findIndex(Boolean);
    const pitch = F.map(([pos, x, y], i) => {
      const c = sc.cards[i]; const P = FX.persp(x, y);
      const mv = UI.sel && UI.sel.t === 'xi' && UI.sel.i === i;
      return '<div class="fx-slot' + (mv ? ' mv' : '') + '" style="left:' + P.l + '%;top:' + P.t + '%;z-index:' + Math.round(P.t) + ';--s:' + P.s + '" data-act="slotTap" data-drag="xi" data-t="xi" data-i="' + i + '" data-u="' + (sq.xi[i] || '') + '">' +
        '<div class="fx-cw">' + (c ? UI.card(c, 's', { chem: sc.chem.per[i], oop: !sc.chem.inPos[i], slotPos: pos, untr: !S.item(sq.xi[i]).t }) : '<div class="fx-empty"><b>27</b></div>') + '<i class="fx-br"><i></i><i></i><i></i><i></i></i></div>' +
        '<span class="fx-pos' + (c && sc.chem.per[i] === 3 ? ' c3' : '') + '">' + C.posSk(pos) + '</span></div>';
    }).join('');
    const bench = sq.bench.map((u, i) => {
      const c = u && S.card(u); const mv = UI.sel && UI.sel.t === 'bench' && UI.sel.i === i;
      return '<div class="fx-b' + (mv ? ' mv' : '') + (c ? ' ' + (c.special || c.legend ? 'sp' : c.tier) : ' em') + '" data-act="slotTap" data-drag="bench" data-t="bench" data-i="' + i + '" data-u="' + (u || '') + '">' +
        (c ? '<span class="fx-bf">' + Faces.make(c).replace(/class="fc-face fx[^"]*"/, 'class="fx-bfs"') + '</span><b>' + c.r + '</b><em>' + C.posSk(c.pos) + '</em><span class="fx-bn">' + U.esc(c.n) + '</span><div class="fx-bpop">' + UI.card(c, 's') + '</div>' : '<span class="fx-bplus">+</span>') + '</div>';
    }).join('');
    /* rozpis súhry */
    const cnt = k => { const m = {}; sc.cards.forEach((c, i) => { if (c && sc.chem.inPos[i] && !(k === 'club' && c.legend)) m[c[k]] = (m[c[k]] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const th = (n, a, b, d) => (n >= d ? 3 : n >= b ? 2 : n >= a ? 1 : 0);
    const row = (ic, n, lv, tip) => '<div class="fx-crow" title="' + U.esc(tip) + '"><span class="ic">' + ic + '</span><span class="pp">' + '<i class="on"></i>'.repeat(Math.min(n, 8)) + '</span><span class="dm">' + '<i class="on"></i>'.repeat(lv) + '<i></i>'.repeat(3 - lv) + '</span></div>';
    const rows = [].concat(cnt('nat').slice(0, 2).map(([k, n]) => row(U.flag(k), n, th(n, 2, 5, 8), k)), cnt('league').slice(0, 2).map(([k, n]) => row('<span class="lg">' + U.esc(k.replace(/[^A-Za-zÀ-ž0-9 ]/g, '').slice(0, 3).toUpperCase()) + '</span>', n, th(n, 3, 5, 8), k)), cnt('club').slice(0, 2).map(([k, n]) => row(FX.badge(k, 13), n, th(n, 2, 5, 8), k))).join('');
    const pad = typeof Pad !== 'undefined' && Pad.on;
    return '<div class="fx-wrap">' +
      '<aside class="fx-l"><div class="fx-club" data-act="go" data-r="squads">' + FX.badge(S.st.name) + '<div><b>' + U.esc(sq.name) + ' ▾</b><div class="fx-stars">' + UI.stars(Chem.stars(sc.tr)) + '</div><small>Hodnotenie <b>' + sc.tr + '</b></small></div></div>' +
      '<button class="fx-opt" data-act="fxOptions">' + (pad ? Pad.b(10) : '⚙') + ' Možnosti tímu</button>' +
      '<div class="fx-tot"><span>Celková súhra</span><b class="' + (sc.chem.total >= 30 ? 'up' : '') + '">' + sc.chem.total + '/33</b></div><div class="fx-chem">' + rows + '</div></aside>' +
      '<section class="fx-pitch"><svg class="fx-field" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="fxpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5a35" stop-opacity=".55"/><stop offset="1" stop-color="#1f6b3c" stop-opacity=".88"/></linearGradient><pattern id="fxmw" width="100" height="10" patternUnits="userSpaceOnUse"><rect width="100" height="5" fill="#fff" fill-opacity=".035"/></pattern></defs>' +
      '<polygon points="27,0 73,0 100,100 0,100" fill="url(#fxpg)"/><polygon points="27,0 73,0 100,100 0,100" fill="url(#fxmw)"/><g fill="none" stroke="#fff" stroke-opacity=".36" stroke-width=".35" vector-effect="non-scaling-stroke"><polygon points="27,0 73,0 100,100 0,100"/><line x1="17.4" y1="35" x2="82.6" y2="35"/><ellipse cx="50" cy="35" rx="10" ry="7"/><polygon points="36,0 64,0 65.5,9 34.5,9"/><polygon points="28,100 72,100 69,76 31,76"/><polygon points="41,100 59,100 58.4,91 41.6,91"/><path d="M38,76 Q50,68 62,76"/></g></svg>' +
      pitch + '<div class="fx-form">' + sq.f + '</div></section>' +
      '<aside class="fx-r" id="fx-r">' + FX.rp(sc.cards[FX.focusI], sc.chem.per[FX.focusI], slots[FX.focusI]) + '</aside>' +
      (UI.sel ? '<div class="fx-mvbar">Presúvaš hráča – ' + (pad ? Pad.b(0) : 'ťukni') + ' na miesto, kam ho dať · ' + (pad ? Pad.b(1) : '') + '<button class="btn sm ghost" data-act="selCancel">Zrušiť</button></div>' : '') +
      '<div class="fx-bench"><span class="fx-bl">NÁHR.</span>' + bench + '</div></div>';
  };
})();
/* výška hlavičky pre rozloženie Tímu na šírku */
FX.top = function () { const v = U.$('#view'); if (v) document.documentElement.style.setProperty('--fx-top', Math.round(v.getBoundingClientRect().top) + 'px'); };
window.addEventListener('resize', () => setTimeout(FX.top, 50));
(function () { const or = UI.render; UI.render = function () { const r = or.apply(this, arguments); if (UI.route === 'squad') FX.top(); return r; }; })();
FX.rp = function (c, ch, slot) {
  if (!c) return '';
  return '<div class="fx-rn">' + U.esc(c.n) + '</div><div class="fx-rr">' + C.posSk(slot || c.pos) + ' · <span class="dm">' + '◆'.repeat(ch || 0) + '<s>' + '◆'.repeat(3 - (ch || 0)) + '</s></span></div>' +
    FX.STATS.map((k, j) => '<div class="fx-st"><b>' + c.f[j] + '</b><span>' + k + '</span></div>').join('');
};
/* ovládač: pri presune výberu na hráča sa vpravo ukážu jeho štatistiky */
(function () {
  if (typeof Pad === 'undefined') return;
  const os = Pad.setFocus;
  Pad.setFocus = function (el) {
    const r = os.apply(this, arguments);
    try {
      if (el && UI.route === 'squad' && el.classList.contains('fx-slot')) {
        const i = +el.dataset.i; FX.focusI = i; const sq = S.squad(); const sc = S.squadCards(sq);
        const box = U.$('#fx-r'); if (box) box.innerHTML = FX.rp(sc.cards[i], sc.chem.per[i], C.FORMATIONS[sq.f][i][0]);
      }
      if (el && el.closest && el.closest('.fx-swap') && el.dataset.u) FX.cmp(el.dataset.u);
    } catch (e) {}
    return r;
  };
  const op = Pad.press;
  Pad.press = function (i) {
    if (i === 10 && UI.route === 'squad' && !Pad.layer()) return A.fxOptions();
    return op.apply(this, arguments);
  };
  const oh = Pad.hints;
  Pad.hints = function () {
    oh.apply(this, arguments);
    const bar = U.$('#pad-bar'); if (!bar || !Pad.on) return;
    if (U.$('.fx-ringm')) bar.innerHTML = '<span>' + Pad.b(0) + ' Potvrdiť</span><span>D-pad Vybrať akciu</span><span>' + Pad.b(1) + ' Späť</span>';
    else if (U.$('.fx-swapm')) bar.innerHTML = '<span>' + Pad.b(0) + ' Vymeniť</span><span>' + Pad.b(1) + ' Späť</span><span>' + Pad.b(2) + ' Pozícia / všetci</span><span>' + Pad.b(6) + Pad.b(7) + ' Strana</span>';
    else if (UI.route === 'squad' && !Pad.layer()) bar.innerHTML = '<span>' + Pad.b(0) + ' Akcie</span><span>' + Pad.b(1) + ' Späť</span><span>' + Pad.b(3) + ' Detail</span><span>' + Pad.b(10) + ' Možnosti tímu</span><span>' + Pad.b(4) + Pad.b(5) + ' Menu</span>';
  };
})();

/* ---------- ťuk na hráča = kruhové menu ---------- */
(function () {
  const orig = A.slotTap;
  A.slotTap = function (d) {
    if (UI.sel) return orig.apply(this, arguments);            /* režim presunu */
    const sq = S.squad(); const arr = d.t === 'xi' ? sq.xi : sq.bench; const u = arr[+d.i];
    if (!u || !S.card(u)) return FX.swap(d.t, +d.i);
    FX.ring(d.t, +d.i);
  };
})();
FX.ring = function (t, i) {
  const sq = S.squad(); const u = (t === 'xi' ? sq.xi : sq.bench)[i]; const c = S.card(u); const it = S.item(u);
  FX.ctx = { t, i, u };
  const acts = [
    ['fxSwap', 'Vymeniť hráča', 'swap'], ['fxMove', 'Presunúť v tíme', 'move'], ['fxDetail', 'Detail hráča', 'doc'], ['fxPos', 'Zmeniť pozíciu', 'pos'],
    ['fxQS', 'Rýchly predaj', 'coin', U.fmt(Price.quickSell(c)) + ' mincí'], ['fxList', 'Na prestupovú listinu', 'tag', it.t ? '' : 'neobchodovateľný'], ['fxPrice', 'Porovnať cenu', 'chart'], ['fxRemove', 'Odstrániť z tímu', 'out']
  ];
  const N = 8, R1 = 128, R0 = 88, cx = 150, cy = 150;
  const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  let segs = '', btns = '', labs = '';
  acts.forEach((a, k) => {
    const a0 = (-90 - 180 / N + k * 360 / N) * Math.PI / 180, a1 = a0 + 2 * Math.PI / N;
    const g0 = a0 + .02, g1 = a1 - .02;
    const p1 = P(R1, g0), p2 = P(R1, g1), p3 = P(R0, g1), p4 = P(R0, g0);
    const dis = a[0] === 'fxList' && !it.t;
    const am = (a0 + a1) / 2, ic = P((R0 + R1) / 2, am);
    /* klikacia plocha = výsek (clip-path polygón) */
    const poly = [P(R1 + 2, g0), P(R1 + 2, (g0 + am) / 2), P(R1 + 2, am), P(R1 + 2, (am + g1) / 2), P(R1 + 2, g1), P(R0 - 2, g1), P(R0 - 2, am), P(R0 - 2, g0)].map(([x, y]) => (x / 3).toFixed(2) + '% ' + (y / 3).toFixed(2) + '%').join(',');
    btns += '<button class="fx-seg' + (dis ? ' dis' : '') + '" data-act="' + (dis ? 'noop' : a[0]) + '" data-k="' + k + '" style="clip-path:polygon(' + poly + ');-webkit-clip-path:polygon(' + poly + ')" aria-label="' + a[1] + '">' +
      '<svg viewBox="0 0 300 300"><path d="M' + p1 + ' A' + R1 + ',' + R1 + ' 0 0 1 ' + p2 + ' L' + p3 + ' A' + R0 + ',' + R0 + ' 0 0 0 ' + p4 + 'Z"/><g transform="translate(' + ic[0] + ',' + ic[1] + ')">' + FX.ico[a[2]] + '</g></svg></button>';
    const lp = P(R1 + 16, am); const right = Math.cos(am) > .25, left = Math.cos(am) < -.25;
    labs += '<div class="fx-lab' + (dis ? ' dis' : '') + '" data-k="' + k + '" style="left:' + (lp[0] / 3) + '%;top:' + (lp[1] / 3) + '%;transform:translate(' + (right ? '0' : left ? '-100%' : '-50%') + ',-50%);text-align:' + (right ? 'left' : left ? 'right' : 'center') + '">' + a[1] + (a[3] ? '<small>' + a[3] + '</small>' : '') + '</div>';
  });
  const sc = S.squadCards(sq);
  const ch = t === 'xi' ? sc.chem.per[i] : '–';
  const html = '<div class="fx-ring-l"><div class="fx-av">' + Faces.make(c).replace(/class="fc-face fx[^"]*"/, 'class="fx-avs"') + '</div><b>' + U.esc(c.fn || c.n) + '</b><small>' + U.esc((C.EDITIONS && c.ed && C.EDITIONS[c.ed] && C.EDITIONS[c.ed].n) || (c.special ? 'Špeciálna karta' : c.rare ? 'Vzácna' : 'Základná')) + ' · ' + U.esc(c.club) + '</small>' +
    '<table><tr><td>Pozície</td><td>' + Cards.positions(c).map(C.posSk).join(' ') + '</td></tr><tr><td>Súhra</td><td>' + ch + '</td></tr><tr><td>Hodnota</td><td>' + U.fmt(Price.now(c)) + '</td></tr><tr><td>Obchod</td><td>' + (it.t ? 'Áno' : 'Nie') + '</td></tr></table>' +
    '<div class="fx-st6">' + FX.STATS.map((k, j) => '<span><b>' + c.f[j] + '</b>' + k + '</span>').join('') + '</div></div>' +
    '<div class="fx-ring"><div class="fx-hub"></div>' + btns + '<div class="fx-mid">' + UI.card(c, 's') + '</div>' + labs + '</div>';
  UI.modal(html, { cls: 'fx-full fx-ringm' });
  setTimeout(() => { const b = U.$('.fx-ringm .fx-seg:not(.dis)'); if (b && typeof Pad !== 'undefined' && Pad.on) Pad.setFocus(b); FX.ringHL(); }, 140);
};
/* zvýraznenie popisu podľa výberu (ovládač aj myš) */
FX.ringHL = function () {
  const f = U.$('.fx-ringm .fx-seg.pad-focus'); U.$$('.fx-ringm .fx-lab').forEach(l => l.classList.toggle('on', !!f && l.dataset.k === f.dataset.k));
};
document.addEventListener('pointerover', e => { const s = e.target.closest && e.target.closest('.fx-seg'); if (!s) return; U.$$('.fx-ringm .fx-lab').forEach(l => l.classList.toggle('on', l.dataset.k === s.dataset.k)); });
(function () { if (typeof Pad === 'undefined') return; const os = Pad.setFocus; Pad.setFocus = function () { const r = os.apply(this, arguments); if (U.$('.fx-ringm')) FX.ringHL(); return r; }; })();
const FXa = () => FX.ctx || {};
A.fxSwap = () => { const x = FXa(); UI.closeAll(); FX.swap(x.t, x.i); };
A.fxMove = () => { const x = FXa(); UI.closeAll(); UI.sel = { t: x.t, i: x.i }; UI.refresh(); UI.toast('Ťukni na miesto, kam ho presunúť.'); };
A.fxDetail = () => { const x = FXa(); UI.closeAll(); setTimeout(() => UI.cardDetail({ u: x.u }), 60); };
A.fxPos = () => { const x = FXa(); UI.closeAll(); setTimeout(() => A.itemPos({ u: x.u }), 60); };
A.fxQS = () => { const x = FXa(); UI.closeAll(); setTimeout(() => A.itemQS({ u: x.u }), 60); };
A.fxList = () => { const x = FXa(); UI.closeAll(); setTimeout(() => A.itemList({ u: x.u }), 60); };
A.fxPrice = () => { const x = FXa(); UI.closeAll(); setTimeout(() => { UI.cardDetail({ u: x.u }); setTimeout(() => { const b = U.$('#modals .modal:last-child .dtabs [data-t="2"]'); if (b) b.click(); }, 80); }, 60); };
A.fxRemove = () => { const x = FXa(); const sq = S.squad(); (x.t === 'xi' ? sq.xi : sq.bench)[x.i] = null; UI.closeAll(); S.notify(); UI.refresh(); UI.toast('Hráč odstránený z tímu.'); };
A.fxOptions = function () {
  const sq = S.squad();
  UI.modal('<h3>Možnosti tímu</h3><div class="fx-optl">' +
    '<button class="btn wide ghost" data-act="pickFormation">Formácia: <b>' + sq.f + '</b></button>' +
    '<div class="row gap">' + ['att', 'bal', 'def'].map(t => '<button class="btn sm ' + ((sq.tac || 'bal') === t ? '' : 'ghost') + '" data-act="fxTac" data-t="' + t + '">' + ({ att: 'Útočná', bal: 'Vyrovnaná', def: 'Obranná' })[t] + '</button>').join('') + '</div>' +
    '<button class="btn wide ghost" data-act="autoSquad">Generátor tímu</button><button class="btn wide ghost" data-act="go" data-r="squads">Moje tímy</button><button class="btn wide ghost" data-act="shareSquad">Zdieľať zostavu</button></div>', { cls: 'sm' });
};
A.fxTac = d => { UI.closeAll(); A.setTac(d); };

/* ---------- výmena hráča ---------- */
FX.swap = function (t, i, keep) {
  const sq = S.squad(); const pos = t === 'xi' ? C.FORMATIONS[sq.f][i][0] : null;
  const cur = (t === 'xi' ? sq.xi : sq.bench)[i]; const c = cur && S.card(cur);
  const st = FX.sw = keep ? Object.assign(FX.sw, { t, i }) : { t, i, all: !pos, sort: 'r', page: 0 };
  const used = new Set(sq.xi.concat(sq.bench).filter(Boolean));
  let L = S.clubItems().filter(it => !used.has(it.u)).map(it => ({ u: it.u, c: S.card(it.u) })).filter(x => x.c);
  if (pos && !st.all) L = L.filter(x => Cards.inPos(x.c, pos));
  L.sort(st.sort === 'v' ? (a, b) => Price.now(b.c) - Price.now(a.c) : (a, b) => b.c.r - a.c.r || Price.now(a.c) - Price.now(b.c));
  const per = Cons.on() ? 10 : 12; const pages = Math.max(1, Math.ceil(L.length / per)); st.page = Math.min(st.page, pages - 1);
  const show = L.slice(st.page * per, st.page * per + per); FX.swL = L;
  const left = c ? '<div class="fx-av">' + Faces.make(c).replace(/class="fc-face fx[^"]*"/, 'class="fx-avs"') + '</div><b>' + U.esc(c.n) + '</b><small>' + C.posSk(pos || c.pos) + ' · teraz v tíme</small>' + FX.STATS.map((k, j) => '<div class="fx-st"><b>' + c.f[j] + '</b><span>' + k + '</span></div>').join('')
    : '<div class="fx-av empty">27</div><b>Prázdne miesto</b><small>' + (pos ? C.posSk(pos) : 'Lavička') + '</small>';
  const pad = typeof Pad !== 'undefined' && Pad.on;
  const html = '<div class="fx-sw-l">' + left + '</div>' +
    '<div class="fx-sw-top"><b>' + (c ? 'Vymeniť hráča' : 'Pridať hráča') + (pos ? ' · ' + C.posSk(pos) : '') + '</b>' +
    (pos ? '<button class="chip' + (st.all ? '' : ' on') + '" data-act="fxSwAll">' + (pad ? Pad.b(2) + ' ' : '') + 'Len ' + C.posSk(pos) + '</button>' : '') +
    '<button class="chip" data-act="fxSwSort">Zoradiť: ' + (st.sort === 'v' ? 'hodnota' : 'rating') + '</button><span class="muted small">' + L.length + ' hráčov</span></div>' +
    (show.length ? '<div class="fx-sw-grid">' + show.map(x => '<button class="fx-cand" data-act="fxSwPick" data-u="' + x.u + '">' + UI.card(x.c, 's', { slotPos: pos || undefined }) + '</button>').join('') + '</div>' : '<div class="empty">V klube nemáš ' + (pos && !st.all ? 'hráča na pozíciu ' + C.posSk(pos) : 'voľného hráča') + '.</div>') +
    '<div class="fx-sw-r" id="fx-cmp"></div>' +
    (pages > 1 ? '<div class="fx-sw-pg"><button class="btn sm ghost" data-act="fxSwPg" data-d="-1"' + (st.page ? '' : ' disabled') + '>▲ Predchádzajúci</button><span class="muted small">' + (st.page + 1) + ' / ' + pages + '</span><button class="btn sm ghost" data-act="fxSwPg" data-d="1"' + (st.page < pages - 1 ? '' : ' disabled') + '>Ďalší ▼</button></div>' : '');
  const box = U.$('.fx-swapm .modal-in');
  if (box) box.innerHTML = html; else UI.modal(html, { cls: 'fx-full fx-swapm fx-swap' });
  if (show[0]) FX.cmp(show[0].u);
  setTimeout(() => { if (typeof Pad !== 'undefined' && Pad.on) { const b = U.$('.fx-swapm .fx-cand') || U.$('.fx-swapm .chip'); if (b) Pad.setFocus(b); } }, 140);
};
FX.cmp = function (u) {
  const box = U.$('#fx-cmp'); if (!box || !FX.sw) return;
  const sq = S.squad(); const cur = (FX.sw.t === 'xi' ? sq.xi : sq.bench)[FX.sw.i]; const a = cur && S.card(cur); const b = S.card(u); if (!b) return;
  box.innerHTML = '<div class="fx-rn">' + U.esc(b.n) + '</div><div class="fx-rr">' + (a ? 'porovnanie' : C.posSk(b.pos)) + '</div>' +
    FX.STATS.map((k, j) => { const dlt = a ? b.f[j] - a.f[j] : 0; return '<div class="fx-st">' + (a ? '<small class="' + (dlt > 0 ? 'up' : dlt < 0 ? 'dn' : '') + '">' + (dlt > 0 ? '+' : '') + dlt + '</small>' : '') + '<b>' + b.f[j] + '</b><span>' + k + '</span></div>'; }).join('');
};
A.fxSwPick = d => { const s = FX.sw; UI.pickerFor = { t: s.t, i: s.i }; A.pickPlayer({ u: d.u }); };
A.fxSwAll = () => { FX.sw.all = !FX.sw.all; FX.sw.page = 0; FX.swap(FX.sw.t, FX.sw.i, true); };
A.fxSwSort = () => { FX.sw.sort = FX.sw.sort === 'v' ? 'r' : 'v'; FX.sw.page = 0; FX.swap(FX.sw.t, FX.sw.i, true); };
A.fxSwPg = d => { FX.sw.page += +d.d; FX.swap(FX.sw.t, FX.sw.i, true); };
document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('.fx-cand'); if (b) FX.cmp(b.dataset.u); });
(function () {
  if (typeof Pad === 'undefined') return;
  const op = Pad.press;
  Pad.press = function (i) {
    if (U.$('.fx-ringm') && i >= 12 && i <= 15) {          /* kruh: ◀ ▶ otáča, ▲ ▼ skočí hore/dole */
      const segs = U.$$('.fx-ringm .fx-seg'); const cur = segs.indexOf(Pad.focus); let k = cur < 0 ? 0 : cur;
      const step = dir => { for (let n = 0; n < 8; n++) { k = (k + dir + 8) % 8; if (!segs[k].classList.contains('dis')) break; } };
      if (i === 15) step(1); else if (i === 14) step(-1); else if (i === 12) k = 0; else k = 4;
      if (segs[k].classList.contains('dis')) step(1);
      Pad.setFocus(segs[k]); return;
    }
    if (U.$('.fx-swapm')) {
      if (i === 2 && U.$('[data-act="fxSwAll"]')) return A.fxSwAll();
      if (i === 6 || i === 7) { const b = U.$('.fx-swapm [data-act="fxSwPg"][data-d="' + (i === 6 ? -1 : 1) + '"]:not([disabled])'); if (b) return A.fxSwPg({ d: i === 6 ? -1 : 1 }); return; }
    }
    return op.apply(this, arguments);
  };
})();
