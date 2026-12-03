/* =====================================================================
   Football 27 – DRAFT AKO VO FIFA (v1.8.2)
   Kapitán → formácia → celé ihrisko: ťukneš na pozíciu a vyberáš 1 z 5
   (vidíš zmenu chémie a ratingu), 7 náhradníkov na lavičke, hráčov môžeš
   vymieňať medzi sebou aj s lavičkou – aj medzi zápasmi.
   ===================================================================== */
'use strict';
const Draft = { BENCH: ['GK', 'CB', 'RB', 'CM', 'CAM', 'RW', 'ST'] };
Draft.d = () => S.st.draft;
/* staré rozohraté drafty prevedieme na nový formát */
Draft.fix = function () {
  const d = Draft.d(); if (!d || d.stage === 'done') return d;
  if (!Array.isArray(d.bench) || d.bench.length !== 7) { const b = (d.bench || []).filter(Boolean); d.bench = b.concat(new Array(7).fill(null)).slice(0, 7); }
  if (d.stage === 'pick') d.stage = 'build';
  d.optsFor = d.optsFor || {};
  return d;
};
Draft.slots = () => C.FORMATIONS[Draft.d().f].map(s => s[0]);
Draft.cards = () => Draft.d().xi.map(k => (k ? Cards.get(k) : null));
Draft.full = () => { const d = Draft.d(); return d.xi.every(Boolean) && d.bench.every(Boolean); };
Draft.opts = function (key) {
  const d = Draft.d();
  if (!d.optsFor[key]) {
    const pos = key[0] === 'x' ? Draft.slots()[+key.slice(1)] : Draft.BENCH[+key.slice(1)];
    d.optsFor[key] = Modes.draftOptions(pos, 5, d.seed + ':' + key);
  }
  return d.optsFor[key];
};

/* nové spracovanie výberov */
Modes.draftPick = function (key) {
  const d = Draft.fix();
  if (d.stage === 'captain') { d.captain = key; d.stage = 'formation'; d.opts = d.fopts; return; }
  if (d.stage === 'formation') {
    d.f = key; d.stage = 'build'; d.opts = null;
    const slots = Draft.slots(); const cap = Cards.get(d.captain);
    let idx = slots.findIndex(p => Cards.inPos(cap, p)); if (idx < 0) idx = slots.findIndex(p => p !== 'GK');
    d.xi[idx] = d.captain;
  }
};
Modes.draftTeam = function () {
  const d = Draft.d();
  return { name: S.st.name + ' (Draft)', club: S.st.name, f: d.f, keys: d.xi.slice(), cards: d.xi.map(k => Cards.get(k)), slots: C.FORMATIONS[d.f].map(s => s[0]), tac: d.tac || 'bal' };
};

/* ---------- obrazovka ---------- */
UI.screens.draft = function () {
  if (!S.unlocked('draft')) return UI.locked('draft');
  const d = Draft.fix();
  if (!d || d.stage === 'done') {
    return '<div class="pad"><div class="mode-hero draft"><h3>Draft</h3><p>Vyber kapitána a formáciu, potom poskladaj celý tím – na každú pozíciu 1 z 5 kariet (aj špeciálne a Ikony) a 7 náhradníkov. Hráčov môžeš ľubovoľne vymieňať. Potom vyhraj 4 vyraďovacie zápasy.</p>' +
      (d ? '<p>Posledný draft: <b>' + d.wins + ' výhier</b></p>' : '') + '</div>' +
      '<div class="row gap"><button class="btn wide" data-act="draftStart" data-w="c">Vstup ' + UI.coin + U.fmt(C.DRAFT_COST.c) + '</button><button class="btn wide fp" data-act="draftStart" data-w="fp">' + UI.fpIco + C.DRAFT_COST.fp + '</button></div>' +
      '<h4>Odmeny</h4>' + C.DRAFT_REWARDS.map((r, i) => '<div class="rew-row"><b>' + i + ' výhier</b><span>' + UI.rewText(r) + '</span></div>').join('') + '</div>';
  }
  if (d.stage === 'captain') return '<div class="pad"><h3 class="center">Vyber kapitána</h3><p class="muted small center">Najlepšia karta tvojho draftu – pôjde na svoju pozíciu.</p><div class="pick-row draft">' + d.opts.map(k => '<div class="pick-opt" data-act="draftPick" data-k="' + k + '">' + UI.card(Cards.get(k), 'm') + '</div>').join('') + '</div></div>';
  if (d.stage === 'formation') return '<div class="pad"><h3 class="center">Vyber formáciu</h3><div class="form-grid">' + d.opts.map(f => '<button class="form-opt" data-act="draftPick" data-k="' + f + '"><svg viewBox="0 0 100 100">' + C.FORMATIONS[f].map(([, x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="5"/>').join('') + '</svg><span>' + f + '</span></button>').join('') + '</div></div>';
  return Draft.build(d);
};
Draft.build = function (d) {
  const slots = Draft.slots(), cards = Draft.cards();
  const ch = Chem.calc(cards, slots), tr = Chem.rating(cards);
  const sel = UI._dsel;
  const filled = d.xi.filter(Boolean).length + d.bench.filter(Boolean).length;
  const cons = typeof Cons !== 'undefined' && Cons.on();
  const slotHtml = (i) => {
    const k = d.xi[i], c = k ? Cards.get(k) : null, pos = slots[i];
    const isSel = sel && sel.t === 'x' && sel.i === i;
    const [px, py] = cons ? [8 + C.FORMATIONS[d.f][i][1] * 0.84, 6 + C.FORMATIONS[d.f][i][2] * 0.86] : UI.persp(C.FORMATIONS[d.f][i][1], C.FORMATIONS[d.f][i][2]);
    return '<div class="slot' + (isSel ? ' sel' : '') + (c ? '' : ' dr-empty') + '" style="left:' + px + '%;top:' + py + '%;z-index:' + Math.round(C.FORMATIONS[d.f][i][2]) + '" data-act="drSlot" data-t="x" data-i="' + i + '">' +
      (c ? UI.card(c, 's', { chem: ch.per[i], oop: !ch.inPos[i], slotPos: pos }) : '<div class="fc fc-empty sz-s dr-plus"><span>+</span></div>') + '<span class="slot-pos">' + C.posSk(pos) + '</span></div>';
  };
  const benchHtml = d.bench.map((k, i) => { const isSel = sel && sel.t === 'b' && sel.i === i; return '<div class="bslot' + (isSel ? ' sel' : '') + (k ? '' : ' dr-empty') + '" data-act="drSlot" data-t="b" data-i="' + i + '">' + (k ? UI.card(Cards.get(k), 's') : '<div class="fc fc-empty sz-s dr-plus"><span>+</span><small>' + C.posSk(Draft.BENCH[i]) + '</small></div>') + '</div>'; }).join('');
  let main;
  if (d.stage === 'play') {
    const opp = Modes.draftOpponent(); UI._draftOpp = opp;
    const oc = opp.keys.filter(Boolean).map(k => Cards.get(k)).filter(Boolean); const or = oc.length ? Chem.rating(oc) : '?';
    main = '<div class="dr-opp"><small>' + U.esc(opp.round) + ' · ' + d.wins + '/4 výhier</small>' + (cons ? '<div class="dr-oppn"><b>' + U.esc(opp.name) + '</b><span>' + U.esc(opp.f) + ' · ' + or + '</span></div>' : UI.teamLine(opp)) + '<button class="btn wide big" data-act="draftPlay">Hrať ' + opp.round.toLowerCase() + '</button></div>';
  }
  else main = Draft.full() ? '<button class="btn wide big" data-act="drDone">Hotovo – ísť hrať</button>' : '<div class="note small">Ťukni na prázdnu pozíciu a vyber hráča. Doplň ' + (18 - filled) + ' z 18.</div>';
  const info = '<div class="dr-kv"><div><span>Formácia</span><b>' + d.f + '</b></div><div><span>Hodnotenie</span><b>' + tr + '</b></div><div><span>Chémia</span><b class="' + (ch.total >= 30 ? 'ok' : '') + '">' + ch.total + '/33</b></div></div>' +
    '<div class="row gap dr-tac">' + ['att', 'bal', 'def'].map(t => '<button class="btn sm ' + ((d.tac || 'bal') === t ? '' : 'ghost') + '" data-act="drTac" data-t="' + t + '">' + ({ att: 'Útočná', bal: 'Vyrovnaná', def: 'Obranná' })[t] + '</button>').join('') + '</div>' +
    (sel ? '<div class="note small dr-selnote">Vybraný hráč – ťukni na iného hráča (aj na lavičke) a vymenia sa. <button class="btn sm ghost" data-act="drCancel">Zrušiť</button></div>' : '');
  if (cons) {
    return '<div class="cs-wrap dr-wrap"><aside class="cs-l">' + info + main + '</aside>' +
      '<section class="cs-pitch"><div class="cs-field"><i class="cs-mid"></i><i class="cs-c"></i><i class="cs-bt"></i><i class="cs-bb"></i></div>' + slots.map((_, i) => slotHtml(i)).join('') + '</section>' +
      '<aside class="cs-r"><h4>Lavička (' + d.bench.filter(Boolean).length + '/7)</h4><div class="cs-bench">' + benchHtml + '</div></aside></div>';
  }
  return '<div class="pad dr-pad">' + info + '<div class="pitch3d"><div class="lk-form">' + d.f + '</div><div class="turf"><div class="pitch-lines"></div></div>' + slots.map((_, i) => slotHtml(i)).join('') + '</div>' +
    '<div class="bench-h"><h4>Lavička (' + d.bench.filter(Boolean).length + '/7)</h4></div><div class="bench dr-bench">' + benchHtml + '</div>' + main + '</div>';
};

/* ťuknutie na pozíciu / lavičku */
A.drSlot = function (e) {
  const d = Draft.fix(); const t = e.t, i = +e.i;
  const arr = t === 'x' ? d.xi : d.bench;
  const sel = UI._dsel;
  if (!arr[i]) {
    if (sel) { UI._dsel = null; UI.refresh(); }
    return Draft.pickModal(t, i);
  }
  if (!sel) { UI._dsel = { t, i }; return UI.refresh(); }
  if (sel.t === t && sel.i === i) { UI._dsel = null; return UI.refresh(); }
  const a = sel.t === 'x' ? d.xi : d.bench;
  const tmp = a[sel.i]; a[sel.i] = arr[i]; arr[i] = tmp;
  UI._dsel = null; S.notify(); UI.refresh();
};
A.drCancel = () => { UI._dsel = null; UI.refresh(); };
A.drTac = e => { Draft.d().tac = e.t; S.notify(); UI.refresh(); };
A.drDone = function () { const d = Draft.d(); if (!Draft.full()) return; d.stage = 'play'; UI._dsel = null; S.notify(); UI.refresh(); };
Draft.pickModal = function (t, i) {
  const d = Draft.d(); const key = t + i;
  const opts = Draft.opts(key);
  const slots = Draft.slots(), base = Draft.cards();
  const ch0 = Chem.calc(base, slots).total, tr0 = Chem.rating(base);
  const html = opts.map(k => {
    const c = Cards.get(k); let info = '';
    if (t === 'x') {
      const cs = base.slice(); cs[i] = c;
      const ch = Chem.calc(cs, slots), tr = Chem.rating(cs);
      const dc = ch.total - ch0;
      info = '<div class="dr-delta"><span class="' + (dc > 0 ? 'ok' : dc < 0 ? 'bad' : '') + '">Chémia ' + (dc > 0 ? '+' : '') + dc + '</span><span>Tím ' + tr + '</span>' + (Cards.inPos(c, slots[i]) ? '' : '<span class="bad">mimo pozície</span>') + '</div>';
    } else info = '<div class="dr-delta"><span>' + Cards.positions(c).map(C.posSk).join('/') + '</span></div>';
    return '<div class="pick-opt" data-act="drPick" data-t="' + t + '" data-i="' + i + '" data-k="' + k + '">' + UI.card(c, 'm') + info + '</div>';
  }).join('');
  UI.modal('<h3>' + (t === 'x' ? 'Pozícia ' + C.posSk(slots[i]) : 'Náhradník ' + (i + 1) + '/7 · ' + C.posSk(Draft.BENCH[i])) + '</h3><p class="muted small">Tím teraz ' + tr0 + ' · chémia ' + ch0 + '/33</p><div class="pick-row draft">' + html + '</div>', { cls: 'full dr-modal' });
};
A.drPick = function (e) {
  const d = Draft.d(); const arr = e.t === 'x' ? d.xi : d.bench;
  if (arr[+e.i]) return UI.closeAll();
  arr[+e.i] = e.k; UI.closeAll(); S.notify(); UI.refresh();
  /* ďalšia prázdna pozícia sa otvorí sama – rýchle draftovanie */
  const nx = d.xi.findIndex(x => !x);
  const nb = d.bench.findIndex(x => !x);
  if (nx >= 0) setTimeout(() => Draft.pickModal('x', nx), 160);
  else if (nb >= 0) setTimeout(() => Draft.pickModal('b', nb), 160);
};

/* ---------- výkon: rýchle klikanie sa nezasekne ---------- */
(function () {
  /* 1) karty sa kreslia raz a potom sa používajú znova */
  const orig = UI.card; const cache = new Map();
  UI.card = function (c, size, opt) {
    if (!c) return orig.apply(this, arguments);
    const key = c.k + '|' + c.r + '|' + c.pos + '|' + (c.cs || '') + '|' + (c.alt || []).join(',') + '|' + size + '|' + (opt ? JSON.stringify(opt) : '');
    let h = cache.get(key);
    if (h === undefined) { h = orig.apply(this, arguments); if (cache.size > 4000) cache.clear(); cache.set(key, h); }
    return h;
  };
  /* 2) obnovenie tej istej obrazovky bez animácie vstupu (žiadne „zašednutie“) */
  const oRef = UI.refresh;
  UI.refresh = function () { UI._noEnter = true; try { return oRef.apply(this, arguments); } finally { UI._noEnter = false; } };
  const oRen = UI.render;
  UI.render = function () { const r = oRen.apply(this, arguments); if (UI._noEnter) { const sc = U.$('#view > .screen'); if (sc) sc.classList.remove('enter'); } return r; };
  /* 3) dvojité ťuknutie / rýchle ✕ – tá istá akcia sa nevykoná 2× za 140 ms */
  let last = { s: '', t: 0 };
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el) return;
    const sig = el.dataset.act + '|' + (el.dataset.k || '') + '|' + (el.dataset.i || '') + '|' + (el.dataset.t || '') + '|' + (el.dataset.u || '');
    const now = performance.now();
    if (sig === last.s && now - last.t < 140 && !/Step$|tPick|drSlot/.test(el.dataset.act)) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    last = { s: sig, t: now };
  }, true);
})();
